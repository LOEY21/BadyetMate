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
if (!isset($data['name']) || !isset($data['total_amount']) || !isset($data['minimum_payment'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Name, total amount, and minimum payment are required']);
    exit;
}

try {
    $stmt = $db->prepare("
        INSERT INTO debts 
        (user_id, name, creditor, total_amount, remaining_amount, interest_rate, minimum_payment, due_date, payment_strategy, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    ");
    
    $remaining = isset($data['remaining_amount']) ? $data['remaining_amount'] : $data['total_amount'];
    
    $stmt->execute([
        $user_id,
        $data['name'],
        $data['creditor'] ?? null,
        $data['total_amount'],
        $remaining,
        $data['interest_rate'] ?? 0,
        $data['minimum_payment'],
        $data['due_date'] ?? null,
        $data['payment_strategy'] ?? 'snowball'
    ]);
    
    $debt_id = $db->lastInsertId();
    
    // Get the created debt
    $getStmt = $db->prepare("SELECT * FROM debts WHERE id = ?");
    $getStmt->execute([$debt_id]);
    $debt = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'debt' => $debt,
        'message' => 'Debt created successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
