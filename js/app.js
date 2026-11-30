// =========================================================
// KONSTANTA FALLBACK, STATE UTAMA, SLIDER KATALOG & ORDER WA
// =========================================================
const DEFAULT_HERO_SLIDES = [
  {
    image: "./assets/katalog-1.jpg",
    badge: "KATALOG DTF",
    title: "Kaos Cotton Combed 24s / 30s + Sablon DTF",
    subtitle: "Geser untuk melihat contoh hasil cetak & pilihan model",
    fallbackBg: "#064E3B"
  },
  {
    image: "./assets/katalog-2.jpg",
    badge: "BEST SELLER",
    title: "Paket Kaos Komunitas, Event & Seragam",
    subtitle: "Warna tajam, elastis, dan tahan cuci berkali-kali",
    fallbackBg: "#1E293B"
  },
  {
    image: "./assets/katalog-3.jpg",
    badge: "CUSTOM SATUAN",
    title: "Kaos Lengan Pendek & Lengan Panjang",
    subtitle: "Bebas desain depan, belakang, hingga lengan kiri & kanan",
    fallbackBg: "#312E81"
  }
];

if (typeof SIDE_ORDER === "undefined") {
  window.SIDE_ORDER = ["front", "back", "right", "left"];
}
if (typeof SIDE_LABELS === "undefined") {
  window.SIDE_LABELS = {
    front: "Depan",
    back: "Belakang",
    right: "Lengan Kanan",
    left: "Lengan Kiri"
  };
}
if (typeof ZOOM_STEPS === "undefined") {
  window.ZOOM_STEPS = [0.85, 1.0, 1.25, 1.5, 1.85, 2.2];
}
if (typeof REAL_MOCKUP_ASSET_PATHS === "undefined") {
  window.REAL_MOCKUP_ASSET_PATHS = {
    short: {
      front: "./assets/kaos-pendek-depan.png",
      back: "./assets/kaos-pendek-belakang.png",
      right: "./assets/kaos-pendek-kanan.png",
      left: "./assets/kaos-pendek-kiri.png"
    },
    long: {
      front: "./assets/kaos-panjang-depan.png",
      back: "./assets/kaos-panjang-belakang.png",
      right: "./assets/kaos-panjang-kanan.png",
      left: "./assets/kaos-panjang-kiri.png"
    }
  };
}
if (typeof TSHIRT_COLORS === "undefined") {
  window.TSHIRT_COLORS = [
    { name: "Terracotta", hex: "#C9735B", border: "#9A4E39" },
    { name: "Hitam Jet", hex: "#141414", border: "#000000" },
    { name: "Putih Bersih", hex: "#F8FAFC", border: "#CBD5E1" },
    { name: "Merah Maroon", hex: "#6B1D24", border: "#4A1116" },
    { name: "Navy Dongker", hex: "#1B263B", border: "#0D1522" },
    { name: "Hijau Botol", hex: "#14452F", border: "#0A291B" },
    { name: "Emerald", hex: "#059669", border: "#047857" },
    { name: "Kuning Mustard", hex: "#D97706", border: "#B45309" },
    { name: "Abu Misty", hex: "#94A3B8", border: "#64748B" },
    { name: "Biru Benhur", hex: "#1D4ED8", border: "#1E3A8A" }
  ];
}

function createEmptySideState(defaultY = 390, defaultScale = 50) {
  return {
    img: null,
    imgDataUrl: null,
    imgName: "",
    text: "",
    textFont: "'Montserrat', sans-serif",
    textColor: "#FFFFFF",
    clipart: null,
    x: 450,
    y: defaultY,
    scale: defaultScale,
    realPhotos: {
      short: { img: null, label: "" },
      long: { img: null, label: "" }
    }
  };
}

const state = {
  selectedColor: "Terracotta",
  selectedColorHex: "#C9735B",
  unitPrice: 65000,
  studio: {
    activeSide: "front",
    sleeve: "short",
    activeDrawer: null,
    zoomStepIndex: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    isPanning: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    panStartX: 0,
    panStartY: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1,
    clipartColor: "",
    clipartCategory: "preset",
    clipartResults: [],
    history: [],
    front: createEmptySideState(390, 50),
    back: createEmptySideState(400, 58),
    right: createEmptySideState(325, 38),
    left: createEmptySideState(325, 38)
  }
};

// Offscreen Buffer Canvas & Tekstur Katun untuk Studio
const bufferCanvas = document.createElement("canvas");
bufferCanvas.width = 900;
bufferCanvas.height = 900;
const bufferCtx = bufferCanvas.getContext("2d");

const cottonTexturePattern = (() => {
  const tex = document.createElement("canvas");
  tex.width = 12;
  tex.height = 12;
  const tctx = tex.getContext("2d");
  tctx.fillStyle = "rgba(255,255,255,0.03)";
  tctx.fillRect(0, 0, 6, 6);
  tctx.fillStyle = "rgba(0,0,0,0.03)";
  tctx.fillRect(6, 6, 6, 6);
  return bufferCtx.createPattern(tex, "repeat");
})();

// =========================================================
// HERO FULL-SCREEN SLIDER (TOUCH SWIPE + TOMBOL SAMPING)
// =========================================================
let currentHeroSlideIndex = 0;
let heroAutoSlideTimer = null;

function getHeroSlidesList() {
  if (typeof HERO_CATALOG_SLIDES !== "undefined" && Array.isArray(HERO_CATALOG_SLIDES) && HERO_CATALOG_SLIDES.length > 0) {
    return HERO_CATALOG_SLIDES;
  }
  return DEFAULT_HERO_SLIDES;
}

function buildHeroFallbackSvg(slide) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${slide.fallbackBg || "#064E3B"}"/>
          <stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#g)"/>
      <path d="M470 190 C520 230 680 230 730 190 L880 270 L820 390 L740 355 L740 640 L460 640 L460 355 L380 390 L320 270 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" stroke-width="3"/>
      <text x="600" y="425" fill="rgba(255,255,255,0.65)" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">KATALOG PRODUK (${slide.image.replace("./", "")})</text>
    </svg>
  `;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function initHeroCatalogSlider() {
  const track = document.getElementById("heroCatalogTrack");
  const dotsContainer = document.getElementById("heroCatalogDots");
  if (!track || !dotsContainer) return;

  const slides = getHeroSlidesList();

  track.innerHTML = slides.map((slide) => {
    const fallbackSrc = buildHeroFallbackSvg(slide);
    return `
      <div class="relative w-full h-full shrink-0 snap-center overflow-hidden">
        <img
          src="${slide.image}"
          alt="${slide.title}"
          onerror="this.onerror=null; this.src='${fallbackSrc}';"
          class="w-full h-full object-cover object-center pointer-events-none"
        />
        <div class="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none"></div>
        <div class="absolute bottom-10 inset-x-4 md:inset-x-10 flex items-end justify-between gap-3 pointer-events-none">
          <div class="max-w-xl">
            <span class="inline-block px-2 py-0.5 mb-1.5 rounded bg-brand-600 text-white text-[10px] font-extrabold tracking-wider uppercase">
              ${slide.badge}
            </span>
            <h2 class="text-white text-base md:text-2xl font-extrabold leading-snug drop-shadow">
              ${slide.title}
            </h2>
            <p class="text-white/80 text-xs md:text-sm mt-0.5 line-clamp-1">
              ${slide.subtitle}
            </p>
          </div>
        </div>
      </div>
    `;
  }).join("");

  dotsContainer.innerHTML = slides.map((_, idx) => `
    <button type="button" onclick="goToHeroSlide(${idx})" aria-label="Ke slide ${idx + 1}"
      class="hero-dot h-1.5 rounded-full transition-all ${idx === 0 ? "w-5 bg-white" : "w-1.5 bg-white/50"}">
    </button>
  `).join("");

  track.addEventListener("scroll", () => {
    const slideWidth = track.clientWidth || 1;
    const newIndex = Math.round(track.scrollLeft / slideWidth);
    if (newIndex !== currentHeroSlideIndex && newIndex >= 0 && newIndex < slides.length) {
      currentHeroSlideIndex = newIndex;
      updateHeroDotsUI();
    }
  }, { passive: true });

  track.addEventListener("touchstart", stopHeroAutoSlide, { passive: true });
  track.addEventListener("touchend", startHeroAutoSlide, { passive: true });

  startHeroAutoSlide();
}

function updateHeroDotsUI() {
  document.querySelectorAll(".hero-dot").forEach((dot, idx) => {
    dot.className = idx === currentHeroSlideIndex
      ? "hero-dot h-1.5 w-5 rounded-full bg-white transition-all"
      : "hero-dot h-1.5 w-1.5 rounded-full bg-white/50 transition-all";
  });
}

function goToHeroSlide(index) {
  const track = document.getElementById("heroCatalogTrack");
  if (!track) return;
  const total = getHeroSlidesList().length;
  currentHeroSlideIndex = ((index % total) + total) % total;
  track.scrollTo({
    left: currentHeroSlideIndex * track.clientWidth,
    behavior: "smooth"
  });
  updateHeroDotsUI();
}

function slideHeroCatalog(step) {
  stopHeroAutoSlide();
  goToHeroSlide(currentHeroSlideIndex + step);
  startHeroAutoSlide();
}

function startHeroAutoSlide() {
  stopHeroAutoSlide();
  heroAutoSlideTimer = setInterval(() => {
    goToHeroSlide(currentHeroSlideIndex + 1);
  }, 5000);
}

function stopHeroAutoSlide() {
  if (heroAutoSlideTimer) {
    clearInterval(heroAutoSlideTimer);
    heroAutoSlideTimer = null;
  }
}

// =========================================================
// PILIH WARNA KAOS, PAKET KATALOG & KALKULATOR ORDER
// =========================================================
function selectColor(colorName, colorHex) {
  state.selectedColor = colorName;
  state.selectedColorHex = colorHex;

  const orderColorNameEl = document.getElementById("orderColorName");
  const orderColorHexEl = document.getElementById("orderColorHex");
  if (orderColorNameEl) orderColorNameEl.value = colorName;
  if (orderColorHexEl) orderColorHexEl.value = colorHex;

  document.querySelectorAll(".studio-color-dot").forEach(btn => {
    const isMatch = btn.getAttribute("data-color") === colorName;
    btn.classList.toggle("ring-2", isMatch);
    btn.classList.toggle("ring-offset-2", isMatch);
    btn.classList.toggle("ring-brand-600", isMatch);
  });

  if (typeof updateStudioStatusUI === "function") updateStudioStatusUI();
  if (typeof renderTshirtCanvas === "function") renderTshirtCanvas(true);
}

function selectCatalogPackage(pkgName, unitPrice, sleeveType, frontPos, frontSize) {
  state.unitPrice = unitPrice;
  const pkgInput = document.getElementById("orderPackageName");
  const sleeveSelect = document.getElementById("orderSleeveType");
  const posInput = document.getElementById("frontPrintPosition");
  const sizeInput = document.getElementById("frontPrintSize");

  if (pkgInput) pkgInput.value = pkgName;
  if (sleeveSelect) sleeveSelect.value = sleeveType;
  if (posInput) posInput.value = frontPos;
  if (sizeInput) sizeInput.value = frontSize;
  if (typeof setStudioSleeve === "function") setStudioSleeve(sleeveType);

  recalculateOrderSummary();
  document.getElementById("orderSection")?.scrollIntoView({ behavior: "smooth" });
}

function recalculateOrderSummary() {
  const sizes = ["S", "M", "L", "XL", "XXL", "XXXL"];
  const totalQty = sizes.reduce((sum, sz) => {
    const val = parseInt(document.getElementById(`qty${sz}`)?.value || "0", 10);
    return sum + (isNaN(val) ? 0 : Math.max(0, val));
  }, 0);

  const qtyEl = document.getElementById("totalQtyDisplay");
  const priceEl = document.getElementById("estimatedTotalDisplay");
  if (qtyEl) qtyEl.textContent = `${totalQty} Pcs`;
  if (priceEl) priceEl.textContent = `Rp ${(totalQty * state.unitPrice).toLocaleString("id-ID")}`;
}

function setupOrderFormSubmit() {
  const form = document.getElementById("dtfOrderForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("customerName")?.value.trim() || "-";
    const wa = document.getElementById("customerWhatsapp")?.value.trim() || "-";
    const delivery = document.getElementById("deliveryMethod")?.value || "-";
    const sleeve = document.getElementById("orderSleeveType")?.value === "long" ? "Lengan Panjang" : "Lengan Pendek";
    const color = state.selectedColor;
    const pkg = document.getElementById("orderPackageName")?.value.trim() || "Custom DTF";
    const frontPos = document.getElementById("frontPrintPosition")?.value.trim() || "-";
    const frontSize = document.getElementById("frontPrintSize")?.value.trim() || "-";
    const backPos = document.getElementById("backPrintPosition")?.value.trim() || "-";
    const backSize = document.getElementById("backPrintSize")?.value.trim() || "-";
    const notes = document.getElementById("orderNotes")?.value.trim() || "-";

    const sizes = ["S", "M", "L", "XL", "XXL", "XXXL"];
    const sizeBreakdown = [];
    let totalQty = 0;
    sizes.forEach(sz => {
      const q = parseInt(document.getElementById(`qty${sz}`)?.value || "0", 10) || 0;
      if (q > 0) {
        sizeBreakdown.push(`${sz}: ${q}`);
        totalQty += q;
      }
    });

    if (totalQty <= 0) {
      alert("Masukkan minimal 1 pcs pada salah satu ukuran kaos.");
      return;
    }

    const totalEstimate = `Rp ${(totalQty * state.unitPrice).toLocaleString("id-ID")}`;
    const adminWaNumber = (typeof ADMIN_WHATSAPP_NUMBER !== "undefined" && ADMIN_WHATSAPP_NUMBER)
      ? ADMIN_WHATSAPP_NUMBER
      : "6281234567890";

    const messageLines = [
      `*ORDER CUSTOM KAOS + SABLON DTF*`,
      `Nama: ${name}`,
      `No. WA: ${wa}`,
      `Paket: ${pkg}`,
      `Model & Warna: ${sleeve} - ${color}`,
      `Rincian Ukuran (${totalQty} Pcs): ${sizeBreakdown.join(", ")}`,
      `Sablon Depan: ${frontPos} (${frontSize})`,
      `Sablon Belakang: ${backPos} (${backSize})`,
      `Pengambilan: ${delivery}`,
      `Estimasi Total: ${totalEstimate}`,
      `Catatan: ${notes}`
    ];

    const waUrl = `https://wa.me/${adminWaNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(messageLines.join("\n"))}`;
    window.open(waUrl, "_blank");
  });
}

// =========================================================
// INISIALISASI SAAT HALAMAN DIMUAT
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  initHeroCatalogSlider();
  if (typeof renderStudioProductSelectors === "function") renderStudioProductSelectors();
  if (typeof setupStudioCanvasEvents === "function") setupStudioCanvasEvents();
  if (typeof preloadLocalRealMockupPhotos === "function") preloadLocalRealMockupPhotos();
  selectColor(state.selectedColor, state.selectedColorHex);
  recalculateOrderSummary();
  setupOrderFormSubmit();
  if (window.lucide) lucide.createIcons();
});
