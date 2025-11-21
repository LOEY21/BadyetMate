<?php
require_once '../config/cors.php';
require_once '../config/database.php';

// Ensure JSON content type and charset
header('Content-Type: application/json; charset=utf-8');

try {
    $db = getDBConnection();
    
    // Test database connection
    $stmt = $db->query("SELECT 1");
    
    echo json_encode([
        'success' => true,
        'message' => 'Database connection successful',
        'timestamp' => date('Y-m-d H:i:s'),
        'php_version' => phpversion(),
    'mysql_version' => $db->getAttribute('server_info')
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database connection failed: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
