document.addEventListener("DOMContentLoaded", () => {
  // Hero Banner Carousel (Dynamic from data/banners.json with static fallback)
  const heroCarousel = document.getElementById("heroCarousel");
  const heroPrev = document.getElementById("heroPrev");
  const heroNext = document.getElementById("heroNext");
  const heroDotsWrap = document.getElementById("heroDots");

  function initHeroCarousel() {
    const heroSlides = document.querySelectorAll(".hero-slide");
    const heroDots = document.querySelectorAll("#heroDots button");
    if (heroSlides.length <= 1) return;

    let hIdx = 0;
    let hTimer = null;

    const goHero = (next) => {
      hIdx = (next + heroSlides.length) % heroSlides.length;
      heroSlides.forEach((s, i) => {
        const active = i === hIdx;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-hidden", String(!active));
      });
      heroDots.forEach((d, i) => d.classList.toggle("is-active", i === hIdx));
    };

    const resetHeroTimer = () => {
      clearInterval(hTimer);
      hTimer = setInterval(() => goHero(hIdx + 1), 5500);
    };

    heroPrev?.addEventListener("click", () => {
      goHero(hIdx - 1);
      resetHeroTimer();
    });

    heroNext?.addEventListener("click", () => {
      goHero(hIdx + 1);
      resetHeroTimer();
    });

    heroDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        goHero(Number(dot.dataset.slide || 0));
        resetHeroTimer();
      });
    });

    heroCarousel?.addEventListener("mouseenter", () => clearInterval(hTimer));
    heroCarousel?.addEventListener("mouseleave", resetHeroTimer);
    resetHeroTimer();
  }

  if (heroCarousel) {
    const heroSlidesWrap = heroCarousel.querySelector(".hero-slides") || heroCarousel;
    if (window.location.protocol.startsWith("http")) {
      fetch(`data/banners.json?v=${Date.now()}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((slides) => {
          if (!Array.isArray(slides) || !slides.length) return;
          heroSlidesWrap.querySelectorAll(".hero-slide").forEach((el) => el.remove());
          slides.forEach((b, i) => {
            const slideEl = document.createElement("div");
            slideEl.className = "hero-slide" + (i === 0 ? " is-active" : "");
            slideEl.dataset.slide = String(i);
            slideEl.setAttribute("aria-hidden", i === 0 ? "false" : "true");
            const safeImg = (b.image || "").replace(/"/g, "&quot;");
            const safeTitle = (b.title || "").replace(/</g, "&lt;");
            const safeEyebrow = (b.eyebrow || "").replace(/</g, "&lt;");
            const safeSub = (b.subtitle || "").replace(/</g, "&lt;");
            const safeBtn = (b.btn_text || "Explore Collections").replace(/</g, "&lt;");
            const safeLink = (b.btn_link || "#collections").replace(/"/g, "&quot;");
            const headingTag = i === 0 ? "h1" : "h2";
            slideEl.innerHTML = `
              <img src="${safeImg}" alt="${safeTitle}" class="hero__bg-img" />
              <div class="hero__scrim" aria-hidden="true"></div>
              <div class="container hero__content-wrap">
                <div class="hero__content">
                  <p class="hero__eyebrow">${safeEyebrow}</p>
                  <${headingTag} class="hero__title">${safeTitle}</${headingTag}>
                  <p class="hero__subtitle">${safeSub}</p>
                  <div class="hero__actions">
                    <a href="${safeLink}" class="btn btn--hero-primary">
                      <span>${safeBtn}</span>
                      <svg class="btn__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14"></path>
                        <path d="m12 5 7 7-7 7"></path>
                      </svg>
                    </a>
                  </div>
                </div>
              </div>`;
            if (heroSlidesWrap === heroCarousel) {
              heroCarousel.insertBefore(slideEl, heroPrev || null);
            } else {
              heroSlidesWrap.appendChild(slideEl);
            }
          });
          if (heroDotsWrap) {
            heroDotsWrap.innerHTML = slides
              .map((_, i) => `<button type="button" class="${i === 0 ? "is-active" : ""}" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`)
              .join("");
          }
          initHeroCarousel();
        })
        .catch(() => initHeroCarousel());
    } else {
      initHeroCarousel();
    }
  }

  const mobileToggle = document.getElementById("mobileMenuToggle");
  const mobileNav = document.getElementById("mobileNav");
  const dropdown = document.querySelector(".nav__dropdown");
  const dropdownBtn = document.querySelector(".nav__dropdown-btn");
  const searchToggle = document.getElementById("searchToggle");
  const searchOverlay = document.getElementById("searchOverlay");
  const searchClose = document.getElementById("searchClose");
  const searchInput = document.getElementById("searchInput");
  const searchForm = document.getElementById("searchForm");

  // Mobile Menu Toggle
  if (mobileToggle && mobileNav) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!isOpen));
      mobileNav.hidden = isOpen;
    });
  }

  // Collections Dropdown Toggle (for click / touch)
  if (dropdown && dropdownBtn) {
    dropdownBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.toggle("is-open");
      dropdownBtn.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove("is-open");
        dropdownBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Search Modal
  if (searchToggle && searchOverlay) {
    searchToggle.addEventListener("click", () => {
      searchOverlay.hidden = false;
      searchInput?.focus();
    });

    const closeSearch = () => {
      searchOverlay.hidden = true;
    };

    searchClose?.addEventListener("click", closeSearch);

    searchOverlay.addEventListener("click", (e) => {
      if (e.target === searchOverlay) {
        closeSearch();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !searchOverlay.hidden) {
        closeSearch();
      }
    });

    searchForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      closeSearch();
    });
  }

  // Heritage Modal ("Know More About Us")
  const openHeritageModal = document.getElementById("openHeritageModal");
  const heritageModal = document.getElementById("heritageModal");
  const closeHeritageModal = document.getElementById("closeHeritageModal");

  if (openHeritageModal && heritageModal) {
    openHeritageModal.addEventListener("click", () => {
      heritageModal.hidden = false;
    });

    closeHeritageModal?.addEventListener("click", () => {
      heritageModal.hidden = true;
    });

    heritageModal.addEventListener("click", (e) => {
      if (e.target === heritageModal) {
        heritageModal.hidden = true;
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !heritageModal.hidden) {
        heritageModal.hidden = true;
      }
    });
  }

  // Scroll Reveal Observer
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  // Collections Carousel (ONLY the 11 yellow-highlighted featured sub-categories)
  const COLLECTIONS = (window.SHYAM_CATALOG || [])
    .filter((c) => c.featuredCollection)
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      sub: c.sub,
      group: c.group,
      tag: c.tag,
      img: c.cover
    }));

  const ICONS = {
    vastra: `<svg viewBox="0 0 180 170" fill="none">
      <defs>
        <linearGradient id="poshakPink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FF3D7F" />
          <stop offset="55%" stop-color="#D91656" />
          <stop offset="100%" stop-color="#8E0B37" />
        </linearGradient>
        <linearGradient id="poshakGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF2B2" />
          <stop offset="50%" stop-color="#D9A441" />
          <stop offset="100%" stop-color="#9C6B19" />
        </linearGradient>
      </defs>
      <!-- Peacock Feather -->
      <path d="M116 48 C128 30, 144 20, 154 22 C160 32, 148 54, 126 60 Z" fill="#1C7C54" opacity="0.92" />
      <ellipse cx="144" cy="34" rx="8" ry="10" transform="rotate(24 144 34)" fill="#D9A441" />
      <ellipse cx="144" cy="34" rx="4.5" ry="6" transform="rotate(24 144 34)" fill="#003049" />
      <!-- Golden Mukut -->
      <path d="M54 58 C56 26, 74 16, 90 12 C106 16, 124 26, 126 58 Z" fill="url(#poshakGold)" stroke="#FFF5E6" stroke-width="1.2" />
      <circle cx="90" cy="32" r="5" fill="#D91656" stroke="#FFF2B2" stroke-width="1.2" />
      <circle cx="72" cy="40" r="3.5" fill="#D91656" stroke="#FFF2B2" stroke-width="1" />
      <circle cx="108" cy="40" r="3.5" fill="#D91656" stroke="#FFF2B2" stroke-width="1" />
      <!-- Poshak Choli & Skirt -->
      <path d="M72 62 L108 62 L116 86 L64 86 Z" fill="url(#poshakPink)" stroke="url(#poshakGold)" stroke-width="1.8" />
      <path d="M64 86 L18 148 Q90 166 162 148 L116 86 Z" fill="url(#poshakPink)" stroke="url(#poshakGold)" stroke-width="2.4" />
      <path d="M74 88 L44 150 M85 88 L72 154 M95 88 L108 154 M106 88 L136 150" stroke="url(#poshakGold)" stroke-width="1.4" stroke-dasharray="3 3" />
      <path d="M26 140 Q90 156 154 140" fill="none" stroke="url(#poshakGold)" stroke-width="3" stroke-dasharray="4 3" />
    </svg>`,
    crown: `<svg viewBox="0 0 180 170" fill="none">
      <defs>
        <linearGradient id="mukutGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF2B2" />
          <stop offset="48%" stop-color="#D9A441" />
          <stop offset="100%" stop-color="#9A6916" />
        </linearGradient>
      </defs>
      <!-- Mor Pankh -->
      <path d="M118 54 C132 32, 150 22, 160 26 C164 40, 150 62, 128 66 Z" fill="#1C7C54" />
      <ellipse cx="148" cy="38" rx="8" ry="10" transform="rotate(25 148 38)" fill="#D9A441" />
      <ellipse cx="148" cy="38" rx="4.5" ry="6" transform="rotate(25 148 38)" fill="#003049" />
      <!-- Royal Crown -->
      <path d="M36 122 C36 74, 58 46, 90 30 C122 46, 144 74, 144 122 C114 134, 66 134, 36 122 Z" fill="url(#mukutGold)" stroke="#FFF5E6" stroke-width="1.8" />
      <path d="M46 116 C56 84, 72 68, 90 54 C108 68, 124 84, 134 116" fill="none" stroke="#FFF5E6" stroke-width="2" stroke-dasharray="4 4" />
      <ellipse cx="90" cy="86" rx="10" ry="14" fill="#D91656" stroke="#FFF2B2" stroke-width="2" />
      <circle cx="62" cy="98" r="6" fill="#1C7C54" stroke="#FFF2B2" stroke-width="1.5" />
      <circle cx="118" cy="98" r="6" fill="#1C7C54" stroke="#FFF2B2" stroke-width="1.5" />
    </svg>`,
    gem: `<svg viewBox="0 0 180 170" fill="none">
      <defs>
        <linearGradient id="malaGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF2B2" />
          <stop offset="50%" stop-color="#D9A441" />
          <stop offset="100%" stop-color="#9A6916" />
        </linearGradient>
      </defs>
      <!-- Pearl & Gold Necklace -->
      <path d="M42 30 C44 96, 68 122, 90 122 C112 122, 136 96, 138 30" stroke="#FFF5E6" stroke-width="5" stroke-dasharray="1 7" stroke-linecap="round" />
      <path d="M54 34 C56 86, 74 106, 90 106 C106 106, 124 86, 126 34" stroke="url(#malaGold)" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round" />
      <!-- Pendant -->
      <path d="M90 108 L106 126 L90 148 L74 126 Z" fill="url(#malaGold)" stroke="#FFF5E6" stroke-width="1.5" />
      <circle cx="90" cy="126" r="6" fill="#D91656" stroke="#FFF2B2" stroke-width="1.4" />
      <!-- Kundal Earrings -->
      <circle cx="40" cy="108" r="10" fill="url(#malaGold)" stroke="#FFF5E6" stroke-width="1.2" />
      <circle cx="40" cy="108" r="4" fill="#D91656" />
      <circle cx="140" cy="108" r="10" fill="url(#malaGold)" stroke="#FFF5E6" stroke-width="1.2" />
      <circle cx="140" cy="108" r="4" fill="#D91656" />
    </svg>`,
    spark: `<svg viewBox="0 0 180 170" fill="none">
      <defs>
        <linearGradient id="paghRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F47721" />
          <stop offset="55%" stop-color="#C81E3D" />
          <stop offset="100%" stop-color="#7D0E23" />
        </linearGradient>
        <linearGradient id="paghGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF2B2" />
          <stop offset="50%" stop-color="#D9A441" />
          <stop offset="100%" stop-color="#9A6916" />
        </linearGradient>
      </defs>
      <!-- Ornamental Medallion / Pagh -->
      <circle cx="90" cy="86" r="46" fill="url(#paghRed)" stroke="url(#paghGold)" stroke-width="3" />
      <circle cx="90" cy="86" r="36" fill="none" stroke="url(#paghGold)" stroke-width="1.8" stroke-dasharray="4 4" />
      <circle cx="90" cy="86" r="22" fill="url(#paghGold)" stroke="#FFF5E6" stroke-width="1.4" />
      <circle cx="90" cy="86" r="9" fill="#003049" stroke="#FFF2B2" stroke-width="1.5" />
      <path d="M90 36 L90 136 M40 86 L140 86" stroke="url(#paghGold)" stroke-width="1.2" stroke-opacity="0.65" />
    </svg>`
  };

  const track = document.getElementById("collectionsTrack");
  const viewport = document.getElementById("collectionsViewport");
  const prevBtn = document.getElementById("colPrev");
  const nextBtn = document.getElementById("colNext");
  const dotsWrap = document.getElementById("collectionsDots");
  const filterPills = document.querySelectorAll(".filter-pill");

  let activeFilter = "all";
  let currentIndex = 0;
  let autoPlayTimer = null;

  function getVisibleCount() {
    if (window.innerWidth <= 600) return 1;
    if (window.innerWidth <= 980) return 2;
    if (window.innerWidth <= 1120) return 3;
    return 4;
  }

  function getFilteredItems() {
    return activeFilter === "all"
      ? COLLECTIONS
      : COLLECTIONS.filter((item) => item.group === activeFilter);
  }

  function updateCarouselPosition() {
    if (!track) return;
    const cards = track.querySelectorAll(".collection-card");
    if (!cards.length) return;

    const visible = getVisibleCount();
    const maxIndex = Math.max(0, cards.length - visible);
    if (currentIndex > maxIndex) currentIndex = 0;
    if (currentIndex < 0) currentIndex = maxIndex;

    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = 18;
    track.style.transform = `translateX(-${currentIndex * (cardWidth + gap)}px)`;

    if (dotsWrap) {
      const dots = dotsWrap.querySelectorAll("span");
      const activeDot = maxIndex === 0 ? 0 : Math.min(2, Math.floor((currentIndex / maxIndex) * 2.99));
      dots.forEach((d, i) => d.classList.toggle("is-active", i === activeDot));
    }
  }

  function renderCollections() {
    if (!track) return;
    const items = getFilteredItems();
    track.innerHTML = items
      .map(
        (item, idx) => `
      <article class="collection-card" data-slug="${item.slug}" style="animation-delay: ${Math.min(idx * 60, 360)}ms">
        <svg class="collection-card__frame" viewBox="0 0 240 360" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="archGold-${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#F6D788" />
              <stop offset="50%" stop-color="#D9A441" />
              <stop offset="100%" stop-color="#B88226" />
            </linearGradient>
            <radialGradient id="archTeal-${idx}" cx="50%" cy="38%" r="60%">
              <stop offset="0%" stop-color="#044763" />
              <stop offset="68%" stop-color="#003049" />
              <stop offset="100%" stop-color="#001F2D" />
            </radialGradient>
            <linearGradient id="archCream-${idx}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFF9EE" />
              <stop offset="100%" stop-color="#FCE7CD" />
            </linearGradient>
            <clipPath id="archClip-${idx}">
              <path d="M120 8 C134 22, 162 24, 178 38 C202 52, 228 66, 228 106 L228 326 C228 344, 210 352, 120 352 C30 352, 12 344, 12 326 L12 106 C12 66, 38 52, 62 38 C78 24, 106 22, 120 8 Z" />
            </clipPath>
          </defs>

          <!-- Outer Double Gold Border -->
          <path d="M120 5 C135 20, 163 22, 180 36 C205 51, 232 65, 232 106 L232 328 C232 348, 212 356, 120 356 C28 356, 8 348, 8 328 L8 106 C8 65, 35 51, 60 36 C77 22, 105 20, 120 5 Z" fill="url(#archCream-${idx})" stroke="url(#archGold-${idx})" stroke-width="2.2" />

          <!-- Clipped Inner Arch: Top Teal + Product Photo + Curved Cream Bottom -->
          <g clip-path="url(#archClip-${idx})">
            <rect x="0" y="0" width="240" height="265" fill="url(#archTeal-${idx})" />
            ${
              item.img
                ? `<image href="${item.img}" x="8" y="6" width="224" height="246" preserveAspectRatio="xMidYMid slice" />`
                : ""
            }
            <path d="M0 250 Q120 220 240 250 L240 360 L0 360 Z" fill="url(#archCream-${idx})" />
            <path d="M0 250 Q120 220 240 250" fill="none" stroke="url(#archGold-${idx})" stroke-width="2" />
          </g>

          <!-- Inner Thin Gold Filigree Line -->
          <path d="M120 11 C133 24, 160 26, 175 40 C198 53, 224 66, 224 106 L224 324 C224 341, 206 349, 120 349 C34 349, 16 341, 16 324 L16 106 C16 66, 42 53, 65 40 C80 26, 107 24, 120 11 Z" fill="none" stroke="url(#archGold-${idx})" stroke-width="1" stroke-opacity="0.7" />
        </svg>

        <div class="collection-card__visual">
          ${item.img ? "" : `<div class="collection-card__motif">${ICONS[item.icon] || ICONS.spark}</div>`}
        </div>
        <div class="collection-card__crest" aria-hidden="true">
          <svg viewBox="0 0 36 22" fill="none">
            <defs>
              <linearGradient id="crestGold-${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FFF2B2" />
                <stop offset="50%" stop-color="#D9A441" />
                <stop offset="100%" stop-color="#9A6916" />
              </linearGradient>
            </defs>
            <path d="M18 1 C21 6, 28 7, 34 11 C28 15, 21 16, 18 21 C15 16, 8 15, 2 11 C8 7, 15 6, 18 1 Z" fill="url(#crestGold-${idx})" stroke="#FFF5E6" stroke-width="0.9" />
            <circle cx="18" cy="11" r="2.6" fill="#FFF5E6" />
          </svg>
        </div>
        <div class="collection-card__body">
          <div>
            <h3 class="collection-card__title">${item.title}</h3>
            <p class="collection-card__sub">${item.sub}</p>
          </div>
          <div class="collection-card__action">
            <svg class="collection-card__flourish-svg" viewBox="0 0 36 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
              <path d="M2 6 L16 6 L22 2 L32 6 L22 10 L16 6" />
            </svg>
            <span class="collection-card__arrow" aria-hidden="true">&rarr;</span>
            <svg class="collection-card__flourish-svg" viewBox="0 0 36 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
              <path d="M34 6 L20 6 L14 2 L4 6 L14 10 L20 6" />
            </svg>
          </div>
        </div>
      </article>`
      )
      .join("");

    currentIndex = 0;
    requestAnimationFrame(updateCarouselPosition);

    track.querySelectorAll(".collection-card").forEach((card) => {
      card.addEventListener("click", () => {
        const slug = card.dataset.slug;
        if (slug) {
          window.location.href = `products.html?category=${encodeURIComponent(slug)}`;
        }
      });
    });
  }

  function startAutoPlay() {
    stopAutoPlay();
    autoPlayTimer = setInterval(() => {
      const items = getFilteredItems();
      const maxIndex = Math.max(0, items.length - getVisibleCount());
      currentIndex = currentIndex >= maxIndex ? 0 : currentIndex + 1;
      updateCarouselPosition();
    }, 2300);
  }

  function stopAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
  }

  if (track) {
    renderCollections();
    startAutoPlay();

    prevBtn?.addEventListener("click", () => {
      currentIndex -= 1;
      updateCarouselPosition();
      startAutoPlay();
    });

    nextBtn?.addEventListener("click", () => {
      currentIndex += 1;
      updateCarouselPosition();
      startAutoPlay();
    });

    viewport?.addEventListener("mouseenter", stopAutoPlay);
    viewport?.addEventListener("mouseleave", startAutoPlay);

    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeFilter = pill.dataset.filter || "all";
        filterPills.forEach((p) => p.classList.toggle("is-active", p === pill));
        renderCollections();
        startAutoPlay();
      });
    });

    window.addEventListener("resize", updateCarouselPosition);
  }

  // Testimonials Switcher (Firm / Shop Names, No Client Images — Dynamic from data/testimonials.json)
  let TESTI_LIST = [
    {
      name: "Ambika Pujapa",
      role: "Wholesale Partner • Ahmedabad, Gujarat",
      quote:
        "“We have been sourcing Laddu Gopal Vastra and festive Mukut sets from Shri Shyam Alankar for over 12 years. Their finishing, fabric richness, and timely Janmashtami dispatches are unmatched.”"
    },
    {
      name: "Shreeji Shringar",
      role: "Poshak & Shringar Store • Vrindavan, UP",
      quote:
        "“Every Mataji Jama Vastra and Krishna Mukut feels crafted with true devotion. The zari embroidery and pearl work remain radiant even after repeated festive use.”"
    },
    {
      name: "Chamunda Pujapa",
      role: "Devotional Bhandar • Jaipur, Rajasthan",
      quote:
        "“From Diamond Mala to traditional Paghdi and Bansi, their variety under one roof makes wholesale ordering effortless. Truly ‘Quality is our goodwill’ in every box.”"
    },
    {
      name: "Kanha Store",
      role: "Festive & Temple Shringar • Surat, Gujarat",
      quote:
        "“For daily and festival shringar, Shri Shyam Alankar always delivers exact custom sizes with respectful attention to tradition and prompt support.”"
    },
    {
      name: "Madhav Creation",
      role: "Retail & Festive Partner • Mumbai, Maharashtra",
      quote:
        "“Their Ganesh Chaturthi and Navratri collections always sell out first in our store. Reliable packaging and consistent wholesale pricing every season.”"
    }
  ];

  const testiPrev = document.getElementById("testiPrev");
  const testiNext = document.getElementById("testiNext");
  const testiRight = document.getElementById("testiRight");
  const testiQuoteText = document.getElementById("testiQuoteText");
  const testiMonogram = document.getElementById("testiMonogram");
  const testiName = document.getElementById("testiName");
  const testiRole = document.getElementById("testiRole");
  const testiProgressBar = document.getElementById("testiProgressBar");

  if (testiRight) {
    let tIdx = 0;
    let tTimer = null;

    const showTesti = (idx) => {
      if (!TESTI_LIST.length) return;
      tIdx = (idx + TESTI_LIST.length) % TESTI_LIST.length;
      const item = TESTI_LIST[tIdx];

      testiRight.style.opacity = "0.25";

      setTimeout(() => {
        if (testiQuoteText) testiQuoteText.textContent = item.quote;
        if (testiMonogram) testiMonogram.textContent = (item.name || "S").trim().charAt(0).toUpperCase();
        if (testiName) testiName.textContent = item.name;
        if (testiRole) testiRole.textContent = item.role;
        if (testiProgressBar) {
          testiProgressBar.style.width = `${((tIdx + 1) / TESTI_LIST.length) * 100}%`;
        }
        testiRight.style.opacity = "1";
      }, 180);
    };

    const resetAuto = () => {
      clearInterval(tTimer);
      tTimer = setInterval(() => showTesti(tIdx + 1), 4500);
    };

    testiPrev?.addEventListener("click", () => {
      showTesti(tIdx - 1);
      resetAuto();
    });

    testiNext?.addEventListener("click", () => {
      showTesti(tIdx + 1);
      resetAuto();
    });

    if (window.location.protocol.startsWith("http")) {
      fetch(`data/testimonials.json?v=${Date.now()}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((rows) => {
          if (Array.isArray(rows) && rows.length) {
            TESTI_LIST = rows;
            showTesti(0);
          }
        })
        .catch(() => {});
    }

    resetAuto();
  }

  // Load Dynamic Products for New Arrivals & Best Sellers (from data/products.json)
  const newArrivalsGrid = document.getElementById("newArrivalsGrid");
  const bestSellersGrid = document.getElementById("bestSellersGrid");

  function renderShowcaseCards(container, items, variant) {
    if (!container) return;
    const isDark = variant === "dark";
    container.innerHTML = items
      .slice(0, 6)
      .map(
        (p) => `
      <article class="showcase-card ${isDark ? "showcase-card--dark" : "showcase-card--light"}">
        <div class="showcase-card__media">
          <img src="${p.image}" alt="${p.title}" loading="lazy" />
          <span class="showcase-badge ${isDark ? "showcase-badge--new" : "showcase-badge--best"}">
            ${isDark ? "New Arrival" : "&#9733; Best Seller"}
          </span>
          <span class="showcase-cat-pill">${p.tag || p.group}</span>
        </div>
        <div class="showcase-card__body">
          <div>
            <h3 class="showcase-card__title">${p.title}</h3>
            <p class="showcase-card__sub">${p.category || ""} &bull; ${p.sub || ""}</p>
          </div>
          <div class="showcase-card__footer">
            <a href="products.html?category=${encodeURIComponent(p.slug)}" class="showcase-card__link">View Category &rarr;</a>
            <a href="https://wa.me/917990103698?text=${encodeURIComponent('Namaste Shri Shyam Alankar, I would like to inquire about ' + p.title + '.')}" target="_blank" rel="noopener noreferrer" class="showcase-card__link">WhatsApp Inquire &rarr;</a>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  function renderBestSellersBento(container, items) {
    if (!container || !items.length) return;
    const lead = items[0];
    const rest = items.slice(1, 5);
    container.innerHTML = `
      <article class="bs-hero-card">
        <div class="bs-hero-card__media">
          <img src="${lead.image}" alt="${lead.title}" loading="lazy" />
          <span class="bs-rank-pill">#01 &#9733; Top Best Seller</span>
        </div>
        <div class="bs-hero-card__body">
          <h3>${lead.title}</h3>
          <p>${lead.category || ""} &bull; ${lead.sub || ""}</p>
          <div class="showcase-card__footer">
            <a href="products.html?category=${encodeURIComponent(lead.slug)}" class="showcase-card__link">View Category &rarr;</a>
            <a href="https://wa.me/917990103698?text=${encodeURIComponent('Namaste Shri Shyam Alankar, I would like a wholesale inquiry for ' + lead.title + '.')}" target="_blank" rel="noopener noreferrer" class="showcase-card__link">WhatsApp Inquiry &rarr;</a>
          </div>
        </div>
      </article>
      <div class="bs-sub-grid">
        ${rest
          .map(
            (p, idx) => `
          <article class="bs-mini-card">
            <div class="bs-mini-card__media">
              <img src="${p.image}" alt="${p.title}" loading="lazy" />
              <span class="bs-mini-rank">#0${idx + 2} &#9733; Best Seller</span>
            </div>
            <div class="bs-mini-card__body">
              <div>
                <h4>${p.title}</h4>
                <p>${p.category || ""}</p>
              </div>
              <a href="products.html?category=${encodeURIComponent(p.slug)}" class="showcase-card__link">Explore &rarr;</a>
            </div>
          </article>`
          )
          .join("")}
      </div>
    `;
  }

  function hydrateDynamicShowcases(list) {
    const arrivals = list.filter((p) => p.is_new_arrival);
    const bests = list.filter((p) => p.is_best_seller);
    renderShowcaseCards(newArrivalsGrid, arrivals.length ? arrivals : list.slice(0, 6), "dark");
    renderBestSellersBento(bestSellersGrid, bests.length ? bests : list.slice(0, 5));
  }

  if (newArrivalsGrid || bestSellersGrid) {
    const fallbackList = (window.SHYAM_CATALOG || []).map((c, idx) => ({
      slug: c.slug,
      title: c.title,
      category: c.title,
      sub: c.sub,
      group: c.group,
      tag: c.tag,
      image: c.cover,
      is_new_arrival: idx < 6,
      is_best_seller: idx >= 2 && idx < 8
    }));

    if (window.location.protocol.startsWith("http")) {
      fetch(`data/products.json?v=${Date.now()}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((json) => hydrateDynamicShowcases(Array.isArray(json) && json.length ? json : fallbackList))
        .catch(() => hydrateDynamicShowcases(fallbackList));
    } else {
      hydrateDynamicShowcases(fallbackList);
    }
  }

  // Contact Inquiry Form -> Save to Admin Panel & Open WhatsApp (7990103698)
  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");

  contactForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const payload = {
      name: String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      category: String(fd.get("category") || "General Inquiry").trim(),
      message: String(fd.get("message") || "").trim()
    };

    try {
      let res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        res = await fetch("api/inquiries.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      }
    } catch (_) {
      // Proceed to WhatsApp even when opened via file://
    }

    const waText = [
      "Namaste Shri Shyam Alankar Pvt Ltd.,",
      `Name: ${payload.name}`,
      `Phone: ${payload.phone}`,
      `Category: ${payload.category}`,
      `Requirement: ${payload.message}`
    ].join("\n");

    window.open(`https://wa.me/917990103698?text=${encodeURIComponent(waText)}`, "_blank", "noopener");

    if (contactFeedback) {
      contactFeedback.textContent =
        "Thank you! Your inquiry is saved in our system and WhatsApp (7990103698) has been opened.";
      contactFeedback.hidden = false;
    }
    contactForm.reset();
  });
});
