function navigateTo(view) {
  const homeEl = document.getElementById('viewHome');
  const orderEl = document.getElementById('viewOrder');
  if (view === 'order') {
    homeEl.classList.add('hidden');
    orderEl.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    orderEl.classList.add('hidden');
    homeEl.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function toggleMobileSearch(forceState) {
  const overlay = document.getElementById('mobileSearchOverlay');
  const isOpen = !overlay.classList.contains('-translate-y-full');
  const nextState = typeof forceState === 'boolean' ? forceState : !isOpen;
  if (nextState) {
    overlay.classList.remove('-translate-y-full', 'pointer-events-none');
    document.getElementById('mobileSearchInput').focus();
  } else {
    overlay.classList.add('-translate-y-full', 'pointer-events-none');
  }
}

function toggleMobileMenu(forceState) {
  const drawer = document.getElementById('mobileDrawer');
  const nextState = typeof forceState === 'boolean' ? forceState : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !nextState);
}

/* Hero Slider Controls */
function goHeroSlide(index) {
  AppState.heroSlideIndex = index;
  const track = document.getElementById('heroTrack');
  if (track) track.style.transform = `translateX(-${index * 100}%)`;
  document.querySelectorAll('.hero-dot').forEach((dot, i) => {
    dot.className = i === index
      ? 'hero-dot h-2.5 w-7 rounded-full bg-white transition-all cursor-pointer'
      : 'hero-dot h-2.5 w-2.5 rounded-full bg-white/40 transition-all cursor-pointer';
  });
}
function nextHeroSlide() {
  goHeroSlide((AppState.heroSlideIndex + 1) % 2);
}
function prevHeroSlide() {
  goHeroSlide((AppState.heroSlideIndex + 1) % 2);
}

/* Sinkronisasi Data dari Google Apps Script (Anti-Cache & Real-Time) */
function setSyncIndicator(state, text) {
  const dot = document.getElementById('syncStatusDot');
  const label = document.getElementById('syncStatusText');
  const mobLabel = document.getElementById('mobileSyncText');
  if (label) label.textContent = text;
  if (mobLabel) mobLabel.textContent = text;
  if (dot) {
    dot.className = state === 'syncing'
      ? 'inline-block w-2 h-2 rounded-full bg-[#F9BC0B] animate-ping'
      : state === 'error'
        ? 'inline-block w-2 h-2 rounded-full bg-[#e23434]'
        : 'inline-block w-2 h-2 rounded-full bg-emerald-500';
  }
}

async function fetchSyncedStoreData(forceFresh = false) {
  // 1. Tampilkan cache lokal lebih dulu agar layar instan tanpa menunggu
  if (!forceFresh) {
    try {
      const cached = JSON.parse(localStorage.getItem(APP_CONFIG.CACHE_KEY));
      if (cached && Array.isArray(cached.catalog)) {
        applyStorePayload(cached);
      }
    } catch (e) {}
  }

  // 2. Ambil data terbaru langsung dari Google Drive + Google Sheets
  setSyncIndicator('syncing', 'Menyinkronkan Drive & Sheets...');
  try {
    const url = `${APP_CONFIG.GAS_WEB_APP_URL}?action=getAll&_t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json();

    if (data.status === 'success') {
      localStorage.setItem(APP_CONFIG.CACHE_KEY, JSON.stringify(data));
      applyStorePayload(data);
      const timeLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setSyncIndicator('ok', `Tersinkronisasi (${timeLabel} WIB)`);
    } else {
      throw new Error(data.message || 'Gagal sinkronisasi');
    }
  } catch (err) {
    console.error('Sync error:', err);
    setSyncIndicator('error', 'Mode Offline / Periksa URL GAS');
    document.getElementById('catalogSkeleton').classList.add('hidden');
    if (AppState.catalog.length === 0) {
      document.getElementById('catalogEmptyState').classList.remove('hidden');
    }
  }
}

function forceSyncCatalog() {
  fetchSyncedStoreData(true);
}

function applyStorePayload(data) {
  if (data.settings) {
    AppState.settings = { ...AppState.settings, ...data.settings };
    applyDynamicSettings();
  }
  AppState.categories = Array.isArray(data.categories) ? data.categories : [];
  AppState.catalog = Array.isArray(data.catalog) ? data.catalog : [];

  document.getElementById('catalogSkeleton').classList.add('hidden');
  renderDynamicCategories();
  renderCatalogItems();
  recalculateOrder();
}

function applyDynamicSettings() {
  const s = AppState.settings;
  const cleanWa = (s.no_wa || '6281234567890').replace(/[^0-9]/g, '');
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent('Halo Admin ' + s.nama_toko + ', saya ingin tanya seputar sablon DTF.')}`;

  const mapText = {
    brandNameMobile: s.nama_toko,
    brandNameDesktop: s.nama_toko,
    footerBrandName: s.nama_toko,
    footerCopyrightBrand: s.nama_toko,
    footerDescription: s.deskripsi_footer,
    footerAddress: 'Alamat: ' + s.alamat,
    footerHours: 'Jam Buka: ' + s.jam_buka
  };
  Object.entries(mapText).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  });

  const headerHours = document.querySelector('#headerHours span');
  if (headerHours) headerHours.textContent = s.jam_buka;

  const headerLoc = document.querySelector('#headerLocation span');
  if (headerLoc) headerLoc.textContent = s.alamat;

  ['headerWaLink', 'footerWaLink'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.href = waHref;
  });
}

function renderDynamicCategories() {
  const grid = document.getElementById('categoryVisualGrid');
  const pillsDesktop = document.getElementById('categoryFilterPills');
  const pillsMobile = document.getElementById('categoryFilterPillsMobile');
  const countLabel = document.getElementById('categoryCountLabel');

  const cats = AppState.categories;
  if (countLabel) countLabel.textContent = `${cats.length} Kategori • ${AppState.catalog.length} Produk`;

  // Kartu kategori persegi ala Cititex
  if (grid) {
    grid.innerHTML = cats.map(cat => `
      <li onclick="selectCategoryAndScroll('${cat.name}')" class="flex flex-col gap-3 shrink-0 w-[140px] md:w-[190px] xl:flex-1 cursor-pointer group">
        <div class="w-full aspect-square rounded-[8px] overflow-hidden bg-[#F4F5F5] border border-[#ECEDEE]">
          <img src="${cat.thumbnail}" alt="${cat.name}" loading="lazy"
            onerror="this.src='https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=75'"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
        <div class="flex items-center justify-between">
          <h3 class="text-[13px] xl:text-[18px] text-[#2F3133] font-medium">${cat.name}</h3>
          <span class="text-xs text-[#64686D]">${cat.count}</span>
        </div>
      </li>
    `).join('');
  }

  // Filter Pills
  const allNames = ['Semua', ...cats.map(c => c.name)];
  const pillHtml = allNames.map(name => {
    const active = AppState.selectedCategory.toLowerCase() === name.toLowerCase();
    return `<button type="button" onclick="selectCategoryAndScroll('${name}')"
      class="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
        active ? 'bg-[#2F3133] text-white' : 'bg-[#F4F5F5] text-[#64686D] hover:text-[#2F3133]'
      }">${name}</button>`;
  }).join('');

  if (pillsDesktop) pillsDesktop.innerHTML = pillHtml;
  if (pillsMobile) pillsMobile.innerHTML = pillHtml;
}

function selectCategoryAndScroll(categoryName) {
  AppState.selectedCategory = categoryName;
  navigateTo('home');
  renderDynamicCategories();
  renderCatalogItems();
  const sec = document.getElementById('katalogSection');
  if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleSearch(query) {
  AppState.searchQuery = query.trim().toLowerCase();
  renderCatalogItems();
}

function scrollCatalog(direction) {
  const container = document.getElementById('catalogContainer');
  if (!container) return;
  container.scrollBy({ left: direction * 680, behavior: 'smooth' });
}

function renderCatalogItems() {
  const container = document.getElementById('catalogContainer');
  const emptyState = document.getElementById('catalogEmptyState');
  const heading = document.getElementById('catalogHeading');
  if (!container) return;

  const filtered = AppState.catalog.filter(item => {
    const matchCat = AppState.selectedCategory === 'Semua' ||
      item.category.toLowerCase() === AppState.selectedCategory.toLowerCase();
    const matchQuery = !AppState.searchQuery ||
      item.name.toLowerCase().includes(AppState.searchQuery) ||
      item.category.toLowerCase().includes(AppState.searchQuery) ||
      item.description.toLowerCase().includes(AppState.searchQuery);
    return matchCat && matchQuery;
  });

  if (heading) {
    heading.textContent = AppState.selectedCategory === 'Semua'
      ? 'Koleksi Kaus & Sablon DTF'
      : `Kategori: ${AppState.selectedCategory}`;
  }

  if (filtered.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  // Render kartu produk bergaya Cititex (335/440 aspect, badge, spec chips, tanpa simulasi warna)
  container.innerHTML = filtered.map(item => {
    const badgeHtml = item.badge
      ? `<div class="absolute top-2.5 left-2.5 z-10 rounded-sm px-2 py-0.5 text-[10px] xl:text-[12px] font-bold uppercase bg-[#e23434] text-white shadow-xs">${item.badge}</div>`
      : '';

    const specsHtml = (item.specs || []).map(sp =>
      `<div class="px-1.5 py-0.5 bg-[#F4F5F5] rounded-sm text-[#64686D] text-[10px] xl:text-[12px] whitespace-nowrap">${sp}</div>`
    ).join('');

    const safeName = item.name.replace(/'/g, "\\'");

    return `
      <article class="product-slide-card flex flex-col gap-3 xl:gap-4 relative bg-white">
        <div class="w-full rounded-[8px] relative overflow-hidden bg-[#F4F5F5] border border-[#ECEDEE]" style="aspect-ratio: 335/440;">
          ${badgeHtml}
          <img src="${item.imageUrl}" alt="${item.name}" loading="lazy"
            onerror="if(this.src !== '${item.fallbackImageUrl}'){this.src='${item.fallbackImageUrl}';}"
            class="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
        </div>

        <div class="flex flex-col gap-2">
          <div class="flex gap-1 overflow-x-auto scrollbar-hide">${specsHtml}</div>
          <h3 class="text-[13px] xl:text-[16px] text-[#2F3133] leading-snug font-medium line-clamp-1">${item.name}</h3>
          <p class="text-[11px] xl:text-[13px] text-[#64686D] leading-4 xl:leading-5 line-clamp-2">${item.description}</p>
          <div class="text-[14px] xl:text-[16px] font-bold text-[#2F3133]">Rp ${Number(item.price).toLocaleString('id-ID')}</div>

          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button type="button" onclick="openStudioModal('${safeName}')"
              class="py-2 px-2 rounded-full bg-[#2F3133] hover:bg-black text-white text-[11px] xl:text-xs font-semibold text-center transition cursor-pointer">
              Desain Sendiri
            </button>
            <button type="button" onclick='selectProductForOrder(${JSON.stringify({ name: item.name, price: item.price })})'
              class="py-2 px-2 rounded-full border border-[#2F3133] text-[#2F3133] hover:bg-[#F4F5F5] text-[11px] xl:text-xs font-semibold text-center transition cursor-pointer">
              Pesan Kaus
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderFabricColors() {
  const grid = document.getElementById('fabricColorGrid');
  if (!grid) return;
  grid.innerHTML = APP_CONFIG.FABRIC_COLORS.map(c => `
    <div onclick="chooseFabricColor('${c.name}')" class="w-40 md:w-52 xl:w-64 shrink-0 flex flex-col gap-2.5 cursor-pointer group">
      <div class="w-full aspect-[3/4] rounded-[8px] border border-[#E6E6E6] relative overflow-hidden flex items-end p-4 transition-transform duration-300 group-hover:-translate-y-1"
        style="background-color: ${c.hex};">
        <span class="px-2.5 py-1 rounded-md bg-white/90 backdrop-blur-xs text-[#2F3133] text-xs font-bold shadow-xs">${c.name}</span>
      </div>
      <div class="text-xs text-[#64686D]">${c.desc}</div>
    </div>
  `).join('');
}

function chooseFabricColor(colorName) {
  navigateTo('order');
  const select = document.getElementById('orderShirtColor');
  if (select) {
    for (const opt of select.options) {
      if (opt.value.toLowerCase().includes(colorName.toLowerCase())) {
        select.value = opt.value;
        break;
      }
    }
  }
  recalculateOrder();
}

/* Onboarding / Panduan Awal yang Bisa Dilewati */
function openOnboarding() {
  document.getElementById('onboardingModal').classList.remove('hidden');
}

function closeOnboarding(remember) {
  document.getElementById('onboardingModal').classList.add('hidden');
  if (remember) {
    localStorage.setItem(APP_CONFIG.ONBOARDING_KEY, '1');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  renderFabricColors();
  recalculateOrder();
  fetchSyncedStoreData(false);

  // Auto-slide banner tiap 6 detik
  setInterval(nextHeroSlide, 6000);

  // Tampilkan panduan awal hanya pada kunjungan pertama
  if (!localStorage.getItem(APP_CONFIG.ONBOARDING_KEY)) {
    openOnboarding();
  }
});
