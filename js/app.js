// =========================================================
// PENGENDALI UTAMA: INISIALISASI, HERO CITITEX, KATALOG DRIVE, ROUTING & MODAL
// =========================================================
const heroPreviewImages = {
  short: null,
  long: null
};

const catalogCardColorSelection = {};
let liveCatalogProducts = [];
let isCatalogLoading = true;
let catalogLoadError = "";

document.addEventListener("DOMContentLoaded", () => {
  preloadLocalRealMockupPhotos();
  initHeroCititexShowcase();
  renderCatalogGrid("all"); // Tampilkan skeleton loading saat pertama kali buka web
  loadCatalogFromGAS();     // Langsung tarik foto katalog dari Google Drive
  renderStudioProductSelectors();
  renderClipartGrid();
  renderOrderColorSwatches();
  renderSizeMatrices();
  setupPrintSideListeners();
  setupStudioCanvasEvents();
  setupDropzone();
  setupCurrencyFormatters();
  setupValidationAndSubmit();
  setupMobileMenu();
  setupRouting();
  applyCanvasZoomTransform();
  updateStudioStatusUI();
  renderTshirtCanvas(true);
  lucide.createIcons();
});

// =========================================================
// SINKRONISASI KATALOG LANGSUNG DARI GOOGLE DRIVE & SPREADSHEET
// =========================================================
async function loadCatalogFromGAS() {
  isCatalogLoading = true;
  catalogLoadError = "";
  renderCatalogGrid(state.activeCatalogFilter || "all");

  if (!GAS_WEB_APP_URL || GAS_WEB_APP_URL === "URL_WEB_APP_GAS_ANDA") {
    isCatalogLoading = false;
    liveCatalogProducts = [];
    catalogLoadError = "URL_NOT_SET";
    renderCatalogGrid(state.activeCatalogFilter || "all");
    return;
  }

  try {
    const res = await fetch(`${GAS_WEB_APP_URL}?action=getCatalog&_t=${Date.now()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();

    if (data && data.status === "success" && Array.isArray(data.catalog)) {
      liveCatalogProducts = data.catalog;
      isCatalogLoading = false;
      catalogLoadError = "";
      renderCatalogGrid(state.activeCatalogFilter || "all");
    } else {
      throw new Error(data && data.message ? data.message : "Format data katalog tidak valid");
    }
  } catch (err) {
    console.error("Gagal memuat katalog dari Google Drive:", err);
    liveCatalogProducts = [];
    isCatalogLoading = false;
    catalogLoadError = "FETCH_ERROR";
    renderCatalogGrid(state.activeCatalogFilter || "all");
  }
}

function formatCatalogPriceDisplay(rawPrice) {
  if (typeof rawPrice === "number" && !isNaN(rawPrice)) {
    return "Rp " + Math.round(rawPrice).toLocaleString("id-ID");
  }
  const str = String(rawPrice || "").replace(/^Mulai\s+/i, "").trim();
  if (!str) return "Rp 65.000";
  const digits = str.replace(/\D/g, "");
  if (!digits) return str;
  return "Rp " + parseInt(digits, 10).toLocaleString("id-ID");
}

function handleCatalogImageFallback(imgEl, fileId) {
  const step = imgEl.getAttribute("data-fallback-step") || "0";
  if (step === "0" && fileId) {
    imgEl.setAttribute("data-fallback-step", "1");
    imgEl.src = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
    return;
  }
  imgEl.onerror = null;
  imgEl.src = "https://placehold.co/800x1000/e2e8f0/475569?text=Foto+Produk+DTF";
}

function setupMobileMenu() {
  const btn = document.getElementById("mobileMenuBtn");
  const menu = document.getElementById("mobileMenu");
  btn.addEventListener("click", () => menu.classList.toggle("hidden"));
}

function hideMobileMenu() {
  document.getElementById("mobileMenu").classList.add("hidden");
}

// =========================================================
// HERO INTERACTIVE CITITEX SHOWCASE (LIVE WARNA & MODEL LENGAN)
// =========================================================
function initHeroCititexShowcase() {
  ["short", "long"].forEach(sleeveType => {
    const src = REAL_MOCKUP_ASSET_PATHS[sleeveType].front;
    const img = new Image();
    img.onload = () => {
      heroPreviewImages[sleeveType] = img;
      renderHeroCititexCanvas();
    };
    img.onerror = () => {
      const fallbackSrc = src.replace("./assets/", "./");
      const fb = new Image();
      fb.onload = () => {
        heroPreviewImages[sleeveType] = fb;
        renderHeroCititexCanvas();
      };
      fb.onerror = () => {};
      fb.src = fallbackSrc;
    };
    img.src = src;
  });

  renderHeroColorSwatches();
  syncHeroShowcaseUI();
  renderHeroCititexCanvas();
}

function renderHeroColorSwatches() {
  const container = document.getElementById("heroColorSwatches");
  if (!container) return;

  container.innerHTML = TSHIRT_COLORS.map(c => {
    const isSelected = c.name === state.selectedColor;
    return `
      <button
        type="button"
        onclick="selectHeroPreviewColor('${c.name}', '${c.hex}')"
        title="${c.name}"
        aria-label="Pilih warna ${c.name}"
        data-hero-color="${c.name}"
        class="hero-swatch-btn cititex-swatch-dot w-6 h-6 sm:w-7 sm:h-7 rounded-full shrink-0 ${
          isSelected ? "ring-2 ring-offset-2 ring-slate-900 scale-110" : "opacity-90 hover:opacity-100"
        }"
        style="background-color:${c.hex}; border: 1.5px solid ${c.border};">
      </button>
    `;
  }).join("");
}

function selectHeroPreviewColor(colorName, hexCode) {
  selectColor(colorName, hexCode);
  syncHeroShowcaseUI();
  renderHeroCititexCanvas();
}

function setHeroPreviewSleeve(sleeveType) {
  setStudioSleeve(sleeveType);
  syncHeroShowcaseUI();
  renderHeroCititexCanvas();
}

function syncHeroShowcaseUI() {
  const activeColorEl = document.getElementById("heroActiveColorName");
  if (activeColorEl) activeColorEl.textContent = state.selectedColor;

  const activeSleeveEl = document.getElementById("heroActiveSleeveLabel");
  if (activeSleeveEl) {
    activeSleeveEl.textContent = state.studio.sleeve === "long" ? "Lengan Panjang" : "Lengan Pendek";
  }

  const shortBtn = document.getElementById("heroSleeveShortBtn");
  const longBtn = document.getElementById("heroSleeveLongBtn");
  if (shortBtn && longBtn) {
    const isShort = state.studio.sleeve === "short";
    shortBtn.className = isShort
      ? "px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-slate-900 text-white shadow-2xs transition"
      : "px-3 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 hover:text-slate-900 transition";
    longBtn.className = !isShort
      ? "px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-slate-900 text-white shadow-2xs transition"
      : "px-3 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 hover:text-slate-900 transition";
  }

  document.querySelectorAll(".hero-swatch-btn").forEach(btn => {
    const isMatch = btn.getAttribute("data-hero-color") === state.selectedColor;
    btn.classList.toggle("ring-2", isMatch);
    btn.classList.toggle("ring-offset-2", isMatch);
    btn.classList.toggle("ring-slate-900", isMatch);
    btn.classList.toggle("scale-110", isMatch);
  });
}

function renderHeroCititexCanvas() {
  const canvas = document.getElementById("heroPreviewCanvas");
  const fallbackImg = document.getElementById("heroFallbackImg");
  if (!canvas) return;

  const sleeveType = state.studio.sleeve || "short";
  const photo =
    heroPreviewImages[sleeveType] ||
    (state.studio.front && state.studio.front.realPhotos[sleeveType].img);

  if (!photo) {
    canvas.classList.add("hidden");
    if (fallbackImg) fallbackImg.classList.remove("hidden");
    return;
  }

  canvas.classList.remove("hidden");
  if (fallbackImg) fallbackImg.classList.add("hidden");

  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const shirtHex = state.selectedColorHex || "#C9735B";
  const darkShirt = typeof isColorDark === "function" ? isColorDark(shirtHex) : false;

  const pad = 26;
  const maxBox = W - pad * 2;
  const ratio = Math.min(maxBox / (photo.naturalWidth || 1), maxBox / (photo.naturalHeight || 1));
  const drawW = photo.naturalWidth * ratio;
  const drawH = photo.naturalHeight * ratio;
  const drawX = (W - drawW) / 2;
  const drawY = (H - drawH) / 2;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.drawImage(photo, drawX, drawY, drawW, drawH);

  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = shirtHex;
  ctx.fillRect(0, 0, W, H);

  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = darkShirt ? 0.80 : 1.0;
  ctx.drawImage(photo, drawX, drawY, drawW, drawH);

  if (darkShirt) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.14;
    ctx.drawImage(photo, drawX, drawY, drawW, drawH);
  }
  ctx.restore();
}

// =========================================================
// KATALOG PRODUK LIVE GOOGLE DRIVE (TANPA DATA DUMMY)
// =========================================================
function filterCatalog(category) {
  state.activeCatalogFilter = category;
  document.querySelectorAll(".catalog-filter-btn").forEach(btn => {
    const isActive = btn.getAttribute("data-filter") === category;
    btn.className = isActive
      ? "catalog-filter-btn px-4 py-2 rounded-full text-xs font-extrabold bg-slate-900 text-white whitespace-nowrap transition shadow-2xs"
      : "catalog-filter-btn px-4 py-2 rounded-full text-xs font-bold bg-white text-slate-600 border border-slate-200 hover:border-slate-400 hover:text-slate-900 whitespace-nowrap transition";
  });
  renderCatalogGrid(category);
}

function selectCatalogCardColor(productId, colorName, colorHex, evt) {
  if (evt) evt.stopPropagation();
  catalogCardColorSelection[productId] = { name: colorName, hex: colorHex };

  const labelEl = document.getElementById(`cardColorName_${productId}`);
  if (labelEl) labelEl.textContent = colorName;

  const pillDotEl = document.getElementById(`cardColorDot_${productId}`);
  if (pillDotEl) pillDotEl.style.backgroundColor = colorHex;

  document.querySelectorAll(`.card-swatch-${productId}`).forEach(btn => {
    const isMatch = btn.getAttribute("data-swatch-name") === colorName;
    btn.classList.toggle("ring-2", isMatch);
    btn.classList.toggle("ring-offset-1", isMatch);
    btn.classList.toggle("ring-slate-900", isMatch);
    btn.classList.toggle("scale-110", isMatch);
  });
}

function renderCatalogGrid(category) {
  const grid = document.getElementById("catalogGrid");
  if (!grid) return;

  // 1. State sedang mengambil foto dari Google Drive saat pertama kali masuk web
  if (isCatalogLoading) {
    grid.innerHTML = Array.from({ length: 4 }).map(() => `
      <div class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col animate-pulse">
        <div class="aspect-[4/5] bg-slate-200/80 flex items-center justify-center">
          <div class="text-center px-4">
            <div class="w-8 h-8 rounded-full border-2 border-slate-400 border-t-transparent animate-spin mx-auto mb-2"></div>
            <p class="text-[11px] font-semibold text-slate-500">Memuat foto dari Drive...</p>
          </div>
        </div>
        <div class="p-4 space-y-3">
          <div class="flex gap-1.5">
            <span class="w-4 h-4 rounded-full bg-slate-200"></span>
            <span class="w-4 h-4 rounded-full bg-slate-200"></span>
            <span class="w-4 h-4 rounded-full bg-slate-200"></span>
          </div>
          <div class="h-4 bg-slate-200 rounded w-3/4"></div>
          <div class="h-3 bg-slate-200 rounded w-full"></div>
          <div class="pt-2 border-t border-slate-100 flex justify-between items-center">
            <div class="h-5 bg-slate-200 rounded w-24"></div>
            <div class="h-4 bg-slate-200 rounded w-14"></div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div class="h-9 bg-slate-200 rounded-xl"></div>
            <div class="h-9 bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    `).join("");
    return;
  }

  // 2. State URL GAS belum diisi di config.js
  if (catalogLoadError === "URL_NOT_SET") {
    grid.innerHTML = `
      <div class="col-span-full py-12 px-4 text-center bg-white rounded-2xl border border-amber-200">
        <p class="text-sm font-extrabold text-slate-800">Koneksi Google Drive Belum Dihubungkan</p>
        <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">Masukkan URL Web App Google Apps Script Anda pada variabel <code class="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-700">GAS_WEB_APP_URL</code> di file <code class="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-700">js/config.js</code>.</p>
      </div>
    `;
    return;
  }

  // 3. State gagal terhubung ke GAS / jaringan bermasalah
  if (catalogLoadError === "FETCH_ERROR") {
    grid.innerHTML = `
      <div class="col-span-full py-12 px-4 text-center bg-white rounded-2xl border border-slate-200">
        <p class="text-sm font-extrabold text-slate-800">Gagal Memuat Katalog dari Google Drive</p>
        <p class="text-xs text-slate-500 mt-1">Pastikan deployment Google Apps Script diatur ke akses "Siapa saja (Anyone)".</p>
        <button type="button" onclick="loadCatalogFromGAS()" class="mt-4 inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
          <span>Muat Ulang dari Drive</span>
        </button>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  const items = category === "all"
    ? liveCatalogProducts
    : liveCatalogProducts.filter(p => p.category === category);

  // 4. State folder Google Drive belum berisi foto produk
  if (!items || items.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-12 px-4 text-center bg-white rounded-2xl border border-slate-200">
        <p class="text-sm font-extrabold text-slate-800">Belum Ada Foto Produk di Katalog Google Drive</p>
        <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">Unggah foto kaos ke subfolder <strong>satuan</strong>, <strong>komunitas</strong>, atau <strong>longsleeve</strong> di folder Google Drive <strong>KaosCraft_DB/Katalog_Produk</strong> untuk menampilkannya secara otomatis di sini.</p>
        <button type="button" onclick="loadCatalogFromGAS()" class="mt-4 inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl transition">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
          <span>Cek Ulang Folder Drive</span>
        </button>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  // 5. Render kartu produk asli dari Google Drive & Spreadsheet
  const quickSwatches = TSHIRT_COLORS.slice(0, 6);

  grid.innerHTML = items.map(item => {
    const chosen = catalogCardColorSelection[item.id] || {
      name: item.defaultColor || "Hitam Jet Black",
      hex: item.defaultColorHex || "#18181B"
    };
    const sleeveTag = item.sleeve === "long" ? "Lengan Panjang" : "Lengan Pendek";
    const displayPrice = formatCatalogPriceDisplay(item.price);
    const fileIdAttr = item.fileId || "";

    const swatchDotsHtml = quickSwatches.map(sw => {
      const isSelected = sw.name === chosen.name;
      return `
        <button
          type="button"
          onclick="selectCatalogCardColor('${item.id}', '${sw.name}', '${sw.hex}', event)"
          data-swatch-name="${sw.name}"
          title="${sw.name}"
          aria-label="Warna ${sw.name}"
          class="card-swatch-${item.id} cititex-swatch-dot w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-full shrink-0 ${
            isSelected ? "ring-2 ring-offset-1 ring-slate-900 scale-110" : "opacity-85 hover:opacity-100"
          }"
          style="background-color:${sw.hex}; border: 1px solid ${sw.border};">
        </button>
      `;
    }).join("");

    return `
      <article class="cititex-product-card bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-lg hover:border-slate-300 flex flex-col group">
        <div class="relative aspect-[4/5] bg-[#F4F5F7] overflow-hidden">
          <img
            src="${item.image}"
            alt="${item.title}"
            loading="lazy"
            data-fallback-step="0"
            onerror="handleCatalogImageFallback(this, '${fileIdAttr}')"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          <span class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 bg-white/95 backdrop-blur-md text-slate-900 border border-slate-200/80 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-1 rounded-full max-w-[calc(100%-3.5rem)] truncate shadow-2xs">
            ${item.badge}
          </span>

          <button
            type="button"
            onclick="selectCatalogModel('${item.id}')"
            title="Buka di Studio Desain 4 Sisi"
            aria-label="Desain ${item.title} di Studio"
            class="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 w-8 h-8 rounded-full bg-white/95 hover:bg-slate-900 text-slate-800 hover:text-white border border-slate-200/80 flex items-center justify-center shadow-2xs transition">
            <i data-lucide="pen-tool" class="w-3.5 h-3.5"></i>
          </button>

          <div class="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
            <span class="inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-700 border border-slate-200/80 shadow-2xs truncate">
              <span id="cardColorDot_${item.id}" class="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300" style="background-color:${chosen.hex};"></span>
              <span id="cardColorName_${item.id}" class="truncate">${chosen.name}</span>
            </span>
            <span class="hidden sm:inline-block bg-slate-900/85 text-white px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap">
              ${sleeveTag}
            </span>
          </div>
        </div>

        <div class="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-2">
            <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
              ${swatchDotsHtml}
            </div>

            <div>
              <h3 class="font-extrabold text-slate-900 text-xs sm:text-base leading-snug line-clamp-1">${item.title}</h3>
              <p class="text-[11px] sm:text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">${item.description}</p>
            </div>
          </div>

          <div class="pt-2.5 border-t border-slate-100 space-y-2.5">
            <div class="flex items-baseline justify-between gap-2">
              <div>
                <p class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Mulai Dari</p>
                <p class="text-xs sm:text-sm lg:text-base font-extrabold text-slate-900">${displayPrice}<span class="text-[10px] font-medium text-slate-400"> /pcs</span></p>
              </div>
              <span class="text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200">
                Min. 1 Pcs
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                onclick="selectCatalogDirectOrder('${item.id}')"
                class="w-full inline-flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-[11px] sm:text-xs px-3 py-2.5 rounded-xl transition-all whitespace-nowrap">
                <i data-lucide="file-up" class="w-3.5 h-3.5 shrink-0"></i>
                <span>Pesan Langsung</span>
              </button>

              <button
                type="button"
                onclick="selectCatalogModel('${item.id}')"
                class="w-full inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-900 hover:text-white active:scale-[0.99] text-slate-800 font-bold text-[11px] sm:text-xs px-3 py-2.5 rounded-xl transition-all whitespace-nowrap">
                <i data-lucide="pen-tool" class="w-3.5 h-3.5 shrink-0"></i>
                <span>Desain</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join("");

  lucide.createIcons();
}

function selectCatalogDirectOrder(productId) {
  const product = liveCatalogProducts.find(p => p.id === productId);
  if (!product) return;

  const chosen = catalogCardColorSelection[productId] || {
    name: product.defaultColor,
    hex: product.defaultColorHex
  };

  selectColor(chosen.name, chosen.hex);
  setStudioSleeve(product.sleeve || "short");

  const notesEl = document.getElementById("designNotes");
  if (notesEl && product.specNote && !notesEl.value.includes(product.specNote)) {
    notesEl.value = product.specNote;
  }

  openOrderFormPage(true);
}

function selectCatalogModel(productId) {
  const product = liveCatalogProducts.find(p => p.id === productId);
  if (!product) return;

  const chosen = catalogCardColorSelection[productId] || {
    name: product.defaultColor,
    hex: product.defaultColorHex
  };

  openDesignStudioPage({
    product: {
      ...product,
      defaultColor: chosen.name,
      defaultColorHex: chosen.hex
    }
  });
}

// =========================================================
// ROUTING 3 HALAMAN TERPISAH
// =========================================================
function setupRouting() {
  const hash = window.location.hash;
  if (hash === "#design") {
    openDesignStudioPage(null, false);
  } else if (hash === "#order") {
    openOrderFormPage(false);
  }

  window.addEventListener("hashchange", () => {
    const h = window.location.hash;
    if (h === "#design") {
      if (state.currentView !== "design") openDesignStudioPage(null, false);
    } else if (h === "#order") {
      if (state.currentView !== "order") openOrderFormPage(false);
    } else {
      if (state.currentView !== "storefront") {
        const targetId = h ? h.substring(1) : null;
        openStorefrontPage(targetId, false);
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeStudioDrawer();
      closeSizeChartModal();
      closeTutorialModal();
    }
  });
}

function setGlobalChromeVisibility(isVisible) {
  document.getElementById("globalTopPromoBar").classList.toggle("hidden", !isVisible);
  document.getElementById("globalMainHeader").classList.toggle("hidden", !isVisible);
  document.getElementById("globalMainFooter").classList.toggle("hidden", !isVisible);
}

function openStorefrontPage(targetSectionId = null, pushHash = true) {
  hideMobileMenu();
  closeStudioDrawer();
  state.currentView = "storefront";

  setGlobalChromeVisibility(true);
  document.getElementById("designStudioView").classList.add("hidden");
  document.getElementById("orderPageView").classList.add("hidden");
  document.getElementById("storefrontView").classList.remove("hidden");

  syncHeroShowcaseUI();
  renderHeroCititexCanvas();

  if (pushHash) {
    const newUrl = targetSectionId ? `#${targetSectionId}` : window.location.pathname + window.location.search;
    history.pushState(null, "", newUrl);
  }

  if (targetSectionId) {
    const targetEl = document.getElementById(targetSectionId);
    if (targetEl) {
      setTimeout(() => targetEl.scrollIntoView({ behavior: "smooth" }), 50);
      return;
    }
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openDesignStudioPage(options = null, pushHash = true) {
  hideMobileMenu();
  state.currentView = "design";

  setGlobalChromeVisibility(false);
  document.getElementById("storefrontView").classList.add("hidden");
  document.getElementById("orderPageView").classList.add("hidden");
  document.getElementById("designStudioView").classList.remove("hidden");

  if (options && options.product) {
    const p = options.product;
    selectColor(p.defaultColor, p.defaultColorHex);
    setStudioSleeve(p.sleeve || "short");
    const notesEl = document.getElementById("designNotes");
    if (p.specNote && !notesEl.value.includes(p.specNote)) {
      notesEl.value = p.specNote;
    }
  }

  if (pushHash) {
    history.pushState(null, "", "#design");
  }

  updateStudioStatusUI();
  renderTshirtCanvas(true);
  lucide.createIcons();
}

function openOrderFormPage(pushHash = true) {
  hideMobileMenu();
  closeStudioDrawer();
  state.currentView = "order";

  setGlobalChromeVisibility(true);
  document.getElementById("storefrontView").classList.add("hidden");
  document.getElementById("designStudioView").classList.add("hidden");
  document.getElementById("orderPageView").classList.remove("hidden");

  if (!document.getElementById("orderSuccessView").classList.contains("hidden")) {
    resetOrderPage(false);
  }

  updateOrderSummaryCardMode();

  if (pushHash) {
    history.pushState(null, "", "#order");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
  lucide.createIcons();
}

// =========================================================
// MODAL PANDUAN UKURAN & MODAL BANTUAN
// =========================================================
function openSizeChartModal() {
  document.getElementById("sizeChartModal").classList.remove("hidden");
  document.body.classList.add("overflow-hidden");
  lucide.createIcons();
}

function closeSizeChartModal() {
  document.getElementById("sizeChartModal").classList.add("hidden");
  document.body.classList.remove("overflow-hidden");
}

function openTutorialModal() {
  hideMobileMenu();
  const miniBadge = document.getElementById("helpMiniPopupBadge");
  if (miniBadge) miniBadge.classList.add("hidden");

  state.tutorialStep = 0;
  renderTutorialStep();
  document.getElementById("tutorialModal").classList.remove("hidden");
  document.body.classList.add("overflow-hidden");
}

function closeTutorialModal() {
  document.getElementById("tutorialModal").classList.add("hidden");
  document.body.classList.remove("overflow-hidden");
}

function changeTutorialStep(delta) {
  const nextStep = state.tutorialStep + delta;
  if (nextStep < 0) return;
  if (nextStep >= TUTORIAL_STEPS.length) {
    closeTutorialModal();
    return;
  }
  state.tutorialStep = nextStep;
  renderTutorialStep();
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[state.tutorialStep];
  const total = TUTORIAL_STEPS.length;

  document.getElementById("tutorialProgressBars").innerHTML = TUTORIAL_STEPS.map((_, idx) => `
    <div class="h-1.5 flex-1 rounded-full transition-all duration-300 ${idx <= state.tutorialStep ? "bg-brand-600" : "bg-slate-200"}"></div>
  `).join("");

  document.getElementById("tutorialStepBody").innerHTML = `
    <div class="w-16 h-16 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shadow-sm">
      <i data-lucide="${step.icon}" class="w-8 h-8"></i>
    </div>
    <span class="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
      ${step.badge}
    </span>
    <h4 class="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">${step.title}</h4>
    <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${step.desc}</p>
  `;

  document.getElementById("tutorialStepCounter").textContent = `${state.tutorialStep + 1} / ${total}`;
  document.getElementById("tutorialPrevBtn").disabled = state.tutorialStep === 0;
  document.getElementById("tutorialNextLabel").textContent = state.tutorialStep === total - 1 ? "Selesai" : "Lanjut";

  lucide.createIcons();
}
