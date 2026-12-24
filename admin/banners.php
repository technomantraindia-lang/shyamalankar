<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_admin();

$banners = load_json_file(BANNERS_JSON_PATH);
$flash = '';
$flashType = 'success';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf'] ?? null)) {
        $flash = 'Invalid security token.';
        $flashType = 'error';
    } else {
        $action = $_POST['action'] ?? '';
        if ($action === 'add_banner') {
            $title = trim((string)($_POST['title'] ?? ''));
            $uploaded = !empty($_FILES['image_file']) ? handle_image_upload($_FILES['image_file']) : null;
            $image = $uploaded ?: trim((string)($_POST['image_url'] ?? ''));
            if ($title === '' || $image === '') {
                $flash = 'Please provide a banner heading and upload or enter an image path.';
                $flashType = 'error';
            } else {
                $banners[] = [
                    'id' => 'b-' . bin2hex(random_bytes(3)),
                    'eyebrow' => trim((string)($_POST['eyebrow'] ?? 'SHRI SHYAM ALANKAR PVT LTD.')),
                    'title' => $title,
                    'subtitle' => trim((string)($_POST['subtitle'] ?? 'Quality is our goodwill ®')),
                    'btn_text' => trim((string)($_POST['btn_text'] ?? 'Explore Collections')),
                    'btn_link' => trim((string)($_POST['btn_link'] ?? '#collections')),
                    'image' => $image,
                ];
                save_json_file(BANNERS_JSON_PATH, $banners);
                $flash = 'Banner slide added to homepage carousel!';
            }
        } elseif ($action === 'delete_banner') {
            $id = (string)($_POST['id'] ?? '');
            $banners = array_values(array_filter($banners, fn($b) => ($b['id'] ?? '') !== $id));
            save_json_file(BANNERS_JSON_PATH, $banners);
            $flash = 'Banner slide removed.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Home Banners | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <?php render_admin_header('banners'); ?>
  <main class="admin-wrap">
    <?php if ($flash !== ''): ?>
      <div class="alert alert--<?= e($flashType) ?>"><?= e($flash) ?></div>
    <?php endif; ?>
    <section class="panel">
      <h2>+ Add Homepage Carousel Banner</h2>
      <div class="banner-size-note">
        Recommended Homepage Banner Size: <strong>1920 &times; 700 px</strong> (Landscape 16:6 ratio, JPG / PNG / WEBP)
      </div>
      <form method="post" enctype="multipart/form-data" class="product-form">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="add_banner" />
        <div class="form-grid">
          <label><span>Eyebrow Text</span><input type="text" name="eyebrow" placeholder="e.g. SHRI SHYAM ALANKAR PVT LTD." /></label>
          <label><span>Banner Heading *</span><input type="text" name="title" required placeholder="e.g. Timeless Alankar Collections" /></label>
          <label><span>Subtitle / Tagline</span><input type="text" name="subtitle" placeholder="e.g. Crafted with precision &amp; devotion" /></label>
          <label><span>Button Text</span><input type="text" name="btn_text" value="Explore Collections" /></label>
          <label><span>Button Link</span><input type="text" name="btn_link" value="#collections" /></label>
          <label><span>Upload Banner Image (1920&times;700 px)</span><input type="file" name="image_file" accept="image/*" /></label>
          <label><span>Or Image Path / URL</span><input type="text" name="image_url" placeholder="imagesss/uploads/..." /></label>
        </div>
        <button type="submit" class="btn-primary" style="margin-top:12px;">Add Banner Slide</button>
      </form>
    </section>

    <section class="panel">
      <h2>Active Homepage Carousel Banners (<?= count($banners) ?>)</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Preview</th><th>Banner Content</th><th>Button</th><th>Actions</th></tr></thead>
          <tbody>
            <?php foreach ($banners as $b):
              $img = (string)($b['image'] ?? '');
              $src = str_starts_with($img, 'http') ? $img : '../' . ltrim($img, '/');
            ?>
              <tr>
                <td><img src="<?= e($src) ?>" alt="<?= e((string)($b['title'] ?? '')) ?>" style="width:160px;height:62px;object-fit:cover;border-radius:8px;border:1px solid #d9a441;" /></td>
                <td>
                  <div class="muted"><?= e((string)($b['eyebrow'] ?? '')) ?></div>
                  <strong><?= e((string)($b['title'] ?? '')) ?></strong>
                  <div class="muted"><?= e((string)($b['subtitle'] ?? '')) ?></div>
                </td>
                <td><span class="tag"><?= e((string)($b['btn_text'] ?? 'Explore')) ?></span></td>
                <td>
                  <form method="post" onsubmit="return confirm('Delete this banner slide?');">
                    <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="delete_banner" />
                    <input type="hidden" name="id" value="<?= e((string)($b['id'] ?? '')) ?>" />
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
