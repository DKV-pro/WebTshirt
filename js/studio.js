// =========================================================
// MESIN STUDIO DESAIN 4 SISI, CLIP ART VEKTOR/PNG & MULTI-ZOOM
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
// CLIP ART VEKTOR OFFLINE/INSTAN + BATCH JSON ICONIFY
// =========================================================
function buildResolvedClipartSrc(item, overrideColor = null) {
  if (!item) return "";
  const chosenColor = overrideColor !== null ? overrideColor : state.studio.clipartColor;

  if (item.svgBody) {
    const effectiveColor = chosenColor || item.defaultColor || "#111827";
    const viewBox = item.viewBox || "0 0 24 24";
    const coloredBody = item.svgBody.replace(/currentColor/gi, effectiveColor);
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="256" height="256" fill="${effectiveColor}" color="${effectiveColor}">${coloredBody}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  }

  return item.src || "";
}

function normalizeClipartSearchQuery(rawQuery) {
  const cleaned = rawQuery.trim().toLowerCase();
  if (!cleaned) return "";

  if (CLIPART_ID_TO_EN[cleaned]) {
    return CLIPART_ID_TO_EN[cleaned];
  }

  const firstWord = cleaned.split(/\s+/)[0];
  return CLIPART_ID_TO_EN[firstWord] || firstWord;
}

function renderClipartCategoryPills() {
  const container = document.getElementById("clipartCategoryPills");
  if (!container) return;

  container.innerHTML = CLIPART_CATEGORIES.map(cat => {
    const isActive = state.studio.clipartCategory === cat.id;
    return `
      <button type="button" onclick="selectClipartCategory('${cat.id}')"
        class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition ${
          isActive
            ? "bg-slate-900 text-white"
            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
    const updatedSrc = buildResolvedClipartSrc(activeSideObj.clipart, hexColor);
    if (updatedSrc !== activeSideObj.clipart.resolvedSrc) {
      loadClipartImageOntoSide(state.studio.activeSide, {
        ...activeSideObj.clipart,
        resolvedSrc: updatedSrc
      });
    }
  }

  renderClipartGrid();
}

function selectClipartCategory(catId) {
  state.studio.clipartCategory = catId;
  renderClipartCategoryPills();

  const cat = CLIPART_CATEGORIES.find(c => c.id === catId);
  const searchInput = document.getElementById("clipartSearchInput");
  const clearBtn = document.getElementById("clearClipartSearchBtn");
  const statusEl = document.getElementById("clipartSearchStatus");

  if (!cat || cat.id === "preset") {
    if (searchInput) searchInput.value = "";
    if (clearBtn) clearBtn.classList.add("hidden");
    state.studio.clipartResults = [...CLIPART_ITEMS];
    if (statusEl) statusEl.textContent = `Menampilkan ${CLIPART_ITEMS.length} clip art vektor bawaan siap cetak`;
    renderClipartGrid();
    return;
  }

  const localMatches = cat.localGroup
    ? CLIPART_ITEMS.filter(item => item.group === cat.localGroup)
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
    // Filter hanya set vektor siluet bersih (menghindari emoji kompleks & rate-limit 30+ request gambar)
    const allowedPrefixes = "mdi,tabler,ph,ri,bi,fa6-solid";
    const searchUrl = `https://api.iconify.design/search?query=${encodeURIComponent(englishQuery)}&limit=36&prefixes=${allowedPrefixes}`;
    const res = await fetch(searchUrl);
    if (!res.ok) throw new Error("API pencarian tidak merespons");
    const data = await res.json();
    const icons = Array.isArray(data.icons) ? data.icons : [];

    // Kelompokkan ikon per koleksi (prefix) agar cukup 1 request JSON per koleksi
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
      state.studio.clipartResults = [...CLIPART_ITEMS];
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
    const fallbackList = localFallbackItems.length > 0 ? localFallbackItems : [...CLIPART_ITEMS];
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
    state.studio.clipartResults = [...CLIPART_ITEMS];
  }

  const isWhiteIconMode = state.studio.clipartColor === "#FFFFFF";

  grid.innerHTML = state.studio.clipartResults.map((item, idx) => {
    const resolvedSrc = buildResolvedClipartSrc(item);
    const hasWhiteDefault = !state.studio.clipartColor && item.defaultColor === "#FFFFFF";
    const useDarkTile = isWhiteIconMode || hasWhiteDefault;

    return `
      <button type="button" onclick="selectStudioClipart(${idx})" title="${item.label}"
        class="flex flex-col items-center justify-center p-2 rounded-xl border border-slate-200 hover:border-brand-600 ${
          useDarkTile ? "bg-slate-800 hover:bg-slate-700" : "bg-white hover:bg-brand-50/50"
        } transition">
        <img src="${resolvedSrc}" alt="${item.label}" onerror="this.closest('button')?.remove()" class="w-8 h-8 object-contain mb-1 pointer-events-none" />
        <span class="text-[9px] font-bold ${useDarkTile ? "text-slate-100" : "text-slate-700"} truncate w-full text-center capitalize">${item.label}</span>
      </button>
    `;
  }).join("");
}

function loadClipartImageOntoSide(side, clipartObj) {
  if (!clipartObj.resolvedSrc) return;

  const img = new Image();
  img.onload = () => {
    clipartObj.img = img;
    state.studio[side].clipart = clipartObj;
    updateStudioStatusUI();
    refreshLayerDrawerList();
    renderTshirtCanvas(true);
  };
  img.onerror = () => {
    alert("Ikon ini tidak dapat dirender. Silakan pilih ikon lainnya.");
  };
  img.src = clipartObj.resolvedSrc;
}

function selectStudioClipart(resultIndex) {
  const item = state.studio.clipartResults[resultIndex];
  if (!item) return;

  snapshotStudioHistory();
  const activeSide = state.studio.activeSide;
  const resolvedSrc = buildResolvedClipartSrc(item);
  const clipartPayload = {
    ...item,
    resolvedSrc,
    img: null
  };

  loadClipartImageOntoSide(activeSide, clipartPayload);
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
