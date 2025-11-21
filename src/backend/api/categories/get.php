<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Verify authentication
$user = verifyAuth();

if (!$user) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'error' => 'Unauthorized'
    ]);
    exit;
}

try {
    $db = getDBConnection();
    
    // Get all categories (default + user created)
    $stmt = $db->prepare("
        SELECT * FROM categories 
        WHERE is_default = 1 OR user_id = ? 
        ORDER BY type, name
    ");
    
    $stmt->execute([$user['id']]);
    $categories = $stmt->fetchAll();
    
    // Convert boolean
    foreach ($categories as &$category) {
        $category['is_default'] = (bool)$category['is_default'];
    }
    
    echo json_encode([
        'success' => true,
        'categories' => $categories
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
