// Alur permainan: login > profil > lobi/toko > papan > soal > finish.
import { API } from './api.js';
import { Papan3D, PratinjauAvatar } from './scene.js';
import { bunyi } from './suara.js';
import { urlGambar, muatGambar, isiKaya } from './gambar.js';

const $ = id => document.getElementById(id);
const el = (tag, kelas, teks) => {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) e.textContent = teks;
  return e;
};
const simpanLokal = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const bacaLokal = k => { try { return localStorage.getItem(k); } catch { return null; } };

let info, saya, papan3d, avatar3d, stopRealtime = null;
let online = [], barisTeman = new Map();
let soal = null, pilihan = null, jamSoal = null, mengirim = false, bergerak = false;
let hasilFinish = null;
let ringan = bacaLokal('grafis') === 'ringan';
const ambilGambar = ids => API.rpc('gambar_ambil', { p_ids: ids });

function layar(nama) {
  document.body.dataset.layar = nama;
  document.querySelectorAll('.layar').forEach(s => { s.hidden = true; });
  const tampil = nama === 'soal' ? ['main', 'soal'] : [nama];
  tampil.forEach(n => { $('layar-' + n).hidden = false; });
  if (papan3d) (nama === 'main' || nama === 'soal') ? papan3d.mulai() : papan3d.henti();
  if (avatar3d) nama === 'lobi' ? avatar3d.mulai() : avatar3d.henti();
}
let jamPesan;
function pesan(teks) {
  const p = $('pesan');
  p.textContent = teks; p.hidden = false;
  clearTimeout(jamPesan); jamPesan = setTimeout(() => { p.hidden = true; }, 3500);
}
function modal(judul, isi) {
  $('modal-judul').textContent = judul;
  $('modal-isi').replaceChildren(...isi);
  $('modal').hidden = false;
}
$('modal-tutup').onclick = () => { $('modal').hidden = true; };

// ---------- Login & profil ----------
async function mulai() {
  try {
    const user = await API.user();
    if (!user) {
      $('ket-demo').hidden = !API.demo;
      $('ket-webview').hidden = !/Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly|WhatsApp|; wv\)/i.test(navigator.userAgent);
      return layar('login');
    }
    info = await API.rpc('info_game');
    await layarProfil();
  } catch (e) {
    layar('login'); pesan(e.message);
  }
}
$('btn-login').onclick = async () => {
  try { await API.login(); if (API.demo) mulai(); } catch (e) { pesan(e.message); }
};
$('btn-logout').onclick = async () => { keluarPapan(); await API.logout(); layar('login'); };

async function layarProfil() {
  keluarPapan();
  const daftar = await API.rpc('profil_daftar');
  $('daftar-profil').replaceChildren(...daftar.map(p => {
    const b = el('button', 'btn muda', p.nama);
    b.onclick = () => pilihProfil(p.id);
    return b;
  }));
  layar('profil');
}
$('form-profil').onsubmit = async e => {
  e.preventDefault();
  try {
    const id = await API.rpc('profil_buat', { p_nama: $('input-nama').value });
    $('input-nama').value = '';
    await pilihProfil(id);
  } catch (err) { pesan(err.message); }
};
async function pilihProfil(id) {
  try {
    saya = await API.rpc('masuk_papan', { p_profil: id });
    bukaLobi();
  } catch (e) { pesan(e.message); }
}
$('btn-ganti-profil').onclick = () => layarProfil().catch(e => pesan(e.message));

// ---------- Lobi & toko ----------
const KATEGORI = [['topi', 'Topi'], ['baju', 'Baju'], ['celana', 'Celana'], ['sayap', 'Sayap'], ['jejak', 'Jejak'], ['hewan', 'Peliharaan'], ['kulit', 'Kulit'], ['rambut', 'Rambut'], ['wajah', 'Wajah']];
let tabAktif = 'topi', dicoba = null;
const punya = b => b.harga === 0 || saya.milik.includes(b.id);

function bukaLobi() {
  dicoba = null;
  layar('lobi');
  if (!avatar3d) {
    try { avatar3d = new PratinjauAvatar($('kanvas-avatar'), ringan); }
    catch { pesan('HP ini belum mendukung tampilan 3D. Coba perbarui browser.'); return; }
  }
  avatar3d.mulai();
  avatar3d.pasang(saya.tampilan, info.barang);
  gambarToko();
}
function gambarToko() {
  $('lobi-nama').textContent = saya.nama;
  $('lobi-poin').textContent = saya.poin.toLocaleString('id-ID') + ' poin';
  $('tab-toko').replaceChildren(...KATEGORI.map(([k, label]) => {
    const b = el('button', k === tabAktif ? 'aktif' : '', label);
    b.onclick = () => { tabAktif = k; dicoba = null; avatar3d.pasang(saya.tampilan, info.barang); gambarToko(); };
    return b;
  }));
  $('daftar-barang').replaceChildren(...info.barang.filter(x => x.kategori === tabAktif && (x.aktif || saya.milik.includes(x.id))).map(x => {
    const dipakai = saya.tampilan[x.kategori] === x.id;
    const b = el('button', dipakai ? 'dipakai' : dicoba?.id === x.id ? 'dipilih' : '');
    const w = el('i'); w.style.background = x.warna;
    b.append(w, el('span', '', x.nama), el('small', '', dipakai ? 'Dipakai' : punya(x) ? (x.harga ? 'Punya' : 'Gratis') : x.harga.toLocaleString('id-ID') + ' poin'));
    b.onclick = () => {
      if (punya(x)) return beli(x);
      dicoba = x;
      avatar3d.pasang({ ...saya.tampilan, [x.kategori]: x.id }, info.barang);
      gambarToko();
    };
    return b;
  }));
  const t = $('btn-beli');
  t.hidden = !dicoba;
  if (dicoba) {
    t.textContent = saya.poin >= dicoba.harga ? `Beli ${dicoba.harga.toLocaleString('id-ID')} poin` : `Kurang ${(dicoba.harga - saya.poin).toLocaleString('id-ID')} poin`;
    t.disabled = saya.poin < dicoba.harga;
  }
}
async function beli(x) {
  try {
    Object.assign(saya, await API.rpc('beli', { p_profil: saya.id, p_barang: x.id }));
    if (dicoba) bunyi('beli');
    dicoba = null;
    avatar3d.pasang(saya.tampilan, info.barang);
    gambarToko();
  } catch (e) { pesan(e.message); }
}
$('btn-beli').onclick = () => { if (dicoba && confirm(`Beli "${dicoba.nama}" seharga ${dicoba.harga} poin?`)) beli(dicoba); };

// ---------- Papan ----------
async function masukPapan() {
  try {
    info = await API.rpc('info_game');
    saya = await API.rpc('masuk_papan', { p_profil: saya.id });
  } catch (e) { return pesan(e.message); }
  document.body.dataset.tema = info.tema;
  layar('main');
  if (!papan3d) {
    try { papan3d = new Papan3D($('kanvas-papan'), $('label-pemain'), { ringan }); }
    catch { return pesan('HP ini belum mendukung tampilan 3D. Coba perbarui browser.'); }
    papan3d.onGerak = bunyi;
  }
  papan3d.bangun(info.tangga, info.ular, info.tema);
  papan3d.kosongkan();
  papan3d.taruh(saya.id, saya, info.barang, true);
  papan3d.mulai();
  stopRealtime?.();
  stopRealtime = API.realtime(saya.id, barisBerubah, onlineBerubah);
  gambarHud();
  if (saya.soal) bukaSoal(saya.soal);
}
function keluarPapan() {
  stopRealtime?.(); stopRealtime = null;
  online = []; barisTeman.clear();
  clearInterval(jamSoal); soal = null;
  papan3d?.kosongkan();
}
$('btn-main').onclick = () => { if (!document.fullscreenElement) layarPenuh(true); masukPapan(); };

function barisBerubah(row) {
  if (!saya) return;
  if (row.profil_id === saya.id) {
    if (row.sesi > saya.sesi) {
      layarProfil().catch(() => {});
      pesan('Kamu dikeluarkan dari permainan oleh guru.');
    } else if (!bergerak && !mengirim && row.posisi !== saya.posisi) {
      // posisi diubah dari server (mis. guru mereset papan)
      saya.posisi = row.posisi;
      papan3d.taruh(saya.id, saya, info.barang, true);
      gambarHud();
    }
    return;
  }
  if (!online.includes(row.profil_id)) return;
  barisTeman.set(row.profil_id, row);
  papan3d.taruh(row.profil_id, row, info.barang, false);
  gambarHud();
}
async function onlineBerubah(ids) {
  if (!saya) return;
  online = ids.filter(id => id !== saya.id);
  for (const id of [...barisTeman.keys()]) if (!online.includes(id)) { barisTeman.delete(id); papan3d.cabut(id); }
  const baru = online.filter(id => !barisTeman.has(id));
  if (baru.length) {
    try {
      for (const row of await API.papan(baru)) {
        if (!online.includes(row.profil_id) || barisTeman.has(row.profil_id)) continue;
        barisTeman.set(row.profil_id, row);
        papan3d.taruh(row.profil_id, row, info.barang, false);
      }
    } catch (e) { pesan(e.message); }
  }
  gambarHud();
}
function gambarHud() {
  $('hud-nama').textContent = saya.nama;
  $('hud-inisial').textContent = saya.nama.charAt(0).toUpperCase();
  $('hud-poin').textContent = saya.poin.toLocaleString('id-ID') + ' poin';
  $('hud-online').textContent = `Skor live · ${barisTeman.size + 1} online`;
  const semua = [...barisTeman.values()].map(r => ({ nama: r.nama, posisi: r.posisi }));
  semua.push({ nama: 'Kamu', posisi: saya.posisi });
  semua.sort((a, b) => b.posisi - a.posisi);
  $('hud-skor').replaceChildren(...semua.slice(0, 5).map((p, i) => {
    const li = el('li'); li.append(el('span', '', `${i + 1}. ${p.nama}`), el('span', '', p.posisi)); return li;
  }));
}

$('btn-kamera').onclick = () => { papan3d.ikut = !papan3d.ikut; papan3d.putar = 0; };
$('btn-toko').onclick = () => { if (bergerak) return; keluarPapan(); bukaLobi(); };
$('btn-peringkat').onclick = async () => {
  try {
    const l = await API.rpc('peringkat');
    modal('Peringkat', l.map((p, i) => {
      const d = el('div', 'item-rank');
      d.append(el('b', '', i + 1), el('span', '', p.nama), el('span', '', p.finish + '× finish'), el('b', '', p.poin_total.toLocaleString('id-ID') + ' poin'));
      return d;
    }));
  } catch (e) { pesan(e.message); }
};
$('btn-grafis').textContent = ringan ? 'Lite' : 'HD';
$('btn-grafis').onclick = () => {
  simpanLokal('grafis', ringan ? 'hd' : 'ringan');
  location.reload();
};
async function layarPenuh(diam) {
  const d = document, e = d.documentElement;
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) return await (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    await (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' });
    await screen.orientation?.lock?.('landscape').catch(() => {});
  } catch {
    if (!diam) pesan('Layar penuh tidak didukung browser ini. Di iPhone: Share > Add to Home Screen.');
  }
}
document.querySelectorAll('[data-penuh]').forEach(b => { b.onclick = () => layarPenuh(false); });

// ---------- Kocok & soal ----------
const tunggu = ms => new Promise(r => setTimeout(r, ms));
$('btn-kocok').onclick = async () => {
  if (bergerak || soal) return;
  const tombol = $('btn-kocok'), dadu = $('dadu');
  tombol.disabled = true; bergerak = true;
  dadu.classList.add('goyang'); bunyi('dadu');
  const acak = setInterval(() => { dadu.dataset.n = 1 + Math.floor(Math.random() * 6); }, 110);
  try {
    const [q] = await Promise.all([API.rpc('kocok', { p_profil: saya.id }), tunggu(800)]);
    clearInterval(acak); dadu.classList.remove('goyang'); dadu.dataset.n = q.dadu;
    await Promise.all([tunggu(650), siapkanGambar(q)]);
    bukaSoal(q);
  } catch (e) {
    pesan(e.message);
  } finally {
    clearInterval(acak); dadu.classList.remove('goyang');
    tombol.disabled = false; bergerak = false;
  }
};

function siapkanGambar(q) {
  return Promise.race([muatGambar([q.soal, q.a, q.b, q.c, q.d], ambilGambar).catch(() => {}), tunggu(5000)]);
}
function bukaSoal(q) {
  soal = q; pilihan = null;
  $('soal-mapel').textContent = q.mapel;
  $('soal-dadu').textContent = 'Dadu: ' + q.dadu;
  const gambarSoal = () => {
    $('soal-teks').replaceChildren(); isiKaya($('soal-teks'), q.soal);
    $('soal-opsi').querySelectorAll('button').forEach(b => {
      b.replaceChildren(el('b', '', b.dataset.k.toUpperCase() + '.')); isiKaya(b, q[b.dataset.k]);
    });
  };
  const img = $('soal-gambar'), u = urlGambar(q.url_gambar);
  img.hidden = !u;
  if (u) img.src = u; else img.removeAttribute('src');
  $('soal-opsi').replaceChildren(...['a', 'b', 'c', 'd'].filter(k => q[k]).map(k => {
    const b = el('button');
    b.dataset.k = k;
    b.onclick = () => {
      if (mengirim) return;
      pilihan = k.toUpperCase();
      $('soal-opsi').querySelectorAll('button').forEach(x => x.classList.toggle('dipilih', x === b));
      $('btn-jawab').disabled = false;
    };
    return b;
  }));
  gambarSoal();
  siapkanGambar(q).then(() => { if (soal === q) gambarSoal(); });
  $('btn-jawab').disabled = true; $('btn-jawab').textContent = 'JAWAB';
  let detikBunyi = 0;
  const habis = Date.now() + q.sisa * 1000;
  const detak = () => {
    const sisa = Math.max(0, (habis - Date.now()) / 1000);
    $('soal-detik').textContent = Math.ceil(sisa) + ' dtk';
    if (sisa > 0 && sisa <= 5 && Math.ceil(sisa) !== detikBunyi) { detikBunyi = Math.ceil(sisa); bunyi('detik'); }
    $('soal-batang').style.width = Math.min(100, sisa / q.detik * 100) + '%';
    if (sisa <= 0) { clearInterval(jamSoal); kirim(''); }
  };
  clearInterval(jamSoal);
  layar('soal');
  jamSoal = setInterval(detak, 250);
  detak();
}
$('btn-jawab').onclick = () => { if (pilihan) kirim(pilihan); };

async function kirim(jawaban) {
  if (mengirim || !soal) return;
  mengirim = true;
  const tombol = $('btn-jawab');
  tombol.disabled = true; tombol.textContent = 'Mengirim…';
  let h;
  try {
    h = await API.rpc('jawab', { p_profil: saya.id, p_giliran: soal.id, p_pilihan: jawaban });
  } catch (e) {
    mengirim = false;
    pesan(e.message);
    if (/sudah selesai|tidak ditemukan|diblokir/.test(e.message)) {
      clearInterval(jamSoal); soal = null; return masukPapan();
    }
    tombol.disabled = false; tombol.textContent = 'COBA KIRIM LAGI';
    pilihan = jawaban || pilihan || 'X';
    return;
  }
  clearInterval(jamSoal); soal = null; mengirim = false; bergerak = true;
  $('btn-kocok').disabled = true;
  saya.poin = h.poin;
  layar('main');
  const k = $('kabar');
  k.className = 'kabar ' + (h.status === 'benar' ? 'benar' : 'salah');
  k.textContent = h.status === 'benar'
    ? (h.jalur === 'tangga' ? `Benar! Dapat tangga, naik ke ${h.akhir}` : h.jalur === 'ular' ? `Benar, tapi kena ular. Turun ke ${h.akhir}` : `Benar! Maju ke ${h.akhir}`)
    : (h.status === 'waktu' ? 'Waktu habis. Mundur 1 kotak' : 'Belum tepat. Mundur 1 kotak');
  k.hidden = false;
  bunyi(h.status === 'benar' ? 'benar' : 'salah');
  saya.posisi = h.akhir;
  await papan3d.jalan(saya.id, h.awal, h.darat, h.akhir);
  if (h.finish) {
    await tunggu(900);
    saya.posisi = 1;
    papan3d.taruh(saya.id, saya, info.barang, true);
    tampilFinish(h.finish);
  } else {
    await tunggu(1200);
  }
  k.hidden = true;
  bergerak = false;
  $('btn-kocok').disabled = false;
  gambarHud();
}

// ---------- Finish ----------
function tampilFinish(f) {
  hasilFinish = f;
  $('finish-nama').textContent = `Hebat, ${saya.nama}! Kamu sampai kotak 100`;
  $('finish-benar').textContent = `${f.benar} dari ${f.total}`;
  $('finish-akurasi').textContent = f.akurasi + '%';
  const baris = [['Finish', f.poin_finish], ['Bonus akurasi', f.poin_bonus], ['Finish pertama hari ini', f.poin_pertama]].filter(b => b[1] > 0);
  const total = f.poin_finish + f.poin_bonus + f.poin_pertama;
  $('finish-rincian').replaceChildren(...baris.map(([t, n]) => {
    const d = el('div'); d.append(el('span', '', t), el('b', '', '+' + n)); return d;
  }), (() => { const d = el('div', 'total'); d.append(el('span', '', 'Total'), el('span', '', `+${total} poin`)); return d; })());
  bunyi('finish');
  layar('finish');
}
$('btn-pembahasan').onclick = async () => {
  await muatGambar((hasilFinish.pembahasan || []).map(p => p.soal || ''), ambilGambar).catch(() => {});
  modal('Pembahasan', (hasilFinish.pembahasan || []).map(p => {
    const d = el('div', 'item-bahas' + (p.status === 'benar' ? ' benar' : ''));
    const jawabanmu = p.status === 'waktu' || !p.pilihan ? 'waktu habis' : p.pilihan;
    d.append(isiKaya(el('b'), p.soal), el('span', '', `Jawabanmu: ${jawabanmu} · Kunci: ${p.kunci}`));
    if (p.pembahasan) d.append(el('span', '', p.pembahasan));
    return d;
  }));
};
$('btn-main-lagi').onclick = () => { layar('main'); gambarHud(); };
$('btn-finish-toko').onclick = () => { keluarPapan(); bukaLobi(); };

mulai();
