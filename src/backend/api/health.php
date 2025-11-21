<?php
require_once '../config/cors.php';
require_once '../config/database.php';

header('Content-Type: application/json; charset=utf-8');

try {
    // Test database connection
    $database = new Database();
    $db = $database->getConnection();
    
    if ($db) {
        http_response_code(200);
        echo json_encode(array(
            "success" => true,
            "message" => "BadyetMate API is running",
            "database" => "Connected",
            "timestamp" => date('Y-m-d H:i:s'),
            "version" => "1.0.0"
        ), JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(500);
        echo json_encode(array(
            "success" => false,
            "message" => "Database connection failed"
        ), JSON_UNESCAPED_UNICODE);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Health check failed",
        "error" => $e->getMessage()
    ), JSON_UNESCAPED_UNICODE);
}
?>