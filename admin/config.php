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
define('CATEGORIES_JSON_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'categories.json');
define('BANNERS_JSON_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'banners.json');
define('TESTIMONIALS_JSON_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'testimonials.json');
define('INQUIRIES_JSON_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'inquiries.json');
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

function default_categories(): array
{
    $seed = [
        ['Laddugopal Poshak', 'vastra'], ['Laddugopal Fancy Vastra', 'vastra'], ['Mataji Jama Vastra', 'vastra'],
        ['Ganpati & Hanumanji Vastra', 'vastra'], ['Lengha Patka Vastra', 'vastra'], ['Dhoti Set', 'vastra'],
        ['Photo Frame Vastra', 'vastra'], ['Radhe Krishna Dress', 'vastra'], ['Ram Darbar Vastra Set', 'vastra'], ['Khesh', 'vastra'],
        ['Mukut', 'shringar'], ['Paghdi', 'shringar'], ['Mala', 'shringar'], ['Kada', 'shringar'],
        ['Kesh / Wig', 'shringar'], ['Tilak', 'shringar'], ['Netra', 'shringar'], ['Kundal', 'shringar'],
        ['Nath', 'shringar'], ['Diamond Mala', 'shringar'],
        ['Asan', 'others'], ['Gaddi Set', 'others'], ['Khilona', 'others'], ['Bansi', 'others'],
        ['Kalgi', 'others'], ['Kandora', 'others'], ['Chandrika', 'others'], ['Pooja Items', 'others'], ['Toran', 'others']
    ];
    return array_map(fn($item) => [
        'name' => $item[0],
        'slug' => make_slug($item[0]),
        'group' => $item[1]
    ], $seed);
}

function load_categories(): array
{
    if (!file_exists(CATEGORIES_JSON_PATH)) {
        $defaults = default_categories();
        save_categories($defaults);
        return $defaults;
    }
    $raw = file_get_contents(CATEGORIES_JSON_PATH);
    $data = json_decode($raw ?: '[]', true);
    return is_array($data) && count($data) > 0 ? $data : default_categories();
}

function save_categories(array $categories): bool
{
    $dir = dirname(CATEGORIES_JSON_PATH);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $json = json_encode(array_values($categories), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    return file_put_contents(CATEGORIES_JSON_PATH, $json . PHP_EOL, LOCK_EX) !== false;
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

function load_json_file(string $path): array
{
    if (!file_exists($path)) {
        return [];
    }
    $raw = file_get_contents($path);
    $data = json_decode($raw ?: '[]', true);
    return is_array($data) ? $data : [];
}

function save_json_file(string $path, array $rows): bool
{
    $dir = dirname($path);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $json = json_encode(array_values($rows), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    return file_put_contents($path, $json . PHP_EOL, LOCK_EX) !== false;
}

function render_admin_header(string $activeKey): void
{
    $nav = [
        'products' => ['index.php', 'Products'],
        'categories' => ['categories.php', 'Categories'],
        'banners' => ['banners.php', 'Home Banners'],
        'testimonials' => ['testimonials.php', 'Testimonials'],
        'inquiries' => ['inquiries.php', 'Contact Inquiries'],
    ];
    echo '<header class="admin-topbar">';
    echo '<div class="admin-brand"><img src="../imagesss/logo.png" alt="Logo" /><div><strong>SHRI SHYAM ALANKAR PVT LTD.</strong><span>Website &amp; Catalogue Admin Panel</span></div></div>';
    echo '<div class="admin-top-actions"><a href="../index.html" target="_blank" class="btn-outline">View Website &nearr;</a><a href="logout.php" class="btn-logout">Logout</a></div>';
    echo '</header>';
    echo '<nav class="admin-nav" aria-label="Admin sections">';
    foreach ($nav as $key => [$href, $label]) {
        $cls = $key === $activeKey ? 'admin-nav__link is-active' : 'admin-nav__link';
        echo '<a href="' . e($href) . '" class="' . $cls . '">' . e($label) . '</a>';
    }
    echo '</nav>';
}
