document.addEventListener("DOMContentLoaded", () => {
  const mobileToggle = document.getElementById("mobileMenuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (mobileToggle && mobileNav) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!isOpen));
      mobileNav.hidden = isOpen;
    });
  }

  const catalog = window.SHYAM_CATALOG || [];
  const groupBtns = document.querySelectorAll(".prod-group-btn");
  const catPillsWrap = document.getElementById("prodCatPills");
  const searchInput = document.getElementById("prodSearch");
  const grid = document.getElementById("prodGrid");
  const countLabel = document.getElementById("prodCountLabel");

  const lightbox = document.getElementById("prodLightbox");
  const lbImg = document.getElementById("lbImg");
  const lbTitle = document.getElementById("lbTitle");
  const lbSub = document.getElementById("lbSub");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");

  const params = new URLSearchParams(window.location.search);
  let activeGroup = params.get("group") || "all";
  let activeCat = params.get("category") || "all";
  let searchQuery = "";
  let visibleItems = [];
  let lbIndex = 0;

  if (activeCat !== "all") {
    const matched = catalog.find((c) => c.slug === activeCat);
    if (matched) activeGroup = matched.group;
  }

  function syncGroupButtons() {
    groupBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.group === activeGroup);
    });
  }

  function renderCategoryPills() {
    const cats = activeGroup === "all" ? catalog : catalog.filter((c) => c.group === activeGroup);
    catPillsWrap.innerHTML = [
      `<button type="button" class="cat-pill ${activeCat === "all" ? "is-active" : ""}" data-cat="all">All (${cats.length})</button>`,
      ...cats.map(
        (c) =>
          `<button type="button" class="cat-pill ${activeCat === c.slug ? "is-active" : ""}" data-cat="${c.slug}">${c.title} (${c.images.length})</button>`
      )
    ].join("");

    catPillsWrap.querySelectorAll(".cat-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        activeCat = pill.dataset.cat || "all";
        renderCategoryPills();
        renderProducts();
      });
    });
  }

  function renderProducts() {
    const q = searchQuery.trim().toLowerCase();
    const list = [];

    catalog.forEach((cat) => {
      if (activeGroup !== "all" && cat.group !== activeGroup) return;
      if (activeCat !== "all" && cat.slug !== activeCat) return;
      if (q && !`${cat.title} ${cat.sub} ${cat.tag}`.toLowerCase().includes(q)) return;

      cat.images.forEach((imgSrc, i) => {
        list.push({
          src: imgSrc,
          title: cat.title,
          sub: `${cat.sub} • Design #${String(i + 1).padStart(2, "0")}`,
          tag: cat.tag
        });
      });
    });

    visibleItems = list;
    countLabel.textContent = `Showing ${list.length} handcrafted design${list.length === 1 ? "" : "s"}`;

    if (!list.length) {
      grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;padding:40px 0;">No designs matched your filter. Try clearing the search.</p>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (item, idx) => `
      <article class="prod-card">
        <div class="prod-card__img-wrap" data-lb="${idx}">
          <img src="${item.src}" alt="${item.title}" loading="lazy" />
          <span class="prod-card__tag">${item.tag}</span>
        </div>
        <div class="prod-card__body">
          <div>
            <h3 class="prod-card__title">${item.title}</h3>
            <p class="prod-card__sub">${item.sub}</p>
          </div>
          <a href="index.html#contact" class="prod-card__btn">Wholesale Inquiry &rarr;</a>
        </div>
      </article>`
      )
      .join("");

    grid.querySelectorAll(".prod-card__img-wrap").forEach((box) => {
      box.addEventListener("click", () => {
        openLightbox(Number(box.dataset.lb || 0));
      });
    });
  }

  function openLightbox(idx) {
    if (!visibleItems.length || !lightbox) return;
    lbIndex = (idx + visibleItems.length) % visibleItems.length;
    const item = visibleItems[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.title;
    lbTitle.textContent = item.title;
    lbSub.textContent = item.sub;
    lightbox.hidden = false;
  }

  lbClose?.addEventListener("click", () => {
    lightbox.hidden = true;
  });

  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.hidden = true;
  });

  lbPrev?.addEventListener("click", () => openLightbox(lbIndex - 1));
  lbNext?.addEventListener("click", () => openLightbox(lbIndex + 1));

  document.addEventListener("keydown", (e) => {
    if (lightbox?.hidden) return;
    if (e.key === "Escape") lightbox.hidden = true;
    if (e.key === "ArrowLeft") openLightbox(lbIndex - 1);
    if (e.key === "ArrowRight") openLightbox(lbIndex + 1);
  });

  groupBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGroup = btn.dataset.group || "all";
      activeCat = "all";
      syncGroupButtons();
      renderCategoryPills();
      renderProducts();
    });
  });

  searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderProducts();
  });

  syncGroupButtons();
  renderCategoryPills();
  renderProducts();
});
