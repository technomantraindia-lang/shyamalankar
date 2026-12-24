<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_admin();

$inquiries = load_json_file(INQUIRIES_JSON_PATH);
$flash = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && verify_csrf($_POST['csrf'] ?? null)) {
    if (($_POST['action'] ?? '') === 'delete_inquiry') {
        $id = (string)($_POST['id'] ?? '');
        $inquiries = array_values(array_filter($inquiries, fn($q) => ($q['id'] ?? '') !== $id));
        save_json_file(INQUIRIES_JSON_PATH, $inquiries);
        $flash = 'Inquiry removed.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Contact Inquiries | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <?php render_admin_header('inquiries'); ?>
  <main class="admin-wrap">
    <?php if ($flash !== ''): ?>
      <div class="alert alert--success"><?= e($flash) ?></div>
    <?php endif; ?>
    <section class="panel">
      <h2>Contact Us Inquiries (<?= count($inquiries) ?>)</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Date</th><th>Name &amp; Phone</th><th>Category</th><th>Requirement / Message</th><th>Actions</th></tr></thead>
          <tbody>
            <?php if (count($inquiries) === 0): ?>
              <tr><td colspan="5" style="text-align:center;padding:24px;" class="muted">No Contact Us inquiries received yet.</td></tr>
            <?php else: ?>
              <?php foreach ($inquiries as $q):
                $digits = preg_replace('/\D+/', '', (string)($q['phone'] ?? ''));
              ?>
                <tr>
                  <td class="muted"><?= e((string)($q['created_at'] ?? '')) ?></td>
                  <td>
                    <strong><?= e((string)($q['name'] ?? '')) ?></strong>
                    <div class="muted"><a href="https://wa.me/91<?= e($digits) ?>" target="_blank"><?= e((string)($q['phone'] ?? '')) ?></a></div>
                  </td>
                  <td><span class="tag"><?= e((string)($q['category'] ?? '')) ?></span></td>
                  <td style="max-width:400px;"><?= e((string)($q['message'] ?? '')) ?></td>
                  <td>
                    <form method="post" onsubmit="return confirm('Delete this inquiry?');">
                      <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
                      <input type="hidden" name="action" value="delete_inquiry" />
                      <input type="hidden" name="id" value="<?= e((string)($q['id'] ?? '')) ?>" />
                      <button type="submit" class="btn-sm btn-del">Delete</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</body>
</html>
