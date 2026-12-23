<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_admin();

$products = load_products();
$categoriesList = load_categories();
$flash = '';
$flashType = 'success';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? null)) {
        $flash = 'Invalid security token. Please refresh and try again.';
        $flashType = 'error';
    } else {
        $action = (string)($_POST['action'] ?? '');

        if ($action === 'add_category') {
            $catName = trim((string)($_POST['cat_name'] ?? ''));
            $catGroupRaw = (string)($_POST['cat_group'] ?? 'vastra');
            $catGroup = in_array($catGroupRaw, ['vastra', 'shringar', 'others'], true) ? $catGroupRaw : 'vastra';
            $catSlug = make_slug($catName);

            if ($catName === '') {
                $flash = 'Please enter a category name.';
                $flashType = 'error';
            } else {
                $exists = false;
                foreach ($categoriesList as $c) {
                    if (strtolower((string)$c['name']) === strtolower($catName)) {
                        $exists = true;
                        break;
                    }
                }
                if ($exists) {
                    $flash = 'Category already exists.';
                    $flashType = 'error';
                } else {
                    $categoriesList[] = [
                        'name' => $catName,
                        'slug' => $catSlug,
                        'group' => $catGroup
                    ];
                    save_categories($categoriesList);
                    $flash = 'New category "' . $catName . '" added!';
                }
            }
        } elseif ($action === 'delete_category') {
            $delSlug = (string)($_POST['cat_slug'] ?? '');
            $categoriesList = array_values(array_filter($categoriesList, fn($c) => ($c['slug'] ?? '') !== $delSlug));
            save_categories($categoriesList);
            $flash = 'Category removed.';
        } elseif ($action === 'add') {
            $title = trim((string)($_POST['title'] ?? ''));
            $category = trim((string)($_POST['category'] ?? 'Laddu Gopal Vastra'));
            $sub = trim((string)($_POST['sub'] ?? 'Traditional Collection'));
            $groupRaw = (string)($_POST['group'] ?? 'vastra');
            $group = in_array($groupRaw, ['vastra', 'shringar', 'others'], true) ? $groupRaw : 'vastra';
            $tagMap = ['vastra' => 'Vastra / Poshak', 'shringar' => 'Shringar', 'others' => 'Others'];
            $imagePath = trim((string)($_POST['image_url'] ?? ''));

            $uploaded = handle_image_upload($_FILES['image_file'] ?? []);
            if ($uploaded !== null) {
                $imagePath = $uploaded;
            }

            if ($title === '' || $imagePath === '') {
                $flash = 'Please provide a product title and upload or enter an image path.';
                $flashType = 'error';
            } else {
                array_unshift($products, [
                    'id' => 'p-' . bin2hex(random_bytes(3)),
                    'slug' => make_slug($category),
                    'title' => $title,
                    'category' => $category,
                    'sub' => $sub,
                    'group' => $group,
                    'tag' => $tagMap[$group],
                    'image' => $imagePath,
                    'is_new_arrival' => isset($_POST['is_new_arrival']),
                    'is_best_seller' => isset($_POST['is_best_seller'])
                ]);
                save_products($products);
                $flash = 'New product added successfully!';
            }
        } elseif ($action === 'edit') {
            $id = (string)($_POST['id'] ?? '');
            $uploaded = handle_image_upload($_FILES['image_file'] ?? []);

            foreach ($products as &$p) {
                if (($p['id'] ?? '') === $id) {
                    $p['title'] = trim((string)($_POST['title'] ?? $p['title']));
                    $p['category'] = trim((string)($_POST['category'] ?? $p['category']));
                    $p['slug'] = make_slug($p['category']);
                    $p['sub'] = trim((string)($_POST['sub'] ?? $p['sub']));
                    $groupRaw = (string)($_POST['group'] ?? $p['group']);
                    $p['group'] = in_array($groupRaw, ['vastra', 'shringar', 'others'], true) ? $groupRaw : 'vastra';
                    $tagMap = ['vastra' => 'Vastra / Poshak', 'shringar' => 'Shringar', 'others' => 'Others'];
                    $p['tag'] = $tagMap[$p['group']];
                    $p['is_new_arrival'] = isset($_POST['is_new_arrival']);
                    $p['is_best_seller'] = isset($_POST['is_best_seller']);

                    $imageUrl = trim((string)($_POST['image_url'] ?? ''));
                    if ($uploaded !== null) {
                        $p['image'] = $uploaded;
                    } elseif ($imageUrl !== '') {
                        $p['image'] = $imageUrl;
                    }
                    break;
                }
            }
            unset($p);
            save_products($products);
            $flash = 'Product updated successfully!';
        } elseif ($action === 'toggle_flag') {
            $id = (string)($_POST['id'] ?? '');
            $flag = (string)($_POST['flag'] ?? '');
            if (in_array($flag, ['is_new_arrival', 'is_best_seller'], true)) {
                foreach ($products as &$p) {
                    if (($p['id'] ?? '') === $id) {
                        $p[$flag] = empty($p[$flag]);
                        break;
                    }
                }
                unset($p);
                save_products($products);
                $flash = 'Product badge updated.';
            }
        } elseif ($action === 'delete') {
            $id = (string)($_POST['id'] ?? '');
            $products = array_values(array_filter($products, fn($p) => ($p['id'] ?? '') !== $id));
            save_products($products);
            $flash = 'Product removed.';
        }
    }
}

$totalCount = count($products);
$newCount = count(array_filter($products, fn($p) => !empty($p['is_new_arrival'])));
$bestCount = count(array_filter($products, fn($p) => !empty($p['is_best_seller'])));
$vastraCount = count(array_filter($products, fn($p) => ($p['group'] ?? '') === 'vastra'));

$categories = array_map(fn($c) => (string)$c['name'], $categoriesList);
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Dashboard | Shri Shyam Alankar Pvt Ltd.</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <header class="admin-topbar">
    <div class="admin-brand">
      <img src="../imagesss/logo.png" alt="Logo" />
      <div>
        <strong>SHRI SHYAM ALANKAR PVT LTD.</strong>
        <span>Product &amp; Showcase Admin Panel</span>
      </div>
    </div>
    <div class="admin-top-actions">
      <a href="../index.html" target="_blank" class="btn-outline">View Website &nearr;</a>
      <a href="logout.php" class="btn-logout">Logout</a>
    </div>
  </header>

  <main class="admin-wrap">
    <?php if ($flash !== ''): ?>
      <div class="alert alert--<?= e($flashType) ?>"><?= e($flash) ?></div>
    <?php endif; ?>

    <!-- Summary Stats -->
    <section class="stats-row">
      <div class="stat-box"><span>Total Products</span><strong><?= $totalCount ?></strong></div>
      <div class="stat-box"><span>Vastra &amp; Poshak</span><strong><?= $vastraCount ?></strong></div>
      <div class="stat-box stat-box--new"><span>New Arrivals</span><strong><?= $newCount ?></strong></div>
      <div class="stat-box stat-box--best"><span>Best Sellers</span><strong><?= $bestCount ?></strong></div>
    </section>

    <!-- Add New Category -->
    <section class="panel">
      <h2>+ Add New Category / Sub-Category</h2>
      <form method="post" action="index.php" class="product-form" style="margin-bottom:16px;">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="add_category" />
        <div class="form-grid" style="grid-template-columns:1.5fr 1fr auto;align-items:end;">
          <label>
            <span>Category / Sub-Category Name *</span>
            <input type="text" name="cat_name" required placeholder="e.g. Jhula &amp; Singhasan" />
          </label>
          <label>
            <span>Main Group *</span>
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
        <?php foreach ($categoriesList as $catItem): ?>
          <span class="tag" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;">
            <?= e((string)$catItem['name']) ?>
            <small style="opacity:0.7;">(<?= e((string)$catItem['group']) ?>)</small>
            <form method="post" action="index.php" style="display:inline;margin:0;" onsubmit="return confirm('Remove this category?');">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
              <input type="hidden" name="action" value="delete_category" />
              <input type="hidden" name="cat_slug" value="<?= e((string)$catItem['slug']) ?>" />
              <button type="submit" style="border:none;background:none;color:#b52b1c;font-weight:700;cursor:pointer;padding:0 2px;" title="Remove">&times;</button>
            </form>
          </span>
        <?php endforeach; ?>
      </div>
    </section>

    <!-- Add New Product -->
    <section class="panel">
      <h2>+ Add New Product</h2>
      <form method="post" action="index.php" enctype="multipart/form-data" class="product-form">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="add" />

        <div class="form-grid">
          <label>
            <span>Product Title *</span>
            <input type="text" name="title" required placeholder="e.g. Royal Mor-Pankh Poshak" />
          </label>
          <label>
            <span>Category *</span>
            <select name="category">
              <?php foreach ($categories as $cat): ?>
                <option value="<?= e($cat) ?>"><?= e($cat) ?></option>
              <?php endforeach; ?>
            </select>
          </label>
          <label>
            <span>Group *</span>
            <select name="group">
              <option value="vastra">Vastra / Poshak</option>
              <option value="shringar">Shringar</option>
              <option value="others">Others</option>
            </select>
          </label>
          <label>
            <span>Short Subtitle</span>
            <input type="text" name="sub" placeholder="e.g. Festive Designer Poshak" />
          </label>
          <label>
            <span>Upload Image (JPG/PNG/WEBP)</span>
            <input type="file" name="image_file" accept="image/*" />
          </label>
          <label>
            <span>Or Image Path / URL</span>
            <input type="text" name="image_url" placeholder="imagesss/VASTRA/..." />
          </label>
        </div>

        <div class="form-flags">
          <label class="checkbox-pill">
            <input type="checkbox" name="is_new_arrival" value="1" />
            <span>Show in New Arrivals</span>
          </label>
          <label class="checkbox-pill">
            <input type="checkbox" name="is_best_seller" value="1" />
            <span>Show in Best Sellers</span>
          </label>
          <button type="submit" class="btn-primary">Add Product</button>
        </div>
      </form>
    </section>

    <!-- All Products Table -->
    <section class="panel">
      <div class="panel-head">
        <h2>All Products (<?= $totalCount ?>)</h2>
        <input type="search" id="adminSearch" placeholder="Search products..." class="admin-search" />
      </div>

      <div class="table-wrap">
        <table class="prod-table" id="prodTable">
          <thead>
            <tr>
              <th>Image</th>
              <th>Product Details</th>
              <th>Category</th>
              <th>New Arrival</th>
              <th>Best Seller</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <?php foreach ($products as $p): ?>
              <?php
                $imgSrc = (string)($p['image'] ?? '');
                if ($imgSrc !== '' && !str_starts_with($imgSrc, 'http') && !str_starts_with($imgSrc, '../')) {
                    $imgSrc = '../' . $imgSrc;
                }
              ?>
              <tr data-search="<?= e(strtolower(($p['title'] ?? '') . ' ' . ($p['category'] ?? ''))) ?>">
                <td>
                  <img src="<?= e($imgSrc) ?>" alt="<?= e((string)$p['title']) ?>" class="thumb" />
                </td>
                <td>
                  <strong><?= e((string)$p['title']) ?></strong>
                  <div class="muted"><?= e((string)($p['sub'] ?? '')) ?></div>
                </td>
                <td>
                  <span class="tag"><?= e((string)$p['category']) ?></span>
                  <div class="muted"><?= e(strtoupper((string)($p['group'] ?? 'vastra'))) ?></div>
                </td>
                <td>
                  <form method="post" action="index.php">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="toggle_flag" />
                    <input type="hidden" name="id" value="<?= e((string)$p['id']) ?>" />
                    <input type="hidden" name="flag" value="is_new_arrival" />
                    <button type="submit" class="toggle-btn <?= !empty($p['is_new_arrival']) ? 'is-on-new' : '' ?>">
                      <?= !empty($p['is_new_arrival']) ? 'YES • New' : 'No' ?>
                    </button>
                  </form>
                </td>
                <td>
                  <form method="post" action="index.php">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="toggle_flag" />
                    <input type="hidden" name="id" value="<?= e((string)$p['id']) ?>" />
                    <input type="hidden" name="flag" value="is_best_seller" />
                    <button type="submit" class="toggle-btn <?= !empty($p['is_best_seller']) ? 'is-on-best' : '' ?>">
                      <?= !empty($p['is_best_seller']) ? '★ Best Seller' : 'No' ?>
                    </button>
                  </form>
                </td>
                <td class="actions-cell">
                  <button
                    type="button"
                    class="btn-sm btn-edit"
                    onclick='openEditModal(<?= json_encode($p, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP) ?>)'
                  >
                    Edit / Image
                  </button>
                  <form method="post" action="index.php" onsubmit="return confirm('Delete this product?');" style="display:inline;">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="delete" />
                    <input type="hidden" name="id" value="<?= e((string)$p['id']) ?>" />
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

  <!-- Edit / Change Image Modal -->
  <div class="modal-backdrop" id="editModal" hidden>
    <div class="modal-card">
      <button type="button" class="modal-close" onclick="closeEditModal()">&times;</button>
      <h3>Edit Product &amp; Change Image</h3>
      <form method="post" action="index.php" enctype="multipart/form-data" class="product-form">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="edit" />
        <input type="hidden" name="id" id="editId" />

        <label><span>Title *</span><input type="text" name="title" id="editTitle" required /></label>
        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <label>
            <span>Category</span>
            <select name="category" id="editCategory">
              <?php foreach ($categories as $cat): ?>
                <option value="<?= e($cat) ?>"><?= e($cat) ?></option>
              <?php endforeach; ?>
            </select>
          </label>
          <label>
            <span>Group</span>
            <select name="group" id="editGroup">
              <option value="vastra">Vastra / Poshak</option>
              <option value="shringar">Shringar</option>
              <option value="others">Others</option>
            </select>
          </label>
        </div>
        <label><span>Subtitle</span><input type="text" name="sub" id="editSub" /></label>
        <label><span>Upload New Image (optional)</span><input type="file" name="image_file" accept="image/*" /></label>
        <label><span>Current / Custom Image Path</span><input type="text" name="image_url" id="editImageUrl" /></label>

        <div class="form-flags">
          <label class="checkbox-pill"><input type="checkbox" name="is_new_arrival" id="editNew" value="1" /><span>New Arrival</span></label>
          <label class="checkbox-pill"><input type="checkbox" name="is_best_seller" id="editBest" value="1" /><span>Best Seller</span></label>
        </div>
        <button type="submit" class="btn-primary" style="width:100%;margin-top:10px;">Save Changes</button>
      </form>
    </div>
  </div>

  <script>
    const editModal = document.getElementById("editModal");
    function openEditModal(p) {
      document.getElementById("editId").value = p.id || "";
      document.getElementById("editTitle").value = p.title || "";
      document.getElementById("editCategory").value = p.category || "Laddu Gopal Fancy";
      document.getElementById("editGroup").value = p.group || "vastra";
      document.getElementById("editSub").value = p.sub || "";
      document.getElementById("editImageUrl").value = p.image || "";
      document.getElementById("editNew").checked = !!p.is_new_arrival;
      document.getElementById("editBest").checked = !!p.is_best_seller;
      editModal.hidden = false;
    }
    function closeEditModal() {
      editModal.hidden = true;
    }
    document.getElementById("adminSearch")?.addEventListener("input", (e) => {
      const q = (e.target.value || "").toLowerCase().trim();
      document.querySelectorAll("#prodTable tbody tr").forEach((tr) => {
        tr.style.display = (tr.dataset.search || "").includes(q) ? "" : "none";
      });
    });
  </script>
</body>
</html>
