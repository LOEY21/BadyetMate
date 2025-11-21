<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Verify authentication
$user = verifyAuth();

if (!$user) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$db = getDBConnection();
$user_id = $user['id'];

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);

// Validate required fields
if (!isset($data['id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Goal ID is required']);
    exit;
}

try {
    // Verify goal belongs to user
    $verifyStmt = $db->prepare("SELECT id, current_amount, target_amount FROM savings_goals WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$data['id'], $user_id]);
    $existingGoal = $verifyStmt->fetch();
    
    if (!$existingGoal) {
        http_response_code(404);
        echo json_encode(['error' => 'Goal not found']);
        exit;
    }
    
    // Build update query dynamically
    $updateFields = [];
    $params = [];
    
    if (isset($data['name'])) {
        $updateFields[] = "name = ?";
        $params[] = $data['name'];
    }
    
    if (isset($data['target_amount'])) {
        $updateFields[] = "target_amount = ?";
        $params[] = $data['target_amount'];
    }
    
    if (isset($data['current_amount'])) {
        $updateFields[] = "current_amount = ?";
        $params[] = $data['current_amount'];
        
        // Check if goal is completed
        $target = isset($data['target_amount']) ? $data['target_amount'] : $existingGoal['target_amount'];
        if ($data['current_amount'] >= $target) {
            $updateFields[] = "status = 'completed'";
            $updateFields[] = "completed_at = NOW()";
        }
    }
    
    if (isset($data['target_date'])) {
        $updateFields[] = "target_date = ?";
        $params[] = $data['target_date'];
    }
    
    if (isset($data['description'])) {
        $updateFields[] = "description = ?";
        $params[] = $data['description'];
    }
    
    if (isset($data['icon'])) {
        $updateFields[] = "icon = ?";
        $params[] = $data['icon'];
    }
    
    if (isset($data['color'])) {
        $updateFields[] = "color = ?";
        $params[] = $data['color'];
    }
    
    if (isset($data['priority'])) {
        $updateFields[] = "priority = ?";
        $params[] = $data['priority'];
    }
    
    if (isset($data['status'])) {
        $updateFields[] = "status = ?";
        $params[] = $data['status'];
        
        if ($data['status'] === 'completed') {
            $updateFields[] = "completed_at = NOW()";
        }
    }
    
    if (empty($updateFields)) {
        http_response_code(400);
        echo json_encode(['error' => 'No fields to update']);
        exit;
    }
    
    $params[] = $data['id'];
    $params[] = $user_id;
    
    $sql = "UPDATE savings_goals SET " . implode(', ', $updateFields) . " WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    // Get updated goal
    $getStmt = $db->prepare("SELECT * FROM savings_goals WHERE id = ?");
    $getStmt->execute([$data['id']]);
    $goal = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'goal' => $goal,
        'message' => 'Goal updated successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
