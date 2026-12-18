// Alur permainan: login > profil > lobi/toko > papan > soal > finish.
import { API } from './api.js';
import { Papan3D, PratinjauAvatar } from './scene.js';
import { bunyi } from './suara.js';
import { urlGambar, muatGambar, unduhLatar, isiKaya } from './gambar.js';

const $ = id => document.getElementById(id);
const el = (tag, kelas, teks) => {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) e.textContent = teks;
  return e;
};
const simpanLokal = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const bacaLokal = k => { try { return localStorage.getItem(k); } catch { return null; } };

let info, saya, papan3d, avatar3d, stopRealtime = null, stopReaksi = null;
let online = [], barisTeman = new Map();
let soal = null, pilihan = null, jamSoal = null, mengirim = false, bergerak = false;
let hasilFinish = null, tertunda = null, kartuTerbuka = null;
let ringan = bacaLokal('grafis') === 'ringan';
const ambilGambar = ids => API.rpc('gambar_ambil', { p_ids: ids });
let sudahUnduhLatar = false;
function siapkanSemuaGambar() {
  if (sudahUnduhLatar) return;
  sudahUnduhLatar = true;
  API.rpc('gambar_daftar').then(d => unduhLatar(d, ambilGambar)).catch(() => {});
}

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

// ---------- Login & username ----------
async function mulai() {
  try {
    const user = await API.user();
    if (!user) {
      $('ket-demo').hidden = !API.demo;
      $('ket-webview').hidden = !/Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly|WhatsApp|; wv\)/i.test(navigator.userAgent);
      return layar('login');
    }
    info = await API.rpc('info_game');
    // satu akun Google = satu username: yang sudah punya langsung masuk ke papan
    const daftar = await API.rpc('profil_daftar');
    if (!daftar.length) return layar('profil');
    saya = { id: daftar[0].id };
    await masukPapan();
  } catch (e) {
    layar('login'); pesan(e.message);
  }
}
$('btn-login').onclick = async () => {
  try { await API.login(); if (API.demo) mulai(); } catch (e) { pesan(e.message); }
};
document.querySelectorAll('[data-logout]').forEach(b => {
  b.onclick = async () => {
    if (bergerak) return;
    keluarPapan(); saya = null; await API.logout(); layar('login');
  };
});

$('form-profil').onsubmit = async e => {
  e.preventDefault();
  const tombol = e.target.querySelector('button'), gender = e.target.elements.gender.value;
  tombol.disabled = true;
  try {
    const id = await API.rpc('profil_buat', { p_nama: $('input-nama').value });
    if (gender !== 'gender-1') await API.rpc('beli', { p_profil: id, p_barang: gender });
    saya = await API.rpc('masuk_papan', { p_profil: id });
    $('input-nama').value = '';
    bukaLobi();
  } catch (err) { pesan(err.message); }
  tombol.disabled = false;
};

$('btn-ganti-nama').onclick = () => {
  const f = el('form'), i = el('input'), b = el('button', 'btn kuning', 'Simpan');
  f.id = 'form-ganti-nama'; f.style.cssText = 'display:flex;gap:8px';
  i.maxLength = 20; i.value = saya.nama; i.style.flex = '1'; i.autocomplete = 'off';
  f.append(i, b);
  f.onsubmit = async e => {
    e.preventDefault(); b.disabled = true;
    try {
      saya.nama = await API.rpc('profil_ganti_nama', { p_profil: saya.id, p_nama: i.value });
      $('modal').hidden = true; gambarToko(); pesan('Username diganti.');
    } catch (err) { pesan(err.message); }
    b.disabled = false;
  };
  modal('Ganti username', [f]);
  i.focus();
};

// ---------- Lobi & toko ----------
const EMOJI = { 'gender-1': '👦', 'gender-2': '👧' };
const KATEGORI = [['gender', 'Karakter'], ['topi', 'Topi'], ['baju', 'Baju'], ['celana', 'Celana'], ['sayap', 'Sayap'], ['jejak', 'Jejak'], ['hewan', 'Peliharaan'], ['kulit', 'Kulit'], ['rambut', 'Rambut'], ['wajah', 'Wajah']];
let tabAktif = 'gender', dicoba = null;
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
    const dipakai = (saya.tampilan[x.kategori] || (x.kategori === 'gender' ? 'gender-1' : '')) === x.id;
    const b = el('button', dipakai ? 'dipakai' : dicoba?.id === x.id ? 'dipilih' : '');
    const w = EMOJI[x.id] ? el('i', 'emoji', EMOJI[x.id]) : el('i'); w.style.background = EMOJI[x.id] ? x.warna + '33' : x.warna;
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

// ---------- Reaksi cepat ----------
const REAKSI = ['👋', '😂', '👏', '🔥', '😎', '❤️'];
const reaksiTerima = new Map();
let reaksiJeda = false;
function onReaksi(p) {
  if (!papan3d || !p || typeof p.id !== 'string' || !REAKSI.includes(p.e)) return;
  const kini = Date.now();
  if (kini - (reaksiTerima.get(p.id) || 0) < 1200) return;
  reaksiTerima.set(p.id, kini);
  papan3d.reaksi(p.id, p.e);
}
$('reaksi-nampan').replaceChildren(...REAKSI.map(e => {
  const b = el('button', '', e); b.type = 'button'; b.setAttribute('aria-label', 'Reaksi ' + e);
  b.onclick = () => {
    $('reaksi-nampan').hidden = true;
    if (reaksiJeda || !saya) return;
    API.kirimReaksi(saya.id, e);
    reaksiJeda = true; $('btn-reaksi').disabled = true;
    setTimeout(() => { reaksiJeda = false; $('btn-reaksi').disabled = false; }, 2000);
  };
  return b;
}));
$('btn-reaksi').onclick = () => { $('reaksi-nampan').hidden = !$('reaksi-nampan').hidden; };

// ---------- Papan ----------
async function masukPapan() {
  try {
    info = await API.rpc('info_game');
    saya = await API.rpc('masuk_papan', { p_profil: saya.id });
  } catch (e) {
    if (document.body.dataset.layar !== 'lobi') layar('login');
    return pesan(e.message);
  }
  tertunda = null;
  document.body.dataset.tema = info.tema;
  layar('main');
  if (!papan3d) {
    try { papan3d = new Papan3D($('kanvas-papan'), $('label-pemain'), { ringan }); }
    catch { return pesan('HP ini belum mendukung tampilan 3D. Coba perbarui browser.'); }
    papan3d.onGerak = bunyi;
  }
  papan3d.bangun(info.tangga, info.ular, info.tema, info.hadiah);
  papan3d.kosongkan();
  papan3d.taruh(saya.id, saya, info.barang, true);
  papan3d.mulai();
  siapkanSemuaGambar();
  stopRealtime?.();
  stopRealtime = API.realtime(saya.id, barisBerubah, onlineBerubah);
  stopReaksi?.(); stopReaksi = API.pantauReaksi(onReaksi);
  $('reaksi-nampan').hidden = true;
  gambarHud();
  if (saya.login) {
    bergerak = true; $('btn-kocok').disabled = true;
    await tampilHadiah({ jenis: 'login', ...saya.login });
    selesaiGerak();
  }
  if (saya.soal) {
    if (saya.soal.bebas) { soal = saya.soal; kirim('BEBAS'); } else bukaSoal(saya.soal);
  } else if (saya.kartu) {
    bergerak = true; $('btn-kocok').disabled = true;
    tampilHadiah({ jenis: saya.kartu }).then(selesaiGerak);
  }
}
function keluarPapan() {
  stopRealtime?.(); stopRealtime = null;
  stopReaksi?.(); stopReaksi = null;
  online = []; barisTeman.clear();
  clearInterval(jamSoal); soal = null;
  tutupKartu();
  papan3d?.kosongkan();
}
$('btn-main').onclick = () => { if (!document.fullscreenElement) layarPenuh(true); masukPapan(); };

function barisBerubah(row) {
  if (!saya) return;
  if (row.profil_id === saya.id) {
    if (row.sesi > saya.sesi) {
      keluarPapan(); bergerak = false; $('btn-kocok').disabled = false; bukaLobi();
      pesan('Kamu dikeluarkan dari permainan oleh guru.');
      return;
    }
    const p = row.peristiwa;
    if (p && p.id !== saya.peristiwa?.id) {
      saya.peristiwa = p;
      pesan(p.jenis === 'tukar' ? `🔄 ${p.dari} bertukar posisi denganmu. Kamu pindah ke kotak ${p.ke}` : `💣 ${p.dari} memakai kartu. Kamu mundur ke kotak ${p.ke}`);
    }
    if (bergerak || mengirim) tertunda = row;
    else ikutiServer(row);
    return;
  }
  if (!online.includes(row.profil_id)) return;
  barisTeman.set(row.profil_id, row);
  papan3d.taruh(row.profil_id, row, info.barang, false);
  gambarHud();
}
// posisi diubah dari server (kartu teman, atau guru mereset papan)
function ikutiServer(row) {
  if (row.posisi === saya.posisi) return;
  saya.posisi = row.posisi;
  papan3d.taruh(saya.id, saya, info.barang, true);
  gambarHud();
}
function selesaiGerak() {
  bergerak = false;
  $('btn-kocok').disabled = false;
  if (tertunda) { const row = tertunda; tertunda = null; ikutiServer(row); }
  if (saya) gambarHud();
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
      kartuTerbuka?.();
    } catch (e) { pesan(e.message); }
  }
  gambarHud();
  kartuTerbuka?.();
}
function gambarHud() {
  $('hud-nama').textContent = saya.nama;
  $('hud-inisial').textContent = saya.nama.charAt(0).toUpperCase();
  const nb = info?.beruntun;
  $('hud-poin').textContent = saya.poin.toLocaleString('id-ID') + ' poin'
    + (nb?.aktif && saya.beruntun > 0 ? ` · 🔥 ${saya.beruntun}/${nb.jumlah}` : '');
  $('hud-online').textContent = `Skor live · ${barisTeman.size + 1} online`;
  const semua = [...barisTeman.values()].map(r => ({ nama: r.nama, posisi: r.posisi }));
  semua.push({ nama: 'Kamu', posisi: saya.posisi });
  semua.sort((a, b) => b.posisi - a.posisi);
  $('hud-skor').replaceChildren(...semua.slice(0, 5).map((p, i) => {
    const li = el('li'); li.append(el('span', '', `${i + 1}. ${p.nama}`), el('span', '', p.posisi)); return li;
  }));
}

$('btn-kamera').onclick = () => { papan3d.ikut = !papan3d.ikut; papan3d.putar = 0; };
$('btn-toko').onclick = () => { if (bergerak || mengirim) return; keluarPapan(); bukaLobi(); };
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
  bunyi('dadu'); papan3d.daduLempar();
  let q;
  try {
    [q] = await Promise.all([API.rpc('kocok', { p_profil: saya.id }), tunggu(800)]);
  } catch (e) {
    papan3d.daduBatal(); selesaiGerak();
    return pesan(e.message);
  }
  dadu.dataset.n = q.dadu;
  await Promise.all([papan3d.daduMendarat(q.dadu), siapkanGambar(q)]);
  bergerak = false; tombol.disabled = false;
  if (q.bebas) { soal = q; kirim('BEBAS'); } else bukaSoal(q);
};

function siapkanGambar(q) {
  return Promise.race([muatGambar([q.soal, q.a, q.b, q.c, q.d], ambilGambar).catch(() => {}), tunggu(5000)]);
}
function bukaSoal(q) {
  soal = q; pilihan = null;
  $('reaksi-nampan').hidden = true;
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
  const q = soal;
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
  saya.poin = h.hadiah ? saya.poin : h.poin;
  saya.beruntun = h.beruntun ?? 0;
  if (h.bahas) await tampilBahas(q, h, jawaban);
  layar('main');
  const k = $('kabar'), maju = h.status === 'benar' || h.status === 'bebas';
  const nb = info.beruntun || {};
  const awalan = h.status === 'bebas' ? 'Bebas soal!'
    : h.langkah_bonus ? `Benar ${nb.jumlah || 3}x berturut-turut! 🔥 Bonus +${h.langkah_bonus} langkah.`
    : saya.beruntun > 0 ? `Benar! 🔥 ${saya.beruntun}/${nb.jumlah || 3}.` : 'Benar!';
  k.className = 'kabar ' + (maju ? 'benar' : 'salah');
  k.textContent = maju
    ? (h.jalur === 'tangga' ? `${awalan} Dapat tangga, naik ke ${h.akhir}` : h.jalur === 'ular' ? `${awalan} Tapi kena ular, turun ke ${h.akhir}` : `${awalan} Maju ke ${h.akhir}`)
    : (h.status === 'waktu' ? 'Waktu habis. Mundur 1 kotak' : 'Belum tepat. Mundur 1 kotak');
  k.hidden = false;
  bunyi(maju ? 'benar' : 'salah');
  saya.posisi = h.akhir;
  await papan3d.jalan(saya.id, h.awal, h.darat, h.akhir);
  if (h.finish) {
    await tunggu(900);
    saya.posisi = 1; saya.poin = h.poin;
    papan3d.taruh(saya.id, saya, info.barang, true);
    tampilFinish(h.finish);
  } else if (h.hadiah) {
    await tunggu(500);
    k.hidden = true;
    gambarHud();
    await tampilHadiah(h.hadiah);
  } else {
    await tunggu(1200);
  }
  k.hidden = true;
  selesaiGerak();
}

// Jawaban salah atau waktu habis: tampilkan kunci dan pembahasan dulu, baru bidak mundur
function tampilBahas(q, h, jawaban) {
  return new Promise(selesai => {
    const kunci = String(h.bahas.kunci || '').toUpperCase(), waktu = h.status === 'waktu';
    $('bahas-judul').textContent = waktu ? '⏰ Waktu habis' : '❌ Belum tepat';
    $('bahas-kabar').textContent = waktu ? 'Kamu belum menjawab' : `Jawabanmu: ${String(jawaban || '').toUpperCase()}`;
    const wadah = $('bahas-kunci');
    wadah.replaceChildren(el('b', '', kunci + '. '));
    isiKaya(wadah, q?.[kunci.toLowerCase()] || '');
    $('bahas-teks').textContent = h.bahas.pembahasan || 'Belum ada pembahasan untuk soal ini.';
    $('bahas').hidden = false;
    $('bahas-lanjut').onclick = () => { $('bahas').hidden = true; selesai(); };
  });
}

// ---------- Kartu hadiah ----------
let lepasKartu = null;
function tutupKartu() {
  $('hadiah').hidden = true;
  kartuTerbuka = null;
  const f = lepasKartu; lepasKartu = null; f?.();
}
function tampilHadiah(hd) {
  return new Promise(selesai => {
    lepasKartu = selesai;
    const atur = info.hadiah || {}, teman = $('hadiah-teman'), ok = $('hadiah-ok');
    const isi = {
      poin: ['⭐', `Bonus ${hd.nilai} poin!`, 'Poinmu bertambah. Bisa dipakai belanja di toko.', 'Asyik!'],
      maju: ['🚀', `Bonus maju ${hd.nilai} langkah!`, `Kamu meluncur ke kotak ${hd.ke}.`, 'Meluncur!'],
      bebas: ['🛡️', 'Bebas soal!', 'Kocokan berikutnya kamu langsung jalan, tanpa menjawab pertanyaan.', 'Asyik!'],
      mundur: ['💣', `Mundurkan teman ${atur.mundur || 5} kotak`, 'Pilih teman yang mau kamu mundurkan.', 'Ambil 30 poin saja'],
      tukar: ['🔄', 'Tukar posisi', 'Pilih teman di depanmu. Kalian akan bertukar tempat.', 'Ambil 30 poin saja'],
      login: ['🎁', hd.hari > 1 ? `Login ${hd.hari} hari berturut-turut!` : 'Selamat datang hari ini!',
        `Kamu dapat ${hd.poin} poin. Main lagi besok untuk dapat ${hd.daftar?.[hd.urut % (hd.daftar?.length || 1)] ?? hd.poin} poin. Jangan sampai putus ya!`, 'Ambil hadiah!']
    }[hd.jenis];
    $('hadiah-label').textContent = hd.jenis === 'login' ? 'HADIAH HARIAN' : 'KARTU HADIAH';
    $('hadiah-ikon').textContent = isi[0];
    $('hadiah-judul').textContent = isi[1];
    $('hadiah-ket').textContent = isi[2];
    ok.textContent = isi[3]; ok.disabled = false;
    teman.replaceChildren();
    if (hd.jenis === 'login') teman.replaceChildren(...(hd.daftar || []).map((n, i) => {
      const d = el('span', 'hari' + (i + 1 === hd.urut ? ' ini' : i + 1 < hd.urut ? ' lalu' : ''));
      d.append(el('b', '', 'H' + (i + 1)), '+' + n); return d;
    }));
    bunyi(hd.jenis === 'poin' || hd.jenis === 'login' ? 'beli' : 'benar');
    $('hadiah').hidden = false;
    if (hd.jenis === 'mundur' || hd.jenis === 'tukar') {
      const pakai = async target => {
        const tombol = [...teman.querySelectorAll('button'), ok];
        tombol.forEach(b => { b.disabled = true; });
        try {
          const r = await API.rpc('kartu_pakai', { p_profil: saya.id, p_target: target });
          const dari = saya.posisi;
          saya.poin = r.poin; saya.posisi = r.posisi; tertunda = null;
          $('hadiah').hidden = true; kartuTerbuka = null;
          pesan(r.teks);
          if (dari !== r.posisi) await papan3d.jalan(saya.id, dari, r.posisi, r.posisi);
          tutupKartu();
        } catch (e) {
          pesan(e.message);
          if (/sudah dipakai/.test(e.message)) return tutupKartu();
          tombol.forEach(b => { b.disabled = false; });
        }
      };
      kartuTerbuka = () => {
        const cocok = [...barisTeman.values()].filter(r => hd.jenis === 'tukar' ? r.posisi > saya.posisi : r.posisi > 1)
          .sort((a, b) => b.posisi - a.posisi);
        if (!cocok.length) return teman.replaceChildren(el('small', '', hd.jenis === 'tukar' ? 'Belum ada teman online di depanmu.' : 'Belum ada teman online yang bisa dimundurkan.'));
        teman.replaceChildren(...cocok.map(r => {
          const b = el('button', '', `${r.nama} · kotak ${r.posisi}`);
          b.type = 'button'; b.onclick = () => pakai(r.profil_id);
          return b;
        }));
      };
      kartuTerbuka();
      ok.onclick = () => pakai(null);
    } else {
      ok.onclick = async () => {
        $('hadiah').hidden = true;
        if (hd.jenis === 'poin') saya.poin += hd.nilai;
        if (hd.jenis === 'maju') {
          const dari = saya.posisi;
          saya.posisi = hd.ke;
          await papan3d.jalan(saya.id, dari, hd.ke, hd.ke);
        }
        tutupKartu();
      };
    }
  });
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
