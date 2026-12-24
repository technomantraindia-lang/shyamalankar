<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_admin();

$categoriesList = load_categories();
$flash = '';
$flashType = 'success';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf'] ?? null)) {
        $flash = 'Invalid security token. Please refresh and try again.';
        $flashType = 'error';
    } else {
        $action = $_POST['action'] ?? '';
        if ($action === 'add_category') {
            $catName = trim((string)($_POST['cat_name'] ?? ''));
            $catGroup = in_array($_POST['cat_group'] ?? '', ['vastra', 'shringar', 'others'], true) ? $_POST['cat_group'] : 'vastra';
            if ($catName === '') {
                $flash = 'Please enter a category name.';
                $flashType = 'error';
            } else {
                $exists = false;
                foreach ($categoriesList as $c) {
                    if (strcasecmp((string)($c['name'] ?? ''), $catName) === 0) {
                        $exists = true;
                        break;
                    }
                }
                if ($exists) {
                    $flash = 'That category already exists.';
                    $flashType = 'error';
                } else {
                    $categoriesList[] = ['name' => $catName, 'slug' => make_slug($catName), 'group' => $catGroup];
                    save_categories($categoriesList);
                    $flash = 'New category "' . $catName . '" added!';
                }
            }
        } elseif ($action === 'delete_category') {
            $slug = (string)($_POST['cat_slug'] ?? '');
            $categoriesList = array_values(array_filter($categoriesList, fn($c) => ($c['slug'] ?? '') !== $slug));
            save_categories($categoriesList);
            $flash = 'Category removed.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Categories | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <?php render_admin_header('categories'); ?>
  <main class="admin-wrap">
    <?php if ($flash !== ''): ?>
      <div class="alert alert--<?= e($flashType) ?>"><?= e($flash) ?></div>
    <?php endif; ?>
    <section class="panel">
      <h2>+ Add New Category / Sub-Category</h2>
      <form method="post" class="product-form" style="margin-bottom:18px;">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="add_category" />
        <div class="form-grid" style="grid-template-columns:1.5fr 1fr auto;align-items:end;">
          <label><span>Category / Sub-Category Name *</span><input type="text" name="cat_name" required placeholder="e.g. Jhula &amp; Singhasan" /></label>
          <label><span>Main Group *</span>
            <select name="cat_group">
              <option value="vastra">Vastra / Poshak</option>
              <option value="shringar">Shringar</option>
              <option value="others">Others</option>
            </select>
          </label>
          <button type="submit" class="btn-primary">Add Category</button>
        </div>
      </form>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <?php foreach ($categoriesList as $cat): ?>
          <span class="tag" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;">
            <?= e((string)$cat['name']) ?> <small style="opacity:0.7;">(<?= e((string)$cat['group']) ?>)</small>
            <form method="post" style="display:inline;margin:0;" onsubmit="return confirm('Remove this category?');">
              <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
              <input type="hidden" name="action" value="delete_category" />
              <input type="hidden" name="cat_slug" value="<?= e((string)$cat['slug']) ?>" />
              <button type="submit" style="border:none;background:none;color:#b52b1c;font-weight:700;cursor:pointer;padding:0 2px;">&times;</button>
            </form>
          </span>
        <?php endforeach; ?>
      </div>
    </section>
  </main>
</body>
</html>
