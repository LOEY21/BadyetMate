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
    // Get all savings goals for the user
    $stmt = $db->prepare("
        SELECT *
        FROM savings_goals
        WHERE user_id = ?
        ORDER BY 
            CASE status
                WHEN 'in_progress' THEN 1
                WHEN 'paused' THEN 2
                WHEN 'completed' THEN 3
            END,
            CASE priority
                WHEN 'high' THEN 1
                WHEN 'medium' THEN 2
                WHEN 'low' THEN 3
            END,
            created_at DESC
    ");
    
    $stmt->execute([$user_id]);
    $goals = $stmt->fetchAll();
    
    // Calculate progress for each goal
    foreach ($goals as &$goal) {
        $goal['target_amount'] = floatval($goal['target_amount']);
        $goal['current_amount'] = floatval($goal['current_amount']);
        
        $percentage = ($goal['target_amount'] > 0) 
            ? ($goal['current_amount'] / $goal['target_amount']) * 100 
            : 0;
        
        $goal['percentage'] = round($percentage, 2);
        $goal['remaining'] = max(0, $goal['target_amount'] - $goal['current_amount']);
        
        // Auto-complete if target is reached
        if ($percentage >= 100 && $goal['status'] !== 'completed') {
            $updateStmt = $db->prepare("
                UPDATE savings_goals 
                SET status = 'completed', completed_at = NOW() 
                WHERE id = ?
            ");
            $updateStmt->execute([$goal['id']]);
            $goal['status'] = 'completed';
            $goal['completed_at'] = date('Y-m-d H:i:s');
        }
        
        // Calculate days remaining if target date is set
        if ($goal['target_date']) {
            $today = new DateTime();
            $targetDate = new DateTime($goal['target_date']);
            $interval = $today->diff($targetDate);
            $goal['days_remaining'] = $interval->invert ? -$interval->days : $interval->days;
        } else {
            $goal['days_remaining'] = null;
        }
    }
    
    echo json_encode([
        'success' => true,
        'goals' => $goals
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
