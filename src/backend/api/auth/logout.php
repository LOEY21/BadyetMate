<?php
require_once '../../config/cors.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Clear session
session_destroy();

// Clear auth cookie
clearAuthCookie();

echo json_encode([
    'success' => true,
    'message' => 'Logged out successfully'
]);
?>
