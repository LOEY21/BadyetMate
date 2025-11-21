<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../utils/auth.php';

// --- START CORS CONFIGURATION ---

// Allow requests from any origin
if (isset($_SERVER['HTTP_ORIGIN'])) {
    header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Max-Age: 86400');    // cache for 1 day
}

// Access-Control headers are received during OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD'])) {
        // Allow POST, GET, PUT, DELETE and OPTIONS methods
        header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS");
    }
    
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS'])) {
        // Allow the headers that the app sends
        header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");
    }
    // Stop the script here and send a 200 OK response
    exit(0);
}
// --- END CORS CONFIGURATION ---

// Set the content type for all actual API responses
header("Content-Type: application/json; charset=UTF-8");


// ... THE REST OF YOUR LOGIN.PHP CODE STARTS HERE ...

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    $data = $_GET ?? [];
} else {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data) || empty($data)) {
        if (!empty($_POST)) {
            $data = $_POST;
        } else {
            $tmp = [];
            parse_str($raw ?? '', $tmp);
            $data = $tmp ?: [];
        }
    }
}

// Validate
if (
    !isset($data['email']) || !isset($data['password']) ||
    trim($data['email']) === '' || trim($data['password']) === ''
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Email and password are required"
    ]);
    exit;
}


try {
    $db = getDBConnection();
    
    // Get user by email
    $stmt = $db->prepare("SELECT id, email, name, password FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    $user = $stmt->fetch();
    
    if (!$user) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid email or password'
        ]);
        exit;
    }
    
    // Verify password
    if (!password_verify($data['password'], $user['password'])) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid email or password'
        ]);
        exit;
    }
    
    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_name'] = $user['name'];
    
    // Create token
    $token = createToken($user['id'], $user['email'], $user['name']);
    setAuthCookie($token);
    
    error_log('User logged in: ' . $user['email'] . ' (ID: ' . $user['id'] . ')');
    error_log('Session ID: ' . session_id());
    error_log('Auth cookie set for user: ' . $user['id']);
    
    // Return user data with token (for Capacitor/mobile compatibility)
    echo json_encode([
        'success' => true,
        'user' => [
            'id' => $user['id'],
            'email' => $user['email'],
            'name' => $user['name']
        ],
        'token' => $token,
        'message' => 'Login successful'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
