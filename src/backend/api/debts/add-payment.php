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
if (!isset($data['debt_id']) || !isset($data['amount']) || !isset($data['payment_date'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Debt ID, amount, and payment date are required']);
    exit;
}

try {
    // Verify debt belongs to user
    $debtStmt = $db->prepare("SELECT remaining_amount FROM debts WHERE id = ? AND user_id = ?");
    $debtStmt->execute([$data['debt_id'], $user_id]);
    $debt = $debtStmt->fetch();
    
    if (!$debt) {
        http_response_code(404);
        echo json_encode(['error' => 'Debt not found']);
        exit;
    }
    
    // Add payment record
    $stmt = $db->prepare("
        INSERT INTO debt_payments (debt_id, amount, payment_date)
        VALUES (?, ?, ?)
    ");
    
    $stmt->execute([
        $data['debt_id'],
        $data['amount'],
        $data['payment_date']
    ]);
    
    // Update debt remaining amount
    $newRemaining = max(0, $debt['remaining_amount'] - $data['amount']);
    $updateStmt = $db->prepare("UPDATE debts SET remaining_amount = ? WHERE id = ?");
    $updateStmt->execute([$newRemaining, $data['debt_id']]);
    
    // If paid off, mark as such
    if ($newRemaining <= 0) {
        $paidOffStmt = $db->prepare("
            UPDATE debts 
            SET status = 'paid_off', paid_off_at = NOW() 
            WHERE id = ?
        ");
        $paidOffStmt->execute([$data['debt_id']]);
    }
    
    $payment_id = $db->lastInsertId();
    
    // Get the created payment
    $getStmt = $db->prepare("SELECT * FROM debt_payments WHERE id = ?");
    $getStmt->execute([$payment_id]);
    $payment = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'payment' => $payment,
        'new_remaining' => $newRemaining,
        'message' => 'Payment added successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
