<?php
session_start();

// If user is already logged in, go straight to dashboard
if (isset($_SESSION['user_id'])) {
    header('Location: dashboard.php');
    exit;
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sticky Notes App</title>
    <link rel="stylesheet" href="style.css">
</head>
<body class="auth-body">
    <div class="auth-container fade-in">
        <h1 class="app-title">Sticky Notes</h1>
        <p class="app-subtitle">A simple, colorful space for your ideas.</p>
        <div class="auth-actions">
            <a class="btn primary" href="login.php">Log In</a>
            <a class="btn ghost" href="signup.php">Sign Up</a>
        </div>
    </div>
</body>
</html>
