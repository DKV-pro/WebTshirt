// =========================================================
// FORMULIR ORDER, MATRIKS UKURAN, UPLOAD FILE, GAS & WHATSAPP
// =========================================================
function updateOrderSummaryCardMode() {
  const hasStudioDesign = hasAnyStudioArtwork();
  const thumbEl = document.getElementById("orderSummaryThumb");
  const directIconEl = document.getElementById("orderDirectUploadIcon");
  const badgeEl = document.getElementById("orderSummaryBadge");
  const titleEl = document.getElementById("orderSummaryTitle");
  const infoEl = document.getElementById("orderSummaryPrintInfo");
  const btnLabelEl = document.getElementById("orderSummaryStudioBtnLabel");

  if (hasStudioDesign) {
    const activeSidesText = getSelectedPrintSidesList().join(", ");
    const sleeveLabel = state.studio.sleeve === "short" ? "Lengan Pendek" : "Lengan Panjang";

    thumbEl.src = exportMockupDataUrl();
    thumbEl.classList.remove("hidden");
    directIconEl.classList.add("hidden");

    badgeEl.textContent = "Desain Studio Siap Cetak DTF";
    titleEl.textContent = `Kaos ${state.selectedColor} • ${sleeveLabel}`;
    infoEl.textContent = `Metode: Sablon DTF • Sisi: ${activeSidesText}`;
    btnLabelEl.textContent = "Ubah Desain di Studio";
  } else {
    thumbEl.classList.add("hidden");
    directIconEl.classList.remove("hidden");

    badgeEl.textContent = "Mode Order Langsung • Kirim File Desain";
    titleEl.textContent = "Sudah Punya File Desain Siap Cetak?";
    infoEl.textContent = "Isi rincian ukuran di bawah dan unggah file desain Anda pada Bagian 2 (PNG, JPG, SVG, atau PDF).";
    btnLabelEl.textContent = "Buka Studio Desain";
  }
}

function proceedFromStudioToOrderForm() {
  const frontHas = hasSideArtwork("front");
  const backHas = hasSideArtwork("back");
  const rightHas = hasSideArtwork("right");
  const leftHas = hasSideArtwork("left");
  const anyDesign = frontHas || backHas || rightHas || leftHas;

  document.getElementById("chkSideFront").checked = frontHas || !anyDesign;
  document.getElementById("chkSideBack").checked = backHas;
  document.getElementById("chkSideRight").checked = rightHas;
  document.getElementById("chkSideLeft").checked = leftHas;
  updatePrintSideVisibility();

  openOrderFormPage(true);
}

function renderOrderColorSwatches() {
  const formContainer = document.getElementById("formColorSwatches");
  formContainer.innerHTML = TSHIRT_COLORS.map(c => `
    <button type="button" data-color="${c.name}" onclick="selectColor('${c.name}', '${c.hex}')"
      class="color-swatch-btn w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-700 text-left transition">
      <span class="w-4 h-4 rounded-full shrink-0" style="background-color:${c.hex}; border: 1.5px solid ${c.border};"></span>
      <span class="truncate">${c.name}</span>
    </button>
  `).join("");

  const customInput = document.getElementById("customColorInput");
  customInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    if (val) {
      state.selectedColor = val;
      document.getElementById("activeColorLabel").textContent = val;
      document.querySelectorAll(".color-swatch-btn").forEach(btn => {
        btn.classList.remove("border-brand-600", "bg-brand-50", "text-brand-800");
      });
    } else {
      selectColor(TSHIRT_COLORS[0].name, TSHIRT_COLORS[0].hex);
    }
  });

  selectColor(state.selectedColor, state.selectedColorHex);
}

function selectColor(colorName, hexCode = null) {
  const found = TSHIRT_COLORS.find(c => c.name === colorName);
  const resolvedHex = hexCode || (found ? found.hex : "#C9735B");

  state.selectedColor = colorName;
  state.selectedColorHex = resolvedHex;

  const customInput = document.getElementById("customColorInput");
  if (customInput) customInput.value = "";
  const activeLabel = document.getElementById("activeColorLabel");
  if (activeLabel) activeLabel.textContent = colorName;

  document.querySelectorAll(".color-swatch-btn").forEach(btn => {
    const isSelected = btn.getAttribute("data-color") === colorName;
    btn.classList.toggle("border-brand-600", isSelected);
    btn.classList.toggle("bg-brand-50", isSelected);
    btn.classList.toggle("text-brand-800", isSelected);
  });

  document.querySelectorAll(".studio-color-dot").forEach(dot => {
    const isSelected = dot.getAttribute("data-color") === colorName;
    dot.classList.toggle("ring-2", isSelected);
    dot.classList.toggle("ring-offset-2", isSelected);
    dot.classList.toggle("ring-brand-600", isSelected);
    dot.classList.toggle("scale-110", isSelected);
  });

  updateStudioStatusUI();
  if (state.currentView === "order") {
    updateOrderSummaryCardMode();
  }
  renderTshirtCanvas(true);
}

function renderSizeMatrices() {
  renderSleeveGroup("short", "shortSleeveMatrix");
  renderSleeveGroup("long", "longSleeveMatrix");
  updateTotals();
}

function renderSleeveGroup(type, containerId) {
  const container = document.getElementById(containerId);
  container.innerHTML = SIZES.map(size => `
    <div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-7 h-7 rounded-lg bg-slate-100 text-slate-900 font-extrabold text-xs flex items-center justify-center shrink-0">${size}</span>
        <span class="text-xs font-semibold text-slate-600 truncate">Size ${size}</span>
      </div>

      <div class="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">
        <button type="button" onclick="adjustQty('${type}', '${size}', -1)" aria-label="Kurangi ${size}"
          class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 text-slate-700 font-extrabold text-sm flex items-center justify-center transition">
          −
        </button>
        <input type="number" min="0" value="0" id="qty_${type}_${size}"
          onchange="setQtyDirect('${type}', '${size}', this.value)"
          class="w-10 text-center font-bold text-xs sm:text-sm text-slate-900 bg-transparent focus:outline-none" />
        <button type="button" onclick="adjustQty('${type}', '${size}', 1)" aria-label="Tambah ${size}"
          class="w-7 h-7 rounded-lg bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-extrabold text-sm flex items-center justify-center transition">
          +
        </button>
      </div>
    </div>
  `).join("");
}

function adjustQty(type, size, delta) {
  const current = state.quantities[type][size] || 0;
  const next = Math.max(0, current + delta);
  state.quantities[type][size] = next;
  document.getElementById(`qty_${type}_${size}`).value = next;
  updateTotals();
}

function setQtyDirect(type, size, rawValue) {
  const parsed = Math.max(0, parseInt(rawValue, 10) || 0);
  state.quantities[type][size] = parsed;
  document.getElementById(`qty_${type}_${size}`).value = parsed;
  updateTotals();
}

function updateTotals() {
  const shortTotal = SIZES.reduce((sum, s) => sum + state.quantities.short[s], 0);
  const longTotal = SIZES.reduce((sum, s) => sum + state.quantities.long[s], 0);
  const grandTotal = shortTotal + longTotal;

  document.getElementById("subtotalShortBadge").textContent = `${shortTotal} pcs`;
  document.getElementById("subtotalLongBadge").textContent = `${longTotal} pcs`;
  document.getElementById("totalPcsBadge").textContent = `${grandTotal} pcs`;
}

function setupPrintSideListeners() {
  document.querySelectorAll(".side-check-input").forEach(chk => {
    chk.addEventListener("change", updatePrintSideVisibility);
  });
  updatePrintSideVisibility();
}

function getSelectedPrintSidesList() {
  const list = [];
  if (document.getElementById("chkSideFront").checked) list.push("Depan");
  if (document.getElementById("chkSideBack").checked) list.push("Belakang");
  if (document.getElementById("chkSideRight").checked) list.push("Sisi Kanan");
  if (document.getElementById("chkSideLeft").checked) list.push("Sisi Kiri");
  return list;
}

function updatePrintSideVisibility() {
  const frontChecked = document.getElementById("chkSideFront").checked;
  const backChecked = document.getElementById("chkSideBack").checked;
  const rightChecked = document.getElementById("chkSideRight").checked;
  const leftChecked = document.getElementById("chkSideLeft").checked;

  document.getElementById("frontPrintFields").classList.toggle("hidden", !frontChecked);
  document.getElementById("backPrintFields").classList.toggle("hidden", !backChecked);

  const sleeveWrap = document.getElementById("sleevePrintFields");
  sleeveWrap.classList.toggle("hidden", !(rightChecked || leftChecked));
  document.getElementById("rightSleeveInputWrap").classList.toggle("hidden", !rightChecked);
  document.getElementById("leftSleeveInputWrap").classList.toggle("hidden", !leftChecked);
}

function setupDropzone() {
  const dropzone = document.getElementById("dropzoneArea");
  const fileInput = document.getElementById("designFileInput");
  const removeBtn = document.getElementById("removeFileBtn");

  dropzone.addEventListener("click", () => fileInput.click());

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("border-brand-600", "bg-brand-50/60");
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("border-brand-600", "bg-brand-50/60");
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("border-brand-600", "bg-brand-50/60");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleSelectedFile(e.target.files[0]);
    }
  });

  removeBtn.addEventListener("click", () => {
    state.uploadedFile = null;
    fileInput.value = "";
    document.getElementById("filePreviewBox").classList.add("hidden");
    dropzone.classList.remove("hidden");
  });
}

function handleSelectedFile(file) {
  const MAX_BYTES = 8 * 1024 * 1024;
  const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "application/pdf"];

  if (!allowedTypes.includes(file.type)) {
    showFormError("Format file tidak didukung. Gunakan PNG, JPG, WEBP, SVG, atau PDF.");
    return;
  }

  if (file.size > MAX_BYTES) {
    showFormError("Ukuran file melebihi batas maksimal 8 MB. Silakan kompres file terlebih dahulu.");
    return;
  }

  hideFormError();
  const reader = new FileReader();
  reader.onload = function(evt) {
    const dataUrl = evt.target.result;
    const base64Pure = dataUrl.split(",")[1];

    state.uploadedFile = {
      name: file.name,
      mimeType: file.type,
      size: file.size,
      base64: base64Pure
    };

    const previewBox = document.getElementById("filePreviewBox");
    const imgThumb = document.getElementById("previewImageThumb");
    const pdfIcon = document.getElementById("previewPdfIcon");

    document.getElementById("previewFileName").textContent = file.name;
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    document.getElementById("previewFileMeta").textContent = `${sizeMB} MB • Siap diunggah ke Drive`;

    if (file.type === "application/pdf") {
      imgThumb.classList.add("hidden");
      pdfIcon.classList.remove("hidden");
    } else {
      pdfIcon.classList.add("hidden");
      imgThumb.src = dataUrl;
      imgThumb.classList.remove("hidden");
    }

    document.getElementById("dropzoneArea").classList.add("hidden");
    previewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function formatRupiah(valueStr) {
  const digits = valueStr.replace(/\D/g, "");
  if (!digits) return "";
  return "Rp " + parseInt(digits, 10).toLocaleString("id-ID");
}

function setupCurrencyFormatters() {
  document.querySelectorAll(".currency-input").forEach(input => {
    input.addEventListener("input", (e) => {
      e.target.value = formatRupiah(e.target.value);
    });
  });
}

function setupValidationAndSubmit() {
  const termsCheckbox = document.getElementById("termsCheckbox");
  const submitBtn = document.getElementById("submitOrderBtn");
  const waInput = document.getElementById("customerWhatsapp");

  termsCheckbox.addEventListener("change", () => {
    submitBtn.disabled = !termsCheckbox.checked;
  });

  waInput.addEventListener("input", (e) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, "");
    e.target.value = cleaned;
    const errEl = document.getElementById("waErrorMsg");
    if (cleaned.length > 0 && (cleaned.length < 9 || cleaned.length > 15)) {
      errEl.classList.remove("hidden");
    } else {
      errEl.classList.add("hidden");
    }
  });

  document.getElementById("orderForm").addEventListener("submit", handleFormSubmit);
}

function showFormError(msg) {
  const box = document.getElementById("formErrorBox");
  document.getElementById("formErrorText").textContent = msg;
  box.classList.remove("hidden");
  box.scrollIntoView({ behavior: "smooth", block: "center" });
}

function hideFormError() {
  document.getElementById("formErrorBox").classList.add("hidden");
}

function formatSizeBreakdown(qtyObj) {
  const parts = [];
  SIZES.forEach(s => {
    if (qtyObj[s] > 0) parts.push(`${s}: ${qtyObj[s]}`);
  });
  return parts.length > 0 ? parts.join(", ") : "-";
}

async function handleFormSubmit(e) {
  e.preventDefault();
  hideFormError();

  const customerName = document.getElementById("customerName").value.trim();
  const customerWhatsapp = document.getElementById("customerWhatsapp").value.trim();
  const customerAddress = document.getElementById("customerAddress").value.trim();
  const tshirtColor = state.selectedColor.trim();

  const shortTotal = SIZES.reduce((sum, s) => sum + state.quantities.short[s], 0);
  const longTotal = SIZES.reduce((sum, s) => sum + state.quantities.long[s], 0);
  const totalPcs = shortTotal + longTotal;

  const selectedSides = getSelectedPrintSidesList();

  if (!tshirtColor) return showFormError("Silakan pilih atau ketik warna kaos terlebih dahulu.");
  if (totalPcs <= 0) return showFormError("Jumlah pesanan minimal 1 pcs pada Lengan Pendek atau Lengan Panjang.");
  if (selectedSides.length === 0) return showFormError("Pilih minimal 1 sisi sablon DTF (Depan, Belakang, Sisi Kanan, atau Sisi Kiri).");
  if (!customerName) return showFormError("Nama Pemesan / Instansi wajib diisi.");
  if (!/^[0-9]{9,15}$/.test(customerWhatsapp)) {
    return showFormError("No. WhatsApp wajib diisi dengan angka yang valid (9–15 digit).");
  }
  if (!customerAddress) return showFormError("Alamat lengkap wajib diisi.");
  if (!document.getElementById("termsCheckbox").checked) {
    return showFormError("Anda wajib mencentang persetujuan Ketentuan Order.");
  }

  if (!GAS_WEB_APP_URL || GAS_WEB_APP_URL === "URL_WEB_APP_GAS_ANDA") {
    return showFormError("Konfigurasi GAS_WEB_APP_URL belum diisi pada js/config.js. Silakan masukkan URL Web App Google Apps Script Anda.");
  }

  const printSide = selectedSides.join(" + ");
  const frontDetail = document.getElementById("chkSideFront").checked
    ? `${document.getElementById("frontPrintSize").value.trim() || "-"} (${document.getElementById("frontPrintPosition").value})`
    : "-";
  const backDetail = document.getElementById("chkSideBack").checked
    ? `${document.getElementById("backPrintSize").value.trim() || "-"} (${document.getElementById("backPrintPosition").value})`
    : "-";
  const rightDetail = document.getElementById("chkSideRight").checked
    ? (document.getElementById("rightPrintSize").value.trim() || "Lengan Kanan")
    : "-";
  const leftDetail = document.getElementById("chkSideLeft").checked
    ? (document.getElementById("leftPrintSize").value.trim() || "Lengan Kiri")
    : "-";

  const shippingMethod = document.querySelector('input[name="shippingMethod"]:checked').value;
  const paymentMethod = document.getElementById("paymentMethod").value;
  const dpAmount = document.getElementById("dpAmount").value.trim() || "Rp 0";
  const remainingAmount = document.getElementById("remainingAmount").value.trim() || "Rp 0";

  const studioNotes = [];
  if (rightDetail !== "-") studioNotes.push(`Sisi Kanan: ${rightDetail}`);
  if (leftDetail !== "-") studioNotes.push(`Sisi Kiri: ${leftDetail}`);
  SIDE_ORDER.forEach(sKey => {
    const sObj = state.studio[sKey];
    if (sObj.text && sObj.text.trim()) studioNotes.push(`Teks ${SIDE_LABELS[sKey]}: "${sObj.text.trim()}"`);
    if (sObj.clipart) studioNotes.push(`Clip Art ${SIDE_LABELS[sKey]}: ${sObj.clipart.label}`);
  });

  const rawNotes = document.getElementById("designNotes").value.trim();
  const combinedNotes = [rawNotes, ...studioNotes].filter(Boolean).join(" | ") || "-";

  const shortBreakdown = formatSizeBreakdown(state.quantities.short);
  const longBreakdown = formatSizeBreakdown(state.quantities.long);

  // Kirim file logo/desain yang diupload form DAN/ATAU mockup hasil Studio 4 Sisi
  let studioMockupPayload = null;
  if (hasAnyStudioArtwork()) {
    const mockupBase64 = exportMockupDataUrl().split(",")[1];
    studioMockupPayload = {
      name: `Mockup-Studio-${customerName.replace(/\s+/g, "_")}.png`,
      mimeType: "image/png",
      size: Math.round((mockupBase64.length * 3) / 4),
      base64: mockupBase64
    };
  }

  const payload = {
    customerName,
    customerWhatsapp,
    customerAddress,
    tshirtColor,
    longSleeveSummary: longBreakdown,
    shortSleeveSummary: shortBreakdown,
    totalPcs,
    printSide,
    frontPrintDetail: frontDetail,
    backPrintDetail: backDetail,
    rightPrintDetail: rightDetail,
    leftPrintDetail: leftDetail,
    designNotes: combinedNotes,
    shippingMethod,
    paymentMethod,
    dpAmount,
    remainingAmount,
    designFile: state.uploadedFile,
    studioMockupFile: studioMockupPayload
  };

  document.getElementById("loadingOverlay").classList.remove("hidden");

  try {
    const response = await fetch(GAS_WEB_APP_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!result || result.status !== "success") {
      throw new Error(result && result.message ? result.message : "Gagal menyimpan data ke server.");
    }

    const orderId = result.orderId;
    const uploadedDesignUrl = result.uploadedDesignUrl || "";
    const studioMockupUrl = result.studioMockupUrl || "";
    const fileUrl = result.fileUrl || "Akan dikirim menyusul via WhatsApp";

    const pesanWhatsApp = buildWhatsAppMessage({
      orderId,
      customerName,
      customerWhatsapp,
      customerAddress,
      tshirtColor,
      longBreakdown,
      shortBreakdown,
      totalPcs,
      printSide,
      frontDetail,
      backDetail,
      rightDetail,
      leftDetail,
      uploadedDesignUrl,
      studioMockupUrl,
      fileUrl,
      designNotes: combinedNotes,
      shippingMethod,
      paymentMethod,
      dpAmount,
      remainingAmount
    });

    const waUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(pesanWhatsApp)}`;
    state.lastWhatsAppText = pesanWhatsApp;
    state.lastWhatsAppUrl = waUrl;

    renderSuccessScreen({
      orderId,
      customerName,
      totalPcs,
      fileUrl,
      waUrl
    });

    document.getElementById("loadingOverlay").classList.add("hidden");
    window.location.href = waUrl;

  } catch (err) {
    document.getElementById("loadingOverlay").classList.add("hidden");
    showFormError("Terjadi kendala saat mengirim pesanan: " + err.message);
  }
}

function buildWhatsAppMessage(d) {
  const lines = [
    `*HALO ADMIN, SAYA INGIN ORDER KAOS SABLON DTF*`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `*ID Order:* ${d.orderId}`,
    ``,
    `*1. DATA PEMESAN*`,
    `• Nama/Instansi: ${d.customerName}`,
    `• No. WhatsApp: ${d.customerWhatsapp}`,
    `• Alamat: ${d.customerAddress}`,
    ``,
    `*2. RINCIAN KAOS*`,
    `• Warna Kaos: ${d.tshirtColor}`
  ];

  if (d.shortBreakdown !== "-") {
    lines.push(`• Lengan Pendek: ${d.shortBreakdown}`);
  }
  if (d.longBreakdown !== "-") {
    lines.push(`• Lengan Panjang: ${d.longBreakdown}`);
  }
  lines.push(`• *Total Pesanan:* *${d.totalPcs} pcs*`);

  lines.push(
    ``,
    `*3. DETAIL SABLON DTF & DESAIN*`,
    `• Metode Cetak: Sablon DTF High-Res`,
    `• Sisi Sablon: ${d.printSide}`
  );
  if (d.frontDetail !== "-") {
    lines.push(`• Sablon DTF Depan: ${d.frontDetail}`);
  }
  if (d.backDetail !== "-") {
    lines.push(`• Sablon DTF Belakang: ${d.backDetail}`);
  }
  if (d.rightDetail !== "-") {
    lines.push(`• Sablon Sisi Kanan: ${d.rightDetail}`);
  }
  if (d.leftDetail !== "-") {
    lines.push(`• Sablon Sisi Kiri: ${d.leftDetail}`);
  }

  if (d.uploadedDesignUrl && d.studioMockupUrl) {
    lines.push(`• File Logo / Desain Asli: ${d.uploadedDesignUrl}`);
    lines.push(`• Link Mockup Kaos: ${d.studioMockupUrl}`);
  } else {
    lines.push(`• File Desain / Mockup: ${d.fileUrl}`);
  }

  lines.push(
    `• Catatan Desain: ${d.designNotes}`,
    ``,
    `*4. PENGIRIMAN & PEMBAYARAN*`,
    `• Pengiriman: ${d.shippingMethod}`,
    `• Pembayaran: ${d.paymentMethod}`,
    `• Nominal DP: ${d.dpAmount}`,
    `• Sisa Pembayaran: ${d.remainingAmount}`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `Mohon konfirmasi total tagihan finalnya ya Admin. Terima kasih!`
  );

  return lines.join("\n");
}

function renderSuccessScreen({ orderId, customerName, totalPcs, fileUrl, waUrl }) {
  document.getElementById("orderForm").classList.add("hidden");
  document.getElementById("orderMockupSummaryCard").classList.add("hidden");

  const successView = document.getElementById("orderSuccessView");
  successView.classList.remove("hidden");

  document.getElementById("successOrderId").textContent = orderId;
  document.getElementById("successCustomerName").textContent = customerName;
  document.getElementById("successTotalPcs").textContent = `${totalPcs} pcs`;

  const fileLinkEl = document.getElementById("successFileLink");
  if (fileUrl.startsWith("http")) {
    fileLinkEl.innerHTML = `<a href="${fileUrl}" target="_blank" rel="noopener" class="text-brand-600 underline hover:text-brand-700">Lihat Desain / Mockup di Drive</a>`;
  } else {
    fileLinkEl.textContent = fileUrl;
  }

  const reopenBtn = document.getElementById("reopenWaBtn");
  reopenBtn.href = waUrl;

  const copyBtn = document.getElementById("copyOrderTextBtn");
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(state.lastWhatsAppText);
      document.getElementById("copyBtnLabel").textContent = "Teks Order Tersalin!";
      setTimeout(() => {
        document.getElementById("copyBtnLabel").textContent = "Salin Teks Order";
      }, 2500);
    } catch {
      alert("Gagal menyalin otomatis. Silakan salin manual melalui WhatsApp.");
    }
  };

  lucide.createIcons();
}

function resetOrderPage(scrollTop = true) {
  document.getElementById("orderForm").reset();
  SIZES.forEach(s => {
    state.quantities.short[s] = 0;
    state.quantities.long[s] = 0;
    document.getElementById(`qty_short_${s}`).value = 0;
    document.getElementById(`qty_long_${s}`).value = 0;
  });
  updateTotals();

  SIDE_ORDER.forEach(side => {
    state.studio[side].img = null;
    state.studio[side].imgDataUrl = null;
    state.studio[side].imgName = "";
    state.studio[side].text = "";
    state.studio[side].clipart = null;
  });
  document.getElementById("studioTextInput").value = "";
  setStudioSide("front");
  setStudioSleeve("short");
  resetCanvasZoom();

  state.uploadedFile = null;
  document.getElementById("filePreviewBox").classList.add("hidden");
  document.getElementById("dropzoneArea").classList.remove("hidden");
  document.getElementById("submitOrderBtn").disabled = true;
  selectColor(TSHIRT_COLORS[0].name, TSHIRT_COLORS[0].hex);

  document.getElementById("chkSideFront").checked = true;
  document.getElementById("chkSideBack").checked = false;
  document.getElementById("chkSideRight").checked = false;
  document.getElementById("chkSideLeft").checked = false;
  updatePrintSideVisibility();
  updateOrderSummaryCardMode();

  document.getElementById("orderSuccessView").classList.add("hidden");
  document.getElementById("orderMockupSummaryCard").classList.remove("hidden");
  document.getElementById("orderForm").classList.remove("hidden");

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}
