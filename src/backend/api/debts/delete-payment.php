<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

$user = verifyAuth();
if (!$user) {
  http_response_code(401);
  echo json_encode(['success' => false, 'error' => 'Unauthorized']);
  exit;
}

try {
  $db = getDBConnection();
  $raw = file_get_contents('php://input');
  $json = json_decode($raw, true);
  $id = null;
  if (is_array($json) && isset($json['id'])) {
    $id = $json['id'];
  } elseif (isset($_POST['id'])) {
    $id = $_POST['id'];
  } elseif (isset($_GET['id'])) {
    $id = $_GET['id'];
  }

  if ($id === null || $id === '' || !is_numeric($id)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Payment ID is required']);
    exit;
  }

  $paymentStmt = $db->prepare("SELECT dp.*, d.user_id, d.remaining_amount, d.status, d.total_amount FROM debt_payments dp JOIN debts d ON dp.debt_id = d.id WHERE dp.id = ?");
  $paymentStmt->execute([intval($id)]);
  $payment = $paymentStmt->fetch();

  if (!$payment) {
    http_response_code(404);
    echo json_encode(['success' => false, 'error' => 'Payment not found']);
    exit;
  }

  if ($payment['user_id'] != $user['id']) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Forbidden']);
    exit;
  }

  $amount = floatval($payment['amount']);
  $debtId = intval($payment['debt_id']);

  $delStmt = $db->prepare("DELETE FROM debt_payments WHERE id = ?");
  $delStmt->execute([intval($id)]);

  $newRemaining = floatval($payment['remaining_amount']) + $amount;
  $updateStmt = $db->prepare("UPDATE debts SET remaining_amount = ?, status = CASE WHEN ? > 0 THEN 'active' ELSE status END, paid_off_at = CASE WHEN ? > 0 THEN NULL ELSE paid_off_at END WHERE id = ?");
  $updateStmt->execute([$newRemaining, $newRemaining, $newRemaining, $debtId]);

  echo json_encode(['success' => true, 'new_remaining' => $newRemaining]);
} catch (Exception $e) {
  http_response_code(500);
  echo json_encode(['success' => false, 'error' => 'Database error: ' . $e->getMessage()]);
}
?>