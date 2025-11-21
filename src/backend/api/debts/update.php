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
    echo json_encode(['error' => 'Debt ID is required']);
    exit;
}

try {
    // Verify debt belongs to user
    $verifyStmt = $db->prepare("SELECT id FROM debts WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$data['id'], $user_id]);
    
    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Debt not found']);
        exit;
    }
    
    // Build update query dynamically
    $updateFields = [];
    $params = [];
    
    if (isset($data['name'])) {
        $updateFields[] = "name = ?";
        $params[] = $data['name'];
    }
    
    if (isset($data['creditor'])) {
        $updateFields[] = "creditor = ?";
        $params[] = $data['creditor'];
    }
    
    
    if (isset($data['total_amount'])) {
        $updateFields[] = "total_amount = ?";
        $params[] = $data['total_amount'];
    }
    
    if (isset($data['remaining_amount'])) {
        $updateFields[] = "remaining_amount = ?";
        $params[] = $data['remaining_amount'];
        
        // Auto-mark as paid off if remaining is 0
        if ($data['remaining_amount'] <= 0) {
            $updateFields[] = "status = 'paid_off'";
            $updateFields[] = "paid_off_at = NOW()";
        }
    }
    
    if (isset($data['interest_rate'])) {
        $updateFields[] = "interest_rate = ?";
        $params[] = $data['interest_rate'];
    }
    
    if (isset($data['minimum_payment'])) {
        $updateFields[] = "minimum_payment = ?";
        $params[] = $data['minimum_payment'];
    }
    
    if (isset($data['due_date'])) {
        $updateFields[] = "due_date = ?";
        $params[] = $data['due_date'];
    }
    
    if (isset($data['payment_strategy'])) {
        $updateFields[] = "payment_strategy = ?";
        $params[] = $data['payment_strategy'];
    }
    
    if (isset($data['status'])) {
        $updateFields[] = "status = ?";
        $params[] = $data['status'];
        
        if ($data['status'] === 'paid_off') {
            $updateFields[] = "paid_off_at = NOW()";
        }
    }
    
    if (empty($updateFields)) {
        http_response_code(400);
        echo json_encode(['error' => 'No fields to update']);
        exit;
    }
    
    $params[] = $data['id'];
    $params[] = $user_id;
    
    $sql = "UPDATE debts SET " . implode(', ', $updateFields) . " WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    // Get updated debt
    $getStmt = $db->prepare("SELECT * FROM debts WHERE id = ?");
    $getStmt->execute([$data['id']]);
    $debt = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'debt' => $debt,
        'message' => 'Debt updated successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
