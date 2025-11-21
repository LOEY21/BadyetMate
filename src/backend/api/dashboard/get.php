<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

try {
    // Check authentication
    $user_id = verifyToken();
    if (!$user_id) {
        http_response_code(401);
        echo json_encode(array("error" => "Unauthorized"));
        exit();
    }

    // Get database connection
    $database = new Database();
    $db = $database->getConnection();

    // Calculate date ranges
    $current_month_start = date('Y-m-01');
    $current_month_end = date('Y-m-t');
    $last_month_start = date('Y-m-01', strtotime('-1 month'));
    $last_month_end = date('Y-m-t', strtotime('-1 month'));

    // Get current month income
    $query = "SELECT COALESCE(SUM(amount), 0) as total_income 
              FROM transactions 
              WHERE user_id = ? AND type = 'income' 
                AND date BETWEEN ? AND ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id, $current_month_start, $current_month_end]);
    $current_income = $stmt->fetch()['total_income'];

    // Get current month expenses
    $query = "SELECT COALESCE(SUM(amount), 0) as total_expenses 
              FROM transactions 
              WHERE user_id = ? AND type = 'expense' 
                AND date BETWEEN ? AND ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id, $current_month_start, $current_month_end]);
    $current_expenses = $stmt->fetch()['total_expenses'];

    // Get last month expenses for comparison
    $query = "SELECT COALESCE(SUM(amount), 0) as total_expenses 
              FROM transactions 
              WHERE user_id = ? AND type = 'expense' 
                AND date BETWEEN ? AND ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id, $last_month_start, $last_month_end]);
    $last_month_expenses = $stmt->fetch()['total_expenses'];

    // Calculate balance
    $balance = $current_income - $current_expenses;

    // Get recent transactions
    $query = "SELECT t.*, c.name as category_name, c.icon, c.color 
              FROM transactions t
              LEFT JOIN categories c ON t.category_id = c.id
              WHERE t.user_id = ?
              ORDER BY t.date DESC, t.created_at DESC
              LIMIT 10";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id]);
    $recent_transactions = $stmt->fetchAll();

    // Get spending by category for current month
    $query = "SELECT 
                c.name as category_name,
                c.color,
                SUM(t.amount) as total_amount
              FROM transactions t
              LEFT JOIN categories c ON t.category_id = c.id
              WHERE t.user_id = ? AND t.type = 'expense' 
                AND t.date BETWEEN ? AND ?
              GROUP BY t.category_id, c.name, c.color
              ORDER BY total_amount DESC
              LIMIT 5";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id, $current_month_start, $current_month_end]);
    $spending_by_category = $stmt->fetchAll();

    // Calculate expense change percentage
    $expense_change = 0;
    if ($last_month_expenses > 0) {
        $expense_change = (($current_expenses - $last_month_expenses) / $last_month_expenses) * 100;
    }

    // Get total savings goals
    $query = "SELECT 
                COUNT(*) as total_goals,
                COALESCE(SUM(target_amount), 0) as total_target,
                COALESCE(SUM(current_amount), 0) as total_saved
              FROM savings_goals 
              WHERE user_id = ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id]);
    $savings_data = $stmt->fetch();

    // Get total debts
    $query = "SELECT 
                COUNT(*) as total_debts,
                COALESCE(SUM(remaining_amount), 0) as total_debt
              FROM debts 
              WHERE user_id = ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$user_id]);
    $debt_data = $stmt->fetch();

    // Return dashboard data
    http_response_code(200);
    echo json_encode(array(
        "success" => true,
        "data" => array(
            "balance" => (float)$balance,
            "income" => (float)$current_income,
            "expenses" => (float)$current_expenses,
            "expense_change" => round($expense_change, 1),
            "recent_transactions" => $recent_transactions,
            "spending_by_category" => $spending_by_category,
            "savings" => array(
                "total_goals" => (int)$savings_data['total_goals'],
                "total_target" => (float)$savings_data['total_target'],
                "total_saved" => (float)$savings_data['total_saved']
            ),
            "debts" => array(
                "total_debts" => (int)$debt_data['total_debts'],
                "total_amount" => (float)$debt_data['total_debt']
            ),
            "period" => array(
                "start" => $current_month_start,
                "end" => $current_month_end,
                "label" => date('F Y')
            )
        )
    ));

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array("error" => "Server error: " . $e->getMessage()));
}
?>