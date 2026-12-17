// Import soal dari ZIP berformat #FORMAT-ULAR-TANGGA v1 (soal.txt + gambar).
const EKS = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const namaDasar = p => p.split(/[\\/]/).pop();

export async function bukaBerkas(files) {
  const teks = [], gambar = new Map();
  const masuk = (nama, byte) => {
    const n = namaDasar(nama), e = (n.split('.').pop() || '').toLowerCase();
    if (!n || n.startsWith('.') || nama.includes('__MACOSX')) return;
    if (e === 'txt') teks.push(new TextDecoder('utf-8').decode(byte));
    else if (EKS[e]) gambar.set(n.toLowerCase(), new Blob([byte], { type: EKS[e] }));
  };
  for (const f of files) {
    const byte = new Uint8Array(await f.arrayBuffer());
    if (/\.zip$/i.test(f.name)) {
      let isi;
      try { isi = fflate.unzipSync(byte); } catch { throw new Error('File ZIP tidak bisa dibuka.'); }
      Object.entries(isi).forEach(([n, b]) => { if (!n.endsWith('/')) masuk(n, b); });
    } else masuk(f.name, byte);
  }
  const t = teks.find(x => /^\uFEFF?\s*#FORMAT-ULAR-TANGGA v1/.test(x));
  if (!t) throw new Error('Tidak ada file soal (.txt) yang diawali #FORMAT-ULAR-TANGGA v1.');
  return { ...baca(t), gambar };
}

export function baca(teks) {
  const soal = [];
  let mapel = '', s = null, bidang = null;
  for (const b of teks.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const kepala = /^==\s*SOAL\s+(.+?)\s*==\s*$/i.exec(b);
    if (kepala) { s = { nomor: kepala[1], f: {} }; soal.push(s); bidang = null; continue; }
    if (!s) { const m = /^mapel:\s*(.*)$/i.exec(b); if (m) mapel = m[1].trim(); continue; }
    const m = /^(mapel|materi|tanya|A|B|C|D|kunci|pembahasan|periksa):\s?(.*)$/.exec(b);
    if (m) { bidang = m[1]; s.f[bidang] = m[2]; }
    else if (bidang) s.f[bidang] += '\n' + b;
  }
  return { mapel, soal: soal.map(x => {
    const f = Object.fromEntries(Object.entries(x.f).map(([k, v]) => [k, v.trim()]));
    return { nomor: x.nomor, mapel: f.mapel || '', materi: f.materi || '', soal: f.tanya || '', a: f.A || '', b: f.B || '', c: f.C || '', d: f.D || '',
      kunci: (f.kunci || '').toUpperCase(), pembahasan: f.pembahasan || '', periksa: f.periksa || '' };
  }) };
}

const PENANDA = /\[\[gambar:\s*([^\]|]+?)\s*(\|[^\]]*)?\]\]/g;
export function periksaSoal(s, gambar) {
  const salah = [];
  if (!s.soal) salah.push('pertanyaan kosong');
  ['a', 'b', 'c'].forEach(k => { if (!s[k]) salah.push(`jawaban ${k.toUpperCase()} kosong`); });
  if (s.d) salah.push('ada jawaban D, padahal format ini hanya A sampai C');
  if (!['A', 'B', 'C'].includes(s.kunci)) salah.push('kunci belum diisi atau bukan A, B, C');
  for (const m of [s.soal, s.a, s.b, s.c].join('\n').matchAll(PENANDA)) {
    if (!/^https:\/\//.test(m[1]) && !gambar.has(m[1].toLowerCase())) salah.push(`gambar "${m[1]}" tidak ada di ZIP`);
  }
  return salah;
}

const keDataUrl = blob => new Promise((ya, tidak) => {
  const r = new FileReader();
  r.onload = () => ya(r.result); r.onerror = () => tidak(new Error('Gambar tidak bisa dibaca.'));
  r.readAsDataURL(blob);
});
// Gambar kecil dikirim apa adanya; yang besar diperkecil dulu supaya game tetap ringan.
export async function siapkanGambar(blob) {
  let img;
  try { img = await createImageBitmap(blob); } catch { throw new Error('File ini bukan gambar yang bisa dibaca.'); }
  const asli = await keDataUrl(blob);
  if (asli.length <= 130000 && img.width <= 1200) return asli;
  let lebar = Math.min(img.width, 900);
  for (let i = 0; i < 6; i++, lebar = Math.round(lebar * .75)) {
    const c = document.createElement('canvas');
    c.width = lebar; c.height = Math.round(img.height * lebar / img.width);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    let data = c.toDataURL('image/webp', .82);
    if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', .8);
    if (asli.length <= data.length && asli.length <= 350000 && img.width <= 1600 && /^data:image\/(png|jpeg|webp);/.test(asli)) return asli;
    if (data.length <= 250000) return data;
  }
  throw new Error('Gambar terlalu besar.');
}
export async function idDari(data) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return [...new Uint8Array(h)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}
export function gantiPenanda(teks, peta) {
  return teks.replace(PENANDA, (utuh, nama, ket) => {
    const id = peta.get(nama.toLowerCase());
    return id ? `[[gambar: db:${id}${ket ? ' ' + ket : ''}]]` : utuh;
  });
}
export function namaDipakai(s) {
  return [...[s.soal, s.a, s.b, s.c].join('\n').matchAll(PENANDA)].map(m => m[1].toLowerCase()).filter(n => !/^https:/.test(n));
}
