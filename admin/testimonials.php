<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_admin();

$items = load_json_file(TESTIMONIALS_JSON_PATH);
$flash = '';
$flashType = 'success';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf'] ?? null)) {
        $flash = 'Invalid security token.';
        $flashType = 'error';
    } else {
        $action = $_POST['action'] ?? '';
        if ($action === 'add_testimonial') {
            $name = trim((string)($_POST['name'] ?? ''));
            $role = trim((string)($_POST['role'] ?? ''));
            $quote = trim((string)($_POST['quote'] ?? ''));
            if ($name === '' || $role === '' || $quote === '') {
                $flash = 'Please fill firm name, role/location, and quote.';
                $flashType = 'error';
            } else {
                array_unshift($items, [
                    'id' => 't-' . bin2hex(random_bytes(3)),
                    'name' => $name,
                    'role' => $role,
                    'quote' => str_starts_with($quote, '“') ? $quote : '“' . $quote . '”',
                ]);
                save_json_file(TESTIMONIALS_JSON_PATH, $items);
                $flash = 'Testimonial added!';
            }
        } elseif ($action === 'delete_testimonial') {
            $id = (string)($_POST['id'] ?? '');
            $items = array_values(array_filter($items, fn($t) => ($t['id'] ?? '') !== $id));
            save_json_file(TESTIMONIALS_JSON_PATH, $items);
            $flash = 'Testimonial removed.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Testimonials | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <?php render_admin_header('testimonials'); ?>
  <main class="admin-wrap">
    <?php if ($flash !== ''): ?>
      <div class="alert alert--<?= e($flashType) ?>"><?= e($flash) ?></div>
    <?php endif; ?>
    <section class="panel">
      <h2>+ Add Client Testimonial (Firm / Shop Name)</h2>
      <form method="post" class="product-form">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="add_testimonial" />
        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <label><span>Firm / Shop Name *</span><input type="text" name="name" required placeholder="e.g. Ambika Pujapa" /></label>
          <label><span>Location / Partner Role *</span><input type="text" name="role" required placeholder="e.g. Wholesale Partner • Ahmedabad, Gujarat" /></label>
        </div>
        <label style="margin-top:10px;display:block;"><span>Testimonial Quote *</span>
          <textarea name="quote" rows="3" required placeholder="Enter client feedback..." style="width:100%;padding:10px;border:1px solid #d8cbb8;border-radius:8px;font:inherit;"></textarea>
        </label>
        <button type="submit" class="btn-primary" style="margin-top:12px;">Add Testimonial</button>
      </form>
    </section>

    <section class="panel">
      <h2>Currently Fetched Testimonials (<?= count($items) ?>)</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Firm / Shop Name</th><th>Role &amp; Location</th><th>Quote</th><th>Actions</th></tr></thead>
          <tbody>
            <?php foreach ($items as $t): ?>
              <tr>
                <td><strong><?= e((string)($t['name'] ?? '')) ?></strong></td>
                <td><span class="tag"><?= e((string)($t['role'] ?? '')) ?></span></td>
                <td style="max-width:440px;"><?= e((string)($t['quote'] ?? '')) ?></td>
                <td>
                  <form method="post" onsubmit="return confirm('Delete this testimonial?');">
                    <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="delete_testimonial" />
                    <input type="hidden" name="id" value="<?= e((string)($t['id'] ?? '')) ?>" />
                    <button type="submit" class="btn-sm btn-del">Delete</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</body>
</html>
