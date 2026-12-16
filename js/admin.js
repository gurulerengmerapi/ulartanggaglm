// Panel admin. Semua aksi diperiksa di server memakai token sesi.
import { API } from './api.js';

const $ = id => document.getElementById(id);
const el = (tag, kelas, teks) => {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) e.textContent = teks;
  return e;
};
let token = '';
try { token = sessionStorage.getItem('ut-admin') || ''; } catch {}
const simpanToken = t => { token = t; try { t ? sessionStorage.setItem('ut-admin', t) : sessionStorage.removeItem('ut-admin'); } catch {} };
let siswa = [], soal = [], laporan = { nilai: [], finish: [] }, online = [];

let jamPesan;
function pesan(teks) {
  const p = $('pesan');
  p.textContent = teks; p.hidden = false;
  clearTimeout(jamPesan); jamPesan = setTimeout(() => { p.hidden = true; }, 4000);
}
async function aksi(nama, data) {
  try {
    return await API.rpc('admin_aksi', { p_token: token, p_aksi: nama, p_data: data || {} });
  } catch (e) {
    if (/Sesi admin berakhir/.test(e.message)) { simpanToken(''); tampilLogin(); }
    throw e;
  }
}
const coba = f => async (...a) => { try { await f(...a); } catch (e) { pesan(e.message); } };
function tombol(teks, f, kelas = '') {
  const b = el('button', 'btn ' + kelas, teks);
  b.type = 'button'; b.onclick = coba(f); return b;
}
function sel(isi) {
  const td = el('td');
  td.append(...[].concat(isi).map(x => x instanceof Node ? x : document.createTextNode(String(x ?? ''))));
  return td;
}
function baris(tbody, list, fn, kolom) {
  if (!list.length) {
    const tr = el('tr'), td = el('td', 'kosong', 'Belum ada data.'); td.colSpan = kolom; tr.append(td);
    return tbody.replaceChildren(tr);
  }
  tbody.replaceChildren(...list.map(x => { const tr = el('tr'); tr.append(...fn(x).map(sel)); return tr; }));
}

function tampilLogin() {
  $('panel').hidden = true; $('login').hidden = false; $('ket-demo').hidden = !API.demo;
}
$('form-login').onsubmit = coba(async e => {
  e.preventDefault();
  const h = await API.rpc('admin_login', { p_username: $('login-user').value, p_sandi: $('login-sandi').value });
  if (!h.ok) return pesan(h.pesan);
  simpanToken(h.token); $('login-sandi').value = '';
  buka();
});
$('btn-keluar').onclick = async () => {
  try { await aksi('keluar'); } catch {}
  simpanToken(''); tampilLogin();
};

let dipantau = false;
function buka() {
  $('login').hidden = true; $('panel').hidden = false;
  if (!dipantau) { dipantau = true; API.pantauOnline(ids => { online = ids; gambarSiswa(); }); }
  bukaTab('siswa');
}
const muat = { siswa: muatSiswa, soal: muatSoal, toko: muatToko, laporan: muatLaporan, atur: muatAtur };
function bukaTab(t) {
  document.querySelectorAll('[data-isi]').forEach(s => { s.hidden = s.dataset.isi !== t; });
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('aktif', b.dataset.tab === t));
  coba(muat[t])();
}
$('nav').onclick = e => { if (e.target.dataset.tab) bukaTab(e.target.dataset.tab); };

// ---------- Siswa ----------
async function muatSiswa() { siswa = await aksi('siswa'); gambarSiswa(); }
function gambarSiswa() {
  const q = $('cari-siswa').value.toLowerCase();
  $('jumlah-online').textContent = online.length + ' siswa online';
  baris($('baris-siswa'), siswa.filter(s => (s.nama + s.email).toLowerCase().includes(q)), s => [
    [el('span', 'titik' + (online.includes(s.id) ? ' on' : '')), s.diblokir ? 'Diblokir' : online.includes(s.id) ? 'Online' : 'Offline'],
    s.nama, s.email, s.posisi, s.poin, s.poin_total, s.finish,
    [tombol('Ubah nama', async () => {
      const nama = prompt('Nama baru untuk ' + s.nama, s.nama);
      if (!nama) return;
      await aksi('ganti_nama', { id: s.id, nama }); await muatSiswa();
    }),
    tombol('Keluarkan', async () => {
      if (!confirm(`Keluarkan ${s.nama} dari permainan sekarang?`)) return;
      await aksi('keluarkan', { id: s.id }); pesan(s.nama + ' dikeluarkan.');
    }),
    tombol(s.diblokir ? 'Buka blokir' : 'Blokir', async () => {
      if (!s.diblokir && !confirm(`Blokir ${s.nama}? Dia tidak bisa bermain sampai blokir dibuka.`)) return;
      await aksi('blokir', { id: s.id, nilai: !s.diblokir }); await muatSiswa();
    }, s.diblokir ? '' : 'bahaya')]
  ], 8);
}
$('cari-siswa').oninput = gambarSiswa;
$('muat-siswa').onclick = coba(muatSiswa);
$('reset-papan').onclick = coba(async () => {
  if (!confirm('Kembalikan SEMUA siswa ke kotak 1? Poin tidak berubah.')) return;
  await aksi('reset_papan'); await muatSiswa(); pesan('Papan direset.');
});

// ---------- Soal ----------
let soalDiedit = null;
async function muatSoal() {
  soal = await aksi('soal');
  const mapel = [...new Set(soal.map(s => s.mapel))].sort(), lama = $('saring-mapel').value;
  $('saring-mapel').replaceChildren(...['', ...mapel].map(m => { const o = el('option', '', m || 'Semua mapel'); o.value = m; return o; }));
  $('saring-mapel').value = mapel.includes(lama) ? lama : '';
  $('daftar-mapel').replaceChildren(...mapel.map(m => { const o = el('option'); o.value = m; return o; }));
  gambarSoal();
}
function gambarSoal() {
  const q = $('cari-soal').value.toLowerCase(), m = $('saring-mapel').value;
  baris($('baris-soal'), soal.filter(s => (!m || s.mapel === m) && (s.soal + s.materi).toLowerCase().includes(q)), s => [
    s.mapel, s.materi, s.soal.length > 110 ? s.soal.slice(0, 110) + '…' : s.soal, s.kunci, s.aktif ? 'Ya' : 'Tidak',
    [tombol('Edit', () => editSoal(s)),
    tombol('Hapus', async () => {
      if (!confirm('Hapus soal ini?' + (s.id.startsWith('web-') ? '' : '\nSoal ini akan muncul lagi bila masih ada di Sheets saat sinkron.'))) return;
      await aksi('soal_hapus', { id: s.id }); await muatSoal();
    }, 'bahaya')]
  ], 6);
}
$('cari-soal').oninput = gambarSoal;
$('saring-mapel').onchange = gambarSoal;
function editSoal(s) {
  soalDiedit = s;
  const f = $('form-soal');
  f.reset();
  $('judul-soal').textContent = s ? 'Edit soal' : 'Tambah soal';
  if (s) ['mapel', 'materi', 'soal', 'a', 'b', 'c', 'd', 'kunci', 'pembahasan', 'url_gambar'].forEach(k => { f.elements[k].value = s[k] || ''; });
  f.elements.aktif.checked = s ? s.aktif : true;
  $('dialog-soal').showModal();
}
$('tambah-soal').onclick = () => editSoal(null);
$('batal-soal').onclick = () => $('dialog-soal').close();
$('form-soal').onsubmit = async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  d.aktif = e.target.elements.aktif.checked;
  d.id = soalDiedit?.id || '';
  try {
    await aksi('soal_simpan', d);
    $('dialog-soal').close(); await muatSoal(); pesan('Soal tersimpan.');
  } catch (err) { alert(err.message); }
};
$('sinkron').onclick = coba(async () => {
  const url = window.APP_CONFIG?.GAS_URL;
  if (!url || API.demo) return pesan('GAS_URL belum diisi di js/config.js. Anda juga bisa sinkron dari menu "Ular Tangga TKA" di Google Sheets.');
  const b = $('sinkron'); b.disabled = true; b.textContent = 'Menyinkronkan…';
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi: 'sinkron', token }) });
    let h;
    try { h = await r.json(); } catch { throw new Error('Apps Script tidak membalas dengan benar. Cek deployment (akses harus "Anyone").'); }
    if (!h.ok) throw new Error(h.pesan);
    await muatSoal(); pesan(h.pesan);
  } finally { b.disabled = false; b.textContent = 'Sinkronkan dari Sheets'; }
});

// ---------- Toko ----------
async function muatToko() {
  baris($('baris-toko'), await aksi('barang'), x => {
    const nama = el('input'); nama.value = x.nama;
    const warna = el('input'); warna.type = 'color'; warna.value = x.warna;
    const harga = el('input'); harga.type = 'number'; harga.min = 0; harga.value = x.harga; harga.style.width = '110px';
    const jual = el('input'); jual.type = 'checkbox'; jual.checked = x.aktif;
    return [x.kategori, nama, warna, harga, jual, tombol('Simpan', async () => {
      const h = parseInt(harga.value, 10);
      if (!nama.value.trim() || !(h >= 0)) return pesan('Nama dan harga wajib diisi dengan benar.');
      await aksi('barang_simpan', { id: x.id, nama: nama.value, warna: warna.value, harga: h, aktif: jual.checked });
      pesan('Tersimpan.');
    })];
  }, 6);
}

// ---------- Laporan ----------
const KOLOM = {
  nilai: [['tanggal', 'Tanggal'], ['nama', 'Nama'], ['email', 'Email'], ['mapel', 'Mapel'], ['benar', 'Benar'], ['salah', 'Salah'], ['akurasi', 'Akurasi (%)']],
  finish: [['tanggal', 'Tanggal'], ['nama', 'Nama'], ['email', 'Email'], ['finish', 'Jumlah finish'], ['poin', 'Poin didapat']]
};
function saringLaporan() {
  const q = $('cari-laporan').value.toLowerCase(), a = $('dari').value, z = $('sampai').value;
  return laporan[$('jenis-laporan').value].filter(r => (!a || r.tanggal >= a) && (!z || r.tanggal <= z) && (r.nama + r.email).toLowerCase().includes(q));
}
function gambarLaporan() {
  const k = KOLOM[$('jenis-laporan').value], tr = el('tr');
  tr.append(...k.map(c => el('th', '', c[1])));
  $('kepala-laporan').replaceChildren(tr);
  baris($('baris-laporan'), saringLaporan(), r => k.map(c => r[c[0]]), k.length);
}
async function muatLaporan() { laporan = await aksi('laporan'); gambarLaporan(); }
['cari-laporan', 'dari', 'sampai', 'jenis-laporan'].forEach(id => $(id).addEventListener('input', gambarLaporan));
$('unduh').onclick = () => {
  const jenis = $('jenis-laporan').value, k = KOLOM[jenis], data = saringLaporan();
  if (!data.length) return pesan('Tidak ada data untuk diunduh.');
  const ws = XLSX.utils.aoa_to_sheet([k.map(c => c[1]), ...data.map(r => k.map(c => r[c[0]]))]);
  ws['!cols'] = k.map(c => ({ wch: c[0] === 'email' ? 30 : c[0] === 'nama' ? 22 : 15 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, jenis === 'nilai' ? 'Nilai' : 'Finish');
  XLSX.writeFile(wb, `ular-tangga-tka-${jenis}-${new Date().toLocaleDateString('en-CA')}.xlsx`);
};

// ---------- Pengaturan ----------
async function muatAtur() {
  const [a, s] = await Promise.all([aksi('pengaturan'), aksi('soal')]);
  $('atur-tema').value = a.tema; $('atur-detik').value = a.detik;
  const semua = [...new Set([...s.map(x => x.mapel), ...a.mapel_aktif])].sort();
  $('atur-mapel').replaceChildren(...semua.map(m => {
    const l = el('label'), c = el('input');
    c.type = 'checkbox'; c.value = m; c.checked = a.mapel_aktif.includes(m);
    l.append(c, document.createTextNode(`${m} (${s.filter(x => x.mapel === m && x.aktif).length} soal aktif)`));
    return l;
  }));
  $('atur-finish').value = a.poin.finish; $('atur-bonus').value = a.poin.bonus;
  $('atur-batas').value = a.poin.batas_akurasi; $('atur-pertama').value = a.poin.pertama;
}
$('form-atur').onsubmit = coba(async e => {
  e.preventDefault();
  const n = id => parseInt($(id).value, 10);
  await aksi('pengaturan_simpan', {
    tema: $('atur-tema').value, detik: n('atur-detik'),
    mapel_aktif: [...$('atur-mapel').querySelectorAll('input:checked')].map(c => c.value),
    poin: { finish: n('atur-finish'), bonus: n('atur-bonus'), batas_akurasi: n('atur-batas'), pertama: n('atur-pertama') }
  });
  pesan('Pengaturan tersimpan.');
});
$('form-sandi').onsubmit = coba(async e => {
  e.preventDefault();
  await aksi('ganti_sandi', { lama: $('sandi-lama').value, baru: $('sandi-baru').value });
  e.target.reset(); simpanToken(''); tampilLogin();
  pesan('Password diganti. Silakan masuk dengan password baru.');
});

token ? buka() : tampilLogin();
