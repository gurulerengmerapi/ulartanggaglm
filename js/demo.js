// MODE DEMO: meniru server di dalam browser supaya game bisa dicoba tanpa Supabase.
// Tidak dipakai lagi setelah config.js diisi.
const KATEGORI = {
  gender: [['Laki-laki', 0, 'laki', '#3b82f6'], ['Perempuan', 0, 'perempuan', '#ec4899']],
  kulit: [['Kuning langsat', 0, '', '#fcd34d'], ['Sawo matang', 0, '', '#d97706'], ['Terang', 0, '', '#fdba74'], ['Cokelat', 0, '', '#92400e']],
  rambut: [['Hitam', 0, '', '#171717'], ['Cokelat', 0, '', '#78350f'], ['Pirang', 0, '', '#eab308']],
  wajah: [['Senyum', 0, 'senyum', '#7f1d1d'], ['Ceria', 0, 'ceria', '#7f1d1d'], ['Kalem', 0, 'kalem', '#7f1d1d']],
  topi: [['Tanpa topi', 0, '', '#ffffff'], ['Topi merah', 300, 'topi', '#dc2626'], ['Topi pesta', 300, 'pesta', '#ec4899'], ['Toga juara', 600, 'toga', '#1e293b'], ['Mahkota', 800, 'mahkota', '#f59e0b']],
  baju: [['Kaos biru', 0, '', '#2563eb'], ['Kaos hijau', 200, '', '#16a34a'], ['Kaos pink', 300, '', '#ec4899'], ['Kaos ungu', 500, '', '#7c3aed']],
  celana: [['Celana gelap', 0, '', '#1e293b'], ['Celana merah', 200, '', '#b91c1c'], ['Celana putih', 300, '', '#e2e8f0'], ['Celana emas', 500, '', '#ca8a04']],
  sayap: [['Tanpa sayap', 0, '', '#ffffff'], ['Sayap malaikat', 1000, 'malaikat', '#ffffff'], ['Sayap naga', 1500, 'naga', '#dc2626']],
  jejak: [['Tanpa jejak', 0, '', '#ffffff'], ['Jejak bintang', 1200, 'jejak', '#facc15'], ['Jejak api', 2000, 'jejak', '#f97316']],
  hewan: [['Tanpa peliharaan', 0, '', '#ffffff'], ['Kucing kotak', 2500, 'kucing', '#fb923c'], ['Robot mini', 2500, 'robot', '#94a3b8']]
};
const nol = new Set(['topi', 'baju', 'celana', 'sayap', 'jejak', 'hewan']);
const BARANG = Object.entries(KATEGORI).flatMap(([k, l]) => l.map((b, i) => {
  const n = nol.has(k) ? i : i + 1;
  return { id: k + '-' + n, kategori: k, nama: b[0], harga: b[1], model: b[2], warna: b[3], aktif: true, urut: n };
}));
const AWAL = { kulit: 'kulit-1', rambut: 'rambut-1', wajah: 'wajah-1', topi: 'topi-0', baju: 'baju-0', celana: 'celana-0', sayap: 'sayap-0', jejak: 'jejak-0', hewan: 'hewan-0' };
const S = (id, mapel, soal, o, kunci, pembahasan) => ({ id, mapel, materi: '', soal, a: o[0], b: o[1], c: o[2], d: o[3], kunci, pembahasan, url_gambar: '', aktif: true });
const SOAL = [
  S('d1', 'Matematika', 'Ibu membeli 3 kotak donat. Setiap kotak berisi 12 donat. Jika 9 donat dimakan, berapa donat yang tersisa?', ['21', '27', '33', '45'], 'B', '3 x 12 = 36, lalu 36 - 9 = 27.'),
  S('d2', 'Matematika', 'Hasil dari 1/2 + 1/4 adalah ...', ['2/6', '1/6', '3/4', '2/4'], 'C', '1/2 = 2/4, sehingga 2/4 + 1/4 = 3/4.'),
  S('d3', 'Matematika', 'Keliling persegi dengan panjang sisi 9 cm adalah ...', ['18 cm', '27 cm', '36 cm', '81 cm'], 'C', 'Keliling persegi = 4 x sisi = 36 cm.'),
  S('d4', 'Bahasa Indonesia', 'Persamaan kata "gembira" adalah ...', ['sedih', 'senang', 'marah', 'takut'], 'B', 'Gembira berarti senang.'),
  S('d5', 'Bahasa Indonesia', 'Lawan kata "rajin" adalah ...', ['pandai', 'tekun', 'malas', 'cermat'], 'C', 'Lawan kata rajin adalah malas.'),
  S('d6', 'IPA', 'Bagian tumbuhan yang menyerap air dari tanah adalah ...', ['daun', 'akar', 'bunga', 'buah'], 'B', 'Akar menyerap air dan zat hara.'),
  S('d7', 'IPA', 'Planet yang paling dekat dengan Matahari adalah ...', ['Venus', 'Bumi', 'Mars', 'Merkurius'], 'D', 'Merkurius adalah planet terdekat dengan Matahari.')
];
const KUNCI_SIMPAN = 'ular-tka-demo';

function awal() {
  return {
    atur: {
      tema: 'pelangi', detik: 30, mapel_aktif: ['Matematika', 'Bahasa Indonesia', 'IPA'],
      poin: { finish: 100, bonus: 50, pertama: 25, batas_akurasi: 80 },
      tangga: { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 },
      ular: { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 }
    },
    soal: SOAL, barang: BARANG,
    saya: { id: 'saya', nama: '', poin: 5000, poin_total: 0, finish: 0, posisi: 1, tampilan: { ...AWAL }, milik: [], sesi: 0, diblokir: false },
    riwayat: [], giliran: null, masuk: false
  };
}
let db;
try { db = JSON.parse(localStorage.getItem(KUNCI_SIMPAN)) || awal(); } catch { db = awal(); }
const simpan = () => { try { localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(db)); } catch {} };
const salin = x => JSON.parse(JSON.stringify(x));

const bot = [
  { profil_id: 'bot1', nama: 'Aisyah', posisi: 17, poin_total: 450, finish: 3, sesi: 0, tampilan: { ...AWAL, kulit: 'kulit-3', baju: 'baju-2', topi: 'topi-2', sayap: 'sayap-1' } },
  { profil_id: 'bot2', nama: 'Bima', posisi: 37, poin_total: 725, finish: 5, sesi: 0, tampilan: { ...AWAL, kulit: 'kulit-2', baju: 'baju-1', topi: 'topi-4' } },
  { profil_id: 'bot3', nama: 'Citra', posisi: 57, poin_total: 300, finish: 2, sesi: 0, tampilan: { ...AWAL, baju: 'baju-3', wajah: 'wajah-2', hewan: 'hewan-1' } }
];

function soalPublik() {
  const g = db.giliran, s = db.soal.find(x => x.id === g.soal_id);
  if (!s) { db.giliran = null; return null; }
  return { id: g.id, dadu: g.dadu, mapel: s.mapel, soal: s.soal, a: s.a, b: s.b, c: s.c, d: s.d, url_gambar: s.url_gambar,
    sisa: Math.max(0, Math.round((g.batas - Date.now()) / 1000)), detik: db.atur.detik };
}
function tutupKedaluwarsa() {
  if (db.giliran && db.giliran.batas + 3000 < Date.now()) {
    db.riwayat.push({ ...db.giliran, status: 'waktu', pilihan: null });
    db.giliran = null; db.saya.posisi = Math.max(1, db.saya.posisi - 1);
  }
}

const RPC = {
  info_game: () => ({ ...db.atur, barang: db.barang }),
  profil_daftar: () => db.saya.nama ? [{ id: 'saya', nama: db.saya.nama, poin: db.saya.poin }] : [],
  profil_buat: ({ p_nama }) => {
    const n = (p_nama || '').trim();
    if (n.length < 2 || n.length > 20) throw new Error('Nama harus 2 sampai 20 huruf.');
    db.saya.nama = n; return 'saya';
  },
  profil_ganti_nama: ({ p_nama }) => RPC.profil_buat({ p_nama }) && (db.saya.nama),
  masuk_papan: () => { tutupKedaluwarsa(); return { ...db.saya, soal: db.giliran ? soalPublik() : null }; },
  kocok: () => {
    tutupKedaluwarsa();
    if (!db.giliran) {
      const l = db.soal.filter(s => s.aktif && db.atur.mapel_aktif.includes(s.mapel));
      if (!l.length) throw new Error('Belum ada soal aktif. Minta guru mengisi soal dulu.');
      const s = l[Math.floor(Math.random() * l.length)];
      db.giliran = { id: String(Date.now()), soal_id: s.id, dadu: 1 + Math.floor(Math.random() * 6), batas: Date.now() + db.atur.detik * 1000 };
    }
    return soalPublik();
  },
  jawab: ({ p_pilihan }) => {
    const g = db.giliran;
    if (!g) throw new Error('Soal ini sudah selesai. Silakan kocok dadu lagi.');
    const s = db.soal.find(x => x.id === g.soal_id);
    let status = !p_pilihan || Date.now() > g.batas + 3000 ? 'waktu' : p_pilihan === s.kunci ? 'benar' : 'salah';
    db.riwayat.push({ ...g, status, pilihan: p_pilihan });
    db.giliran = null;
    const awal = db.saya.posisi;
    let darat, akhir, jalur = '';
    let extra = 0;
    db.saya.beruntun = status === 'benar' ? (db.saya.beruntun || 0) + 1 : 0;
    if (db.saya.beruntun >= 3) { extra = 1; db.saya.beruntun = 0; }
    if (status === 'benar') {
      darat = akhir = Math.min(100, awal + g.dadu + extra);
      if (db.atur.tangga[darat]) { akhir = db.atur.tangga[darat]; jalur = 'tangga'; }
      else if (db.atur.ular[darat]) { akhir = db.atur.ular[darat]; jalur = 'ular'; }
    } else darat = akhir = Math.max(1, awal - 1);
    let finish = null;
    if (akhir >= 100) {
      const p = db.atur.poin, r = db.riwayat, benar = r.filter(x => x.status === 'benar').length;
      const akurasi = Math.round(100 * benar / r.length);
      finish = { benar, total: r.length, akurasi, poin_finish: p.finish,
        poin_bonus: akurasi >= p.batas_akurasi ? p.bonus : 0, poin_pertama: db.saya.finish ? 0 : p.pertama,
        pembahasan: r.map(x => { const q = db.soal.find(z => z.id === x.soal_id) || {}; return { soal: q.soal, kunci: q.kunci, pilihan: x.pilihan, status: x.status, pembahasan: q.pembahasan }; }) };
      const t = finish.poin_finish + finish.poin_bonus + finish.poin_pertama;
      db.saya.poin += t; db.saya.poin_total += t; db.saya.finish++; db.saya.posisi = 1; db.riwayat = [];
    } else db.saya.posisi = akhir;
    return { status, dadu: g.dadu, awal, darat, akhir, jalur, poin: db.saya.poin, finish,
      langkah_bonus: extra, beruntun: db.saya.beruntun,
      bahas: status === 'benar' ? null : { kunci: s.kunci, pembahasan: s.pembahasan || '' } };
  },
  beli: ({ p_barang }) => {
    const b = db.barang.find(x => x.id === p_barang);
    if (b.harga > 0 && !db.saya.milik.includes(b.id)) {
      if (db.saya.poin < b.harga) throw new Error(`Poinmu belum cukup. Kurang ${b.harga - db.saya.poin} poin.`);
      db.saya.poin -= b.harga; db.saya.milik.push(b.id);
    }
    db.saya.tampilan[b.kategori] = b.id;
    return { poin: db.saya.poin, tampilan: db.saya.tampilan, milik: db.saya.milik };
  },
  peringkat: () => [...bot, db.saya].map(x => ({ nama: x.nama || 'Kamu', poin_total: x.poin_total, finish: x.finish })).sort((a, b) => b.poin_total - a.poin_total),
  admin_login: ({ p_username, p_sandi }) => p_username === 'admin' && p_sandi === 'admin' ? { ok: true, token: 'demo' } : { ok: false, pesan: 'Mode demo: username admin, password admin.' },
  admin_aksi: ({ p_aksi, p_data: d }) => {
    switch (p_aksi) {
      case 'siswa': return [...bot.map(b => ({ ...b, id: b.profil_id, email: b.nama.toLowerCase() + '@contoh.id', poin: b.poin_total, diblokir: false })), { ...db.saya, nama: db.saya.nama || 'Kamu', email: 'demo@contoh.id' }];
      case 'soal': return db.soal;
      case 'soal_simpan': {
        const id = d.id || 'web-' + Date.now(), i = db.soal.findIndex(s => s.id === id);
        if (i < 0) db.soal.push({ ...d, id }); else db.soal[i] = { ...d, id };
        return { ok: true };
      }
      case 'soal_hapus': db.soal = db.soal.filter(s => s.id !== d.id); return { ok: true };
      case 'soal_hapus_banyak': { const n = db.soal.length; db.soal = db.soal.filter(s => !d.ids.includes(s.id)); return { ok: true, jumlah: n - db.soal.length }; }
      case 'soal_hapus_semua': { const n = db.soal.length; db.soal = []; return { ok: true, jumlah: n }; }
      case 'barang': return db.barang;
      case 'barang_simpan': Object.assign(db.barang.find(b => b.id === d.id), d); return { ok: true };
      case 'pengaturan': return db.atur;
      case 'pengaturan_simpan': Object.assign(db.atur, d); return { ok: true };
      case 'reset_papan': db.saya.posisi = 1; db.giliran = null; db.riwayat = []; return { ok: true };
      case 'laporan': {
        const t = new Date().toLocaleDateString('en-CA');
        return { nilai: [{ tanggal: t, nama: 'Aisyah', email: 'aisyah@contoh.id', mapel: 'Matematika', benar: 18, salah: 3, akurasi: 86 }, { tanggal: t, nama: 'Bima', email: 'bima@contoh.id', mapel: 'IPA', benar: 12, salah: 6, akurasi: 67 }],
          finish: [{ tanggal: t, nama: 'Aisyah', email: 'aisyah@contoh.id', finish: 3, poin: 450 }] };
      }
      case 'keluar': return { ok: true };
      default: throw new Error('Aksi ini hanya tersedia setelah terhubung ke Supabase.');
    }
  }
};

let reaksiDemo = null;
export function demoApi() {
  return {
    demo: true,
    async user() { return db.masuk ? { id: 'demo' } : null; },
    async login() { db.masuk = true; simpan(); },
    async logout() { db.masuk = false; simpan(); },
    async rpc(nama, args) {
      await new Promise(r => setTimeout(r, 150));
      const hasil = RPC[nama](args || {});
      simpan();
      return hasil == null ? hasil : salin(hasil);
    },
    async papan(ids) { return salin(bot.filter(b => ids.includes(b.profil_id))); },
    realtime(id, onBaris, onOnline) {
      const t0 = setTimeout(() => onOnline(bot.map(b => b.profil_id)), 400);
      const t = setInterval(() => {
        const b = bot[Math.floor(Math.random() * bot.length)];
        b.posisi = b.posisi > 92 ? 1 : b.posisi + 1 + Math.floor(Math.random() * 6);
        onBaris(salin(b));
      }, 4500);
      return () => { clearTimeout(t0); clearInterval(t); };
    },
    pantauOnline(cb) { cb(['bot1', 'bot3']); },
    pantauReaksi(cb) { reaksiDemo = cb; return () => { reaksiDemo = null; }; },
    kirimReaksi(id, e) { reaksiDemo?.({ id, e }); }
  };
}
