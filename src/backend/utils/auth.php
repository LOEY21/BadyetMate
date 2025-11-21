<?php
// Start session if not already started
if (session_status() === PHP_SESSION_NONE) {
    // Set session cookie parameters for better security and compatibility
    // These settings are optimized for Capacitor/mobile apps
    session_set_cookie_params([
        'lifetime' => 86400 * 30,  // 30 days (better for mobile apps)
        'path' => '/',
        'domain' => '',  // Current domain
        'secure' => false,  // Set to true if using HTTPS
        'httponly' => true,
        'samesite' => 'Lax'  // Important for cross-origin requests
    ]);
    session_start();
}

function verifyAuth() {
    // Log all headers for debugging
    $headers = array_filter($_SERVER, function($k) { return substr($k, 0, 5) === 'HTTP_'; }, ARRAY_FILTER_USE_KEY);
    error_log('Incoming headers: ' . json_encode($headers));
    error_log('Authorization header: ' . (isset($_SERVER['HTTP_AUTHORIZATION']) ? $_SERVER['HTTP_AUTHORIZATION'] : 'NOT SET'));
    error_log('Query token: ' . (isset($_GET['token']) ? 'EXISTS (first 20 chars: ' . substr($_GET['token'], 0, 20) . ')' : 'NOT SET'));
    error_log('Cookie: ' . (isset($_COOKIE['badyetmate_token']) ? 'EXISTS' : 'NOT SET'));
    error_log('Session: ' . json_encode($_SESSION));
    
    // Check for Authorization header first (standard HTTP authentication)
    $authHeader = isset($_SERVER['HTTP_AUTHORIZATION']) ? $_SERVER['HTTP_AUTHORIZATION'] : '';
    if (!empty($authHeader) && strpos($authHeader, 'Bearer ') === 0) {
        $token = substr($authHeader, 7); // Remove "Bearer " prefix
        try {
            $decoded = json_decode(base64_decode($token), true);
            
            if ($decoded && isset($decoded['user_id']) && isset($decoded['exp'])) {
                if ($decoded['exp'] >= time()) {
                    error_log('Auth verified via Authorization header for user: ' . $decoded['user_id']);
                    return [
                        'id' => $decoded['user_id'],
                        'email' => $decoded['email'] ?? '',
                        'name' => $decoded['name'] ?? ''
                    ];
                } else {
                    error_log('Token expired (via header) for user: ' . $decoded['user_id']);
                }
            }
        } catch (Exception $e) {
            error_log('Authorization header parse error: ' . $e->getMessage());
        }
    }
    
    // Check for token in query parameter (Capacitor WebView compatibility)
    if (isset($_GET['token']) && !empty($_GET['token'])) {
        try {
            $token = $_GET['token'];
            $decoded = json_decode(base64_decode($token), true);
            
            if ($decoded && isset($decoded['user_id']) && isset($decoded['exp'])) {
                if ($decoded['exp'] >= time()) {
                    error_log('Auth verified via query parameter for user: ' . $decoded['user_id']);
                    return [
                        'id' => $decoded['user_id'],
                        'email' => $decoded['email'] ?? '',
                        'name' => $decoded['name'] ?? ''
                    ];
                } else {
                    error_log('Token expired (via query) for user: ' . $decoded['user_id']);
                }
            }
        } catch (Exception $e) {
            error_log('Query token parse error: ' . $e->getMessage());
        }
    }
    
    // Check for token in cookie (browser compatibility)
    if (isset($_COOKIE['badyetmate_token'])) {
        try {
            $token = $_COOKIE['badyetmate_token'];
            $decoded = json_decode(base64_decode($token), true);
            
            if ($decoded && isset($decoded['user_id']) && isset($decoded['exp'])) {
                if ($decoded['exp'] >= time()) {
                    error_log('Auth verified via cookie for user: ' . $decoded['user_id']);
                    return [
                        'id' => $decoded['user_id'],
                        'email' => $decoded['email'] ?? '',
                        'name' => $decoded['name'] ?? ''
                    ];
                } else {
                    error_log('Token expired (via cookie) for user: ' . $decoded['user_id']);
                }
            }
        } catch (Exception $e) {
            error_log('Cookie token parse error: ' . $e->getMessage());
        }
    }
    
    // Fall back to session if neither header nor cookie worked
    if (isset($_SESSION['user_id'])) {
        error_log('Auth verified via session for user: ' . $_SESSION['user_id']);
        return [
            'id' => $_SESSION['user_id'],
            'email' => $_SESSION['user_email'] ?? '',
            'name' => $_SESSION['user_name'] ?? ''
        ];
    }
    
    error_log('Auth verification FAILED - all methods failed');
    return null;
}

function verifyToken() {
    $user = verifyAuth();
    return $user ? $user['id'] : false;
}

function requireAuth() {
    $user = verifyAuth();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized', 'success' => false]);
        exit();
    }
    return $user['id'];
}

function createToken($user_id, $email, $name) {
    $token_data = [
        'user_id' => $user_id,
        'email' => $email,
        'name' => $name,
        'exp' => time() + (86400 * 30) // 30 days
    ];
    
    return base64_encode(json_encode($token_data));
}

function setAuthCookie($token) {
    setcookie(
        'badyetmate_token',
        $token,
        time() + (86400 * 30), // 30 days
        '/',
        '',
        false, // Set to true if using HTTPS
        true // HttpOnly
    );
}

function clearAuthCookie() {
    setcookie('badyetmate_token', '', time() - 3600, '/');
}
?>
