<?php
require_once 'db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

$userId = (int) $_SESSION['user_id'];

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

$noteId      = isset($data['id']) ? (int)$data['id'] : null;
$title       = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$color       = preg_replace('/[^a-zA-Z0-9_-]/', '', $data['color'] ?? 'yellow');

try {
    if ($noteId === null) {
        // New note: place it near top-left with highest z-index for this user
        $zStmt = $pdo->prepare('SELECT COALESCE(MAX(z_index), 0) AS max_z FROM notes WHERE user_id = :uid');
        $zStmt->execute([':uid' => $userId]);
        $maxZ = (int)($zStmt->fetch()['max_z'] ?? 0) + 1;

        $stmt = $pdo->prepare('INSERT INTO notes (user_id, title, description, color, pos_x, pos_y, z_index) VALUES (:uid, :title, :description, :color, 60, 80, :z)');
        $stmt->execute([
            ':uid' => $userId,
            ':title' => $title,
            ':description' => $description,
            ':color' => $color,
            ':z' => $maxZ,
        ]);

        $newId = (int)$pdo->lastInsertId();
        echo json_encode(['success' => true, 'id' => $newId, 'z_index' => $maxZ]);
    } else {
        // Update existing note that belongs to this user
        $stmt = $pdo->prepare('UPDATE notes SET title = :title, description = :description, color = :color WHERE id = :id AND user_id = :uid');
        $stmt->execute([
            ':title' => $title,
            ':description' => $description,
            ':color' => $color,
            ':id' => $noteId,
            ':uid' => $userId,
        ]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Note not found']);
        } else {
            echo json_encode(['success' => true, 'id' => $noteId]);
        }
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server error']);
}
