<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Verify authentication
$user = verifyAuth();

if (!$user) {
    error_log('Budget creation failed: User not authenticated');
    error_log('Cookies: ' . json_encode($_COOKIE));
    error_log('Session: ' . json_encode($_SESSION));
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized', 'success' => false]);
    exit;
}

error_log('Budget creation attempt by user: ' . $user['id']);

$db = getDBConnection();
$user_id = $user['id'];

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);

// Validate required fields: accept either category_id OR category_name
if ((!isset($data['category_id']) && !isset($data['category_name'])) || !isset($data['amount']) || !isset($data['period'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required fields: category_id or category_name, amount, period are required']);
    exit;
}

try {
    // Calculate start and end dates based on period and interval
    $start_date = $data['start_date'] ?? date('Y-m-d');
    $interval = isset($data['interval_count']) ? max(1, (int)$data['interval_count']) : 1;
    $period = isset($data['period']) ? strtolower($data['period']) : 'monthly';

    if ($period === 'daily') {
        $end_date = date('Y-m-d', strtotime($start_date . ' +' . ($interval - 1) . ' days'));
    } elseif ($period === 'weekly') {
        $end_date = date('Y-m-d', strtotime($start_date . ' +' . ($interval * 7 - 1) . ' days'));
    } elseif ($period === 'monthly') {
        $base = date('Y-m-d', strtotime($start_date . ' +' . $interval . ' months'));
        $end_date = date('Y-m-d', strtotime($base . ' -1 day'));
    } elseif ($period === 'yearly') {
        $base = date('Y-m-d', strtotime($start_date . ' +' . $interval . ' years'));
        $end_date = date('Y-m-d', strtotime($base . ' -1 day'));
    } else {
        // default monthly
        $base = date('Y-m-d', strtotime($start_date . ' +1 month'));
        $end_date = date('Y-m-d', strtotime($base . ' -1 day'));
    }
    
    // If caller provided a budget-local category_name and the budgets table
    // has a `category_name` column, store it directly on the budget. Otherwise
    // fall back to creating a category and using its id.
    $hasCategoryNameColumn = false;
    try {
        $colStmt = $db->prepare("SHOW COLUMNS FROM budgets LIKE 'category_name'");
        $colStmt->execute();
        if ($colStmt->fetch()) {
            $hasCategoryNameColumn = true;
        }
    } catch (Exception $e) {
        // ignore
    }

    if (isset($data['category_name']) && $hasCategoryNameColumn) {
        $stmt = $db->prepare(
            "INSERT INTO budgets (user_id, category_id, category_name, amount, period, start_date, end_date, is_active, status)
             VALUES (?, NULL, ?, ?, ?, ?, ?, 1, 'on_track')"
        );

        $stmt->execute([
            $user_id,
            $data['category_name'],
            $data['amount'],
            $data['period'],
            $start_date,
            $end_date
        ]);
    } else {
        // If category_id is missing but no category_name column exists, try to create a new category
        $categoryIdToUse = $data['category_id'] ?? null;
        if (!$categoryIdToUse && isset($data['category_name'])) {
            // Create a per-user category so it doesn't appear as a global default
            $createCat = $db->prepare("INSERT INTO categories (user_id, name, type, is_default) VALUES (?, ?, 'expense', 0)");
            $createCat->execute([$user_id, $data['category_name']]);
            $categoryIdToUse = $db->lastInsertId();
        }

        $stmt = $db->prepare(
            "INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date, is_active, status)
             VALUES (?, ?, ?, ?, ?, ?, 1, 'on_track')"
        );

        $stmt->execute([
            $user_id,
            $categoryIdToUse,
            $data['amount'],
            $data['period'],
            $start_date,
            $end_date
        ]);
    }
    
    $budget_id = $db->lastInsertId();
    
    // Get the created budget
    $getStmt = $db->prepare("
        SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
        FROM budgets b
        LEFT JOIN categories c ON b.category_id = c.id
        WHERE b.id = ?
    ");
    $getStmt->execute([$budget_id]);
    $budget = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'budget' => $budget,
        'message' => 'Budget created successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
