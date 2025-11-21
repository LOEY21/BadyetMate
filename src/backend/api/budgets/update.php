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
    echo json_encode(['error' => 'Budget ID is required']);
    exit;
}

try {
    // Verify budget belongs to user
    $verifyStmt = $db->prepare("SELECT id FROM budgets WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$data['id'], $user_id]);
    
    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Budget not found']);
        exit;
    }
    
    // Build update query dynamically
    $updateFields = [];
    $params = [];
    
    if (isset($data['amount'])) {
        $updateFields[] = "amount = ?";
        $params[] = $data['amount'];
    }
    
    if (isset($data['category_id'])) {
        $updateFields[] = "category_id = ?";
        $params[] = $data['category_id'];
    }
    if (isset($data['category_name'])) {
        $updateFields[] = "category_name = ?";
        $params[] = $data['category_name'];
        // also clear category_id when storing a local name
        $updateFields[] = "category_id = NULL";
    }
    
    if (isset($data['period'])) {
        $updateFields[] = "period = ?";
        $params[] = $data['period'];
    }
    if (isset($data['start_date'])) {
        $updateFields[] = "start_date = ?";
        $params[] = $data['start_date'];
    }
    if (isset($data['end_date'])) {
        $updateFields[] = "end_date = ?";
        $params[] = $data['end_date'];
    }
    
    if (isset($data['is_active'])) {
        $updateFields[] = "is_active = ?";
        $params[] = $data['is_active'];
    }
    
    if (empty($updateFields)) {
        http_response_code(400);
        echo json_encode(['error' => 'No fields to update']);
        exit;
    }
    
    $params[] = $data['id'];
    $params[] = $user_id;
    
    $sql = "UPDATE budgets SET " . implode(', ', $updateFields) . " WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    // Get updated budget
    $getStmt = $db->prepare("
        SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
        FROM budgets b
        LEFT JOIN categories c ON b.category_id = c.id
        WHERE b.id = ?
    ");
    $getStmt->execute([$data['id']]);
    $budget = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'budget' => $budget,
        'message' => 'Budget updated successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database error: ' . $e->getMessage()]);
}
