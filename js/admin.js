// Panel admin. Semua aksi diperiksa di server memakai token sesi.
import { API } from './api.js';
import { muatGambar, isiKaya, tanpaGambar } from './gambar.js';
import * as Impor from './impor.js';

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
const muat = { impor: muatSoal, siswa: muatSiswa, soal: muatSoal, toko: muatToko, laporan: muatLaporan, atur: muatAtur };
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
const terpilih = new Set();
function gambarPilih(list) {
  const n = terpilih.size, semua = $('pilih-semua');
  $('hapus-pilih').disabled = !n;
  $('hapus-pilih').textContent = n ? `Hapus yang dicentang (${n})` : 'Hapus yang dicentang';
  semua.checked = !!n && n === list.length; semua.indeterminate = !!n && n < list.length;
  $('hapus-semua').disabled = !soal.length;
}
async function muatSoal() {
  soal = await aksi('soal');
  const mapel = [...new Set(soal.map(s => s.mapel))].sort(), lama = $('saring-mapel').value;
  $('saring-mapel').replaceChildren(...['', ...mapel].map(m => { const o = el('option', '', m || 'Semua mapel'); o.value = m; return o; }));
  $('saring-mapel').value = mapel.includes(lama) ? lama : '';
  $('daftar-mapel').replaceChildren(...mapel.map(m => { const o = el('option'); o.value = m; return o; }));
  gambarSoal();
}
function soalTampil() {
  const q = $('cari-soal').value.toLowerCase(), m = $('saring-mapel').value, p = $('saring-pakai').value;
  return soal.filter(s => (!m || s.mapel === m) && (!p || s.aktif === (p === 'ya')) && (s.soal + s.materi).toLowerCase().includes(q));
}
async function aturPakai(list, nilai) {
  await aksi('soal_aktif', { ids: list.map(s => s.id), nilai });
  list.forEach(s => { s.aktif = nilai; });
}
function gambarSoal() {
  const list = soalTampil();
  // yang boleh terhapus hanya soal yang sedang terlihat di tabel
  const adaId = new Set(list.map(s => s.id));
  terpilih.forEach(id => { if (!adaId.has(id)) terpilih.delete(id); });
  gambarPilih(list);
  $('ringkas-pakai').textContent = `${soal.filter(s => s.aktif).length} dari ${soal.length} soal dipakai`;
  baris($('baris-soal'), list, s => {
    const c = el('input'); c.type = 'checkbox'; c.checked = s.aktif; c.setAttribute('aria-label', 'Dipakai');
    c.onchange = async () => {
      c.disabled = true;
      try { await aturPakai([s], c.checked); pesan(c.checked ? 'Soal dipakai di game.' : 'Soal tidak dipakai.'); }
      catch (e) { pesan(e.message); }
      gambarSoal();
    };
    const t = tanpaGambar(s.soal);
    const p = el('input'); p.type = 'checkbox'; p.checked = terpilih.has(s.id); p.setAttribute('aria-label', 'Pilih soal');
    p.onchange = () => { if (p.checked) terpilih.add(s.id); else terpilih.delete(s.id); gambarPilih(list); };
    const aksiSoal = el('div', 'aksi-soal');
    aksiSoal.append(tombol('✏️ Edit', () => editSoal(s)),
      tombol('🗑️ Hapus', async () => {
        if (!confirm('Hapus soal ini?' + (s.id.startsWith('web-') ? '' : '\nSoal ini akan muncul lagi bila masih ada di Sheets saat sinkron.'))) return;
        await aksi('soal_hapus', { id: s.id }); await muatSoal(); pesan('Soal dihapus.');
      }, 'bahaya'));
    return [p, aksiSoal, c, s.mapel, s.materi, t.length > 110 ? t.slice(0, 110) + '…' : t, s.kunci];
  }, 7);
  [...$('baris-soal').rows].forEach((tr, i) => tr.classList.toggle('tak-dipakai', list[i] ? !list[i].aktif : false));
}
const pakaiMassal = nilai => coba(async () => {
  const list = soalTampil().filter(s => s.aktif !== nilai);
  if (!list.length) return pesan('Tidak ada yang perlu diubah.');
  if (!confirm(nilai ? `Pakai ${list.length} soal ini di game?` : `${list.length} soal ini tidak akan muncul di game. Lanjutkan?`)) return;
  await aturPakai(list, nilai); gambarSoal(); pesan('Tersimpan.');
});
$('pilih-semua').onchange = e => {
  terpilih.clear();
  if (e.target.checked) soalTampil().forEach(s => terpilih.add(s.id));
  gambarSoal();
};
const catatanSheets = list => list.some(s => !s.id.startsWith('web-')) ? '\n\nSoal yang berasal dari Sheets akan muncul lagi kalau Anda klik Sinkronkan, kecuali dihapus juga di Sheets.' : '';
$('hapus-pilih').onclick = coba(async () => {
  const list = soalTampil().filter(s => terpilih.has(s.id));
  if (!list.length) return;
  if (!confirm(`Hapus ${list.length} soal yang dicentang? Soal yang sudah dihapus tidak bisa dikembalikan.` + catatanSheets(list))) return;
  const h = await aksi('soal_hapus_banyak', { ids: list.map(s => s.id) });
  terpilih.clear(); await muatSoal(); pesan(`${h.jumlah} soal dihapus.`);
});
$('hapus-semua').onclick = coba(async () => {
  if (!soal.length) return;
  const ketik = prompt(`SEMUA ${soal.length} soal akan dihapus (termasuk yang tidak tampil karena filter) dan tidak bisa dikembalikan.` + catatanSheets(soal) + '\n\nKetik HAPUS untuk melanjutkan:');
  if (ketik === null) return;
  if (ketik.trim().toUpperCase() !== 'HAPUS') return pesan('Batal. Tidak ada soal yang dihapus.');
  const h = await aksi('soal_hapus_semua');
  terpilih.clear(); await muatSoal(); pesan(`${h.jumlah} soal dihapus.`);
});
$('pakai-semua').onclick = pakaiMassal(true);
$('pakai-tidak').onclick = pakaiMassal(false);
$('saring-pakai').onchange = gambarSoal;
$('cari-soal').oninput = gambarSoal;
$('saring-mapel').onchange = gambarSoal;
function editSoal(s) {
  soalDiedit = s;
  const f = $('form-soal');
  f.reset();
  $('judul-soal').textContent = s ? 'Edit soal' : 'Tambah soal';
  if (s) ['mapel', 'materi', 'soal', 'a', 'b', 'c', 'd', 'kunci', 'pembahasan', 'url_gambar'].forEach(k => { f.elements[k].value = s[k] || ''; });
  f.elements.aktif.checked = s ? s.aktif : true;
  $('baris-d').hidden = $('kunci-d').hidden = $('kunci-d').disabled = !s?.d;
  lihatSoal();
  $('dialog-soal').showModal();
}
const ambilGambar = ids => aksi('gambar_ambil', { ids });
let jamLihat;
function lihatSoal() {
  clearTimeout(jamLihat);
  jamLihat = setTimeout(async () => {
    const f = $('form-soal').elements, isi = [f.soal.value, f.a.value, f.b.value, f.c.value];
    if (!isi.join('').includes('[[gambar:')) return $('lihat-soal').replaceChildren();
    try { await muatGambar(isi, ambilGambar); } catch {}
    $('lihat-soal').replaceChildren(...isi.map((t, i) => {
      const d = el('div', '', ['', 'A. ', 'B. ', 'C. '][i]); return isiKaya(d, t);
    }));
  }, 250);
}
$('form-soal').addEventListener('input', lihatSoal);
let sisipKe = null;
document.querySelectorAll('[data-sisip]').forEach(b => {
  b.onclick = () => { sisipKe = b.dataset.sisip; $('file-sisip').value = ''; $('file-sisip').click(); };
});
$('file-sisip').onchange = async e => {
  const file = e.target.files[0];
  if (!file || !sisipKe) return;
  try {
    const data = await Impor.siapkanGambar(file), id = await Impor.idDari(data);
    await aksi('gambar_simpan', { id, data });
    const t = $('form-soal').elements[sisipKe];
    t.value = (t.value.trimEnd() + (t.value.trim() ? '\n' : '') + `[[gambar: db:${id}]]`);
    lihatSoal();
  } catch (err) { alert(err.message); }
};

// ---------- Import soal ----------
let impor = null, urlPratinjau = [];
function bersihkanImpor() {
  impor = null;
  urlPratinjau.forEach(u => URL.revokeObjectURL(u)); urlPratinjau = [];
  $('impor-file').value = '';
  $('impor-daftar').replaceChildren();
  ['impor-mapel-wadah', 'impor-ringkas', 'impor-aksi'].forEach(id => { $(id).hidden = true; });
}
function teksPratinjau(wadah, teks) {
  const pola = /\[\[gambar:\s*([^\]|]+?)\s*(?:\|[^\]]*)?\]\]/g;
  let akhir = 0;
  for (const m of teks.matchAll(pola)) {
    if (m.index > akhir) wadah.append(teks.slice(akhir, m.index));
    const blob = impor.gambar.get(m[1].toLowerCase());
    if (blob) {
      const img = el('img', 'gbr'), u = URL.createObjectURL(blob);
      urlPratinjau.push(u); img.src = u; img.alt = m[1]; wadah.append(img);
    } else isiKaya(wadah, m[0]);
    akhir = m.index + m[0].length;
  }
  if (akhir < teks.length) wadah.append(teks.slice(akhir));
  return wadah;
}
function gambarImpor() {
  let baik = 0;
  $('impor-daftar').replaceChildren(...impor.soal.map(s => {
    const salah = Impor.periksaSoal(s, impor.gambar);
    if (!salah.length) baik++;
    const k = el('div', 'kartu-pratinjau' + (salah.length ? ' salah' : ''));
    k.append(el('b', '', `Soal ${s.nomor}` + (s.materi ? ` · ${s.materi}` : '')), teksPratinjau(el('div'), s.soal));
    ['a', 'b', 'c'].forEach(o => k.append(teksPratinjau(el('div', s.kunci === o.toUpperCase() ? 'kunci' : '', o.toUpperCase() + '. '), s[o])));
    if (s.periksa) k.append(el('small', '', 'Catatan: ' + s.periksa));
    if (salah.length) k.append(el('small', 'galat', 'Tidak bisa diimport: ' + salah.join('; ')));
    else {
      const l = el('label', 'cek'), c = el('input');
      c.type = 'checkbox'; c.checked = s.pakai !== false;
      c.onchange = () => { s.pakai = c.checked; k.classList.toggle('lewati', !c.checked); };
      l.append(c, document.createTextNode('Pakai soal ini di game')); k.prepend(l);
    }
    return k;
  }));
  const gagal = impor.soal.length - baik;
  $('impor-ringkas').hidden = false;
  $('impor-ringkas').textContent = `${baik} soal siap diimport` + (gagal ? `, ${gagal} soal bermasalah dan akan dilewati (kotak merah).` : '.') + ' Kunci jawaban ditandai hijau.';
  $('impor-aksi').hidden = false;
  $('impor-simpan').disabled = !baik;
  $('impor-simpan').textContent = `Simpan ${baik} soal ke game`;
}
$('impor-file').onchange = async e => {
  const files = [...e.target.files];
  if (!files.length) return;
  try {
    const hasil = await Impor.bukaBerkas(files);
    bersihkanImpor();
    impor = hasil;
    if (!impor.soal.length) throw new Error('Tidak ada soal di file itu. Setiap soal harus diawali baris == SOAL 1 ==');
    $('impor-mapel').value = impor.mapel; $('impor-mapel-wadah').hidden = false;
    gambarImpor();
  } catch (err) { bersihkanImpor(); alert(err.message); }
};
$('impor-batal').onclick = bersihkanImpor;
$('impor-simpan').onclick = async () => {
  const b = $('impor-simpan'), mapel = $('impor-mapel').value.trim();
  const list = impor.soal.filter(s => !Impor.periksaSoal(s, impor.gambar).length);
  if (!mapel && list.some(s => !s.mapel)) return alert('Isi dulu mapelnya.');
  b.disabled = true;
  try {
    const nama = [...new Set(list.flatMap(Impor.namaDipakai))], peta = new Map();
    for (let i = 0; i < nama.length; i++) {
      b.textContent = `Mengunggah gambar ${i + 1} dari ${nama.length}…`;
      let data;
      try { data = await Impor.siapkanGambar(impor.gambar.get(nama[i])); }
      catch (err) { throw new Error(`${nama[i]}: ${err.message}`); }
      const id = await Impor.idDari(data);
      await aksi('gambar_simpan', { id, data });
      peta.set(nama[i], id);
    }
    b.textContent = 'Menyimpan soal…';
    const rows = list.map(s => ({ aktif: s.pakai !== false, mapel: s.mapel || mapel, materi: s.materi, kunci: s.kunci, pembahasan: s.pembahasan,
      ...Object.fromEntries(['soal', 'a', 'b', 'c'].map(k => [k, Impor.gantiPenanda(s[k], peta)])) }));
    const h = await aksi('soal_impor', { rows });
    bersihkanImpor();
    bukaTab('soal');
    pesan(`${h.baru} soal masuk ke game.` + (h.baru < rows.length ? ` ${rows.length - h.baru} soal dilewati karena sudah ada.` : ''));
  } catch (err) { alert(err.message); gambarImpor(); }
};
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
  const h = a.hadiah || { aktif: true, poin: 50, maju: 3, mundur: 5 };
  $('atur-hadiah').checked = h.aktif; $('atur-hadiah-poin').value = h.poin; $('atur-hadiah-maju').value = h.maju; $('atur-hadiah-mundur').value = h.mundur;
}
$('form-atur').onsubmit = coba(async e => {
  e.preventDefault();
  const n = id => parseInt($(id).value, 10);
  await aksi('pengaturan_simpan', {
    tema: $('atur-tema').value, detik: n('atur-detik'),
    mapel_aktif: [...$('atur-mapel').querySelectorAll('input:checked')].map(c => c.value),
    poin: { finish: n('atur-finish'), bonus: n('atur-bonus'), batas_akurasi: n('atur-batas'), pertama: n('atur-pertama') },
    hadiah: { aktif: $('atur-hadiah').checked, poin: n('atur-hadiah-poin'), maju: n('atur-hadiah-maju'), mundur: n('atur-hadiah-mundur') }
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
