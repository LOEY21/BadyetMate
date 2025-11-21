<?php

// Test script for register.php
$url = 'http://localhost/src/backend/api/auth/register.php';

$data = [
    'email' => 'testuser@example.com',
    'password' => 'securepassword',
    'name' => 'Test User'
];

$options = [
    'http' => [
        'header'  => "Content-type: application/json\r\n",
        'method'  => 'POST',
        'content' => json_encode($data),
    ],
];

$context  = stream_context_create($options);
$response = file_get_contents($url, false, $context);

if ($response === FALSE) {
    die('Error occurred while testing register.php');
}

// Output the response
header('Content-Type: application/json');
echo $response;

?>