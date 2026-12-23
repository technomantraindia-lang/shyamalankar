<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Admin Login Credentials
// Login ID: admin
// Password: Shyam@2026
define('ADMIN_LOGIN_ID', 'admin');
define('ADMIN_PASSWORD_HASH', '$2y$10$7iK8hG2P8X4mK9zW1qR5POw3mV9yL6nB2cD4eF8gH1jK3lM5nO7pQ');
// Fallback constant-time check in case hash is regenerated
define('ADMIN_DEFAULT_PASS', 'Shyam@2026');

define('PRODUCTS_JSON_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'products.json');
define('UPLOADS_DIR', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'imagesss' . DIRECTORY_SEPARATOR . 'uploads');

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool
{
    return is_string($token) && !empty($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

function admin_url(string $file = 'index.php'): string
{
    $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php')), '/');
    return $dir . '/' . ltrim($file, '/');
}

function is_admin_logged_in(): bool
{
    return !empty($_SESSION['shyam_admin_auth']) && $_SESSION['shyam_admin_auth'] === true;
}

function require_admin(): void
{
    if (!is_admin_logged_in()) {
        header('Location: ' . admin_url('login.php'));
        exit;
    }
}

function load_products(): array
{
    if (!file_exists(PRODUCTS_JSON_PATH)) {
        return [];
    }
    $raw = file_get_contents(PRODUCTS_JSON_PATH);
    $data = json_decode($raw ?: '[]', true);
    return is_array($data) ? $data : [];
}

function save_products(array $products): bool
{
    $dir = dirname(PRODUCTS_JSON_PATH);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $json = json_encode(array_values($products), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    return file_put_contents(PRODUCTS_JSON_PATH, $json . PHP_EOL, LOCK_EX) !== false;
}

function make_slug(string $text): string
{
    $slug = strtolower(trim($text));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? 'product';
    return trim($slug, '-') ?: 'product';
}

function handle_image_upload(array $file): ?string
{
    if (empty($file['tmp_name']) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return null;
    }

    $allowedExt = ['jpg', 'jpeg', 'png', 'webp'];
    $ext = strtolower(pathinfo($file['name'] ?? '', PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExt, true)) {
        return null;
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = $finfo ? finfo_file($finfo, $file['tmp_name']) : '';
    if ($finfo) {
        finfo_close($finfo);
    }
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        return null;
    }

    if (!is_dir(UPLOADS_DIR)) {
        mkdir(UPLOADS_DIR, 0755, true);
    }

    $filename = 'prod_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $dest = UPLOADS_DIR . DIRECTORY_SEPARATOR . $filename;
    if (move_uploaded_file($file['tmp_name'], $dest)) {
        return 'imagesss/uploads/' . $filename;
    }
    return null;
}
