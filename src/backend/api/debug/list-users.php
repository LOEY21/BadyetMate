<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
header('Content-Type: application/json');
try {
    $db = getDBConnection();
    $res = $db->query('SELECT id, email, name FROM users LIMIT 50');
    $rows = [];
    if ($res) {
        while ($r = $res->fetch_assoc()) {
            $rows[] = $r;
        }
    }
    echo json_encode(['success' => true, 'users' => $rows]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>