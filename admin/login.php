<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

if (is_admin_logged_in()) {
    header('Location: ' . admin_url('index.php'));
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? null)) {
        $error = 'Security token expired. Please try again.';
    } else {
        $loginId = trim((string)($_POST['login_id'] ?? ''));
        $password = (string)($_POST['password'] ?? '');

        if ($loginId === ADMIN_LOGIN_ID && ($password === ADMIN_DEFAULT_PASS || password_verify($password, ADMIN_PASSWORD_HASH))) {
            session_regenerate_id(true);
            $_SESSION['shyam_admin_auth'] = true;
            $_SESSION['shyam_admin_user'] = $loginId;
            header('Location: ' . admin_url('index.php'));
            exit;
        }
        $error = 'Invalid Login ID or Password.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Login | Shri Shyam Alankar Pvt Ltd.</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="admin.css" />
</head>
<body class="login-body">
  <div class="login-card">
    <img src="../imagesss/logo.png" alt="Shri Shyam Alankar Logo" class="login-logo" />
    <h1>Admin Portal</h1>
    <p class="login-sub">SHRI SHYAM ALANKAR PVT LTD.</p>

    <?php if ($error !== ''): ?>
      <div class="alert alert--error"><?= e($error) ?></div>
    <?php endif; ?>

    <form method="post" action="<?= e(admin_url('login.php')) ?>" class="login-form">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
      <label>
        <span>Login ID</span>
        <input type="text" name="login_id" required autofocus placeholder="Enter Admin Login ID" />
      </label>
      <label>
        <span>Password</span>
        <input type="password" name="password" required placeholder="Enter Password" />
      </label>
      <button type="submit" class="btn-primary">Sign In to Dashboard &rarr;</button>
    </form>

    <a href="../index.html" class="back-home">&larr; Back to Website</a>
  </div>
</body>
</html>
