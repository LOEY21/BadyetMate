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
    
    // Get query parameters
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 100;
    $offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
    $start_date = isset($_GET['start_date']) ? $_GET['start_date'] : null;
    $end_date = isset($_GET['end_date']) ? $_GET['end_date'] : null;
    
    $sql = "
        SELECT 
            t.*,
            c.name as category_name,
            c.icon as category_icon,
            c.color as category_color,
            c.type as category_type
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.user_id = ?
    ";
    
    $params = [$user['id']];
    
    if ($start_date) {
        $sql .= " AND t.date >= ?";
        $params[] = $start_date;
    }
    
    if ($end_date) {
        $sql .= " AND t.date <= ?";
        $params[] = $end_date;
    }
    
    $sql .= " ORDER BY t.date DESC, t.created_at DESC LIMIT ? OFFSET ?";
    $params[] = $limit;
    $params[] = $offset;
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $transactions = $stmt->fetchAll();
    
    // Convert numeric strings to proper types
    foreach ($transactions as &$transaction) {
        $transaction['amount'] = floatval($transaction['amount']);
        $transaction['is_recurring'] = (bool)$transaction['is_recurring'];
    }
    
    echo json_encode([
        'success' => true,
        'transactions' => $transactions
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
