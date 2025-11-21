<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Verify authentication
$user = verifyAuth();

// Debug auth status
error_log("Auth status: " . json_encode(['user' => $user, 'session' => $_SESSION, 'cookie' => $_COOKIE]));

if (!$user) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$db = getDBConnection();
$user_id = $user['id'];

// Debug user_id
error_log("Fetching debts for user_id: " . $user_id);

try {
    // Get all debts for the user with payment information
    $stmt = $db->prepare("
        SELECT 
            d.*,
            COALESCE(
                (SELECT SUM(dp.amount) 
                 FROM debt_payments dp 
                 WHERE dp.debt_id = d.id),
                0
            ) as total_paid
        FROM debts d
        WHERE d.user_id = ?
        ORDER BY 
            CASE status
                WHEN 'active' THEN 1
                WHEN 'consolidated' THEN 2
                WHEN 'paid_off' THEN 3
            END,
            CASE payment_strategy
                WHEN 'avalanche' THEN interest_rate
                WHEN 'snowball' THEN remaining_amount
                ELSE created_at
            END ASC,
            CASE payment_strategy
                WHEN 'avalanche' THEN 1
                WHEN 'snowball' THEN 0
                ELSE 0
            END DESC
    ");
    
        $stmt->execute([$user_id]);
    $debts = $stmt->fetchAll();
    
    // Debug fetched debts
    error_log("Fetched debts: " . json_encode($debts));
    
    // Calculate details for each debt
    foreach ($debts as &$debt) {
        $debt['total_amount'] = floatval($debt['total_amount']);
        $debt['remaining_amount'] = floatval($debt['remaining_amount']);
        $debt['interest_rate'] = floatval($debt['interest_rate']);
        $debt['minimum_payment'] = floatval($debt['minimum_payment']);
        $debt['total_paid'] = floatval($debt['total_paid']);
        
        // Calculate progress percentage
        $paid = $debt['total_amount'] - $debt['remaining_amount'];
        $percentage = ($debt['total_amount'] > 0) 
            ? ($paid / $debt['total_amount']) * 100 
            : 0;
        
        $debt['percentage'] = round($percentage, 2);
        
        // Auto-mark as paid off if remaining is 0
        if ($debt['remaining_amount'] <= 0 && $debt['status'] !== 'paid_off') {
            $updateStmt = $db->prepare("
                UPDATE debts 
                SET status = 'paid_off', paid_off_at = NOW() 
                WHERE id = ?
            ");
            $updateStmt->execute([$debt['id']]);
            $debt['status'] = 'paid_off';
            $debt['paid_off_at'] = date('Y-m-d H:i:s');
        }
        
        // Calculate months to payoff at minimum payment
        if ($debt['minimum_payment'] > 0 && $debt['remaining_amount'] > 0) {
            // Simple calculation (doesn't account for interest compounding)
            $months = ceil($debt['remaining_amount'] / $debt['minimum_payment']);
            $debt['months_to_payoff'] = $months;
        } else {
            $debt['months_to_payoff'] = null;
        }
        
        // Get recent payments
        $paymentStmt = $db->prepare("
            SELECT * FROM debt_payments 
            WHERE debt_id = ? 
            ORDER BY payment_date DESC 
            LIMIT 5
        ");
        $paymentStmt->execute([$debt['id']]);
    $debt['recent_payments'] = $paymentStmt->fetchAll();
    }
    
    echo json_encode([
        'success' => true,
        'debts' => $debts
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
