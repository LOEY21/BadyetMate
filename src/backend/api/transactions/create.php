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
    $raw = file_get_contents('php://input');
    // Strip UTF-8 BOM if present (some clients or files may include it)
    if (substr($raw, 0, 3) === "\xEF\xBB\xBF") {
        $raw = substr($raw, 3);
    }
    $raw = trim($raw);
    error_log('transactions/create.php raw input: ' . $raw);
    // Log some headers for debugging
    $hdrs = [];
    foreach (getallheaders() as $k => $v) {
        $hdrs[$k] = $v;
    }
    error_log('transactions/create.php headers: ' . json_encode($hdrs));
    $data = json_decode($raw, true);
    if ($data === null && json_last_error() !== JSON_ERROR_NONE) {
        error_log('transactions/create.php json decode error: ' . json_last_error_msg());
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid JSON: ' . json_last_error_msg()
        ]);
        exit;
    }

    // Validate required fields
    if (!isset($data['amount']) || !isset($data['type']) || !isset($data['description'])) {
        http_response_code(400);
        error_log('transactions/create.php validation failed, decoded body: ' . json_encode($data));
        echo json_encode([
            'success' => false,
            'error' => 'Amount, type, and description are required'
        ]);
        exit;
    }

    // Validate type
    if (!in_array($data['type'], ['income', 'expense'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Type must be income or expense'
        ]);
        exit;
    }

    // Validate amount
    if (!is_numeric($data['amount']) || $data['amount'] <= 0) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Amount must be a positive number'
        ]);
        exit;
    }

    // Normalize is_recurring to integer 0 or 1 to avoid MySQL strict-mode errors
    $is_recurring_val = 0;
    if (isset($data['is_recurring'])) {
        if (is_bool($data['is_recurring'])) {
            $is_recurring_val = $data['is_recurring'] ? 1 : 0;
        } elseif (is_numeric($data['is_recurring'])) {
            $is_recurring_val = (int)$data['is_recurring'];
        } else {
            $s = strtolower(trim((string)$data['is_recurring']));
            $is_recurring_val = in_array($s, ['1', 'true', 'on', 'yes'], true) ? 1 : 0;
        }
    }

    // Normalize incoming date to MySQL DATETIME format (Y-m-d H:i:s).
    // Accept ISO strings from the client and gracefully fall back to current time.
    $dateVal = date('Y-m-d H:i:s');
    if (isset($data['date']) && !empty($data['date'])) {
        try {
            // Allow timestamps, ISO strings, or plain dates
            $dt = new DateTime($data['date']);
            $dateVal = $dt->format('Y-m-d H:i:s');
        } catch (Exception $e) {
            // If parsing fails, try to extract just the date portion (YYYY-MM-DD)
            $matches = [];
            if (preg_match('/(\d{4}-\d{2}-\d{2})/', $data['date'], $matches)) {
                $dateVal = $matches[1] . ' 00:00:00';
            } else {
                // fallback to now
                $dateVal = date('Y-m-d H:i:s');
            }
        }
    }

    // Detect optional budget_id, goal_id, debt_id columns
    $hasBudgetId = false;
    $hasGoalId = false;
    $hasDebtId = false;
    
    try {
        $colStmt = $db->prepare("SHOW COLUMNS FROM transactions LIKE 'budget_id'");
        $colStmt->execute();
        if ($colStmt->fetch()) {
            $hasBudgetId = true;
        }
    } catch (Exception $e) {
        // ignore
    }
    
    try {
        $colStmt = $db->prepare("SHOW COLUMNS FROM transactions LIKE 'goal_id'");
        $colStmt->execute();
        if ($colStmt->fetch()) {
            $hasGoalId = true;
        }
    } catch (Exception $e) {
        // ignore
    }
    
    try {
        $colStmt = $db->prepare("SHOW COLUMNS FROM transactions LIKE 'debt_id'");
        $colStmt->execute();
        if ($colStmt->fetch()) {
            $hasDebtId = true;
        }
    } catch (Exception $e) {
        // ignore
    }

    // Budget validation - prevent transactions that would exceed budget
    if ($hasBudgetId && isset($data['budget_id']) && $data['budget_id'] && $data['type'] === 'expense') {
        try {
            // Get budget details
            $budgetStmt = $db->prepare("
                SELECT b.id, b.amount, b.spent_amount, b.status 
                FROM budgets b 
                WHERE b.id = ? AND b.user_id = ? AND b.is_active = 1
            ");
            $budgetStmt->execute([$data['budget_id'], $user['id']]);
            $budget = $budgetStmt->fetch();
            
            if ($budget) {
                $currentSpent = $budget['spent_amount'] ?? 0;
                $budgetAmount = $budget['amount'] ?? 0;
                $newSpent = $currentSpent + $data['amount'];
                $percentage = ($budgetAmount > 0) ? ($newSpent / $budgetAmount) * 100 : 0;
                
                // Block transaction if budget is already exceeded or would be exceeded
                if ($budget['status'] === 'exceeded' || $percentage > 100) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'error' => 'Transaction would exceed budget limit. Current usage: ' . round(($currentSpent / $budgetAmount) * 100, 1) . '%'
                    ]);
                    exit;
                }
            }
        } catch (Exception $e) {
            // Log error but don't block transaction if budget check fails
            error_log('Budget validation error: ' . $e->getMessage());
        }
    }

    // Build the INSERT statement based on available columns
    if ($hasBudgetId && $hasGoalId && $hasDebtId) {
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category_id, budget_id, goal_id, debt_id, amount, type, description, date, status, is_recurring, recurrence_period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $user['id'],
            isset($data['category_id']) ? $data['category_id'] : null,
            isset($data['budget_id']) ? $data['budget_id'] : null,
            isset($data['goal_id']) ? $data['goal_id'] : null,
            isset($data['debt_id']) ? $data['debt_id'] : null,
            $data['amount'],
            $data['type'],
            $data['description'],
            $dateVal,
            isset($data['status']) ? $data['status'] : 'completed',
            $is_recurring_val,
            isset($data['recurrence_period']) ? $data['recurrence_period'] : null
        ]);
    } elseif ($hasBudgetId && $hasGoalId) {
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category_id, budget_id, goal_id, amount, type, description, date, status, is_recurring, recurrence_period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $user['id'],
            isset($data['category_id']) ? $data['category_id'] : null,
            isset($data['budget_id']) ? $data['budget_id'] : null,
            isset($data['goal_id']) ? $data['goal_id'] : null,
            $data['amount'],
            $data['type'],
            $data['description'],
            $dateVal,
            isset($data['status']) ? $data['status'] : 'completed',
            $is_recurring_val,
            isset($data['recurrence_period']) ? $data['recurrence_period'] : null
        ]);
    } elseif ($hasBudgetId) {
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category_id, budget_id, amount, type, description, date, status, is_recurring, recurrence_period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $user['id'],
            isset($data['category_id']) ? $data['category_id'] : null,
            isset($data['budget_id']) ? $data['budget_id'] : null,
            $data['amount'],
            $data['type'],
            $data['description'],
            $dateVal,
            isset($data['status']) ? $data['status'] : 'completed',
            $is_recurring_val,
            isset($data['recurrence_period']) ? $data['recurrence_period'] : null
        ]);
    } else {
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category_id, amount, type, description, date, status, is_recurring, recurrence_period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $user['id'],
            isset($data['category_id']) ? $data['category_id'] : null,
            $data['amount'],
            $data['type'],
            $data['description'],
            $dateVal,
            isset($data['status']) ? $data['status'] : 'completed',
            $is_recurring_val,
            isset($data['recurrence_period']) ? $data['recurrence_period'] : null
        ]);
    }

    $transaction_id = $db->lastInsertId();

    // Get the created transaction with category info
    $getStmt = $db->prepare("SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?");
    $getStmt->execute([$transaction_id]);
    $transaction = $getStmt->fetch();

    echo json_encode([
        'success' => true,
        'transaction' => $transaction,
        'message' => 'Transaction created successfully'
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
