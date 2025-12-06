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

$noteId = isset($data['id']) ? (int)$data['id'] : null;
$posX   = isset($data['x']) ? (int)$data['x'] : 0;
$posY   = isset($data['y']) ? (int)$data['y'] : 0;

if ($noteId === null) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing note id']);
    exit;
}

try {
    // Bring dragged note to front for this user
    $zStmt = $pdo->prepare('SELECT COALESCE(MAX(z_index), 0) AS max_z FROM notes WHERE user_id = :uid');
    $zStmt->execute([':uid' => $userId]);
    $maxZ = (int)($zStmt->fetch()['max_z'] ?? 0) + 1;

    $stmt = $pdo->prepare('UPDATE notes SET pos_x = :x, pos_y = :y, z_index = :z WHERE id = :id AND user_id = :uid');
    $stmt->execute([
        ':x' => $posX,
        ':y' => $posY,
        ':z' => $maxZ,
        ':id' => $noteId,
        ':uid' => $userId,
    ]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Note not found']);
    } else {
        echo json_encode(['success' => true, 'z_index' => $maxZ]);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server error']);
}
