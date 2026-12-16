let selectedUploadFilePayload = null;

function openOwnShirtOrder() {
  navigateTo('order');
  const ownRadio = document.querySelector('input[name="serviceType"][value="Jasa Sablon Kaus Bawaan Pelanggan"]');
  if (ownRadio) ownRadio.checked = true;
  document.getElementById('orderProductName').value = 'Jasa Sablon DTF Kaus Bawaan Pelanggan';
  document.getElementById('orderShirtColor').value = 'Kaus Bawaan (Sesuai Catatan)';
  recalculateOrder();
}

function selectProductForOrder(product) {
  navigateTo('order');
  const storeRadio = document.querySelector('input[name="serviceType"][value="Kaus Toko + Sablon DTF"]');
  if (storeRadio) storeRadio.checked = true;
  document.getElementById('orderProductName').value = product.name;
  recalculateOrder();
}

function clearStudioAttachment() {
  AppState.studioAttachment = null;
  const box = document.getElementById('studioAttachedBox');
  if (box) box.classList.add('hidden');
}

function validateOrderFile(input) {
  const file = input.files && input.files[0];
  const hint = document.getElementById('orderFileHint');
  if (!file) {
    selectedUploadFilePayload = null;
    return;
  }
  if (file.size > APP_CONFIG.MAX_UPLOAD_BYTES) {
    alert('Ukuran berkas terlalu besar! Maksimal 8 MB.');
    input.value = '';
    selectedUploadFilePayload = null;
    hint.textContent = 'File ditolak karena melebihi 8 MB.';
    hint.className = 'text-[11px] text-[#e23434] mt-1 font-semibold';
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    selectedUploadFilePayload = {
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      base64: e.target.result.split(',')[1]
    };
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    hint.textContent = `Berkas siap: ${file.name} (${sizeMb} MB)`;
    hint.className = 'text-[11px] text-emerald-700 mt-1 font-medium';
  };
  reader.readAsDataURL(file);
}

function recalculateOrder() {
  const serviceRadio = document.querySelector('input[name="serviceType"]:checked');
  const isOwnShirt = serviceRadio && serviceRadio.value.includes('Bawaan');

  const baseShort = Number(AppState.settings.harga_dasar_kaus) || 65000;
  const baseLong = Number(AppState.settings.harga_lengan_panjang) || 75000;
  const ownShirtFee = Number(AppState.settings.harga_jasa_bawaan) || 25000;
  const extraSideFee = Number(AppState.settings.biaya_sisi_tambahan) || 15000;

  const checkedSides = Array.from(document.querySelectorAll('input[name="printSide"]:checked')).map(el => el.value);
  const sidesCount = Math.max(checkedSides.length, 1);
  const extraSidesTotal = (sidesCount - 1) * extraSideFee;

  let totalQty = 0;
  let estimatedTotal = 0;
  const shortParts = [];
  const longParts = [];

  document.querySelectorAll('.qty-input').forEach(inp => {
    const qty = Math.max(0, parseInt(inp.value, 10) || 0);
    if (qty > 0) {
      const sleeve = inp.getAttribute('data-sleeve');
      const size = inp.getAttribute('data-size');
      totalQty += qty;

      const unitPrice = isOwnShirt
        ? ownShirtFee + extraSidesTotal
        : (sleeve === 'Panjang' ? baseLong : baseShort) + extraSidesTotal;

      estimatedTotal += qty * unitPrice;

      if (sleeve === 'Pendek') shortParts.push(`${size}(${qty})`);
      else longParts.push(`${size}(${qty})`);
    }
  });

  const sizeSummaryArr = [];
  if (shortParts.length) sizeSummaryArr.push('Pendek: ' + shortParts.join(', '));
  if (longParts.length) sizeSummaryArr.push('Panjang: ' + longParts.join(', '));
  const sizeSummaryText = sizeSummaryArr.length ? sizeSummaryArr.join(' | ') : 'Belum dipilih';

  document.getElementById('summaryTotalQty').textContent = `${totalQty} pcs`;
  document.getElementById('summarySides').textContent = checkedSides.length ? checkedSides.join(', ') : '-';
  document.getElementById('summarySizes').textContent = sizeSummaryText;
  document.getElementById('summaryEstimatedPrice').textContent = 'Rp ' + estimatedTotal.toLocaleString('id-ID');

  // Update badge jumlah di header
  ['navBadgeQtyMobile', 'navBadgeQtyDesktop'].forEach(id => {
    const badge = document.getElementById(id);
    if (!badge) return;
    if (totalQty > 0) {
      badge.textContent = totalQty;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  });

  return {
    serviceType: serviceRadio ? serviceRadio.value : 'Kaus Toko + Sablon DTF',
    totalQty,
    estimatedTotal,
    sizeSummaryText,
    printSidesText: checkedSides.join(', ') || 'Depan'
  };
}

async function submitOrderForm(event) {
  event.preventDefault();
  const calc = recalculateOrder();
  if (calc.totalQty <= 0) {
    alert('Silakan masukkan minimal 1 pcs pada tabel ukuran.');
    return;
  }

  const customerName = document.getElementById('orderCustomerName').value.trim();
  const customerWa = document.getElementById('orderCustomerWa').value.trim();
  const productName = document.getElementById('orderProductName').value.trim();
  const shirtColor = document.getElementById('orderShirtColor').value;
  const notes = document.getElementById('orderNotes').value.trim();

  const filesToUpload = [];
  if (AppState.studioAttachment) {
    filesToUpload.push({
      fileName: AppState.studioAttachment.fileName,
      mimeType: AppState.studioAttachment.mimeType,
      base64: AppState.studioAttachment.base64
    });
  }
  if (selectedUploadFilePayload) {
    filesToUpload.push(selectedUploadFilePayload);
  }

  const btn = document.getElementById('btnSubmitOrder');
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Menyimpan ke Drive & Sheets...';

  let driveFolderLink = '(Tidak ada lampiran file)';
  let orderId = 'ORD-' + Date.now();

  try {
    const res = await fetch(APP_CONFIG.GAS_WEB_APP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        customerName,
        customerWa,
        serviceType: `${calc.serviceType} (${productName} - ${shirtColor})`,
        sizeSummary: calc.sizeSummaryText,
        printSides: calc.printSidesText,
        totalQty: calc.totalQty,
        estimatedTotal: calc.estimatedTotal,
        notes,
        files: filesToUpload
      })
    });
    const data = await res.json();
    if (data.status === 'success') {
      orderId = data.orderId;
      driveFolderLink = data.folderUrl;
    }
  } catch (err) {
    console.warn('Fallback ke WhatsApp langsung:', err);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }

  const adminWa = (AppState.settings.no_wa || '6281234567890').replace(/[^0-9]/g, '');
  const waMessage = [
    `*PESANAN BARU — ${AppState.settings.nama_toko.toUpperCase()}*`,
    `ID Pesanan: *${orderId}*`,
    `Nama: ${customerName}`,
    `No. WA: ${customerWa}`,
    `Layanan: ${calc.serviceType}`,
    `Produk/Warna: ${productName} (${shirtColor})`,
    `Rincian Ukuran: ${calc.sizeSummaryText}`,
    `Posisi Sablon: ${calc.printSidesText}`,
    `Total Qty: *${calc.totalQty} pcs*`,
    `Estimasi Total: *Rp ${calc.estimatedTotal.toLocaleString('id-ID')}*`,
    `Catatan: ${notes || '-'}`,
    `Folder Desain Drive: ${driveFolderLink}`
  ].join('\n');

  window.open(`https://wa.me/${adminWa}?text=${encodeURIComponent(waMessage)}`, '_blank');
}
