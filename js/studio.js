// =========================================================
// MESIN STUDIO DESAIN 4 SISI, CLIP ART INLINE SVG & MULTI-ZOOM
// =========================================================
let clipartSearchDebounceTimer = null;

function preloadLocalRealMockupPhotos() {
  ["short", "long"].forEach(sleeveType => {
    SIDE_ORDER.forEach(side => {
      const assetUrl = REAL_MOCKUP_ASSET_PATHS[sleeveType][side];
      if (!assetUrl) return;
      const img = new Image();
      img.onload = () => {
        state.studio[side].realPhotos[sleeveType].img = img;
        state.studio[side].realPhotos[sleeveType].label = assetUrl.replace("./assets/", "");
        updateRealPhotoStatusUI();
        renderTshirtCanvas(true);
      };
      img.onerror = () => {
        const fallbackUrl = assetUrl.replace("./assets/", "./");
        if (fallbackUrl === assetUrl) return;
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          state.studio[side].realPhotos[sleeveType].img = fallbackImg;
          state.studio[side].realPhotos[sleeveType].label = fallbackUrl.replace("./", "");
          updateRealPhotoStatusUI();
          renderTshirtCanvas(true);
        };
        fallbackImg.onerror = () => {};
        fallbackImg.src = fallbackUrl;
      };
      img.src = assetUrl;
    });
  });
}

function hasSideArtwork(side) {
  const s = state.studio[side];
  return Boolean(s.img || (s.text && s.text.trim().length > 0) || s.clipart);
}

function hasAnyStudioArtwork() {
  return SIDE_ORDER.some(side => hasSideArtwork(side));
}

function snapshotStudioHistory() {
  const side = state.studio.activeSide;
  const s = state.studio[side];
  state.studio.history.push({
    side,
    x: s.x,
    y: s.y,
    scale: s.scale,
    text: s.text,
    clipart: s.clipart ? { ...s.clipart } : null
  });
  if (state.studio.history.length > 25) state.studio.history.shift();
}

function undoLastDesignAction() {
  const prev = state.studio.history.pop();
  if (!prev) {
    const side = state.studio.activeSide;
    const sideObj = state.studio[side];
    sideObj.x = 450;
    sideObj.y = (side === "right" || side === "left") ? 325 : 395;
    renderTshirtCanvas(true);
    return;
  }
  if (state.studio.activeSide !== prev.side) {
    setStudioSide(prev.side);
  }
  const s = state.studio[prev.side];
  s.x = prev.x;
  s.y = prev.y;
  s.scale = prev.scale;
  s.text = prev.text;
  s.clipart = prev.clipart;
  document.getElementById("studioTextInput").value = s.text || "";
  updateStudioStatusUI();
  renderTshirtCanvas(true);
}

function getCurrentZoomScale() {
  return ZOOM_STEPS[state.studio.zoomStepIndex] || 1.0;
}

function stepCanvasZoom(delta) {
  const nextIdx = Math.min(ZOOM_STEPS.length - 1, Math.max(0, state.studio.zoomStepIndex + delta));
  state.studio.zoomStepIndex = nextIdx;
  if (getCurrentZoomScale() <= 1.0) {
    state.studio.panX = 0;
    state.studio.panY = 0;
  }
  applyCanvasZoomTransform();
}

function resetCanvasZoom() {
  state.studio.zoomStepIndex = 1;
  state.studio.panX = 0;
  state.studio.panY = 0;
  applyCanvasZoomTransform();
}

function applyCanvasZoomTransform() {
  const scale = getCurrentZoomScale();
  const wrapper = document.getElementById("canvasZoomWrapper");
  const resetBtn = document.getElementById("zoomResetBtn");
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomOutBtn = document.getElementById("zoomOutBtn");

  if (wrapper) {
    wrapper.style.transform = `translate(${state.studio.panX}px, ${state.studio.panY}px) scale(${scale})`;
  }
  if (resetBtn) {
    resetBtn.textContent = `${Math.round(scale * 100)}%`;
    resetBtn.classList.toggle("text-brand-700", scale !== 1.0);
    resetBtn.classList.toggle("bg-brand-50/70", scale !== 1.0);
  }
  if (zoomInBtn) {
    zoomInBtn.disabled = state.studio.zoomStepIndex >= ZOOM_STEPS.length - 1;
  }
  if (zoomOutBtn) {
    zoomOutBtn.disabled = state.studio.zoomStepIndex <= 0;
  }
}

function cycleStudioSide() {
  const currentIdx = SIDE_ORDER.indexOf(state.studio.activeSide);
  const nextSide = SIDE_ORDER[(currentIdx + 1) % SIDE_ORDER.length];
  setStudioSide(nextSide);
}

function setStudioSide(side) {
  state.studio.activeSide = side;
  const sideLabel = SIDE_LABELS[side] || "Depan";
  document.getElementById("studioSideBadge").textContent = sideLabel;
  document.getElementById("drawerTextSideLabel").textContent = sideLabel;
  document.getElementById("drawerClipSideLabel").textContent = sideLabel;

  document.querySelectorAll(".side-pill-btn").forEach(btn => {
    const isMatch = btn.getAttribute("data-side-pill") === side;
    btn.className = isMatch
      ? "side-pill-btn px-2 py-1 rounded-lg text-[10px] font-extrabold bg-brand-600 text-white transition"
      : "side-pill-btn px-2 py-1 rounded-lg text-[10px] font-extrabold text-slate-600 hover:bg-slate-100 transition";
  });

  const s = state.studio[side];
  document.getElementById("studioTextInput").value = s.text || "";
  document.getElementById("studioTextFont").value = s.textFont;
  document.getElementById("studioTextColor").value = s.textColor;

  updateRealPhotoStatusUI();
  renderStudioPresetButtons();
  if (state.studio.activeDrawer === "layer") refreshLayerDrawerList();
  updateStudioStatusUI();
  renderTshirtCanvas(true);
}

function updateRealPhotoStatusUI() {
  const side = state.studio.activeSide;
  const sleeveType = state.studio.sleeve;
  const sleeveShortLabel = sleeveType === "short" ? "Pendek" : "Panjang";
  const sideLabel = SIDE_LABELS[side] || "Depan";

  const hintEl = document.getElementById("realPhotoSideHint");
  const statusEl = document.getElementById("realPhotoStatusText");
  const clearBtn = document.getElementById("clearRealPhotoBtn");
  if (!statusEl || !clearBtn) return;

  if (hintEl) hintEl.textContent = `${sleeveShortLabel} • ${sideLabel}`;

  const photoSlot = state.studio[side].realPhotos[sleeveType];
  if (photoSlot && photoSlot.img) {
    statusEl.textContent = `Aktif: ${photoSlot.label || "Foto PNG Real"}`;
    statusEl.className = "text-[10px] text-brand-700 font-bold block truncate";
    clearBtn.classList.remove("hidden");
  } else {
    const expectedFile = REAL_MOCKUP_ASSET_PATHS[sleeveType][side].replace("./", "");
    statusEl.textContent = `Taruh ${expectedFile} / unggah PNG`;
    statusEl.className = "text-[10px] text-slate-500 block truncate";
    clearBtn.classList.add("hidden");
  }
}

function triggerRealMockupPhotoUpload() {
  document.getElementById("realMockupPhotoInput").click();
}

function clearRealMockupPhotoForActiveSide() {
  const side = state.studio.activeSide;
  const sleeveType = state.studio.sleeve;
  state.studio[side].realPhotos[sleeveType].img = null;
  state.studio[side].realPhotos[sleeveType].label = "";
  updateRealPhotoStatusUI();
  renderTshirtCanvas(true);
}

function setStudioSleeve(sleeveType) {
  state.studio.sleeve = sleeveType;
  const shortBtn = document.getElementById("drawerSleeveShortBtn");
  const longBtn = document.getElementById("drawerSleeveLongBtn");

  if (shortBtn && longBtn) {
    if (sleeveType === "short") {
      shortBtn.className = "py-2 px-3 rounded-xl text-xs font-extrabold bg-brand-600 text-white transition";
      longBtn.className = "py-2 px-3 rounded-xl text-xs font-extrabold bg-slate-100 text-slate-700 hover:bg-slate-200 transition";
    } else {
      longBtn.className = "py-2 px-3 rounded-xl text-xs font-extrabold bg-brand-600 text-white transition";
      shortBtn.className = "py-2 px-3 rounded-xl text-xs font-extrabold bg-slate-100 text-slate-700 hover:bg-slate-200 transition";
    }
  }

  updateRealPhotoStatusUI();
  updateStudioStatusUI();
  renderTshirtCanvas(true);
}

function openStudioDrawer(tabName) {
  const container = document.getElementById("studioDrawerContainer");
  const isAlreadyOpen = !container.classList.contains("hidden") && state.studio.activeDrawer === tabName;
  if (isAlreadyOpen) {
    closeStudioDrawer();
    return;
  }

  state.studio.activeDrawer = tabName;
  container.classList.remove("hidden");

  const titles = {
    produk: "Pilih Model Kaos, Warna & Foto Real",
    teks: "Tambahkan / Edit Teks Sablon",
    clipart: "Clip Art Vektor & Ribuan Ikon Gratis",
    layer: "Kelola Layer & Ukuran Cetak"
  };
  document.getElementById("studioDrawerTitle").textContent = titles[tabName] || "Alat Desain";

  document.querySelectorAll(".studio-drawer-tab").forEach(el => el.classList.add("hidden"));
  const activeTabEl = document.getElementById(`drawerTab_${tabName}`);
  if (activeTabEl) activeTabEl.classList.remove("hidden");

  document.querySelectorAll(".studio-dock-btn").forEach(btn => {
    const isMatch = btn.getAttribute("data-dock") === tabName;
    btn.classList.toggle("bg-brand-50", isMatch);
    btn.classList.toggle("text-brand-700", isMatch);
  });

  if (tabName === "layer") refreshLayerDrawerList();
  if (tabName === "produk") {
    renderStudioPresetButtons();
    updateRealPhotoStatusUI();
  }
  if (tabName === "clipart") {
    renderClipartCategoryPills();
    renderClipartGrid();
  }
  lucide.createIcons();
}

function closeStudioDrawer() {
  state.studio.activeDrawer = null;
  document.getElementById("studioDrawerContainer").classList.add("hidden");
  document.querySelectorAll(".studio-dock-btn").forEach(btn => {
    btn.classList.remove("bg-brand-50", "text-brand-700");
  });
}

function renderStudioProductSelectors() {
  const colorGrid = document.getElementById("studioColorGrid");
  colorGrid.innerHTML = TSHIRT_COLORS.map(c => `
    <button type="button" onclick="selectColor('${c.name}', '${c.hex}')" title="${c.name}"
      class="studio-color-dot w-9 h-9 rounded-full shrink-0 transition-transform hover:scale-105 flex items-center justify-center"
      data-color="${c.name}"
      style="background-color:${c.hex}; border: 2px solid ${c.border};">
    </button>
  `).join("");
  renderStudioPresetButtons();
}

function renderStudioPresetButtons() {
  const container = document.getElementById("drawerPresetButtons");
  if (!container) return;
  const side = state.studio.activeSide;
  if (side === "front") {
    container.innerHTML = `
      <button type="button" onclick="applyPositionPreset('dada-kiri')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Dada Kiri</button>
      <button type="button" onclick="applyPositionPreset('tengah-dada')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Tengah Dada</button>
      <button type="button" onclick="applyPositionPreset('full-a3')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Full A3</button>
    `;
  } else if (side === "back") {
    container.innerHTML = `
      <button type="button" onclick="applyPositionPreset('tengkuk')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Tengkuk Atas</button>
      <button type="button" onclick="applyPositionPreset('tengah-punggung')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Tengah Punggung</button>
      <button type="button" onclick="applyPositionPreset('full-punggung')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Full A3</button>
    `;
  } else {
    container.innerHTML = `
      <button type="button" onclick="applyPositionPreset('lengan-atas')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Pangkal Lengan</button>
      <button type="button" onclick="applyPositionPreset('lengan-tengah')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Tengah Lengan</button>
      <button type="button" onclick="applyPositionPreset('lengan-ujung')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-slate-700 transition">Ujung Lengan</button>
    `;
  }
}

// =========================================================
// MESIN CLIP ART INLINE SVG & PENCARIAN VEKTOR ANTI-GAGAL
// =========================================================
const FALLBACK_BUILTIN_CLIPARTS = [
  { id: "local-crown", group: "streetwear", label: "Mahkota", defaultColor: "#FACC15", svgBody: `<path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1Z"/>` },
  { id: "local-lightning", group: "streetwear", label: "Petir", defaultColor: "#F59E0B", svgBody: `<path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66l.19-.34L12.92 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15L11 21Z"/>` },
  { id: "local-fire", group: "streetwear", label: "Api", defaultColor: "#EF4444", svgBody: `<path d="M17.66 11.2c-.23-.3-.51-.56-.77-.82c-.67-.6-1.43-1.03-2.07-1.66C13.33 7.26 13 4.85 13.95 3c-.95.23-1.78.75-2.49 1.32c-2.59 2.08-3.61 5.75-2.39 8.9c.04.1.08.2.08.33c0 .22-.15.42-.35.5c-.23.1-.47.04-.66-.12a.58.58 0 0 1-.14-.17c-1.13-1.43-1.31-3.48-.55-5.12C5.78 10 4.87 12.3 5 14.47c.06.5.12 1 .29 1.5c.14.6.41 1.2.71 1.73c1.08 1.73 2.95 2.97 4.96 3.22c2.14.27 4.43-.12 6.07-1.6c1.83-1.66 2.47-4.32 1.53-6.6l-.13-.26c-.21-.46-.77-1.26-.77-1.26m-3.16 6.3c-.28.24-.74.5-1.1.6c-1.12.4-2.24-.16-2.9-.82c1.19-.28 1.9-1.16 2.11-2.05c.17-.8-.15-1.46-.28-2.23c-.12-.74-.1-1.37.17-2.06c.19.38.39.76.63 1.06c.77 1 1.98 1.44 2.24 2.8c.04.14.06.28.06.43c.03.82-.33 1.72-.93 2.27Z"/>` },
  { id: "local-star", group: "streetwear", label: "Bintang", defaultColor: "#FACC15", svgBody: `<path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2L9.19 8.63L2 9.24l5.46 4.73L5.82 21L12 17.27Z"/>` },
  { id: "local-skull", group: "streetwear", label: "Tengkorak", defaultColor: "#111827", svgBody: `<path d="M12 2a9 9 0 0 0-9 9c0 3.07 1.54 5.78 3.9 7.4V21a1 1 0 0 0 1 1h8.2a1 1 0 0 0 1-1v-2.6A8.99 8.99 0 0 0 21 11a9 9 0 0 0-9-9M8.5 14A2.5 2.5 0 0 1 6 11.5A2.5 2.5 0 0 1 8.5 9a2.5 2.5 0 0 1 2.5 2.5A2.5 2.5 0 0 1 8.5 14m2.5 3l1-2l1 2h-2m4.5-3a2.5 2.5 0 0 1-2.5-2.5A2.5 2.5 0 0 1 15.5 9a2.5 2.5 0 0 1 2.5 2.5a2.5 2.5 0 0 1-2.5 2.5Z"/>` },
  { id: "local-shield", group: "streetwear", label: "Perisai", defaultColor: "#0284C7", svgBody: `<path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12c5.16-1.26 9-6.45 9-12V5l-9-4m0 4.68l3.5 1.55v3.52c0 2.75-1.9 5.32-3.5 6.07c-1.6-.75-3.5-3.32-3.5-6.07V7.23L12 5.68Z"/>` },
  { id: "local-volleyball", group: "sport", label: "Bola Voli", defaultColor: "#0F172A", svgBody: `<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2m1 2.07c3.07.38 5.57 2.52 6.54 5.36L13 5.65V4.07M8 5.08c1.18-.69 2.54-1.08 4-1.08v7.35l-3 1.73V5.08M4.26 14C4.1 13.36 4 12.69 4 12c0-2.22.91-4.23 2.38-5.68l1.62.94v8.2l-3.74-1.46M12 20c-2.66 0-5.02-1.3-6.48-3.3l6.48-3.74l5.2 3C15.83 18.43 14.04 20 12 20m6.3-5.12l-5.3-3.06V7.96l6.71 3.87c.18.69.29 1.42.29 2.17c0 .3-.03.59-.07.88h-1.63Z"/>` },
  { id: "local-soccer", group: "sport", label: "Sepak Bola", defaultColor: "#0F172A", svgBody: `<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2m1 3.3l1.35-.95a8.01 8.01 0 0 1 4.38 3.34l-.39 1.34l-1.35.46L13 6.7V5.3m-3.35-.95L11 5.3v1.4L7.01 9.49l-1.35-.46l-.39-1.34a8.01 8.01 0 0 1 4.38-3.34M7.08 17.11l-1.14.1A7.938 7.938 0 0 1 4 12c0-.12.01-.23.02-.35l1-.73l1.38.48l1.46 4.34l-.78 1.37m7.42 2.48c-.79.26-1.63.41-2.5.41s-1.71-.15-2.5-.41l-.69-1.49l.64-1.1h5.11l.64 1.1l-.7 1.49M14.27 15H9.73l-1.35-4.02L12 8.44l3.63 2.54L14.27 15m3.79 2.21l-1.14-.1l-.79-1.37l1.46-4.34l1.39-.47l1 .73c.01.11.02.22.02.34c0 1.99-.73 3.81-1.94 5.21Z"/>` },
  { id: "local-basketball", group: "sport", label: "Basket", defaultColor: "#EA580C", svgBody: `<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2m5.23 2.91A7.94 7.94 0 0 1 19.93 11h-3.02c-.22-2.21-1.17-4.27-2.69-5.88l3.01-.21M13 4.07c1.61 1.48 2.66 3.55 2.9 5.93H13V4.07M11 4.07V10H8.1c.24-2.38 1.29-4.45 2.9-5.93M6.77 4.91l3.01.21A9.93 9.93 0 0 0 7.09 11H4.07a7.94 7.94 0 0 1 2.7-6.09M4.07 13h3.02c.22 2.21 1.17 4.27 2.69 5.88l-3.01.21A7.94 7.94 0 0 1 4.07 13M11 19.93c-1.61-1.48-2.66-3.55-2.9-5.93H11v5.93m2 0V14h2.9c-.24 2.38-1.29 4.45-2.9 5.93m4.23-.84l-3.01-.21c1.52-1.61 2.47-3.67 2.69-5.88h3.02a7.94 7.94 0 0 1-2.7 6.09Z"/>` },
  { id: "local-trophy", group: "sport", label: "Piala Juara", defaultColor: "#D97706", svgBody: `<path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2M5 8V7h2v3.82C5.84 10.4 5 9.3 5 8m14 0c0 1.3-.84 2.4-2 2.82V7h2v1Z"/>` },
  { id: "local-dumbbell", group: "sport", label: "Barbel Gym", defaultColor: "#1E293B", svgBody: `<path d="M20.57 14.86L22 13.43L20.57 12L17 15.57L8.43 7L12 3.43L10.57 2L9.14 3.43L7.71 2L5.57 4.14L4.14 2.71L2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57L3.43 12L7 8.43L15.57 17L12 20.57L13.43 22l1.43-1.43L16.29 22l2.14-2.14l1.43 1.43l1.43-1.43l-1.43-1.43L22 16.29l-1.43-1.43Z"/>` },
  { id: "local-car", group: "transport", label: "Mobil Sport", defaultColor: "#DC2626", svgBody: `<path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99M6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16m11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5s1.5.67 1.5 1.5s-.67 1.5-1.5 1.5M5 11l1.5-4.5h11L19 11H5Z"/>` },
  { id: "local-motorcycle", group: "transport", label: "Motor", defaultColor: "#0F172A", svgBody: `<path d="M19.44 9.03L15.41 5H11v2h3.59l2 2H5c-2.8 0-5 2.2-5 5s2.2 5 5 5c2.46 0 4.45-1.69 4.9-4h1.65l2.77-2.77c-.21.54-.32 1.14-.32 1.77c0 2.8 2.2 5 5 5s5-2.2 5-5c0-2.65-1.97-4.77-4.56-4.97M7.82 15C7.4 16.15 6.28 17 5 17c-1.63 0-3-1.37-3-3s1.37-3 3-3c1.28 0 2.4.85 2.82 2H5v2h2.82M19 17c-1.66 0-3-1.34-3-3s1.34-3 3-3s3 1.34 3 3s-1.34 3-3 3Z"/>` },
  { id: "local-airplane", group: "transport", label: "Pesawat", defaultColor: "#0284C7", svgBody: `<path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1l3.5 1v-1.5L13 19v-5.5l8 2.5Z"/>` },
  { id: "local-rocket", group: "transport", label: "Roket", defaultColor: "#2563EB", svgBody: `<path d="M13.13 22.19L11.5 18.36C13.07 17.78 14.54 17 15.9 16.09L13.13 22.19M5.64 12.5L1.81 10.87L7.91 8.1C7 9.46 6.22 10.93 5.64 12.5M21.61 2.39C21.61 2.39 16.66 .269 11 5.93C8.81 8.12 7.5 10.53 6.65 12.64C6.37 13.39 6.56 14.21 7.11 14.77L9.24 16.89C9.79 17.45 10.61 17.63 11.36 17.35C13.5 16.53 15.88 15.19 18.07 13C23.73 7.34 21.61 2.39 21.61 2.39M14.54 9.46C13.76 8.68 13.76 7.41 14.54 6.63S16.59 5.85 17.37 6.63C18.14 7.41 18.15 8.68 17.37 9.46C16.59 10.24 15.32 10.24 14.54 9.46Z"/>` },
  { id: "local-bicycle", group: "transport", label: "Sepeda", defaultColor: "#059669", svgBody: `<path d="M15.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2s-2 .9-2 2s.9 2 2 2M5 12c-2.8 0-5 2.2-5 5s2.2 5 5 5s5-2.2 5-5s-2.2-5-5-5m0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5s3.5 1.6 3.5 3.5s-1.6 3.5-3.5 3.5m5.8-10l2.4-2.4l.8.8c1.3 1.3 3 2.1 5.1 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.6-1.6-.6s-1.1.2-1.4.6L7.8 8.4c-.4.4-.6.9-.6 1.4c0 .6.2 1.1.6 1.4L11 14v5h2v-6.2l-2.2-2.3M19 12c-2.8 0-5 2.2-5 5s2.2 5 5 5s5-2.2 5-5s-2.2-5-5-5m0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5s3.5 1.6 3.5 3.5s-1.6 3.5-3.5 3.5Z"/>` },
  { id: "local-gamepad", group: "game", label: "Stik Game", defaultColor: "#7C3AED", svgBody: `<path d="M7.97 16L5 19c-.73.73-1.79.89-2.66.41c-.87-.48-1.34-1.45-1.15-2.43l1.39-7.24C3.03 7.36 5.11 5.65 7.53 5.65h8.94c2.42 0 4.5 1.71 4.95 4.09l1.39 7.24c.19.98-.28 1.95-1.15 2.43c-.87.48-1.93.32-2.66-.41l-2.97-3H7.97M7 8v2H5v2h2v2h2v-2h2v-2H9V8H7m8.5 1a1.5 1.5 0 0 0-1.5 1.5a1.5 1.5 0 0 0 1.5 1.5a1.5 1.5 0 0 0 1.5-1.5A1.5 1.5 0 0 0 15.5 9m2 3a1.5 1.5 0 0 0-1.5 1.5a1.5 1.5 0 0 0 1.5 1.5a1.5 1.5 0 0 0 1.5-1.5a1.5 1.5 0 0 0-1.5-1.5Z"/>` },
  { id: "local-sword", group: "game", label: "Pedang", defaultColor: "#1E293B", svgBody: `<path d="M6.92 5H5l9 9l1-.94m4.96 6.06l-.84.84a.996.996 0 0 1-1.41 0l-3.12-3.12l-2.68 2.66l-1.41-1.41l1.42-1.42L3 7.75V3h4.75l8.92 8.92l1.42-1.42l1.41 1.41l-2.67 2.67l3.12 3.12c.4.4.4 1.03.01 1.42Z"/>` },
  { id: "local-headset", group: "game", label: "Headset", defaultColor: "#0284C7", svgBody: `<path d="M12 1a9 9 0 0 0-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h4v1h-7v2h6c1.66 0 3-1.34 3-3V10a9 9 0 0 0-9-9Z"/>` },
  { id: "local-mountain", group: "nature", label: "Gunung", defaultColor: "#059669", svgBody: `<path d="M14 6l-3.75 5l2.85 3.8l-1.6 1.2C9.81 13.75 7 10 7 10l-6 8h22L14 6Z"/>` },
  { id: "local-music", group: "nature", label: "Musik", defaultColor: "#D97706", svgBody: `<path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55c-2.21 0-4 1.79-4 4s1.79 4 4 4s4-1.79 4-4V7h4V3h-6Z"/>` }
];

const FALLBACK_CATEGORIES = [
  { id: "preset", label: "Semua Bawaan", localGroup: "all", query: "" },
  { id: "sport", label: "Sport", localGroup: "sport", query: "sport" },
  { id: "transport", label: "Transport", localGroup: "transport", query: "car" },
  { id: "game", label: "Game", localGroup: "game", query: "gamepad" },
  { id: "streetwear", label: "Streetwear", localGroup: "streetwear", query: "crown" },
  { id: "animals", label: "Hewan", localGroup: "", query: "eagle" },
  { id: "nature", label: "Alam & Musik", localGroup: "nature", query: "mountain" }
];

const FALLBACK_DICT = {
  olahraga: "sport", bola: "ball", voli: "volleyball", basket: "basketball",
  futsal: "soccer", sepakbola: "soccer", piala: "trophy", juara: "trophy",
  mobil: "car", motor: "motorcycle", pesawat: "airplane", kapal: "ship",
  sepeda: "bicycle", truk: "truck", kereta: "train", roket: "rocket",
  game: "gamepad", gaming: "gamepad", stik: "gamepad", pedang: "sword",
  naga: "dragon", mahkota: "crown", api: "fire", petir: "lightning",
  tengkorak: "skull", elang: "eagle", serigala: "wolf", singa: "lion",
  harimau: "tiger", hewan: "animal", gunung: "mountain", musik: "music",
  gitar: "guitar", bintang: "star", sayap: "wing", perisai: "shield"
};

function getBuiltinCliparts() {
  if (typeof CLIPART_ITEMS !== "undefined" && Array.isArray(CLIPART_ITEMS) && CLIPART_ITEMS.some(i => i.svgBody)) {
    return CLIPART_ITEMS;
  }
  return FALLBACK_BUILTIN_CLIPARTS;
}

function getClipartCategories() {
  if (typeof CLIPART_CATEGORIES !== "undefined" && Array.isArray(CLIPART_CATEGORIES)) {
    return CLIPART_CATEGORIES;
  }
  return FALLBACK_CATEGORIES;
}

function normalizeClipartSearchQuery(rawQuery) {
  const dict = (typeof CLIPART_ID_TO_EN !== "undefined") ? CLIPART_ID_TO_EN : FALLBACK_DICT;
  const cleaned = rawQuery.trim().toLowerCase();
  if (!cleaned) return "";
  if (dict[cleaned]) return dict[cleaned];
  const firstWord = cleaned.split(/\s+/)[0];
  return dict[firstWord] || firstWord;
}

function buildClipartSvgMarkup(item, overrideColor = null) {
  const chosenColor = overrideColor !== null ? overrideColor : (state.studio.clipartColor || "");
  const effectiveColor = chosenColor || item.defaultColor || "#111827";
  const viewBox = item.viewBox || "0 0 24 24";
  const rawBody = item.svgBody || `<circle cx="12" cy="12" r="9"/>`;
  const coloredBody = rawBody.replace(/currentColor/gi, effectiveColor);
  return {
    effectiveColor,
    viewBox,
    coloredBody,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="256" height="256" fill="${effectiveColor}" color="${effectiveColor}">${coloredBody}</svg>`
  };
}

function svgStringToBase64DataUrl(svgString) {
  const bytes = new TextEncoder().encode(svgString);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

function renderClipartCategoryPills() {
  const container = document.getElementById("clipartCategoryPills");
  if (!container) return;

  const categories = getClipartCategories();
  container.innerHTML = categories.map(cat => {
    const isActive = (state.studio.clipartCategory || "preset") === cat.id;
    return `
      <button type="button" onclick="selectClipartCategory('${cat.id}')"
        class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition ${
          isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
        }">
        ${cat.label}
      </button>
    `;
  }).join("");
}

function setClipartColor(hexColor) {
  state.studio.clipartColor = hexColor;

  document.querySelectorAll(".clip-color-btn").forEach(btn => {
    const btnColor = btn.getAttribute("data-clip-color");
    const isMatch = btnColor === hexColor;
    if (btnColor === "") {
      btn.className = isMatch
        ? "clip-color-btn px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-brand-600 text-white border border-brand-600 transition"
        : "clip-color-btn px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 transition";
    } else {
      btn.classList.toggle("ring-2", isMatch);
      btn.classList.toggle("ring-offset-1", isMatch);
      btn.classList.toggle("ring-brand-600", isMatch);
    }
  });

  const activeSideObj = state.studio[state.studio.activeSide];
  if (activeSideObj.clipart) {
    loadClipartImageOntoSide(state.studio.activeSide, activeSideObj.clipart, hexColor);
  }

  renderClipartGrid();
}

function selectClipartCategory(catId) {
  state.studio.clipartCategory = catId;
  renderClipartCategoryPills();

  const categories = getClipartCategories();
  const cat = categories.find(c => c.id === catId);
  const searchInput = document.getElementById("clipartSearchInput");
  const clearBtn = document.getElementById("clearClipartSearchBtn");
  const statusEl = document.getElementById("clipartSearchStatus");
  const builtins = getBuiltinCliparts();

  if (!cat || cat.id === "preset") {
    if (searchInput) searchInput.value = "";
    if (clearBtn) clearBtn.classList.add("hidden");
    state.studio.clipartResults = [...builtins];
    if (statusEl) statusEl.textContent = `Menampilkan ${builtins.length} clip art vektor bawaan siap cetak`;
    renderClipartGrid();
    return;
  }

  const localMatches = cat.localGroup
    ? builtins.filter(item => item.group === cat.localGroup)
    : [];

  if (searchInput) searchInput.value = cat.query;
  if (clearBtn) clearBtn.classList.remove("hidden");
  searchVectorClipart(cat.query, localMatches, cat.label);
}

function triggerClipartSearch() {
  const input = document.getElementById("clipartSearchInput");
  const q = input ? input.value.trim() : "";
  if (!q) {
    resetClipartSearch();
    return;
  }
  state.studio.clipartCategory = "search";
  renderClipartCategoryPills();
  searchVectorClipart(q);
}

function resetClipartSearch() {
  const input = document.getElementById("clipartSearchInput");
  const clearBtn = document.getElementById("clearClipartSearchBtn");
  if (input) input.value = "";
  if (clearBtn) clearBtn.classList.add("hidden");
  selectClipartCategory("preset");
}

async function searchVectorClipart(rawQuery, localFallbackItems = [], categoryDisplayName = "") {
  const grid = document.getElementById("studioClipartGrid");
  const statusEl = document.getElementById("clipartSearchStatus");
  if (!grid) return;

  const englishQuery = normalizeClipartSearchQuery(rawQuery);
  const labelText = categoryDisplayName || rawQuery;

  if (statusEl) statusEl.textContent = `Memuat clip art "${labelText}"...`;
  grid.innerHTML = `
    <div class="col-span-4 py-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
      <div class="w-5 h-5 border-2 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
      <span>Memuat ikon vektor "${labelText}"...</span>
    </div>
  `;

  try {
    const allowedPrefixes = "mdi,tabler,ph,ri,bi,fa6-solid";
    const searchUrl = `https://api.iconify.design/search?query=${encodeURIComponent(englishQuery)}&limit=36&prefixes=${allowedPrefixes}`;
    const res = await fetch(searchUrl);
    if (!res.ok) throw new Error("API tidak merespons");
    const data = await res.json();
    const icons = Array.isArray(data.icons) ? data.icons : [];

    const groupedByPrefix = {};
    icons.forEach(fullName => {
      const parts = fullName.split(":");
      if (parts.length !== 2) return;
      const [prefix, iconName] = parts;
      if (!groupedByPrefix[prefix]) groupedByPrefix[prefix] = [];
      groupedByPrefix[prefix].push(iconName);
    });

    const onlineItems = [];
    const fetchJobs = Object.entries(groupedByPrefix).map(async ([prefix, names]) => {
      const batchUrl = `https://api.iconify.design/${prefix}.json?icons=${encodeURIComponent(names.join(","))}`;
      const batchRes = await fetch(batchUrl);
      if (!batchRes.ok) return;
      const batchData = await batchRes.json();

      const defaultW = batchData.width || 24;
      const defaultH = batchData.height || 24;
      const defaultLeft = batchData.left || 0;
      const defaultTop = batchData.top || 0;

      names.forEach(name => {
        const iconDef = batchData.icons && batchData.icons[name];
        if (!iconDef || !iconDef.body) return;

        const left = iconDef.left !== undefined ? iconDef.left : defaultLeft;
        const top = iconDef.top !== undefined ? iconDef.top : defaultTop;
        const width = iconDef.width || defaultW;
        const height = iconDef.height || defaultH;

        onlineItems.push({
          id: `iconify-${prefix}-${name}`,
          label: name.replace(/[-_]+/g, " "),
          defaultColor: "#111827",
          viewBox: `${left} ${top} ${width} ${height}`,
          svgBody: iconDef.body
        });
      });
    });

    await Promise.all(fetchJobs);

    const mergedResults = [...localFallbackItems, ...onlineItems];
    if (mergedResults.length === 0) {
      const builtins = getBuiltinCliparts();
      state.studio.clipartResults = [...builtins];
      if (statusEl) statusEl.textContent = `Tidak ditemukan ikon untuk "${rawQuery}". Menampilkan stok bawaan.`;
      renderClipartGrid();
      return;
    }

    state.studio.clipartResults = mergedResults;
    if (statusEl) {
      statusEl.textContent = `Menampilkan ${mergedResults.length} clip art untuk "${labelText}"`;
    }
    renderClipartGrid();
  } catch (err) {
    const builtins = getBuiltinCliparts();
    const fallbackList = localFallbackItems.length > 0 ? localFallbackItems : [...builtins];
    state.studio.clipartResults = fallbackList;
    if (statusEl) {
      statusEl.textContent = `Mode offline: menampilkan ${fallbackList.length} clip art vektor bawaan.`;
    }
    renderClipartGrid();
  }
}

function renderClipartGrid() {
  const grid = document.getElementById("studioClipartGrid");
  if (!grid) return;

  if (!state.studio.clipartResults || state.studio.clipartResults.length === 0) {
    state.studio.clipartResults = [...getBuiltinCliparts()];
  }

  const isWhiteIconMode = state.studio.clipartColor === "#FFFFFF";

  grid.innerHTML = state.studio.clipartResults.map((item, idx) => {
    const { effectiveColor, viewBox, coloredBody } = buildClipartSvgMarkup(item);
    const hasWhiteDefault = !state.studio.clipartColor && effectiveColor.toUpperCase() === "#FFFFFF";
    const useDarkTile = isWhiteIconMode || hasWhiteDefault;

    return `
      <button type="button" onclick="selectStudioClipart(${idx})" title="${item.label}"
        class="flex flex-col items-center justify-center p-2 rounded-xl border border-slate-200 hover:border-brand-600 ${
          useDarkTile ? "bg-slate-800 hover:bg-slate-700" : "bg-white hover:bg-brand-50/50"
        } transition">
        <svg viewBox="${viewBox}" fill="${effectiveColor}" color="${effectiveColor}" class="w-8 h-8 mb-1 pointer-events-none">${coloredBody}</svg>
        <span class="text-[9px] font-bold ${useDarkTile ? "text-slate-100" : "text-slate-700"} truncate w-full text-center capitalize">${item.label}</span>
      </button>
    `;
  }).join("");
}

function loadClipartImageOntoSide(side, clipartObj, overrideColor = null) {
  const { svgString } = buildClipartSvgMarkup(clipartObj, overrideColor);
  const base64Url = svgStringToBase64DataUrl(svgString);

  const img = new Image();
  img.onload = () => {
    state.studio[side].clipart = {
      ...clipartObj,
      img
    };
    updateStudioStatusUI();
    refreshLayerDrawerList();
    renderTshirtCanvas(true);
  };
  img.onerror = () => {
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const fallbackImg = new Image();
    fallbackImg.onload = () => {
      state.studio[side].clipart = {
        ...clipartObj,
        img: fallbackImg
      };
      updateStudioStatusUI();
      refreshLayerDrawerList();
      renderTshirtCanvas(true);
    };
    fallbackImg.src = blobUrl;
  };
  img.src = base64Url;
}

function selectStudioClipart(resultIndex) {
  const item = state.studio.clipartResults[resultIndex];
  if (!item) return;

  snapshotStudioHistory();
  loadClipartImageOntoSide(state.studio.activeSide, { ...item });
}

function triggerStudioImageUpload() {
  document.getElementById("studioImageInput").click();
}

function applyPositionPreset(presetKey) {
  snapshotStudioHistory();
  const side = state.studio.activeSide;
  const sideObj = state.studio[side];

  if (side === "front") {
    if (presetKey === "dada-kiri") {
      sideObj.x = 530;
      sideObj.y = 335;
      sideObj.scale = 26;
      document.getElementById("frontPrintPosition").value = "Dada Kiri";
    } else if (presetKey === "tengah-dada") {
      sideObj.x = 450;
      sideObj.y = 385;
      sideObj.scale = 52;
      document.getElementById("frontPrintPosition").value = "Tengah Dada";
    } else if (presetKey === "full-a3") {
      sideObj.x = 450;
      sideObj.y = 445;
      sideObj.scale = 80;
      document.getElementById("frontPrintPosition").value = "Full Depan (A3)";
    }
  } else if (side === "back") {
    if (presetKey === "tengkuk") {
      sideObj.x = 450;
      sideObj.y = 240;
      sideObj.scale = 26;
      document.getElementById("backPrintPosition").value = "Tengkuk / Leher Atas";
    } else if (presetKey === "tengah-punggung") {
      sideObj.x = 450;
      sideObj.y = 395;
      sideObj.scale = 60;
      document.getElementById("backPrintPosition").value = "Tengah Punggung";
    } else if (presetKey === "full-punggung") {
      sideObj.x = 450;
      sideObj.y = 450;
      sideObj.scale = 82;
      document.getElementById("backPrintPosition").value = "Full Punggung (A3)";
    }
  } else {
    if (presetKey === "lengan-atas") {
      sideObj.x = 450;
      sideObj.y = 265;
      sideObj.scale = 32;
    } else if (presetKey === "lengan-tengah") {
      sideObj.x = 450;
      sideObj.y = 335;
      sideObj.scale = 38;
    } else if (presetKey === "lengan-ujung") {
      sideObj.x = 450;
      sideObj.y = state.studio.sleeve === "long" ? 635 : 385;
      sideObj.scale = 34;
    }
  }

  updateStudioStatusUI();
  renderTshirtCanvas(true);
}

function clearActiveSideDesign() {
  snapshotStudioHistory();
  const side = state.studio.activeSide;
  const sideObj = state.studio[side];
  sideObj.img = null;
  sideObj.imgDataUrl = null;
  sideObj.imgName = "";
  sideObj.text = "";
  sideObj.clipart = null;
  sideObj.x = 450;
  sideObj.y = (side === "right" || side === "left") ? 325 : 395;
  document.getElementById("studioTextInput").value = "";
  updateStudioStatusUI();
  refreshLayerDrawerList();
  renderTshirtCanvas(true);
}

function refreshLayerDrawerList() {
  const side = state.studio.activeSide;
  const sideObj = state.studio[side];
  const listEl = document.getElementById("studioLayerList");
  const slider = document.getElementById("studioScaleSlider");
  const scaleLabel = document.getElementById("drawerScaleLabel");

  slider.value = sideObj.scale;
  scaleLabel.textContent = `${sideObj.scale}%`;

  const layers = [];
  if (sideObj.img) {
    layers.push({ type: "img", label: `Gambar: ${sideObj.imgName || "Desain Upload"}` });
  }
  if (sideObj.text && sideObj.text.trim()) {
    layers.push({ type: "text", label: `Teks: "${sideObj.text.trim()}"` });
  }
  if (sideObj.clipart) {
    layers.push({ type: "clipart", label: `Clip Art: ${sideObj.clipart.label}` });
  }

  if (layers.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-3">Belum ada desain pada ${SIDE_LABELS[side]}.</p>`;
    return;
  }

  listEl.innerHTML = layers.map(l => `
    <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs">
      <span class="font-bold text-slate-800 truncate capitalize">${l.label}</span>
      <button type="button" onclick="removeSingleLayer('${l.type}')" class="text-red-600 font-bold hover:underline shrink-0">Hapus</button>
    </div>
  `).join("");
}

function removeSingleLayer(layerType) {
  snapshotStudioHistory();
  const sideObj = state.studio[state.studio.activeSide];
  if (layerType === "img") {
    sideObj.img = null;
    sideObj.imgDataUrl = null;
    sideObj.imgName = "";
  } else if (layerType === "text") {
    sideObj.text = "";
    document.getElementById("studioTextInput").value = "";
  } else if (layerType === "clipart") {
    sideObj.clipart = null;
  }
  updateStudioStatusUI();
  refreshLayerDrawerList();
  renderTshirtCanvas(true);
}

function updateStudioStatusUI() {
  const sleeveLabel = state.studio.sleeve === "short" ? "Lengan Pendek" : "Lengan Panjang";
  const side = state.studio.activeSide;
  document.getElementById("studioStatusPill").textContent = `${state.selectedColor} • ${sleeveLabel} (${SIDE_LABELS[side]})`;
  document.getElementById("drawerColorName").textContent = state.selectedColor;

  const sideObj = state.studio[side];
  const activeHas = hasSideArtwork(side);
  const dimPill = document.getElementById("studioDimensionPill");

  if (!activeHas) {
    dimPill.textContent = "Area DTF: Kosong";
  } else {
    const maxRefCm = (side === "right" || side === "left") ? 14 : 32;
    const estWidthCm = Math.max(4, Math.round((sideObj.scale / 100) * maxRefCm));
    const estHeightCm = Math.max(4, Math.round(estWidthCm * 1.15));
    dimPill.textContent = `Est. DTF: ~${estWidthCm}x${estHeightCm} cm`;

    if (side === "front") {
      document.getElementById("frontPrintSize").value = `DTF ~${estWidthCm}x${estHeightCm} cm`;
    } else if (side === "back") {
      document.getElementById("backPrintSize").value = `DTF ~${estWidthCm}x${estHeightCm} cm`;
    } else if (side === "right") {
      document.getElementById("rightPrintSize").value = `Logo Lengan Kanan ~${estWidthCm}x${estHeightCm} cm`;
    } else if (side === "left") {
      document.getElementById("leftPrintSize").value = `Logo Lengan Kiri ~${estWidthCm}x${estHeightCm} cm`;
    }
  }

  let count = 0;
  if (sideObj.img) count++;
  if (sideObj.text && sideObj.text.trim()) count++;
  if (sideObj.clipart) count++;
  const badge = document.getElementById("layerCountBadge");
  badge.textContent = count;
  badge.classList.toggle("hidden", count === 0);
}

function setupStudioCanvasEvents() {
  const stage = document.getElementById("canvasStageContainer");
  const canvas = document.getElementById("tshirtDesignCanvas");
  const studioImgInput = document.getElementById("studioImageInput");
  const realMockupInput = document.getElementById("realMockupPhotoInput");
  const textInput = document.getElementById("studioTextInput");
  const textFont = document.getElementById("studioTextFont");
  const textColor = document.getElementById("studioTextColor");
  const scaleSlider = document.getElementById("studioScaleSlider");
  const clipSearchInput = document.getElementById("clipartSearchInput");

  if (clipSearchInput) {
    clipSearchInput.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      const clearBtn = document.getElementById("clearClipartSearchBtn");
      if (clearBtn) clearBtn.classList.toggle("hidden", !val);

      clearTimeout(clipartSearchDebounceTimer);
      if (!val) {
        selectClipartCategory("preset");
        return;
      }
      clipartSearchDebounceTimer = setTimeout(() => {
        state.studio.clipartCategory = "search";
        renderClipartCategoryPills();
        searchVectorClipart(val);
      }, 450);
    });

    clipSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(clipartSearchDebounceTimer);
        triggerClipartSearch();
      }
    });
  }

  realMockupInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        const side = state.studio.activeSide;
        const sleeveType = state.studio.sleeve;
        state.studio[side].realPhotos[sleeveType].img = img;
        state.studio[side].realPhotos[sleeveType].label = file.name;
        updateRealPhotoStatusUI();
        renderTshirtCanvas(true);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    realMockupInput.value = "";
  });

  studioImgInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        snapshotStudioHistory();
        const side = state.studio.activeSide;
        const sideObj = state.studio[side];
        sideObj.img = img;
        sideObj.imgDataUrl = evt.target.result;
        sideObj.imgName = file.name;
        sideObj.x = 450;
        if (side === "right" || side === "left") {
          sideObj.y = 325;
          sideObj.scale = 38;
        } else {
          sideObj.y = side === "front" ? 390 : 405;
          sideObj.scale = side === "front" ? 50 : 62;
        }
        updateStudioStatusUI();
        refreshLayerDrawerList();
        renderTshirtCanvas(true);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    studioImgInput.value = "";
  });

  textInput.addEventListener("input", (e) => {
    state.studio[state.studio.activeSide].text = e.target.value;
    updateStudioStatusUI();
    renderTshirtCanvas(true);
  });

  textFont.addEventListener("change", (e) => {
    state.studio[state.studio.activeSide].textFont = e.target.value;
    renderTshirtCanvas(true);
  });

  textColor.addEventListener("input", (e) => {
    state.studio[state.studio.activeSide].textColor = e.target.value;
    renderTshirtCanvas(true);
  });

  scaleSlider.addEventListener("input", (e) => {
    const val = parseInt(e.target.value, 10);
    state.studio[state.studio.activeSide].scale = val;
    document.getElementById("drawerScaleLabel").textContent = `${val}%`;
    updateStudioStatusUI();
    renderTshirtCanvas(true);
  });

  stage.addEventListener("wheel", (e) => {
    if (state.studio.activeDrawer) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      stepCanvasZoom(1);
    } else if (e.deltaY > 0) {
      stepCanvasZoom(-1);
    }
  }, { passive: false });

  function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function getMaxPrintableWidthForSide(side) {
    return (side === "right" || side === "left") ? 190 : 340;
  }

  function hitTestActiveDesign(pt) {
    const side = state.studio.activeSide;
    if (!hasSideArtwork(side)) return false;
    const sideObj = state.studio[side];
    const boxW = (sideObj.scale / 100) * getMaxPrintableWidthForSide(side);
    const boxH = boxW * 1.15;
    return (
      pt.x >= sideObj.x - boxW / 2 - 40 &&
      pt.x <= sideObj.x + boxW / 2 + 40 &&
      pt.y >= sideObj.y - boxH / 2 - 40 &&
      pt.y <= sideObj.y + boxH / 2 + 40
    );
  }

  function startPointerInteraction(clientX, clientY) {
    const pt = getCanvasPoint(clientX, clientY);
    if (hitTestActiveDesign(pt)) {
      snapshotStudioHistory();
      const sideObj = state.studio[state.studio.activeSide];
      state.studio.isDragging = true;
      state.studio.isPanning = false;
      state.studio.dragOffsetX = pt.x - sideObj.x;
      state.studio.dragOffsetY = pt.y - sideObj.y;
      return true;
    }
    if (getCurrentZoomScale() > 1.0) {
      state.studio.isPanning = true;
      state.studio.isDragging = false;
      state.studio.panStartX = clientX - state.studio.panX;
      state.studio.panStartY = clientY - state.studio.panY;
      return true;
    }
    return false;
  }

  function movePointerInteraction(clientX, clientY) {
    if (state.studio.isDragging) {
      const pt = getCanvasPoint(clientX, clientY);
      const side = state.studio.activeSide;
      const sideObj = state.studio[side];

      if (side === "right" || side === "left") {
        const maxY = state.studio.sleeve === "long" ? 680 : 410;
        sideObj.x = Math.min(545, Math.max(355, pt.x - state.studio.dragOffsetX));
        sideObj.y = Math.min(maxY, Math.max(210, pt.y - state.studio.dragOffsetY));
      } else {
        sideObj.x = Math.min(620, Math.max(280, pt.x - state.studio.dragOffsetX));
        sideObj.y = Math.min(690, Math.max(220, pt.y - state.studio.dragOffsetY));
      }
      renderTshirtCanvas(true);
      return;
    }

    if (state.studio.isPanning) {
      const maxPan = (getCurrentZoomScale() - 1) * 240;
      const rawX = clientX - state.studio.panStartX;
      const rawY = clientY - state.studio.panStartY;
      state.studio.panX = Math.min(maxPan, Math.max(-maxPan, rawX));
      state.studio.panY = Math.min(maxPan, Math.max(-maxPan, rawY));
      applyCanvasZoomTransform();
    }
  }

  function endPointerInteraction() {
    state.studio.isDragging = false;
    state.studio.isPanning = false;
  }

  canvas.addEventListener("mousedown", (e) => startPointerInteraction(e.clientX, e.clientY));
  window.addEventListener("mousemove", (e) => movePointerInteraction(e.clientX, e.clientY));
  window.addEventListener("mouseup", endPointerInteraction);

  function getTouchDistance(t1, t2) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      state.studio.isDragging = false;
      state.studio.isPanning = false;
      state.studio.pinchStartDist = getTouchDistance(e.touches[0], e.touches[1]);
      state.studio.pinchStartZoom = getCurrentZoomScale();
      return;
    }
    if (e.touches.length === 1) {
      const active = startPointerInteraction(e.touches[0].clientX, e.touches[0].clientY);
      if (active) e.preventDefault();
    }
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && state.studio.pinchStartDist > 0) {
      e.preventDefault();
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const targetScale = state.studio.pinchStartZoom * (dist / state.studio.pinchStartDist);
      let nearestIdx = 1;
      let minDiff = Infinity;
      ZOOM_STEPS.forEach((stepVal, idx) => {
        const diff = Math.abs(stepVal - targetScale);
        if (diff < minDiff) {
          minDiff = diff;
          nearestIdx = idx;
        }
      });
      if (nearestIdx !== state.studio.zoomStepIndex) {
        state.studio.zoomStepIndex = nearestIdx;
        if (getCurrentZoomScale() <= 1.0) {
          state.studio.panX = 0;
          state.studio.panY = 0;
        }
        applyCanvasZoomTransform();
      }
      return;
    }
    if ((state.studio.isDragging || state.studio.isPanning) && e.touches.length === 1) {
      e.preventDefault();
      movePointerInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    state.studio.pinchStartDist = 0;
    endPointerInteraction();
  });
}

function setQuickTextColor(hex) {
  document.getElementById("studioTextColor").value = hex;
  state.studio[state.studio.activeSide].textColor = hex;
  renderTshirtCanvas(true);
}

// =========================================================
// REAL-PHOTO MULTIPLY BLEND ENGINE & PROPORTIONAL RENDERER
// =========================================================
function isColorDark(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function buildFrontBackShirtPath(ctx, sleeveType) {
  ctx.beginPath();
  ctx.moveTo(350, 112);
  ctx.bezierCurveTo(295, 126, 220, 148, 168, 176);

  if (sleeveType === "short") {
    ctx.bezierCurveTo(116, 232, 72, 315, 44, 396);
    ctx.quadraticCurveTo(112, 430, 188, 448);
    ctx.bezierCurveTo(204, 412, 216, 382, 226, 358);
  } else {
    ctx.bezierCurveTo(106, 292, 62, 470, 32, 705);
    ctx.quadraticCurveTo(78, 724, 126, 722);
    ctx.bezierCurveTo(168, 550, 202, 422, 226, 358);
  }

  ctx.bezierCurveTo(232, 505, 226, 650, 224, 782);
  ctx.quadraticCurveTo(450, 810, 676, 782);
  ctx.bezierCurveTo(674, 650, 668, 505, 674, 358);

  if (sleeveType === "short") {
    ctx.bezierCurveTo(684, 382, 696, 412, 712, 448);
    ctx.quadraticCurveTo(788, 430, 856, 396);
    ctx.bezierCurveTo(828, 315, 784, 232, 732, 176);
  } else {
    ctx.bezierCurveTo(698, 422, 732, 550, 774, 722);
    ctx.quadraticCurveTo(822, 724, 868, 705);
    ctx.bezierCurveTo(838, 470, 794, 292, 732, 176);
  }

  ctx.bezierCurveTo(680, 148, 605, 126, 550, 112);
  ctx.quadraticCurveTo(450, 140, 350, 112);
  ctx.closePath();
}

function buildSideProfileTorsoPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(355, 126);
  ctx.quadraticCurveTo(450, 108, 545, 134);
  ctx.bezierCurveTo(598, 225, 616, 460, 602, 782);
  ctx.quadraticCurveTo(450, 804, 298, 782);
  ctx.bezierCurveTo(286, 465, 298, 245, 355, 126);
  ctx.closePath();
}

function buildSideProfileSleevePath(ctx, sleeveType) {
  ctx.beginPath();
  ctx.moveTo(352, 228);
  ctx.bezierCurveTo(372, 142, 528, 142, 548, 228);
  if (sleeveType === "short") {
    ctx.bezierCurveTo(562, 300, 566, 375, 562, 444);
    ctx.quadraticCurveTo(450, 464, 338, 444);
    ctx.bezierCurveTo(334, 375, 338, 300, 352, 228);
  } else {
    ctx.bezierCurveTo(562, 390, 552, 575, 532, 735);
    ctx.quadraticCurveTo(450, 752, 368, 735);
    ctx.bezierCurveTo(348, 575, 338, 390, 352, 228);
  }
  ctx.closePath();
}

function drawUserArtworkOnSide(ctx, side, sideObj) {
  const maxPrintableW = (side === "right" || side === "left") ? 190 : 340;
  const targetW = (sideObj.scale / 100) * maxPrintableW;

  if (sideObj.img) {
    const aspect = sideObj.img.naturalHeight / (sideObj.img.naturalWidth || 1);
    const drawW = targetW;
    const drawH = drawW * aspect;
    ctx.drawImage(
      sideObj.img,
      sideObj.x - drawW / 2,
      sideObj.y - drawH / 2,
      drawW,
      drawH
    );
  }

  if (sideObj.clipart) {
    const clipOffsetY = sideObj.img ? -(targetW * 0.48) : 0;
    if (sideObj.clipart.img) {
      const cImg = sideObj.clipart.img;
      const aspect = (cImg.naturalHeight || 1) / (cImg.naturalWidth || 1);
      const drawW = sideObj.img ? targetW * 0.52 : targetW * 0.85;
      const drawH = drawW * aspect;
      ctx.drawImage(
        cImg,
        sideObj.x - drawW / 2,
        sideObj.y + clipOffsetY - drawH / 2,
        drawW,
        drawH
      );
    } else if (sideObj.clipart.emoji) {
      const clipSize = Math.max(36, Math.round(targetW * 0.56));
      ctx.font = `700 ${clipSize}px sans-serif`;
      ctx.fillStyle = sideObj.clipart.color || "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sideObj.clipart.emoji, sideObj.x, sideObj.y + clipOffsetY);
    }
  }

  if (sideObj.text && sideObj.text.trim()) {
    const fontSize = Math.max(16, Math.round(targetW * 0.25));
    ctx.font = `800 ${fontSize}px ${sideObj.textFont}`;
    ctx.fillStyle = sideObj.textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textOffsetY = sideObj.img ? (targetW * 0.56) : (sideObj.clipart ? (targetW * 0.54) : 0);
    ctx.fillText(sideObj.text.trim(), sideObj.x, sideObj.y + textOffsetY, maxPrintableW);
  }

  return targetW;
}

function renderTshirtCanvas(showGuides = true) {
  const canvas = document.getElementById("tshirtDesignCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;
  const shirtHex = state.selectedColorHex || "#C9735B";
  const darkShirt = isColorDark(shirtHex);
  const sleeveType = state.studio.sleeve;
  const side = state.studio.activeSide;
  const sideObj = state.studio[side];
  const activeRealPhoto = sideObj.realPhotos[sleeveType].img;

  bufferCtx.clearRect(0, 0, W, H);
  let targetW = 140;

  if (activeRealPhoto) {
    const photo = activeRealPhoto;
    const pad = 45;
    const maxBox = W - pad * 2;
    const ratio = Math.min(maxBox / (photo.naturalWidth || 1), maxBox / (photo.naturalHeight || 1));
    const drawW = photo.naturalWidth * ratio;
    const drawH = photo.naturalHeight * ratio;
    const drawX = (W - drawW) / 2;
    const drawY = (H - drawH) / 2;

    bufferCtx.save();
    bufferCtx.drawImage(photo, drawX, drawY, drawW, drawH);

    bufferCtx.globalCompositeOperation = "source-atop";
    bufferCtx.fillStyle = shirtHex;
    bufferCtx.fillRect(0, 0, W, H);

    bufferCtx.globalCompositeOperation = "multiply";
    bufferCtx.globalAlpha = darkShirt ? 0.78 : 1.0;
    bufferCtx.drawImage(photo, drawX, drawY, drawW, drawH);

    if (darkShirt) {
      bufferCtx.globalCompositeOperation = "screen";
      bufferCtx.globalAlpha = 0.14;
      bufferCtx.drawImage(photo, drawX, drawY, drawW, drawH);
    }

    bufferCtx.globalAlpha = 1.0;
    bufferCtx.globalCompositeOperation = "source-atop";
    targetW = drawUserArtworkOnSide(bufferCtx, side, sideObj);

    bufferCtx.globalCompositeOperation = "multiply";
    bufferCtx.globalAlpha = 0.20;
    bufferCtx.drawImage(photo, drawX, drawY, drawW, drawH);
    bufferCtx.restore();

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.15)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(bufferCanvas, 0, 0);
    ctx.restore();

  } else if (side === "front" || side === "back") {
    bufferCtx.save();
    buildFrontBackShirtPath(bufferCtx, sleeveType);
    bufferCtx.fillStyle = shirtHex;
    bufferCtx.fill();
    bufferCtx.globalCompositeOperation = "source-atop";

    if (cottonTexturePattern) {
      bufferCtx.fillStyle = cottonTexturePattern;
      bufferCtx.fillRect(0, 0, W, H);
    }

    if (side === "front") {
      bufferCtx.beginPath();
      bufferCtx.moveTo(346, 110);
      bufferCtx.bezierCurveTo(372, 224, 528, 224, 554, 110);
      bufferCtx.quadraticCurveTo(450, 144, 346, 110);
      bufferCtx.fillStyle = darkShirt ? "rgba(0,0,0,0.40)" : "rgba(15,23,42,0.13)";
      bufferCtx.fill();

      bufferCtx.save();
      bufferCtx.fillStyle = "#F8FAFC";
      bufferCtx.shadowColor = "rgba(0,0,0,0.16)";
      bufferCtx.shadowBlur = 4;
      bufferCtx.fillRect(427, 134, 46, 40);
      bufferCtx.shadowBlur = 0;
      bufferCtx.fillStyle = "#38BDF8";
      bufferCtx.fillRect(432, 148, 36, 6);
      bufferCtx.fillStyle = "#94A3B8";
      bufferCtx.fillRect(435, 140, 30, 3);
      bufferCtx.fillRect(437, 159, 26, 3);
      bufferCtx.restore();

      bufferCtx.beginPath();
      bufferCtx.moveTo(340, 112);
      bufferCtx.bezierCurveTo(364, 238, 536, 238, 560, 112);
      bufferCtx.lineWidth = 23;
      bufferCtx.strokeStyle = shirtHex;
      bufferCtx.stroke();

      bufferCtx.beginPath();
      bufferCtx.moveTo(331, 114);
      bufferCtx.bezierCurveTo(356, 250, 544, 250, 569, 114);
      bufferCtx.lineWidth = 2.4;
      bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.20)";
      bufferCtx.stroke();

      bufferCtx.beginPath();
      bufferCtx.moveTo(349, 111);
      bufferCtx.bezierCurveTo(374, 226, 526, 226, 551, 111);
      bufferCtx.lineWidth = 1.8;
      bufferCtx.strokeStyle = darkShirt ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.45)";
      bufferCtx.stroke();
    } else {
      bufferCtx.beginPath();
      bufferCtx.moveTo(342, 112);
      bufferCtx.quadraticCurveTo(450, 160, 558, 112);
      bufferCtx.lineWidth = 21;
      bufferCtx.strokeStyle = shirtHex;
      bufferCtx.stroke();

      bufferCtx.beginPath();
      bufferCtx.moveTo(334, 115);
      bufferCtx.quadraticCurveTo(450, 172, 566, 115);
      bufferCtx.lineWidth = 2.4;
      bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.20)";
      bufferCtx.stroke();
    }

    targetW = drawUserArtworkOnSide(bufferCtx, side, sideObj);

    const bodyGrad = bufferCtx.createLinearGradient(210, 0, 690, 0);
    if (darkShirt) {
      bodyGrad.addColorStop(0, "rgba(0,0,0,0.34)");
      bodyGrad.addColorStop(0.20, "rgba(255,255,255,0.05)");
      bodyGrad.addColorStop(0.50, "rgba(255,255,255,0.09)");
      bodyGrad.addColorStop(0.80, "rgba(255,255,255,0.04)");
      bodyGrad.addColorStop(1, "rgba(0,0,0,0.36)");
    } else {
      bodyGrad.addColorStop(0, "rgba(15,23,42,0.15)");
      bodyGrad.addColorStop(0.20, "rgba(255,255,255,0.16)");
      bodyGrad.addColorStop(0.50, "rgba(255,255,255,0.28)");
      bodyGrad.addColorStop(0.80, "rgba(255,255,255,0.12)");
      bodyGrad.addColorStop(1, "rgba(15,23,42,0.16)");
    }
    bufferCtx.fillStyle = bodyGrad;
    bufferCtx.fillRect(0, 0, W, H);

    const folds = [
      { x1: 230, y1: 350, cx: 305, cy: 480, x2: 272, y2: 660, w: 26 },
      { x1: 670, y1: 350, cx: 595, cy: 490, x2: 622, y2: 675, w: 26 },
      { x1: 365, y1: 500, cx: 390, cy: 620, x2: 355, y2: 755, w: 32 },
      { x1: 530, y1: 480, cx: 505, cy: 615, x2: 540, y2: 760, w: 30 }
    ];
    if (sleeveType === "long") {
      folds.push(
        { x1: 112, y1: 410, cx: 138, cy: 485, x2: 88, y2: 565, w: 18 },
        { x1: 788, y1: 410, cx: 762, cy: 485, x2: 812, y2: 565, w: 18 }
      );
    }
    bufferCtx.save();
    bufferCtx.filter = "blur(13px)";
    folds.forEach(f => {
      bufferCtx.beginPath();
      bufferCtx.moveTo(f.x1, f.y1);
      bufferCtx.quadraticCurveTo(f.cx, f.cy, f.x2, f.y2);
      bufferCtx.lineWidth = f.w;
      bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.22)" : "rgba(15,23,42,0.075)";
      bufferCtx.stroke();
    });
    bufferCtx.restore();

    bufferCtx.save();
    bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.18)";
    bufferCtx.lineWidth = 2;
    bufferCtx.beginPath();
    bufferCtx.moveTo(168, 176);
    bufferCtx.bezierCurveTo(212, 240, 228, 300, 226, 358);
    bufferCtx.moveTo(732, 176);
    bufferCtx.bezierCurveTo(688, 240, 672, 300, 674, 358);
    bufferCtx.stroke();

    if (sleeveType === "long") {
      bufferCtx.fillStyle = darkShirt ? "rgba(0,0,0,0.22)" : "rgba(15,23,42,0.06)";
      bufferCtx.beginPath();
      bufferCtx.moveTo(36, 672);
      bufferCtx.quadraticCurveTo(84, 688, 134, 686);
      bufferCtx.lineTo(126, 722);
      bufferCtx.quadraticCurveTo(78, 724, 32, 705);
      bufferCtx.closePath();
      bufferCtx.fill();

      bufferCtx.beginPath();
      bufferCtx.moveTo(864, 672);
      bufferCtx.quadraticCurveTo(816, 688, 766, 686);
      bufferCtx.lineTo(774, 722);
      bufferCtx.quadraticCurveTo(822, 724, 868, 705);
      bufferCtx.closePath();
      bufferCtx.fill();
    }

    bufferCtx.setLineDash([4, 3]);
    bufferCtx.lineWidth = 1.4;
    bufferCtx.strokeStyle = darkShirt ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.16)";
    bufferCtx.beginPath();
    bufferCtx.moveTo(225, 768);
    bufferCtx.quadraticCurveTo(450, 796, 675, 768);
    bufferCtx.moveTo(225, 774);
    bufferCtx.quadraticCurveTo(450, 802, 675, 774);
    if (sleeveType === "short") {
      bufferCtx.moveTo(50, 382);
      bufferCtx.quadraticCurveTo(116, 414, 192, 432);
      bufferCtx.moveTo(850, 382);
      bufferCtx.quadraticCurveTo(784, 414, 708, 432);
    } else {
      bufferCtx.moveTo(36, 672);
      bufferCtx.quadraticCurveTo(84, 688, 134, 686);
      bufferCtx.moveTo(864, 672);
      bufferCtx.quadraticCurveTo(816, 688, 766, 686);
    }
    bufferCtx.stroke();
    bufferCtx.setLineDash([]);
    bufferCtx.restore();
    bufferCtx.restore();

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(bufferCanvas, 0, 0);
    ctx.restore();

    ctx.save();
    buildFrontBackShirtPath(ctx, sleeveType);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = darkShirt ? "rgba(15,23,42,0.35)" : "rgba(148,163,184,0.45)";
    ctx.stroke();
    ctx.restore();

  } else {
    const isLeftSide = side === "left";

    bufferCtx.save();
    if (isLeftSide) {
      bufferCtx.translate(W, 0);
      bufferCtx.scale(-1, 1);
    }

    buildSideProfileTorsoPath(bufferCtx);
    bufferCtx.fillStyle = shirtHex;
    bufferCtx.fill();

    bufferCtx.save();
    bufferCtx.clip();
    if (cottonTexturePattern) {
      bufferCtx.fillStyle = cottonTexturePattern;
      bufferCtx.fillRect(0, 0, W, H);
    }
    const torsoSideGrad = bufferCtx.createLinearGradient(290, 0, 610, 0);
    torsoSideGrad.addColorStop(0, darkShirt ? "rgba(0,0,0,0.28)" : "rgba(15,23,42,0.12)");
    torsoSideGrad.addColorStop(0.5, darkShirt ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.15)");
    torsoSideGrad.addColorStop(1, darkShirt ? "rgba(0,0,0,0.34)" : "rgba(15,23,42,0.15)");
    bufferCtx.fillStyle = torsoSideGrad;
    bufferCtx.fillRect(0, 0, W, H);

    bufferCtx.beginPath();
    bufferCtx.moveTo(350, 128);
    bufferCtx.quadraticCurveTo(445, 152, 546, 134);
    bufferCtx.lineWidth = 18;
    bufferCtx.strokeStyle = shirtHex;
    bufferCtx.stroke();
    bufferCtx.lineWidth = 2.2;
    bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.22)";
    bufferCtx.stroke();

    bufferCtx.setLineDash([4, 3]);
    bufferCtx.lineWidth = 1.5;
    bufferCtx.strokeStyle = darkShirt ? "rgba(255,255,255,0.15)" : "rgba(15,23,42,0.16)";
    bufferCtx.beginPath();
    bufferCtx.moveTo(450, 440);
    bufferCtx.lineTo(450, 785);
    bufferCtx.stroke();
    bufferCtx.setLineDash([]);
    bufferCtx.restore();

    buildSideProfileTorsoPath(bufferCtx);
    bufferCtx.lineWidth = 1.6;
    bufferCtx.strokeStyle = darkShirt ? "rgba(15,23,42,0.35)" : "rgba(148,163,184,0.45)";
    bufferCtx.stroke();

    bufferCtx.save();
    bufferCtx.shadowColor = darkShirt ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.18)";
    bufferCtx.shadowBlur = 16;
    bufferCtx.shadowOffsetY = 8;
    buildSideProfileSleevePath(bufferCtx, sleeveType);
    bufferCtx.fillStyle = shirtHex;
    bufferCtx.fill();
    bufferCtx.restore();

    bufferCtx.save();
    buildSideProfileSleevePath(bufferCtx, sleeveType);
    bufferCtx.clip();

    bufferCtx.beginPath();
    bufferCtx.moveTo(352, 228);
    bufferCtx.quadraticCurveTo(450, 248, 548, 228);
    bufferCtx.lineWidth = 2.2;
    bufferCtx.strokeStyle = darkShirt ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.18)";
    bufferCtx.stroke();

    if (sleeveType === "long") {
      bufferCtx.fillStyle = darkShirt ? "rgba(0,0,0,0.22)" : "rgba(15,23,42,0.06)";
      bufferCtx.fillRect(360, 700, 180, 46);
    }

    bufferCtx.setLineDash([4, 3]);
    bufferCtx.lineWidth = 1.4;
    bufferCtx.strokeStyle = darkShirt ? "rgba(255,255,255,0.18)" : "rgba(15,23,42,0.18)";
    const cuffY = sleeveType === "short" ? 430 : 702;
    bufferCtx.beginPath();
    bufferCtx.moveTo(338, cuffY);
    bufferCtx.quadraticCurveTo(450, cuffY + 18, 562, cuffY);
    bufferCtx.moveTo(338, cuffY + 6);
    bufferCtx.quadraticCurveTo(450, cuffY + 24, 562, cuffY + 6);
    bufferCtx.stroke();
    bufferCtx.setLineDash([]);
    bufferCtx.restore();
    bufferCtx.restore();

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(bufferCanvas, 0, 0);
    ctx.restore();

    ctx.save();
    buildSideProfileSleevePath(ctx, sleeveType);
    ctx.clip();
    targetW = drawUserArtworkOnSide(ctx, side, sideObj);

    const sleeveGrad = ctx.createLinearGradient(335, 0, 565, 0);
    if (darkShirt) {
      sleeveGrad.addColorStop(0, "rgba(0,0,0,0.34)");
      sleeveGrad.addColorStop(0.45, "rgba(255,255,255,0.10)");
      sleeveGrad.addColorStop(1, "rgba(0,0,0,0.34)");
    } else {
      sleeveGrad.addColorStop(0, "rgba(15,23,42,0.15)");
      sleeveGrad.addColorStop(0.45, "rgba(255,255,255,0.28)");
      sleeveGrad.addColorStop(1, "rgba(15,23,42,0.15)");
    }
    ctx.fillStyle = sleeveGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    buildSideProfileSleevePath(ctx, sleeveType);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = darkShirt ? "rgba(15,23,42,0.40)" : "rgba(148,163,184,0.50)";
    ctx.stroke();
    ctx.restore();
  }

  if (showGuides && hasSideArtwork(side)) {
    const boxW = targetW + 24;
    const boxH = targetW * 1.15 + 24;
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = darkShirt ? "#34D399" : "#059669";
    ctx.strokeRect(sideObj.x - boxW / 2, sideObj.y - boxH / 2, boxW, boxH);
    ctx.setLineDash([]);

    ctx.fillStyle = "#059669";
    ctx.beginPath();
    ctx.arc(sideObj.x + boxW / 2, sideObj.y + boxH / 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

function exportMockupDataUrl() {
  renderTshirtCanvas(false);
  const canvas = document.getElementById("tshirtDesignCanvas");
  const dataUrl = canvas.toDataURL("image/png");
  renderTshirtCanvas(true);
  return dataUrl;
}

function downloadStudioMockup() {
  const dataUrl = exportMockupDataUrl();
  const sideLabel = SIDE_LABELS[state.studio.activeSide].replace(/\s+/g, "_");
  const sleeveLabel = state.studio.sleeve === "short" ? "Pendek" : "Panjang";
  const link = document.createElement("a");
  link.download = `Mockup-Kaos-${sleeveLabel}-DTF-${state.selectedColor.replace(/\s+/g, "_")}-${sideLabel}.png`;
  link.href = dataUrl;
  link.click();
}
