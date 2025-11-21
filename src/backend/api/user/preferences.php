<?php
require_once '../../config/cors.php';
require_once '../../utils/auth.php';

header('Content-Type: application/json');

// Verify authentication via session or token cookie
$user = verifyAuth();

if (!$user) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

$userId = $user['id'];

// Storage directory for preferences (simple file-based store)
$storageDir = __DIR__ . '/../../storage/preferences';
if (!is_dir($storageDir)) {
    mkdir($storageDir, 0755, true);
}

$filePath = $storageDir . "/preferences_{$userId}.json";

// Handle GET - return stored preferences or defaults
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Default preferences
    $defaults = [
        'theme' => 'system',
        'notifications' => [
            'budgetAlerts' => true,
            'goalReminders' => true,
            'debtReminders' => true,
            'weeklyReports' => true,
            'pushNotifications' => true,
            'emailNotifications' => false
        ],
        'privacy' => [
            'shareUsageData' => false,
            'shareFinancialInsights' => false,
            'allowAnalytics' => true
        ],
        'display' => [
            'showBalance' => true,
            'hideAmountsInRecents' => false,
            'compactView' => false
        ]
    ];

    if (file_exists($filePath)) {
        $json = file_get_contents($filePath);
        $data = json_decode($json, true);
        if ($data === null) {
            // Corrupt file, return defaults
            echo json_encode(['success' => true, 'preferences' => $defaults]);
            exit;
        }

        // Merge with defaults to ensure all fields exist
        $data = array_merge($defaults, $data);
        echo json_encode(['success' => true, 'preferences' => $data]);
        exit;
    }

    // No stored preferences yet, return defaults
    echo json_encode(['success' => true, 'preferences' => $defaults]);
    exit;
}

// Handle POST - save preferences
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = file_get_contents('php://input');
    $data = json_decode($body, true);

    if ($data === null) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid JSON payload']);
        exit;
    }

    // Basic validation: ensure it's an object/array
    if (!is_array($data) && !is_object($data)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid preferences format']);
        exit;
    }

    // Save file atomically
    $tmpPath = $filePath . '.tmp';
    if (file_put_contents($tmpPath, json_encode($data, JSON_PRETTY_PRINT)) === false) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to write preferences']);
        exit;
    }

    if (!rename($tmpPath, $filePath)) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to save preferences']);
        exit;
    }

    echo json_encode(['success' => true, 'message' => 'Preferences saved']);
    exit;
}

// Method not allowed
http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
exit;

?>
