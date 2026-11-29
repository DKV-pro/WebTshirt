// =========================================================
// KONFIGURASI UTAMA & DATA MASTER KATALOG / WARNA / STUDIO
// =========================================================
const GAS_WEB_APP_URL = "URL_WEB_APP_GAS_ANDA";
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
    desc: "Jika desain Anda sudah siap cetak, klik <strong>\"Langsung Isi Form Order\"</strong> atau <strong>\"Pesan Langsung\"</strong> di katalog untuk mengisi ukuran kaos dan mengunggah file desain."
  },
  {
    icon: "pen-tool",
    badge: "Jalur 2 • Ingin Mendesain Sendiri",
    title: "Gunakan Studio Desain 4 Sisi",
    desc: "Klik <strong>\"Desain Sendiri di Studio\"</strong> untuk menempel gambar, teks, atau clip art pada sisi <strong>Depan, Belakang, Sisi Kanan, atau Sisi Kiri</strong>."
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

const CATALOG_PRODUCTS = [
  {
    id: "dtf-daily-30s",
    category: "satuan",
    sleeve: "short",
    title: "Combed 30s + Sablon DTF Logo",
    badge: "Combed 30s • DTF",
    price: "Mulai Rp 58.000",
    description: "Kaos katun ringan dan sejuk untuk pemakaian harian, seragam cafe, maupun order satuan.",
    defaultColor: "Terracotta",
    defaultColorHex: "#C9735B",
    specNote: "Paket Katalog: Cotton Combed 30s + Sablon DTF (Estimasi mulai Rp 58.000/pcs)",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "dtf-komunitas-24s",
    category: "komunitas",
    sleeve: "short",
    title: "Combed 24s + Sablon DTF A4/A3",
    badge: "Combed 24s • DTF",
    price: "Mulai Rp 65.000",
    description: "Ketebalan pas dan adem, paling favorit untuk acara komunitas, panitia event, dan merchandise.",
    defaultColor: "Hitam Jet Black",
    defaultColorHex: "#18181B",
    specNote: "Paket Katalog: Cotton Combed 24s + Sablon DTF (Estimasi mulai Rp 65.000/pcs)",
    image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "dtf-longsleeve-24s",
    category: "longsleeve",
    sleeve: "long",
    title: "Lengan Panjang + Sablon DTF",
    badge: "Long Sleeve • DTF",
    price: "Mulai Rp 78.000",
    description: "Kaos lengan panjang Combed 24s dengan rib ujung lengan elastis dan cetak DTF full-color.",
    defaultColor: "Navy Dongker",
    defaultColorHex: "#1E293B",
    specNote: "Paket Katalog: Lengan Panjang Combed 24s + Sablon DTF (Estimasi mulai Rp 78.000/pcs)",
    image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "dtf-heavyweight-20s",
    category: "satuan",
    sleeve: "short",
    title: "Heavyweight 20s + DTF Full A3",
    badge: "Combed 20s • DTF A3",
    price: "Mulai Rp 85.000",
    description: "Gramasi tebal kokoh bergaya streetwear modern dengan hasil sablon DTF besar di dada atau punggung.",
    defaultColor: "Cream / Sand",
    defaultColorHex: "#E7DFD5",
    specNote: "Paket Katalog: Heavyweight Combed 20s + Sablon DTF Full A3 (Estimasi mulai Rp 85.000/pcs)",
    image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "dtf-gathering-maroon",
    category: "komunitas",
    sleeve: "short",
    title: "Seragam Gathering + Sablon DTF",
    badge: "Combed 24s • DTF",
    price: "Mulai Rp 68.000",
    description: "Pilihan tepat untuk seragam outing kantor, kampus, dan organisasi dengan detail logo tajam.",
    defaultColor: "Maroon",
    defaultColorHex: "#7F1D1D",
    specNote: "Paket Katalog: Seragam Gathering Combed 24s + Sablon DTF (Estimasi mulai Rp 68.000/pcs)",
    image: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "dtf-longsleeve-custom",
    category: "longsleeve",
    sleeve: "long",
    title: "Lengan Panjang + DTF Nama/Tim",
    badge: "Long Sleeve • DTF",
    price: "Mulai Rp 80.000",
    description: "Cocok untuk tim lapangan atau panitia yang membutuhkan cetak nama & desain full-color.",
    defaultColor: "Hijau Botol",
    defaultColorHex: "#064E3B",
    specNote: "Paket Katalog: Lengan Panjang Combed 24s + Sablon DTF Tim/Nama (Estimasi mulai Rp 80.000/pcs)",
    image: "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=800&q=80"
  }
];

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

// =========================================================
// STOK CLIP ART BAWAAN (VEKTOR SVG & PNG SIAP CETAK)
// Anda bisa menambahkan file PNG/SVG sendiri ke folder assets/clipart/
// dengan format:
// { id: "unik", label: "Nama", src: "./assets/clipart/nama-file.png" }
// =========================================================
const CLIPART_ITEMS = [
  {
    id: "vec-crown",
    label: "Mahkota",
    tintable: true,
    defaultColor: "#FACC15",
    src: "https://api.iconify.design/mdi/crown.svg?width=256&height=256"
  },
  {
    id: "vec-lightning",
    label: "Petir",
    tintable: true,
    defaultColor: "#F59E0B",
    src: "https://api.iconify.design/mdi/lightning-bolt.svg?width=256&height=256"
  },
  {
    id: "vec-fire",
    label: "Api",
    tintable: true,
    defaultColor: "#EF4444",
    src: "https://api.iconify.design/mdi/fire.svg?width=256&height=256"
  },
  {
    id: "vec-star-badge",
    label: "Bintang",
    tintable: true,
    defaultColor: "#FACC15",
    src: "https://api.iconify.design/mdi/star-four-points.svg?width=256&height=256"
  },
  {
    id: "vec-eagle",
    label: "Elang",
    tintable: true,
    defaultColor: "#FFFFFF",
    src: "https://api.iconify.design/game-icons/eagle-emblem.svg?width=256&height=256"
  },
  {
    id: "vec-skull",
    label: "Tengkorak",
    tintable: true,
    defaultColor: "#FFFFFF",
    src: "https://api.iconify.design/game-icons/skull-crossed-bones.svg?width=256&height=256"
  },
  {
    id: "vec-shield",
    label: "Perisai",
    tintable: true,
    defaultColor: "#38BDF8",
    src: "https://api.iconify.design/mdi/shield-star.svg?width=256&height=256"
  },
  {
    id: "vec-trophy",
    label: "Juara",
    tintable: true,
    defaultColor: "#FBBF24",
    src: "https://api.iconify.design/mdi/trophy.svg?width=256&height=256"
  },
  {
    id: "vec-volleyball",
    label: "Voli",
    tintable: true,
    defaultColor: "#FFFFFF",
    src: "https://api.iconify.design/mdi/volleyball.svg?width=256&height=256"
  },
  {
    id: "vec-wings",
    label: "Sayap",
    tintable: true,
    defaultColor: "#FFFFFF",
    src: "https://api.iconify.design/game-icons/angel-wings.svg?width=256&height=256"
  },
  {
    id: "vec-rocket",
    label: "Roket",
    tintable: true,
    defaultColor: "#38BDF8",
    src: "https://api.iconify.design/mdi/rocket-launch.svg?width=256&height=256"
  },
  {
    id: "vec-wolf",
    label: "Serigala",
    tintable: true,
    defaultColor: "#FFFFFF",
    src: "https://api.iconify.design/game-icons/wolf-head.svg?width=256&height=256"
  }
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
