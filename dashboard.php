<?php
require_once 'db.php';

if (!isset($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}

$userId = (int) $_SESSION['user_id'];

$stmt = $pdo->prepare('SELECT id, title, description, color, pos_x, pos_y, z_index FROM notes WHERE user_id = :uid ORDER BY z_index ASC, id ASC');
$stmt->execute([':uid' => $userId]);
$notes = $stmt->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Sticky Notes</title>
    <link rel="stylesheet" href="style.css">
</head>
<body class="dashboard-body">
<header class="topbar">
    <div class="topbar-left">
        <span class="logo">Sticky Notes</span>
        <span class="topbar-subtitle">Hi, <?= htmlspecialchars($_SESSION['username'] ?? 'User') ?> 👋</span>
    </div>
    <div class="topbar-right">
        <button id="add-note-btn" class="btn primary">+ New Note</button>
        <a href="logout.php" class="btn ghost">Logout</a>
    </div>
</header>

<main class="board" id="board">
    <div class="color-palette" id="color-palette">
        <span class="palette-label">Note colors:</span>
        <button class="color-swatch" data-color="yellow"></button>
        <button class="color-swatch" data-color="pink"></button>
        <button class="color-swatch" data-color="mint"></button>
        <button class="color-swatch" data-color="blue"></button>
        <button class="color-swatch" data-color="purple"></button>
    </div>

    <?php foreach ($notes as $note): ?>
        <div class="note" 
             data-id="<?= (int)$note['id'] ?>" 
             data-color="<?= htmlspecialchars($note['color']) ?>" 
             style="left: <?= (int)$note['pos_x'] ?>px; top: <?= (int)$note['pos_y'] ?>px; z-index: <?= (int)$note['z_index'] ?>; width: auto;">
            <div class="note-header">
                <span class="drag-handle">⋮⋮</span>
                <div class="note-actions">
                    <button class="note-color-toggle" title="Change color"></button>
                    <button class="note-delete" title="Delete">✕</button>
                </div>
            </div>
            <div class="note-title" contenteditable="true"><?= htmlspecialchars($note['title'] ?? '') ?></div>
            <div class="note-description" contenteditable="true"><?= nl2br(htmlspecialchars($note['description'] ?? '')) ?></div>
            <div class="note-resize-handle"></div>
        </div>
    <?php endforeach; ?>

    <!-- Delete Confirmation Modal -->
    <div class="confirm-modal" id="confirm-modal">
        <div class="confirm-modal-content">
            <h3>Delete Note?</h3>
            <p>This action cannot be undone.</p>
            <div class="confirm-modal-actions">
                <button class="btn ghost" id="confirm-cancel">Cancel</button>
                <button class="btn primary" id="confirm-delete">Delete</button>
            </div>
        </div>
    </div>
</main>

<script>
    const CURRENT_USER_ID = <?= $userId ?>;
</script>
<script src="script.js"></script>
</body>
</html>
