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
    
    if (!$data) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid request data'
        ]);
        exit;
    }
    
    // Build update query dynamically
    $updateFields = [];
    $params = [];
    
    if (isset($data['name']) && !empty($data['name'])) {
        $updateFields[] = "name = ?";
        $params[] = $data['name'];
        $_SESSION['user_name'] = $data['name'];
    }
    
    if (isset($data['email']) && !empty($data['email'])) {
        // Check if email is already taken by another user
        $checkStmt = $db->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
        $checkStmt->execute([$data['email'], $user['id']]);
        
        if ($checkStmt->fetch()) {
            http_response_code(409);
            echo json_encode([
                'success' => false,
                'error' => 'Email already in use'
            ]);
            exit;
        }
        
        $updateFields[] = "email = ?";
        $params[] = $data['email'];
        $_SESSION['user_email'] = $data['email'];
    }
    
    if (empty($updateFields)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'No fields to update'
        ]);
        exit;
    }
    
    $params[] = $user['id'];
    
    $sql = "UPDATE users SET " . implode(', ', $updateFields) . ", updated_at = NOW() WHERE id = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    // Get updated user data
    $getStmt = $db->prepare("SELECT id, email, name, created_at FROM users WHERE id = ?");
    $getStmt->execute([$user['id']]);
    $userData = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'user' => $userData,
        'message' => 'Profile updated successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
