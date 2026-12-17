// Teks soal dan jawaban boleh memuat penanda [[gambar: db:ID | keterangan]] atau [[gambar: https://... | keterangan]].
const POLA = /\[\[gambar:\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]\]/g;
const simpanan = new Map();

export function urlGambar(u) {
  if (!u) return '';
  const m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=|thumbnail\?.*id=)([\w-]+)/.exec(u);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000`;
  return /^https:\/\//.test(u) ? u : '';
}
export function idGambar(teks) {
  return [...new Set([...String(teks || '').matchAll(POLA)].map(m => m[1]).filter(s => s.startsWith('db:')).map(s => s.slice(3)))];
}
export const tanpaGambar = teks => String(teks || '').replace(POLA, '[gambar]');

// ambil(ids) harus mengembalikan objek { id: dataURL }
export async function muatGambar(teksList, ambil) {
  const perlu = idGambar(teksList.join(' ')).filter(id => !simpanan.has(id));
  if (!perlu.length) return;
  const h = await ambil(perlu);
  for (const [id, data] of Object.entries(h || {})) if (/^data:image\/(png|jpeg|webp);base64,/.test(data)) simpanan.set(id, data);
}
export function isiKaya(wadah, teks) {
  teks = String(teks || '');
  let akhir = 0;
  for (const m of teks.matchAll(POLA)) {
    if (m.index > akhir) wadah.append(teks.slice(akhir, m.index));
    const src = m[1].startsWith('db:') ? simpanan.get(m[1].slice(3)) : urlGambar(m[1]);
    if (src) {
      const img = document.createElement('img');
      img.className = 'gbr'; img.src = src; img.alt = m[2] || 'Gambar';
      wadah.append(img);
    } else wadah.append('[gambar tidak termuat]');
    akhir = m.index + m[0].length;
  }
  if (akhir < teks.length) wadah.append(teks.slice(akhir));
  return wadah;
}
