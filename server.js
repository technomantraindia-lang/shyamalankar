/**
 * Lightweight zero-dependency Node.js server for Render.com deployment.
 * Serves static site files + full /admin backend (login, products, categories, uploads).
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 8000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const UPLOADS_DIR = path.join(ROOT, "imagesss", "uploads");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const CATEGORIES_FILE = path.join(DATA_DIR, "categories.json");
const BANNERS_FILE = path.join(DATA_DIR, "banners.json");
const TESTIMONIALS_FILE = path.join(DATA_DIR, "testimonials.json");
const INQUIRIES_FILE = path.join(DATA_DIR, "inquiries.json");

const ADMIN_ID = process.env.ADMIN_LOGIN_ID || "admin";
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "Shyam@2026";
const sessions = new Set();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon"
};

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readJson(file, fallback = []) {
  try {
    if (!fs.existsSync(file)) return fallback;
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(data) ? data : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  ensureDirs();
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function makeSlug(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "product";
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || "";
  raw.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function isAuth(req) {
  const token = parseCookies(req).shyam_admin;
  return Boolean(token && sessions.has(token));
}

function redirect(res, location, cookieHeader = null) {
  const headers = { Location: location };
  if (cookieHeader) headers["Set-Cookie"] = cookieHeader;
  res.writeHead(302, headers);
  res.end();
}

function readBodyBuffer(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 15 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=([^;]+)/i.exec(contentType || "");
  if (!match) return { fields: {}, files: {} };
  const boundary = "--" + match[1].trim().replace(/^"|"$/g, "");
  const raw = buffer.toString("latin1");
  const parts = raw.split(boundary).slice(1, -1);
  const fields = {};
  const files = {};

  for (const part of parts) {
    const sepIdx = part.indexOf("\r\n\r\n");
    if (sepIdx === -1) continue;
    const headerStr = part.slice(0, sepIdx);
    let bodyStr = part.slice(sepIdx + 4);
    if (bodyStr.endsWith("\r\n")) bodyStr = bodyStr.slice(0, -2);

    const nameMatch = /name="([^"]+)"/i.exec(headerStr);
    if (!nameMatch) continue;
    const fieldName = nameMatch[1];
    const fileMatch = /filename="([^"]*)"/i.exec(headerStr);

    if (fileMatch && fileMatch[1]) {
      files[fieldName] = {
        filename: fileMatch[1],
        data: Buffer.from(bodyStr, "latin1")
      };
    } else {
      fields[fieldName] = Buffer.from(bodyStr, "latin1").toString("utf8");
    }
  }
  return { fields, files };
}

function saveUploadedImage(fileObj) {
  if (!fileObj || !fileObj.filename || !fileObj.data || !fileObj.data.length) return null;
  const ext = path.extname(fileObj.filename).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return null;
  ensureDirs();
  const fname = `prod_${Date.now()}_${crypto.randomBytes(3).toString("hex")}${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, fname), fileObj.data);
  return `imagesss/uploads/${fname}`;
}

function renderLoginHtml(errorMsg = "") {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Login | Shri Shyam Alankar Pvt Ltd.</title>
  <link rel="stylesheet" href="/admin/admin.css" />
</head>
<body class="login-body">
  <div class="login-card">
    <img src="/imagesss/logo.png" alt="Logo" class="login-logo" />
    <h1>Admin Portal</h1>
    <p class="login-sub">SHRI SHYAM ALANKAR PVT LTD.</p>
    ${errorMsg ? `<div class="alert alert--error">${esc(errorMsg)}</div>` : ""}
    <form method="post" action="/admin/login.php" class="login-form">
      <label><span>Login ID</span><input type="text" name="login_id" required autofocus placeholder="Enter Admin Login ID" /></label>
      <label><span>Password</span><input type="password" name="password" required placeholder="Enter Password" /></label>
      <button type="submit" class="btn-primary">Sign In to Dashboard &rarr;</button>
    </form>
    <a href="/index.html" class="back-home">&larr; Back to Website</a>
  </div>
</body>
</html>`;
}

function renderAdminShell(activeKey, pageTitle, bodyHtml, flash = "", flashType = "success") {
  const navItems = [
    { key: "products", href: "/admin/index.php", label: "Products" },
    { key: "categories", href: "/admin/categories.php", label: "Categories" },
    { key: "banners", href: "/admin/banners.php", label: "Home Banners" },
    { key: "testimonials", href: "/admin/testimonials.php", label: "Testimonials" },
    { key: "inquiries", href: "/admin/inquiries.php", label: "Contact Inquiries" }
  ];
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(pageTitle)} | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="/admin/admin.css" />
</head>
<body>
  <header class="admin-topbar">
    <div class="admin-brand">
      <img src="/imagesss/logo.png" alt="Logo" />
      <div>
        <strong>SHRI SHYAM ALANKAR PVT LTD.</strong>
        <span>Website &amp; Catalogue Admin Panel</span>
      </div>
    </div>
    <div class="admin-top-actions">
      <a href="/index.html" target="_blank" class="btn-outline">View Website &nearr;</a>
      <a href="/admin/logout.php" class="btn-logout">Logout</a>
    </div>
  </header>
  <nav class="admin-nav" aria-label="Admin sections">
    ${navItems
      .map(
        (n) =>
          `<a href="${n.href}" class="admin-nav__link ${n.key === activeKey ? "is-active" : ""}">${n.label}</a>`
      )
      .join("")}
  </nav>
  <main class="admin-wrap">
    ${flash ? `<div class="alert alert--${esc(flashType)}">${esc(flash)}</div>` : ""}
    ${bodyHtml}
  </main>
</body>
</html>`;
}

function renderCategoriesHtml(categories, flash = "", flashType = "success") {
  const body = `
    <section class="panel">
      <h2>+ Add New Category / Sub-Category</h2>
      <form method="post" action="/admin/categories.php" class="product-form" style="margin-bottom:18px;">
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
        ${categories
          .map(
            (c) => `
          <span class="tag" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;">
            ${esc(c.name)} <small style="opacity:0.7;">(${esc(c.group)})</small>
            <form method="post" action="/admin/categories.php" style="display:inline;margin:0;" onsubmit="return confirm('Remove this category?');">
              <input type="hidden" name="action" value="delete_category" />
              <input type="hidden" name="cat_slug" value="${esc(c.slug)}" />
              <button type="submit" style="border:none;background:none;color:#b52b1c;font-weight:700;cursor:pointer;padding:0 2px;">&times;</button>
            </form>
          </span>`
          )
          .join("")}
      </div>
    </section>`;
  return renderAdminShell("categories", "Categories", body, flash, flashType);
}

function renderBannersHtml(banners, flash = "", flashType = "success") {
  const body = `
    <section class="panel">
      <h2>+ Add Homepage Carousel Banner</h2>
      <div class="banner-size-note">
        Recommended Homepage Banner Size: <strong>1920 &times; 700 px</strong> (Landscape 16:6 ratio, JPG / PNG / WEBP)
      </div>
      <form method="post" action="/admin/banners.php" enctype="multipart/form-data" class="product-form">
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
      <h2>Active Homepage Carousel Banners (${banners.length})</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Preview</th><th>Banner Content</th><th>Button</th><th>Actions</th></tr></thead>
          <tbody>
            ${banners
              .map((b) => {
                const imgSrc = String(b.image || "").startsWith("http") ? b.image : "/" + String(b.image || "").replace(/^\/+/, "");
                return `<tr>
                  <td><img src="${esc(imgSrc)}" alt="${esc(b.title)}" style="width:160px;height:62px;object-fit:cover;border-radius:8px;border:1px solid #d9a441;" /></td>
                  <td>
                    <div class="muted">${esc(b.eyebrow || "")}</div>
                    <strong>${esc(b.title || "")}</strong>
                    <div class="muted">${esc(b.subtitle || "")}</div>
                  </td>
                  <td><span class="tag">${esc(b.btn_text || "Explore")}</span></td>
                  <td>
                    <form method="post" action="/admin/banners.php" onsubmit="return confirm('Delete this banner slide?');">
                      <input type="hidden" name="action" value="delete_banner" />
                      <input type="hidden" name="id" value="${esc(b.id)}" />
                      <button type="submit" class="btn-sm btn-del">Delete</button>
                    </form>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </section>`;
  return renderAdminShell("banners", "Home Banners", body, flash, flashType);
}

function renderTestimonialsHtml(items, flash = "", flashType = "success") {
  const body = `
    <section class="panel">
      <h2>+ Add Client Testimonial (Firm / Shop Name)</h2>
      <form method="post" action="/admin/testimonials.php" class="product-form">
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
      <h2>Currently Fetched Testimonials (${items.length})</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Firm / Shop Name</th><th>Role &amp; Location</th><th>Quote</th><th>Actions</th></tr></thead>
          <tbody>
            ${items
              .map(
                (t) => `<tr>
                <td><strong>${esc(t.name)}</strong></td>
                <td><span class="tag">${esc(t.role)}</span></td>
                <td style="max-width:440px;">${esc(t.quote)}</td>
                <td>
                  <form method="post" action="/admin/testimonials.php" onsubmit="return confirm('Delete this testimonial?');">
                    <input type="hidden" name="action" value="delete_testimonial" />
                    <input type="hidden" name="id" value="${esc(t.id)}" />
                    <button type="submit" class="btn-sm btn-del">Delete</button>
                  </form>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>`;
  return renderAdminShell("testimonials", "Testimonials", body, flash, flashType);
}

function renderInquiriesHtml(inquiries, flash = "", flashType = "success") {
  const body = `
    <section class="panel">
      <h2>Contact Us Inquiries (${inquiries.length})</h2>
      <div class="table-wrap">
        <table class="prod-table">
          <thead><tr><th>Date</th><th>Name &amp; Phone</th><th>Category</th><th>Requirement / Message</th><th>Actions</th></tr></thead>
          <tbody>
            ${
              inquiries.length
                ? inquiries
                    .map(
                      (q) => `<tr>
                    <td class="muted">${esc(q.created_at || "")}</td>
                    <td>
                      <strong>${esc(q.name)}</strong>
                      <div class="muted"><a href="https://wa.me/91${esc(String(q.phone || "").replace(/\D/g, ""))}" target="_blank">${esc(q.phone)}</a></div>
                    </td>
                    <td><span class="tag">${esc(q.category || "")}</span></td>
                    <td style="max-width:400px;">${esc(q.message || "")}</td>
                    <td>
                      <form method="post" action="/admin/inquiries.php" onsubmit="return confirm('Delete this inquiry?');">
                        <input type="hidden" name="action" value="delete_inquiry" />
                        <input type="hidden" name="id" value="${esc(q.id)}" />
                        <button type="submit" class="btn-sm btn-del">Delete</button>
                      </form>
                    </td>
                  </tr>`
                    )
                    .join("")
                : `<tr><td colspan="5" style="text-align:center;padding:24px;" class="muted">No Contact Us inquiries received yet.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </section>`;
  return renderAdminShell("inquiries", "Contact Inquiries", body, flash, flashType);
}

function renderDashboardHtml(products, categories, flash = "", flashType = "success") {
  const totalCount = products.length;
  const vastraCount = products.filter((p) => p.group === "vastra").length;
  const newCount = products.filter((p) => p.is_new_arrival).length;
  const bestCount = products.filter((p) => p.is_best_seller).length;
  const catOptions = categories.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Products | Shri Shyam Alankar Admin</title>
  <link rel="stylesheet" href="/admin/admin.css" />
</head>
<body>
  <header class="admin-topbar">
    <div class="admin-brand">
      <img src="/imagesss/logo.png" alt="Logo" />
      <div>
        <strong>SHRI SHYAM ALANKAR PVT LTD.</strong>
        <span>Website &amp; Catalogue Admin Panel</span>
      </div>
    </div>
    <div class="admin-top-actions">
      <a href="/index.html" target="_blank" class="btn-outline">View Website &nearr;</a>
      <a href="/admin/logout.php" class="btn-logout">Logout</a>
    </div>
  </header>
  <nav class="admin-nav" aria-label="Admin sections">
    <a href="/admin/index.php" class="admin-nav__link is-active">Products</a>
    <a href="/admin/categories.php" class="admin-nav__link">Categories</a>
    <a href="/admin/banners.php" class="admin-nav__link">Home Banners</a>
    <a href="/admin/testimonials.php" class="admin-nav__link">Testimonials</a>
    <a href="/admin/inquiries.php" class="admin-nav__link">Contact Inquiries</a>
  </nav>

  <main class="admin-wrap">
    ${flash ? `<div class="alert alert--${esc(flashType)}">${esc(flash)}</div>` : ""}

    <section class="stats-row">
      <div class="stat-box"><span>Total Products</span><strong>${totalCount}</strong></div>
      <div class="stat-box"><span>Vastra &amp; Poshak</span><strong>${vastraCount}</strong></div>
      <div class="stat-box stat-box--new"><span>New Arrivals</span><strong>${newCount}</strong></div>
      <div class="stat-box stat-box--best"><span>Best Sellers</span><strong>${bestCount}</strong></div>
    </section>

    <section class="panel">
      <h2>+ Add New Product</h2>
      <form method="post" action="/admin/index.php" enctype="multipart/form-data" class="product-form">
        <input type="hidden" name="action" value="add" />
        <div class="form-grid">
          <label><span>Product Title *</span><input type="text" name="title" required placeholder="e.g. Royal Mor-Pankh Poshak" /></label>
          <label><span>Category *</span><select name="category">${catOptions}</select></label>
          <label><span>Group *</span>
            <select name="group">
              <option value="vastra">Vastra / Poshak</option>
              <option value="shringar">Shringar</option>
              <option value="others">Others</option>
            </select>
          </label>
          <label><span>Short Subtitle</span><input type="text" name="sub" placeholder="e.g. Festive Designer Poshak" /></label>
          <label><span>Upload Image (JPG/PNG/WEBP)</span><input type="file" name="image_file" accept="image/*" /></label>
          <label><span>Or Image Path / URL</span><input type="text" name="image_url" placeholder="imagesss/VASTRA/..." /></label>
        </div>
        <div class="form-flags">
          <label class="checkbox-pill"><input type="checkbox" name="is_new_arrival" value="1" /><span>Show in New Arrivals</span></label>
          <label class="checkbox-pill"><input type="checkbox" name="is_best_seller" value="1" /><span>Show in Best Sellers</span></label>
          <button type="submit" class="btn-primary">Add Product</button>
        </div>
      </form>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>All Products (${totalCount})</h2>
        <input type="search" id="adminSearch" placeholder="Search products..." class="admin-search" />
      </div>
      <div class="table-wrap">
        <table class="prod-table" id="prodTable">
          <thead>
            <tr><th>Image</th><th>Product Details</th><th>Category</th><th>New Arrival</th><th>Best Seller</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${products
              .map((p) => {
                const imgSrc = String(p.image || "").startsWith("http") ? p.image : "/" + String(p.image || "").replace(/^\/+/, "");
                const safeJson = JSON.stringify(p).replace(/</g, "\\u003c").replace(/'/g, "&#39;");
                return `<tr data-search="${esc((p.title + " " + p.category).toLowerCase())}">
                  <td><img src="${esc(imgSrc)}" alt="${esc(p.title)}" class="thumb" /></td>
                  <td><strong>${esc(p.title)}</strong><div class="muted">${esc(p.sub || "")}</div></td>
                  <td><span class="tag">${esc(p.category)}</span><div class="muted">${esc((p.group || "vastra").toUpperCase())}</div></td>
                  <td>
                    <form method="post" action="/admin/index.php">
                      <input type="hidden" name="action" value="toggle_flag" />
                      <input type="hidden" name="id" value="${esc(p.id)}" />
                      <input type="hidden" name="flag" value="is_new_arrival" />
                      <button type="submit" class="toggle-btn ${p.is_new_arrival ? "is-on-new" : ""}">${p.is_new_arrival ? "YES • New" : "No"}</button>
                    </form>
                  </td>
                  <td>
                    <form method="post" action="/admin/index.php">
                      <input type="hidden" name="action" value="toggle_flag" />
                      <input type="hidden" name="id" value="${esc(p.id)}" />
                      <input type="hidden" name="flag" value="is_best_seller" />
                      <button type="submit" class="toggle-btn ${p.is_best_seller ? "is-on-best" : ""}">${p.is_best_seller ? "★ Best Seller" : "No"}</button>
                    </form>
                  </td>
                  <td class="actions-cell">
                    <button type="button" class="btn-sm btn-edit" onclick='openEditModal(${safeJson})'>Edit / Image</button>
                    <form method="post" action="/admin/index.php" onsubmit="return confirm('Delete this product?');" style="display:inline;">
                      <input type="hidden" name="action" value="delete" />
                      <input type="hidden" name="id" value="${esc(p.id)}" />
                      <button type="submit" class="btn-sm btn-del">Delete</button>
                    </form>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="modal-backdrop" id="editModal" hidden>
    <div class="modal-card">
      <button type="button" class="modal-close" onclick="closeEditModal()">&times;</button>
      <h3>Edit Product &amp; Change Image</h3>
      <form method="post" action="/admin/index.php" enctype="multipart/form-data" class="product-form">
        <input type="hidden" name="action" value="edit" />
        <input type="hidden" name="id" id="editId" />
        <label><span>Title *</span><input type="text" name="title" id="editTitle" required /></label>
        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <label><span>Category</span><select name="category" id="editCategory">${catOptions}</select></label>
          <label><span>Group</span>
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
      document.getElementById("editCategory").value = p.category || "";
      document.getElementById("editGroup").value = p.group || "vastra";
      document.getElementById("editSub").value = p.sub || "";
      document.getElementById("editImageUrl").value = p.image || "";
      document.getElementById("editNew").checked = !!p.is_new_arrival;
      document.getElementById("editBest").checked = !!p.is_best_seller;
      editModal.hidden = false;
    }
    function closeEditModal() { editModal.hidden = true; }
    document.getElementById("adminSearch")?.addEventListener("input", (e) => {
      const q = (e.target.value || "").toLowerCase().trim();
      document.querySelectorAll("#prodTable tbody tr").forEach((tr) => {
        tr.style.display = (tr.dataset.search || "").includes(q) ? "" : "none";
      });
    });
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // Public API: Save Contact Us Inquiry
  if (pathname === "/api/inquiries" && req.method === "POST") {
    try {
      const buf = await readBodyBuffer(req);
      const data = JSON.parse(buf.toString("utf8") || "{}");
      const name = String(data.name || "").trim();
      const phone = String(data.phone || "").trim();
      const category = String(data.category || "General Inquiry").trim();
      const message = String(data.message || "").trim();
      if (!name || !phone || !message) {
        res.writeHead(422, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: false, error: "Name, phone, and message are required." }));
      }
      const inquiries = readJson(INQUIRIES_FILE, []);
      const entry = {
        id: "inq-" + crypto.randomBytes(3).toString("hex"),
        name,
        phone,
        category,
        message,
        created_at: new Date().toISOString().slice(0, 19).replace("T", " ")
      };
      inquiries.unshift(entry);
      writeJson(INQUIRIES_FILE, inquiries);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, id: entry.id }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: false, error: "Invalid request" }));
    }
  }

  // Admin routes
  if (pathname === "/admin/logout.php" || pathname === "/admin/logout") {
    const token = parseCookies(req).shyam_admin;
    if (token) sessions.delete(token);
    return redirect(res, "/admin/login.php", "shyam_admin=; Path=/; HttpOnly; Max-Age=0");
  }

  if (pathname === "/admin/login.php" || pathname === "/admin/login") {
    if (isAuth(req)) return redirect(res, "/admin/index.php");
    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const form = new URLSearchParams(buf.toString("utf8"));
      if (form.get("login_id")?.trim() === ADMIN_ID && form.get("password") === ADMIN_PASS) {
        const tok = crypto.randomBytes(24).toString("hex");
        sessions.add(tok);
        return redirect(res, "/admin/index.php", `shyam_admin=${tok}; Path=/; HttpOnly`);
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(renderLoginHtml("Invalid Login ID or Password."));
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderLoginHtml());
  }

  if (pathname === "/admin" || pathname === "/admin/" || pathname === "/admin/index.php") {
    if (!isAuth(req)) return redirect(res, "/admin/login.php");

    let products = readJson(PRODUCTS_FILE, []);
    let categories = readJson(CATEGORIES_FILE, []);
    let flash = "";
    let flashType = "success";

    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const ct = req.headers["content-type"] || "";
      let fields = {};
      let files = {};

      if (ct.includes("multipart/form-data")) {
        ({ fields, files } = parseMultipart(buf, ct));
      } else {
        fields = Object.fromEntries(new URLSearchParams(buf.toString("utf8")));
      }

      const action = fields.action || "";
      const tagMap = { vastra: "Vastra / Poshak", shringar: "Shringar", others: "Others" };

      if (action === "add_category") {
        const name = (fields.cat_name || "").trim();
        const grp = ["vastra", "shringar", "others"].includes(fields.cat_group) ? fields.cat_group : "vastra";
        if (name && !categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          categories.push({ name, slug: makeSlug(name), group: grp });
          writeJson(CATEGORIES_FILE, categories);
          flash = `New category "${name}" added!`;
        } else {
          flash = name ? "Category already exists." : "Please enter a category name.";
          flashType = "error";
        }
      } else if (action === "delete_category") {
        categories = categories.filter((c) => c.slug !== fields.cat_slug);
        writeJson(CATEGORIES_FILE, categories);
        flash = "Category removed.";
      } else if (action === "add") {
        const title = (fields.title || "").trim();
        const category = (fields.category || "Laddugopal Poshak").trim();
        const grp = ["vastra", "shringar", "others"].includes(fields.group) ? fields.group : "vastra";
        const uploaded = saveUploadedImage(files.image_file);
        const image = uploaded || (fields.image_url || "").trim();
        if (!title || !image) {
          flash = "Please provide a product title and upload or enter an image path.";
          flashType = "error";
        } else {
          products.unshift({
            id: "p-" + crypto.randomBytes(3).toString("hex"),
            slug: makeSlug(category),
            title,
            category,
            sub: (fields.sub || "Traditional Collection").trim(),
            group: grp,
            tag: tagMap[grp],
            image,
            is_new_arrival: Boolean(fields.is_new_arrival),
            is_best_seller: Boolean(fields.is_best_seller)
          });
          writeJson(PRODUCTS_FILE, products);
          flash = "New product added successfully!";
        }
      } else if (action === "edit") {
        const uploaded = saveUploadedImage(files.image_file);
        products = products.map((p) => {
          if (p.id !== fields.id) return p;
          const cat = (fields.category || p.category).trim();
          const grp = ["vastra", "shringar", "others"].includes(fields.group) ? fields.group : p.group;
          return {
            ...p,
            title: (fields.title || p.title).trim(),
            category: cat,
            slug: makeSlug(cat),
            sub: (fields.sub ?? p.sub).trim(),
            group: grp,
            tag: tagMap[grp] || "Vastra / Poshak",
            image: uploaded || (fields.image_url || "").trim() || p.image,
            is_new_arrival: Boolean(fields.is_new_arrival),
            is_best_seller: Boolean(fields.is_best_seller)
          };
        });
        writeJson(PRODUCTS_FILE, products);
        flash = "Product updated successfully!";
      } else if (action === "toggle_flag") {
        const flag = fields.flag;
        if (flag === "is_new_arrival" || flag === "is_best_seller") {
          products = products.map((p) => (p.id === fields.id ? { ...p, [flag]: !p[flag] } : p));
          writeJson(PRODUCTS_FILE, products);
          flash = "Product badge updated.";
        }
      } else if (action === "delete") {
        products = products.filter((p) => p.id !== fields.id);
        writeJson(PRODUCTS_FILE, products);
        flash = "Product removed.";
      }
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderDashboardHtml(products, categories, flash, flashType));
  }

  if (pathname === "/admin/categories" || pathname === "/admin/categories.php") {
    if (!isAuth(req)) return redirect(res, "/admin/login.php");
    let categories = readJson(CATEGORIES_FILE, []);
    let flash = "";
    let flashType = "success";
    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const fields = Object.fromEntries(new URLSearchParams(buf.toString("utf8")));
      if (fields.action === "add_category") {
        const name = (fields.cat_name || "").trim();
        const grp = ["vastra", "shringar", "others"].includes(fields.cat_group) ? fields.cat_group : "vastra";
        if (name && !categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          categories.push({ name, slug: makeSlug(name), group: grp });
          writeJson(CATEGORIES_FILE, categories);
          flash = `New category "${name}" added!`;
        } else {
          flash = name ? "Category already exists." : "Please enter a category name.";
          flashType = "error";
        }
      } else if (fields.action === "delete_category") {
        categories = categories.filter((c) => c.slug !== fields.cat_slug);
        writeJson(CATEGORIES_FILE, categories);
        flash = "Category removed.";
      }
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderCategoriesHtml(categories, flash, flashType));
  }

  if (pathname === "/admin/banners" || pathname === "/admin/banners.php") {
    if (!isAuth(req)) return redirect(res, "/admin/login.php");
    let banners = readJson(BANNERS_FILE, []);
    let flash = "";
    let flashType = "success";
    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const ct = req.headers["content-type"] || "";
      let fields = {};
      let files = {};
      if (ct.includes("multipart/form-data")) {
        ({ fields, files } = parseMultipart(buf, ct));
      } else {
        fields = Object.fromEntries(new URLSearchParams(buf.toString("utf8")));
      }
      if (fields.action === "add_banner") {
        const title = (fields.title || "").trim();
        const uploaded = saveUploadedImage(files.image_file);
        const image = uploaded || (fields.image_url || "").trim();
        if (!title || !image) {
          flash = "Please enter a banner heading and upload or enter an image path.";
          flashType = "error";
        } else {
          banners.push({
            id: "b-" + crypto.randomBytes(3).toString("hex"),
            eyebrow: (fields.eyebrow || "SHRI SHYAM ALANKAR PVT LTD.").trim(),
            title,
            subtitle: (fields.subtitle || "Quality is our goodwill ®").trim(),
            btn_text: (fields.btn_text || "Explore Collections").trim(),
            btn_link: (fields.btn_link || "#collections").trim(),
            image
          });
          writeJson(BANNERS_FILE, banners);
          flash = "Banner slide added to homepage carousel!";
        }
      } else if (fields.action === "delete_banner") {
        banners = banners.filter((b) => b.id !== fields.id);
        writeJson(BANNERS_FILE, banners);
        flash = "Banner slide removed.";
      }
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderBannersHtml(banners, flash, flashType));
  }

  if (pathname === "/admin/testimonials" || pathname === "/admin/testimonials.php") {
    if (!isAuth(req)) return redirect(res, "/admin/login.php");
    let items = readJson(TESTIMONIALS_FILE, []);
    let flash = "";
    let flashType = "success";
    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const fields = Object.fromEntries(new URLSearchParams(buf.toString("utf8")));
      if (fields.action === "add_testimonial") {
        const name = (fields.name || "").trim();
        const role = (fields.role || "").trim();
        const quote = (fields.quote || "").trim();
        if (!name || !role || !quote) {
          flash = "Please fill firm name, role/location, and quote.";
          flashType = "error";
        } else {
          items.unshift({
            id: "t-" + crypto.randomBytes(3).toString("hex"),
            name,
            role,
            quote: quote.startsWith("“") ? quote : `“${quote}”`
          });
          writeJson(TESTIMONIALS_FILE, items);
          flash = "Testimonial added!";
        }
      } else if (fields.action === "delete_testimonial") {
        items = items.filter((t) => t.id !== fields.id);
        writeJson(TESTIMONIALS_FILE, items);
        flash = "Testimonial removed.";
      }
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderTestimonialsHtml(items, flash, flashType));
  }

  if (pathname === "/admin/inquiries" || pathname === "/admin/inquiries.php") {
    if (!isAuth(req)) return redirect(res, "/admin/login.php");
    let inquiries = readJson(INQUIRIES_FILE, []);
    let flash = "";
    if (req.method === "POST") {
      const buf = await readBodyBuffer(req);
      const fields = Object.fromEntries(new URLSearchParams(buf.toString("utf8")));
      if (fields.action === "delete_inquiry") {
        inquiries = inquiries.filter((q) => q.id !== fields.id);
        writeJson(INQUIRIES_FILE, inquiries);
        flash = "Inquiry removed.";
      }
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderInquiriesHtml(inquiries, flash));
  }

  // Static file serving
  let relPath = pathname === "/" ? "/index.html" : pathname;
  const fullPath = path.normalize(path.join(ROOT, relPath));
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    return fs.createReadStream(fullPath).pipe(res);
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Shri Shyam Alankar server running on port ${PORT}`);
});
