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

// Get debt ID from query parameters
$debt_id = $_GET['id'] ?? null;

if (!$debt_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Debt ID is required']);
    exit;
}

try {
    // Verify debt belongs to user before deleting
    $verifyStmt = $db->prepare("SELECT id FROM debts WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$debt_id, $user_id]);
    
    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Debt not found']);
        exit;
    }
    
    // Delete all transactions related to this debt first (backup for CASCADE)
    $deleteTxnStmt = $db->prepare("DELETE FROM transactions WHERE debt_id = ? AND user_id = ?");
    $deleteTxnStmt->execute([$debt_id, $user_id]);
    
    // Delete associated payments (handled by CASCADE in schema)
    // Delete debt
    $stmt = $db->prepare("DELETE FROM debts WHERE id = ? AND user_id = ?");
    $stmt->execute([$debt_id, $user_id]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Debt and related transactions deleted successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
