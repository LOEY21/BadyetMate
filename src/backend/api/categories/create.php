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
    $data = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    if (!isset($data['name']) || !isset($data['type'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Name and type are required'
        ]);
        exit;
    }
    
    // Validate type
    if (!in_array($data['type'], ['income', 'expense'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Type must be income or expense'
        ]);
        exit;
    }
    
    $stmt = $db->prepare("
        INSERT INTO categories (user_id, name, type, icon, color, is_default)
        VALUES (?, ?, ?, ?, ?, FALSE)
    ");
    
    $stmt->execute([
        $user['id'],
        $data['name'],
        $data['type'],
        isset($data['icon']) ? $data['icon'] : null,
        isset($data['color']) ? $data['color'] : '#10b981'
    ]);
    
    $category_id = $db->lastInsertId();
    
    // Get the created category
    $getStmt = $db->prepare("SELECT * FROM categories WHERE id = ?");
    $getStmt->execute([$category_id]);
    $category = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'category' => $category,
        'message' => 'Category created successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
