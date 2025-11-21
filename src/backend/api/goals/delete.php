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

// Get goal ID from query parameters
$goal_id = $_GET['id'] ?? null;

if (!$goal_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Goal ID is required']);
    exit;
}

try {
    // Verify goal belongs to user before deleting
    $verifyStmt = $db->prepare("SELECT id FROM savings_goals WHERE id = ? AND user_id = ?");
    $verifyStmt->execute([$goal_id, $user_id]);

    if (!$verifyStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Goal not found']);
        exit;
    }

    // Perform delete inside a DB transaction so both operations succeed or fail together
    $db->query('START TRANSACTION');

    // Delete all transactions related to this goal (returns count)
    $deleteTxnStmt = $db->prepare("DELETE FROM transactions WHERE goal_id = ? AND user_id = ?");
    $deleteTxnStmt->execute([$goal_id, $user_id]);
    $deletedTxns = $deleteTxnStmt->rowCount();

    // Delete goal
    $stmt = $db->prepare("DELETE FROM savings_goals WHERE id = ? AND user_id = ?");
    $stmt->execute([$goal_id, $user_id]);

    $db->query('COMMIT');

    echo json_encode([
        'success' => true,
        'message' => 'Goal and related transactions deleted successfully',
        'deleted_transactions_count' => $deletedTxns
    ]);
    
} catch (Exception $e) {
    // Attempt to roll back the DB transaction if something went wrong
    try { $db->query('ROLLBACK'); } catch (Exception $inner) {}
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
