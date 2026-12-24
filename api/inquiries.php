<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '{}', true);
if (!is_array($input) || empty($input['name'])) {
    $input = $_POST;
}

$name = trim((string)($input['name'] ?? ''));
$phone = trim((string)($input['phone'] ?? ''));
$category = trim((string)($input['category'] ?? 'General Inquiry'));
$message = trim((string)($input['message'] ?? ''));

if ($name === '' || $phone === '' || $message === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Missing required fields']);
    exit;
}

$file = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'inquiries.json';
$list = [];
if (file_exists($file)) {
    $decoded = json_decode(file_get_contents($file) ?: '[]', true);
    if (is_array($decoded)) $list = $decoded;
}

array_unshift($list, [
    'id' => 'inq-' . bin2hex(random_bytes(3)),
    'name' => $name,
    'phone' => $phone,
    'category' => $category,
    'message' => $message,
    'created_at' => date('Y-m-d H:i:s')
]);

file_put_contents($file, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . PHP_EOL, LOCK_EX);
echo json_encode(['ok' => true]);
