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

// Get budget ID from query parameters
$budget_id = $_GET['id'] ?? null;

if (!$budget_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Budget ID is required']);
    exit;
}

try {
    // Verify budget belongs to user before deleting
    $verifyStmt = $db->prepare("SELECT id FROM budgets WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$budget_id, $user_id]);
    
    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Budget not found']);
        exit;
    }
    
    // Delete all transactions related to this budget first (backup for CASCADE)
    $deleteTxnStmt = $db->prepare("DELETE FROM transactions WHERE budget_id = ? AND user_id = ?");
    $deleteTxnStmt->execute([$budget_id, $user_id]);
    
    // Delete budget
    $stmt = $db->prepare("DELETE FROM budgets WHERE id = ? AND user_id = ?");
    $stmt->execute([$budget_id, $user_id]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Budget and related transactions deleted successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
