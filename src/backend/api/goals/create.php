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
if (!isset($data['name']) || !isset($data['target_amount'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Name and target amount are required']);
    exit;
}

try {
    $stmt = $db->prepare("
        INSERT INTO savings_goals 
        (user_id, name, target_amount, current_amount, target_date, description, icon, color, priority, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress')
    ");
    
    $stmt->execute([
        $user_id,
        $data['name'],
        $data['target_amount'],
        $data['current_amount'] ?? 0,
        $data['target_date'] ?? null,
        $data['description'] ?? null,
        $data['icon'] ?? 'Target',
        $data['color'] ?? '#10b981',
        $data['priority'] ?? 'medium'
    ]);
    
    $goal_id = $db->lastInsertId();
    
    // Get the created goal
    $getStmt = $db->prepare("SELECT * FROM savings_goals WHERE id = ?");
    $getStmt->execute([$goal_id]);
    $goal = $getStmt->fetch();
    
    echo json_encode([
        'success' => true,
        'goal' => $goal,
        'message' => 'Savings goal created successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
