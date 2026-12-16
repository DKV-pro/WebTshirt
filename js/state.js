// =========================================================
// STATE APLIKASI & BUFFER KANVAS STUDIO
// =========================================================
function createEmptySideState(defaultX, defaultY, defaultScale) {
  return {
    img: null,
    imgDataUrl: null,
    imgName: "",
    text: "",
    textColor: "#FFFFFF",
    textFont: "'Plus Jakarta Sans', sans-serif",
    clipart: null,
    x: defaultX,
    y: defaultY,
    scale: defaultScale,
    realPhotos: {
      short: { img: null, label: "" },
      long: { img: null, label: "" }
    }
  };
}

const state = {
  currentView: "storefront",
  activeCatalogFilter: "all",
  tutorialStep: 0,
  selectedColor: "Terracotta",
  selectedColorHex: "#C9735B",
  quantities: {
    short: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 },
    long: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }
  },
  studio: {
    sleeve: "short",
    activeSide: "front",
    zoomStepIndex: 1,
    panX: 0,
    panY: 0,
    activeDrawer: null,
    clipartColor: "",
    clipartCategory: "preset",
    clipartResults: [],
    front: createEmptySideState(450, 390, 44),
    back: createEmptySideState(450, 405, 64),
    right: createEmptySideState(450, 325, 36),
    left: createEmptySideState(450, 325, 36),
    history: [],
    isDragging: false,
    isPanning: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    panStartX: 0,
    panStartY: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1.0
  },
  uploadedFile: null,
  lastWhatsAppText: "",
  lastWhatsAppUrl: ""
};

const bufferCanvas = document.createElement("canvas");
bufferCanvas.width = 900;
bufferCanvas.height = 900;
const bufferCtx = bufferCanvas.getContext("2d");

const cottonTexturePattern = (() => {
  const tex = document.createElement("canvas");
  tex.width = 24;
  tex.height = 24;
  const tctx = tex.getContext("2d");
  tctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 24; y += 3) {
    for (let x = 0; x < 24; x += 3) {
      if ((x + y) % 6 === 0) tctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  tctx.fillStyle = "rgba(15,23,42,0.035)";
  for (let y = 1; y < 24; y += 3) {
    for (let x = 1; x < 24; x += 3) {
      if ((x + y) % 6 === 2) tctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  return bufferCtx.createPattern(tex, "repeat");
})();
