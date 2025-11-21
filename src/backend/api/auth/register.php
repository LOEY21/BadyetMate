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

// Get POST data - support both JSON and form-encoded
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$data = [];

if (strpos($contentType, 'application/json') !== false) {
    $data = json_decode(file_get_contents('php://input'), true);
} else {
    // Handle form-encoded data
    $data = $_POST;
}

error_log('Register attempt - data received: ' . json_encode(array_keys($data)));
error_log('Register attempt - content-type: ' . $contentType);

if (!isset($data['email']) || !isset($data['password']) || !isset($data['name']) || !isset($data['date_of_birth']) || !isset($data['gender'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Email, password, name, date of birth, and gender are required',
        'received_fields' => array_keys($data),
        'debug' => [
            'has_email' => isset($data['email']),
            'has_password' => isset($data['password']),
            'has_name' => isset($data['name']),
            'has_date_of_birth' => isset($data['date_of_birth']),
            'has_gender' => isset($data['gender']),
        ]
    ]);
    exit;
}

try {
    $db = getDBConnection();
    
    // Check if email already exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode([
            'success' => false,
            'error' => 'Email already registered'
        ]);
        exit;
    }
    
    // Hash password
    $hashed_password = password_hash($data['password'], PASSWORD_DEFAULT);
    
    // Create user
    $stmt = $db->prepare("
        INSERT INTO users (email, password, name, date_of_birth, gender)
        VALUES (?, ?, ?, ?, ?)
    ");
    
    $stmt->execute([
        $data['email'],
        $hashed_password,
        $data['name'],
        $data['date_of_birth'],
        $data['gender']
    ]);
    
    $user_id = $db->lastInsertId();
    
    // Create session
    $_SESSION['user_id'] = $user_id;
    $_SESSION['user_email'] = $data['email'];
    $_SESSION['user_name'] = $data['name'];
    
    // Create token
    $token = createToken($user_id, $data['email'], $data['name']);
    setAuthCookie($token);
    
    // Return user data with token
    echo json_encode([
        'success' => true,
        'user' => [
            'id' => $user_id,
            'email' => $data['email'],
            'name' => $data['name'],
            'date_of_birth' => $data['date_of_birth'],
            'gender' => $data['gender']
        ],
        'token' => $token,
        'message' => 'Registration successful'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
