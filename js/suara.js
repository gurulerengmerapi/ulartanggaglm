// Backsound dan efek suara. Semua dibuat langsung oleh browser (Web Audio), tanpa file mp3.
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } };
const tulis = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const keadaan = { musik: baca('musik') !== 'mati', efek: baca('suara') !== 'mati' };
const KUNCI = { musik: 'musik', efek: 'suara' };

const VOL_MUSIK = .12, VOL_EFEK = 2.4;
let ctx, busMusik, busEfek, derau, jam = null, langkah = 0, berikut = 0;
function siap() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const limiter = ctx.createDynamicsCompressor(); // supaya keras tapi tidak pecah
      limiter.threshold.value = -8; limiter.ratio.value = 12; limiter.connect(ctx.destination);
      busMusik = ctx.createGain(); busMusik.gain.value = VOL_MUSIK; busMusik.connect(limiter);
      busEfek = ctx.createGain(); busEfek.gain.value = VOL_EFEK; busEfek.connect(limiter);
      derau = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      const d = derau.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  } catch { ctx = null; }
  return ctx;
}
function nada(f, mulai, lama, { jenis = 'triangle', keras = .12, ke = f, tujuan = busEfek } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = jenis;
  o.frequency.setValueAtTime(f, mulai);
  if (ke !== f) o.frequency.exponentialRampToValueAtTime(ke, mulai + lama);
  g.gain.setValueAtTime(.0001, mulai);
  g.gain.exponentialRampToValueAtTime(keras, mulai + .015);
  g.gain.exponentialRampToValueAtTime(.0001, mulai + lama);
  o.connect(g).connect(tujuan); o.start(mulai); o.stop(mulai + lama + .02);
}
function desis(mulai, lama, keras) {
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = derau;
  g.gain.setValueAtTime(keras, mulai);
  g.gain.exponentialRampToValueAtTime(.0001, mulai + lama);
  s.connect(g).connect(busEfek); s.start(mulai); s.stop(mulai + lama);
}
const deret = (t, fs, jeda, lama, opsi) => fs.forEach((f, i) => nada(f, t + i * jeda, lama, opsi));
const EFEK = {
  klik: t => nada(620, t, .09, { keras: .07, ke: 880 }),
  dadu: t => { for (let i = 0; i < 7; i++) desis(t + i * .11, .06, .13); },
  langkah: t => nada(380, t, .14, { keras: .09, ke: 620 }),
  benar: t => deret(t, [523, 659, 784, 1047], .1, .25),
  salah: t => deret(t, [330, 277, 208], .16, .32, { jenis: 'sawtooth', keras: .06 }),
  tangga: t => deret(t, [392, 440, 523, 587, 659, 784, 880, 1047], .15, .22),
  ular: t => { nada(900, t, 1.4, { jenis: 'sine', keras: .13, ke: 140 }); desis(t, .5, .05); },
  finish: t => { deret(t, [523, 523, 523, 659, 784, 659, 784, 1047], .17, .32); deret(t, [262, 330, 392, 523], .34, .5, { jenis: 'square', keras: .03 }); },
  beli: t => deret(t, [988, 1319], .1, .3, { jenis: 'square', keras: .05 }),
  detik: t => nada(1200, t, .07, { jenis: 'square', keras: .04 })
};

// Musik: putaran 8 birama yang ceria (melodi + bas).
const N = { C3: 131, F3: 175, G3: 196, A3: 220, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, C6: 1047 };
const MELODI = 'E5 - G5 - A5 G5 E5 - D5 - E5 G5 E5 - D5 - C5 - E5 - G5 A5 C6 - A5 G5 E5 D5 C5 - - - F5 - A5 - C6 A5 F5 - E5 - G5 A5 G5 - E5 - D5 - F5 - A5 G5 F5 D5 E5 D5 C5 D5 C5 - - -'.split(' ');
const BAS = 'C3 A3 C3 G3 F3 C3 G3 C3'.split(' ');
function jadwal() {
  const ketuk = .24;
  if (berikut < ctx.currentTime) berikut = ctx.currentTime + .05;
  while (berikut < ctx.currentTime + .6) {
    const i = langkah % MELODI.length;
    if (MELODI[i] !== '-') nada(N[MELODI[i]], berikut, ketuk * 1.7, { keras: .5, tujuan: busMusik });
    if (i % 4 === 0) nada(N[BAS[Math.floor(i / 8)]] * (i % 8 ? 1.5 : 1), berikut, ketuk * 3.2, { jenis: 'sine', keras: .8, tujuan: busMusik });
    berikut += ketuk; langkah++;
  }
}
function aturMusik() {
  const perlu = keadaan.musik && !document.hidden && ctx;
  if (perlu && !jam) { busMusik.gain.value = VOL_MUSIK; jadwal(); jam = setInterval(jadwal, 200); }
  if (!perlu && jam) { clearInterval(jam); jam = null; if (ctx) busMusik.gain.value = 0; }
}

export function bunyi(nama) {
  if (!keadaan.efek || !siap()) return;
  try { EFEK[nama](ctx.currentTime + .01); } catch {}
}
function gambarTombol() {
  document.querySelectorAll('[data-suara]').forEach(b => b.classList.toggle('mati', !keadaan[b.dataset.suara]));
}
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!siap()) return;
  if (b?.dataset.suara) {
    const k = b.dataset.suara;
    keadaan[k] = !keadaan[k]; tulis(KUNCI[k], keadaan[k] ? 'nyala' : 'mati'); gambarTombol();
  }
  aturMusik();
  if (b && b.id !== 'btn-kocok' && b.id !== 'btn-jawab') bunyi('klik');
}, true);
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
  aturMusik();
});
gambarTombol();
