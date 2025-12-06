<?php
// db.php
// Centralized database connection using PDO

// Basic error logging to a local file for debugging
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php-error.log');

$DB_HOST = 'localhost';
$DB_NAME = 'sticky_notes_app';
$DB_USER = 'sticky_user';      // MySQL user created for this app
$DB_PASS = 'StickyPass123!';   // Password for sticky_user
$DB_CHARSET = 'utf8mb4';

$dsn = "mysql:host={$DB_HOST};dbname={$DB_NAME};charset={$DB_CHARSET}";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $DB_USER, $DB_PASS, $options);
} catch (PDOException $e) {
    // In production you might want to log the real error and show a generic message
    die('Database connection failed.');
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/*
Example MySQL schema:

CREATE DATABASE sticky_notes_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sticky_notes_app;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE notes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    content TEXT NOT NULL,
    color VARCHAR(20) NOT NULL DEFAULT 'yellow',
    pos_x INT NOT NULL DEFAULT 40,
    pos_y INT NOT NULL DEFAULT 40,
    z_index INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
*/
