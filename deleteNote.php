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

if ($noteId === null) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing note id']);
    exit;
}

try {
    $stmt = $pdo->prepare('DELETE FROM notes WHERE id = :id AND user_id = :uid');
    $stmt->execute([
        ':id' => $noteId,
        ':uid' => $userId,
    ]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Note not found']);
    } else {
        echo json_encode(['success' => true]);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server error']);
}
