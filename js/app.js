// =========================================================
// PENGENDALI UTAMA: INISIALISASI, KATALOG, ROUTING & MODAL
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  preloadLocalRealMockupPhotos();
  renderCatalogGrid("all");
  renderStudioProductSelectors();
  renderClipartCategoryPills();
  state.studio.clipartResults = [...CLIPART_ITEMS];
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

function setupMobileMenu() {
  const btn = document.getElementById("mobileMenuBtn");
  const menu = document.getElementById("mobileMenu");
  btn.addEventListener("click", () => menu.classList.toggle("hidden"));
}

function hideMobileMenu() {
  document.getElementById("mobileMenu").classList.add("hidden");
}

// =========================================================
// KATALOG PRODUK (PILIHAN PESAN LANGSUNG ATAU DESAIN)
// =========================================================
function filterCatalog(category) {
  state.activeCatalogFilter = category;
  document.querySelectorAll(".catalog-filter-btn").forEach(btn => {
    const isActive = btn.getAttribute("data-filter") === category;
    btn.className = isActive
      ? "catalog-filter-btn px-4 py-2 rounded-xl text-xs font-bold bg-brand-600 text-white whitespace-nowrap transition"
      : "catalog-filter-btn px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:border-brand-500 whitespace-nowrap transition";
  });
  renderCatalogGrid(category);
}

function renderCatalogGrid(category) {
  const grid = document.getElementById("catalogGrid");
  const items = category === "all"
    ? CATALOG_PRODUCTS
    : CATALOG_PRODUCTS.filter(p => p.category === category);

  grid.innerHTML = items.map(item => `
    <article class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col group">
      <div class="relative aspect-[4/5] bg-slate-100 overflow-hidden">
        <img
          src="${item.image}"
          alt="${item.title}"
          loading="lazy"
          onerror="this.src='https://placehold.co/800x1000/e2e8f0/475569?text=Kaos+Sablon+DTF'"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 bg-white/95 backdrop-blur-md text-slate-900 border border-slate-200/80 text-[10px] sm:text-xs font-extrabold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full max-w-[calc(100%-1.25rem)] truncate shadow-2xs">
          ${item.badge}
        </span>
      </div>

      <div class="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
        <div>
          <h3 class="font-bold text-slate-900 text-xs sm:text-base lg:text-lg leading-snug line-clamp-1">${item.title}</h3>
          <p class="text-[11px] sm:text-xs text-slate-600 mt-1 sm:mt-1.5 leading-relaxed line-clamp-2">${item.description}</p>
        </div>

        <div class="pt-2.5 sm:pt-3 border-t border-slate-100 space-y-2.5">
          <div>
            <p class="text-[10px] sm:text-[11px] text-slate-400 font-medium">Estimasi Harga</p>
            <p class="text-xs sm:text-sm lg:text-base font-extrabold text-brand-700 truncate">${item.price}</p>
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
              class="w-full inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 active:scale-[0.99] text-slate-800 font-bold text-[11px] sm:text-xs px-3 py-2.5 rounded-xl transition-all whitespace-nowrap">
              <i data-lucide="pen-tool" class="w-3.5 h-3.5 shrink-0"></i>
              <span>Desain</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  `).join("");

  lucide.createIcons();
}

function selectCatalogDirectOrder(productId) {
  const product = CATALOG_PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  selectColor(product.defaultColor, product.defaultColorHex);
  setStudioSleeve(product.sleeve || "short");

  const notesEl = document.getElementById("designNotes");
  if (notesEl && !notesEl.value.includes(product.specNote)) {
    notesEl.value = product.specNote;
  }

  openOrderFormPage(true);
}

function selectCatalogModel(productId) {
  const product = CATALOG_PRODUCTS.find(p => p.id === productId);
  if (!product) return;
  openDesignStudioPage({ product });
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
    if (!notesEl.value.includes(p.specNote)) {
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
