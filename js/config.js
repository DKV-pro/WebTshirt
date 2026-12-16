// =========================================================
// KONFIGURASI UTAMA & DATA MASTER WARNA / DESAIN SENDIRI
// =========================================================
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzelL52_oFsls_QJMUvjJrFF_dz9kg59z09YAA7pzyMBdx3tNSppFOARK2obZOu7Z4L/exec";
const ADMIN_WHATSAPP = "6282143909598"; // Format awalan 62 tanpa tanda +

const REAL_MOCKUP_ASSET_PATHS = {
  short: {
    front: "./assets/kaos-depan.png",
    back: "./assets/kaos-belakang.png",
    right: "./assets/kaos-kanan.png",
    left: "./assets/kaos-kiri.png"
  },
  long: {
    front: "./assets/kaos-panjang-depan.png",
    back: "./assets/kaos-panjang-belakang.png",
    right: "./assets/kaos-panjang-kanan.png",
    left: "./assets/kaos-panjang-kiri.png"
  }
};

const ZOOM_STEPS = [0.75, 1.0, 1.35, 1.75, 2.25, 2.75];

const TUTORIAL_STEPS = [
  {
    icon: "file-up",
    badge: "Jalur 1 • Sudah Punya File Desain",
    title: "Langsung Isi Form & Unggah File",
    desc: "Jika desain Anda sudah siap cetak, klik <strong>\"Form Order\"</strong> atau <strong>\"Pesan Langsung\"</strong> di katalog untuk mengisi ukuran kaos dan mengunggah file desain."
  },
  {
    icon: "pen-tool",
    badge: "Jalur 2 • Ingin Mendesain Sendiri",
    title: "Gunakan Fitur Desain Sendiri",
    desc: "Klik tombol <strong>\"Desain Sendiri\"</strong> di menu atas atau bagian bawah halaman untuk menempel gambar, teks, atau ikon pada sisi <strong>Depan, Belakang, Sisi Kanan, atau Sisi Kiri</strong>."
  },
  {
    icon: "shirt",
    badge: "Langkah 3 • Rincian Ukuran & Sisi",
    title: "Pilih Warna & Jumlah S–XXL",
    desc: "Tentukan warna kaos, jumlah Lengan Pendek atau Lengan Panjang, serta centang sisi sablon DTF yang diinginkan."
  },
  {
    icon: "message-circle",
    badge: "Langkah 4 • Kirim ke WhatsApp Admin",
    title: "Otomatis Tersimpan & Terhubung WA",
    desc: "File desain dan rincian pesanan otomatis tercatat di Google Drive lalu membuka chat WhatsApp Admin secara langsung!"
  }
];

// Katalog diisi 100% langsung dari folder Google Drive via Google Apps Script
const CATALOG_PRODUCTS = [];

const TSHIRT_COLORS = [
  { name: "Terracotta", hex: "#C9735B", border: "#B45F48" },
  { name: "Hitam Jet Black", hex: "#18181B", border: "#18181B" },
  { name: "Putih Solid", hex: "#F8FAFC", border: "#CBD5E1" },
  { name: "Navy Dongker", hex: "#1E293B", border: "#1E293B" },
  { name: "Maroon", hex: "#7F1D1D", border: "#7F1D1D" },
  { name: "Hijau Botol", hex: "#064E3B", border: "#064E3B" },
  { name: "Abu Misty", hex: "#94A3B8", border: "#94A3B8" },
  { name: "Cream / Sand", hex: "#E7DFD5", border: "#CBD5E1" },
  { name: "Biru Benhur", hex: "#1D4ED8", border: "#1D4ED8" },
  { name: "Kuning Mustard", hex: "#D97706", border: "#D97706" }
];

const CLIPART_ITEMS = [
  { id: "vec-crown", label: "Mahkota", tintable: true, defaultColor: "#FACC15", src: "https://api.iconify.design/mdi/crown.svg?width=256&height=256" },
  { id: "vec-lightning", label: "Petir", tintable: true, defaultColor: "#F59E0B", src: "https://api.iconify.design/mdi/lightning-bolt.svg?width=256&height=256" },
  { id: "vec-fire", label: "Api", tintable: true, defaultColor: "#EF4444", src: "https://api.iconify.design/mdi/fire.svg?width=256&height=256" },
  { id: "vec-star-badge", label: "Bintang", tintable: true, defaultColor: "#FACC15", src: "https://api.iconify.design/mdi/star-four-points.svg?width=256&height=256" },
  { id: "vec-eagle", label: "Elang", tintable: true, defaultColor: "#FFFFFF", src: "https://api.iconify.design/game-icons/eagle-emblem.svg?width=256&height=256" },
  { id: "vec-skull", label: "Tengkorak", tintable: true, defaultColor: "#FFFFFF", src: "https://api.iconify.design/game-icons/skull-crossed-bones.svg?width=256&height=256" },
  { id: "vec-shield", label: "Perisai", tintable: true, defaultColor: "#38BDF8", src: "https://api.iconify.design/mdi/shield-star.svg?width=256&height=256" },
  { id: "vec-trophy", label: "Juara", tintable: true, defaultColor: "#FBBF24", src: "https://api.iconify.design/mdi/trophy.svg?width=256&height=256" },
  { id: "vec-volleyball", label: "Voli", tintable: true, defaultColor: "#FFFFFF", src: "https://api.iconify.design/mdi/volleyball.svg?width=256&height=256" },
  { id: "vec-wings", label: "Sayap", tintable: true, defaultColor: "#FFFFFF", src: "https://api.iconify.design/game-icons/angel-wings.svg?width=256&height=256" },
  { id: "vec-rocket", label: "Roket", tintable: true, defaultColor: "#38BDF8", src: "https://api.iconify.design/mdi/rocket-launch.svg?width=256&height=256" },
  { id: "vec-wolf", label: "Serigala", tintable: true, defaultColor: "#FFFFFF", src: "https://api.iconify.design/game-icons/wolf-head.svg?width=256&height=256" }
];

const CLIPART_CATEGORIES = [
  { id: "preset", label: "Bawaan", query: "" },
  { id: "streetwear", label: "Streetwear", query: "skull crown flame wing" },
  { id: "sport", label: "Olahraga", query: "volleyball football trophy" },
  { id: "animals", label: "Hewan", query: "eagle wolf lion tiger" },
  { id: "music", label: "Musik", query: "guitar headphone music" },
  { id: "gaming", label: "Gaming", query: "gamepad dragon sword" },
  { id: "nature", label: "Alam", query: "mountain palm sun wave" }
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

const SIDE_LABELS = {
  front: "Depan",
  back: "Belakang",
  right: "Sisi Kanan",
  left: "Sisi Kiri"
};

const SIDE_ORDER = ["front", "back", "right", "left"];
