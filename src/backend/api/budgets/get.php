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

try {
    // Detect if transactions has budget_id column
    $hasBudgetId = false;
    try {
        $colStmt = $db->prepare("SHOW COLUMNS FROM transactions LIKE 'budget_id'");
        $colStmt->execute();
        if ($colStmt->fetch()) {
            $hasBudgetId = true;
        }
    } catch (Exception $e) {
        // ignore
    }

    // Get all budgets for the user with category information
    $sumExpr = $hasBudgetId
        ? "COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = b.user_id AND t.budget_id = b.id AND t.type = 'expense' AND t.status = 'completed'), 0)"
        : "COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = b.user_id AND t.category_id = b.category_id AND t.type = 'expense' AND t.date BETWEEN b.start_date AND b.end_date AND t.created_at >= b.created_at AND t.status = 'completed'), 0)";

    $sql = "
        SELECT 
            b.*,
            COALESCE(b.category_name, c.name) as category_name,
            c.icon as category_icon,
            c.color as category_color,
            c.type as category_type,
            $sumExpr as spent_amount
        FROM budgets b
        LEFT JOIN categories c ON b.category_id = c.id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC
    ";
    
    $stmt = $db->prepare($sql);
    $stmt->execute([$user_id]);
    $budgets = $stmt->fetchAll();
    
    // Calculate status for each budget
    foreach ($budgets as &$budget) {
        $budget['spent'] = floatval($budget['spent_amount']);
        $budget['amount'] = floatval($budget['amount']);
        $percentage = ($budget['amount'] > 0) ? ($budget['spent'] / $budget['amount']) * 100 : 0;
        
        if ($percentage >= 100) {
            $budget['status'] = 'exceeded';
        } elseif ($percentage >= 85) {
            $budget['status'] = 'warning';
        } else {
            $budget['status'] = 'on_track';
        }
        
        $budget['percentage'] = round($percentage, 2);
        $budget['remaining'] = max(0, $budget['amount'] - $budget['spent']);
        
        // Update status in database
        $updateStmt = $db->prepare("UPDATE budgets SET status = ?, spent = ? WHERE id = ?");
        $updateStmt->execute([$budget['status'], $budget['spent'], $budget['id']]);
    }
    
    echo json_encode([
        'success' => true,
        'budgets' => $budgets
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database error: ' . $e->getMessage()]);
}
