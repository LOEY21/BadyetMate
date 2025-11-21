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
    
    if (!isset($data['id'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Transaction ID is required'
        ]);
        exit;
    }
    
    // Verify transaction belongs to user
    $verifyStmt = $db->prepare("SELECT id FROM transactions WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$data['id'], $user['id']]);
    
    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Transaction not found'
        ]);
        exit;
    }
    
    // Build update query
    $updateFields = [];
    $params = [];
    
    if (isset($data['category_id'])) {
        $updateFields[] = "category_id = ?";
        $params[] = $data['category_id'];
    }
    
    if (isset($data['amount'])) {
        if (!is_numeric($data['amount']) || $data['amount'] <= 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'error' => 'Amount must be a positive number'
            ]);
            exit;
        }
        $updateFields[] = "amount = ?";
        $params[] = $data['amount'];
    }
    
    if (isset($data['type'])) {
        if (!in_array($data['type'], ['income', 'expense'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'error' => 'Type must be income or expense'
            ]);
            exit;
        }
        $updateFields[] = "type = ?";
        $params[] = $data['type'];
    }
    
    if (isset($data['description'])) {
        $updateFields[] = "description = ?";
        $params[] = $data['description'];
    }
    
    if (isset($data['date'])) {
        $updateFields[] = "date = ?";
        $params[] = $data['date'];
    }
    
    if (isset($data['status'])) {
        $updateFields[] = "status = ?";
        $params[] = $data['status'];
    }
    
    if (isset($data['is_recurring'])) {
        // Normalize is_recurring to integer 0 or 1
        $is_recurring_val = 0;
        if (is_bool($data['is_recurring'])) {
            $is_recurring_val = $data['is_recurring'] ? 1 : 0;
        } elseif (is_numeric($data['is_recurring'])) {
            $is_recurring_val = (int)$data['is_recurring'];
        } else {
            $s = strtolower(trim((string)$data['is_recurring']));
            $is_recurring_val = in_array($s, ['1', 'true', 'on', 'yes'], true) ? 1 : 0;
        }

        $updateFields[] = "is_recurring = ?";
        $params[] = $is_recurring_val;
    }
    
    if (isset($data['recurrence_period'])) {
        $updateFields[] = "recurrence_period = ?";
        $params[] = $data['recurrence_period'];
    }
    
    if (empty($updateFields)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'No fields to update'
        ]);
        exit;
    }
    
    $updateFields[] = "updated_at = NOW()";
    $params[] = $data['id'];
    $params[] = $user['id'];
    
    $sql = "UPDATE transactions SET " . implode(', ', $updateFields) . " WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    // Get updated transaction
    $getStmt = $db->prepare("
        SELECT 
            t.*,
            c.name as category_name,
            c.icon as category_icon,
            c.color as category_color
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.id = ?
    ");
    $getStmt->execute([$data['id']]);
    $transaction = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'transaction' => $transaction,
        'message' => 'Transaction updated successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
