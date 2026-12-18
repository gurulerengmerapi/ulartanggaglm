// Semua yang berbau 3D (Three.js): papan, ular, tangga, avatar, animasi, tema.
import * as T from './vendor/three.module.min.js';

const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o });
function box(g, w, h, l, c, x, y, z) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, l), c.isMaterial || Array.isArray(c) ? c : M(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
const tinggi = r => .5 + r * .32;
export function posKotak(n) {
  const r = Math.floor((n - 1) / 10);
  let c = (n - 1) % 10;
  if (r % 2) c = 9 - c;
  return new T.Vector3(c - 4.5, tinggi(r), 4.5 - r);
}

function buang(obj) {
  obj.traverse(o => {
    o.geometry?.dispose();
    [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); });
  });
  obj.removeFromParent();
}

export function buatAvatar(tampilan, barang) {
  const ambil = k => barang.find(b => b.id === tampilan?.[k]) || {};
  const kulit = ambil('kulit').warna || '#fcd34d', baju = ambil('baju').warna || '#2563eb', celana = ambil('celana').warna || '#1e293b';
  const g = new T.Group();
  const putri = ambil('gender').model === 'perempuan';
  if (putri) {
    [-.105, .105].forEach(x => { box(g, .15, .34, .17, kulit, x, .24, 0); box(g, .17, .1, .25, '#be185d', x, .05, .03); });
    const rok = new T.Mesh(new T.CylinderGeometry(.33, .53, .3, 4, 1), M(celana, { flatShading: true }));
    rok.geometry.rotateY(Math.PI / 4); rok.scale.z = .66; rok.position.y = .37; rok.castShadow = rok.receiveShadow = true; g.add(rok);
  } else {
    box(g, .2, .42, .22, celana, -.115, .21, 0); box(g, .2, .42, .22, celana, .115, .21, 0);
  }
  box(g, putri ? .42 : .46, .46, .26, baju, 0, .65, 0);
  box(g, .19, .46, .22, kulit, -.335, .65, 0); box(g, .19, .46, .22, kulit, .335, .65, 0);
  box(g, .21, .16, .24, baju, -.335, .81, 0); box(g, .21, .16, .24, baju, .335, .81, 0);
  box(g, .4, .38, .36, kulit, 0, 1.07, 0);
  const rambut = ambil('rambut').warna || '#171717', topi = ambil('topi');
  box(g, .43, .1, .39, rambut, 0, 1.28, 0); box(g, .43, .28, .08, rambut, 0, 1.14, -.2);
  if (putri) {
    box(g, .47, .6, .11, rambut, 0, .99, -.235);
    [-1, 1].forEach(x => {
      box(g, .075, .5, .33, rambut, x * .24, 1.02, -.04);
      box(g, .045, .022, .02, '#111111', x * .125, 1.16, .192).rotation.z = x * .6;
      box(g, .075, .04, .015, '#fb7185', x * .14, 1.02, .188);
    });
    if (!topi.model) {
      const pita = M('#f472b6');
      box(g, .13, .12, .08, pita, .1, 1.37, .06).rotation.z = .45; box(g, .13, .12, .08, pita, .26, 1.37, .06).rotation.z = -.45; box(g, .06, .07, .1, '#db2777', .18, 1.36, .06);
    }
  }
  const wajah = ambil('wajah'), mulut = wajah.warna || '#7f1d1d';
  const tinggiMata = wajah.model === 'kalem' ? .03 : .08;
  box(g, .055, tinggiMata, .02, '#111111', -.09, 1.11, .19); box(g, .055, tinggiMata, .02, '#111111', .09, 1.11, .19);
  if (wajah.model === 'ceria') box(g, .17, .09, .02, mulut, 0, .97, .19); else box(g, .16, .035, .02, mulut, 0, .97, .19);
  const w = topi.warna;
  if (topi.model === 'topi') { box(g, .45, .16, .41, w, 0, 1.36, 0); box(g, .45, .05, .22, w, 0, 1.3, .3); }
  else if (topi.model === 'pesta') {
    const k = new T.Mesh(new T.ConeGeometry(.21, .48, 24), M(w)); k.position.y = 1.56; k.castShadow = true; g.add(k);
  } else if (topi.model === 'toga') {
    box(g, .4, .14, .36, w, 0, 1.39, 0); box(g, .66, .05, .66, w, 0, 1.48, 0); box(g, .04, .26, .04, '#facc15', .3, 1.36, .3);
  } else if (topi.model === 'mahkota') {
    const e = M(w, { metalness: .4, roughness: .3 });
    box(g, .44, .12, .4, e, 0, 1.38, 0);
    [-.17, 0, .17].forEach(x => box(g, .1, .17, .4, e, x, 1.51, 0));
  }
  const sayap = ambil('sayap');
  if (sayap.model) {
    g.userData.sayap = [-1, 1].map(s => {
      const p = new T.Group(); p.position.set(s * .1, .75, -.17);
      const naga = sayap.model === 'naga';
      for (let i = 0; i < 3; i++) box(p, .55 - i * .12, .17, .04, sayap.warna, s * (.3 - i * .05), .18 - i * .18, 0).rotation.z = s * (naga ? .45 : .2);
      p.userData.s = s; g.add(p); return p;
    });
  }
  const hewan = ambil('hewan');
  if (hewan.model) {
    const p = new T.Group(); p.position.set(.68, 0, -.05);
    box(p, .3, .26, .4, hewan.warna, 0, .2, 0); box(p, .28, .26, .26, hewan.warna, 0, .45, .2);
    box(p, .045, .06, .02, hewan.model === 'robot' ? '#22d3ee' : '#111111', -.07, .49, .34);
    box(p, .045, .06, .02, hewan.model === 'robot' ? '#22d3ee' : '#111111', .07, .49, .34);
    if (hewan.model === 'kucing') {
      box(p, .08, .12, .08, hewan.warna, -.09, .63, .2); box(p, .08, .12, .08, hewan.warna, .09, .63, .2); box(p, .07, .35, .07, hewan.warna, 0, .42, -.23);
    } else { box(p, .03, .2, .03, '#334155', 0, .67, .2); box(p, .09, .09, .09, '#ef4444', 0, .8, .2); }
    [-.1, .1].forEach(x => { box(p, .08, .1, .08, '#334155', x, .05, .13); box(p, .08, .1, .08, '#334155', x, .05, -.13); });
    g.add(p);
  }
  const jejak = ambil('jejak');
  if (jejak.model) g.userData.jejak = jejak.warna;
  return g;
}

// ---------- Ular ----------
const CORAK = [['#22c55e', '#14532d', '#fef08a'], ['#f59e0b', '#7c2d12', '#fef3c7'], ['#ef4444', '#450a0a', '#fecaca'], ['#0ea5e9', '#0c4a6e', '#e0f2fe'],
  ['#84cc16', '#365314', '#ecfccb'], ['#d946ef', '#581c87', '#fae8ff'], ['#f97316', '#431407', '#ffedd5'], ['#14b8a6', '#134e4a', '#ccfbf1']];

function teksturSisik(warna, gelap, perut) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = warna; x.fillRect(0, 0, 256, 256);
  // perut di tengah (v = 0,5), punggung di tepi atas/bawah
  x.fillStyle = perut; x.fillRect(0, 98, 256, 60);
  x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 3;
  for (let i = 0; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 98); x.lineTo(i, 158); x.stroke(); }
  x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.22)';
  for (let r = 0; r < 16; r++) {
    const yy = r * 16;
    if (yy > 90 && yy < 156) continue;
    for (let c = 0; c < 16; c++) { x.beginPath(); x.arc(c * 16 + (r % 2 ? 8 : 0), yy, 9, -.2, Math.PI + .2); x.stroke(); }
  }
  x.fillStyle = gelap;
  [0, 256].forEach(y => [64, 192].forEach(cx => {
    x.beginPath(); x.moveTo(cx - 52, y); x.lineTo(cx, y - 58); x.lineTo(cx + 52, y); x.lineTo(cx, y + 58); x.fill();
  }));
  [60, 196].forEach(y => [128, 0, 256].forEach(cx => { x.beginPath(); x.ellipse(cx, y, 26, 15, 0, 0, Math.PI * 2); x.fill(); }));
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function badanUlar(kv, ringan) {
  const seg = ringan ? 56 : 130, sisi = ringan ? 9 : 16, pos = [], uv = [], idx = [];
  const atas = new T.Vector3(0, 1, 0), L = kv.getLength();
  for (let j = 0; j <= seg; j++) {
    const t = j / seg, c = kv.getPointAt(t), arah = kv.getTangentAt(t);
    const kanan = new T.Vector3().crossVectors(arah, atas);
    if (kanan.lengthSq() < 1e-4) kanan.set(1, 0, 0);
    kanan.normalize();
    const up = new T.Vector3().crossVectors(kanan, arah).normalize();
    let r = t < .12 ? .125 + t / .12 * .055 : .18 * (1 - Math.pow((t - .12) / .88, 1.5));
    r = Math.max(r, .012);
    for (let i = 0; i <= sisi; i++) {
      const a = i / sisi * Math.PI * 2;
      const v = c.clone().addScaledVector(up, Math.cos(a) * r * .82).addScaledVector(kanan, Math.sin(a) * r);
      pos.push(v.x, v.y, v.z); uv.push(t * L * .85, i / sisi);
    }
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < sisi; i++) {
    const a = j * (sisi + 1) + i, b = a + sisi + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function kepalaUlar(warna, gelap, perut) {
  const g = new T.Group();
  const kulit = M(warna, { roughness: .35 }), bola = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = new T.Mesh(new T.SphereGeometry(r, 20, 14), m.isMaterial ? m : M(m, { roughness: .3 }));
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o;
  };
  bola(.25, kulit, 0, .03, .08, 1.02, .62, 1.3);        // tengkorak
  bola(.19, kulit, 0, .005, .31, .98, .55, 1.05);       // moncong
  bola(.22, perut, 0, -.075, .15, .93, .36, 1.3);       // rahang bawah
  bola(.11, gelap, 0, .17, .03, .65, .22, 1.3);         // corak dahi
  [-1, 1].forEach(s => {
    bola(.085, '#fde047', s * .155, .145, .2);
    bola(.062, '#0a0a0a', s * .19, .158, .235, .42, 1.05, .75);
    bola(.02, '#ffffff', s * .215, .195, .27);
    bola(.098, kulit, s * .15, .205, .165, 1, .38, 1);  // kelopak / alis
    bola(.025, '#0a0a0a', s * .075, .065, .485);        // lubang hidung
    const taring = new T.Mesh(new T.ConeGeometry(.026, .12, 8), M('#ffffff'));
    taring.rotation.x = Math.PI; taring.position.set(s * .1, -.105, .39); g.add(taring);
  });
  const lidah = new T.Group(), merah = M('#e11d48');
  box(lidah, .04, .018, .3, merah, 0, 0, .15);
  [-1, 1].forEach(s => { box(lidah, .032, .018, .15, merah, s * .045, 0, .35).rotation.y = s * .6; });
  lidah.position.set(0, -.035, .42); g.add(lidah);
  g.userData.lidah = lidah;
  return g;
}

// ---------- Kotak hadiah ----------
function kotakHadiah() {
  const g = new T.Group(), pita = M('#facc15', { roughness: .3, metalness: .3 });
  box(g, .34, .28, .34, '#ec4899', 0, 0, 0);
  box(g, .39, .09, .39, '#db2777', 0, .17, 0);
  box(g, .075, .33, .405, pita, 0, .025, 0); box(g, .405, .33, .075, pita, 0, .025, 0);
  [-1, 1].forEach(s => {
    const t = new T.Mesh(new T.TorusGeometry(.085, .032, 8, 20), pita);
    t.position.set(s * .085, .28, 0); t.rotation.z = s * -.55; g.add(t);
  });
  return g;
}

// ---------- Dadu ----------
function muka(n) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 256, 256);
  const a = 68, b = 128, c = 188;
  const titik = { 1: [[b, b]], 2: [[c, a], [a, c]], 3: [[c, a], [b, b], [a, c]], 4: [[a, a], [c, a], [a, c], [c, c]],
    5: [[a, a], [c, a], [b, b], [a, c], [c, c]], 6: [[a, a], [c, a], [a, b], [c, b], [a, c], [c, c]] }[n];
  titik.forEach(([px, py]) => {
    x.beginPath(); x.arc(px, py, n === 1 ? 38 : 25, 0, Math.PI * 2);
    x.fillStyle = n === 1 ? '#e11d48' : '#1e1b4b'; x.fill();
  });
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function buatDadu() {
  const geo = new T.BoxGeometry(1, 1, 1, 10, 10, 10), p = geo.attributes.position, nor = geo.attributes.normal;
  const R = .16, dalam = .5 - R, v = new T.Vector3(), k = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    k.copy(v).clampScalar(-dalam, dalam);
    v.sub(k).normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(R).add(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // urutan sisi BoxGeometry: +x, -x, +y, -y, +z, -z
  return new T.Mesh(geo, [2, 5, 3, 4, 1, 6].map(n => new T.MeshStandardMaterial({ map: muka(n), roughness: .28 })));
}
// Putaran yang membuat sisi bernomor n menghadap ke ATAS (sisi: +x=2, -x=5, +y=3, -y=4, +z=1, -z=6)
const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);
const sumbu = (v, a) => new T.Quaternion().setFromAxisAngle(v, a);
const ATAS = { 3: sumbu(X, 0), 4: sumbu(X, Math.PI), 1: sumbu(X, -Math.PI / 2), 6: sumbu(X, Math.PI / 2), 2: sumbu(Z, Math.PI / 2), 5: sumbu(Z, -Math.PI / 2) };

class Dadu3D {
  constructor() {
    this.sc = new T.Scene();
    this.cam = new T.PerspectiveCamera(34, 2, .1, 30);
    this.cam.position.set(0, 4.3, 5.6); this.cam.lookAt(0, .1, 0);
    this.sc.add(new T.HemisphereLight(0xffffff, 0xa78bfa, 2.2));
    const d = new T.DirectionalLight(0xffffff, 2.2); d.position.set(-3, 5, 6); this.sc.add(d);
    this.m = buatDadu();
    this.bayang = new T.Mesh(new T.CircleGeometry(.85, 40), new T.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: .3, depthWrite: false }));
    this.bayang.rotation.x = -Math.PI / 2; this.bayang.position.set(0, -.52, 0);
    this.sc.add(this.m, this.bayang);
    this.fase = null;
  }
  lempar() { this.fase = 'putar'; this.t0 = performance.now(); this.m.scale.setScalar(1); }
  mendarat(n) {
    this.akhir = sumbu(new T.Vector3(0, 1, 0), .5).multiply(ATAS[n]);
    this.fase = 'jatuh'; this.t0 = performance.now();
    return new Promise(ok => { this.ok = ok; setTimeout(() => this.selesai(), 2500); });
  }
  selesai() { this.fase = null; const ok = this.ok; this.ok = null; ok?.(); }
  gambar(r, rasio, kini) {
    if (!this.fase) return;
    const t = (kini - this.t0) / 1000, m = this.m;
    let y, s = 1;
    if (this.fase === 'putar') {
      y = .45 + Math.abs(Math.sin(t * 4.2)) * .75;
      m.rotation.set(t * 7.3, t * 9.1, t * 5.2);
      s = Math.min(1, t * 6);
    } else {
      const u = Math.min(1, t / 1.15), e = 1 - Math.pow(1 - u, 3);
      y = Math.abs(Math.cos(u * Math.PI * 2.5)) * 1.55 * Math.pow(1 - u, 1.6);
      const putar = sumbu(new T.Vector3(1, 1.3, .6).normalize(), (1 - e) * Math.PI * 5);
      m.quaternion.copy(putar.multiply(this.akhir));
      if (t > 2.0) s = Math.max(.01, 1 - (t - 2.0) / .22);
      if (t > 2.22) return this.selesai();
    }
    m.position.y = y; m.scale.setScalar(s);
    this.bayang.scale.setScalar(s * (1 - y * .25)); this.bayang.material.opacity = .32 - y * .1;
    this.cam.aspect = rasio; this.cam.updateProjectionMatrix();
    r.autoClear = false; r.clearDepth(); r.render(this.sc, this.cam); r.autoClear = true;
  }
}

function renderer(canvas, ringan) {
  const r = new T.WebGLRenderer({ canvas, antialias: !ringan, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, ringan ? 1 : 2));
  r.shadowMap.enabled = !ringan; r.shadowMap.type = T.PCFSoftShadowMap;
  return r;
}

// Pak Guru GLM: karakter penjaga yang jalan-jalan di papan. Hanya hiasan, bukan pemain.
function modelGuru() {
  const g = new T.Group();
  const kulit = '#e8b48c', batik = '#9a3412', motif = '#fbbf24', celana = '#1f2937', hitam = '#111827';
  const poros = (x, y) => { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); return p; };
  const kaki = [-1, 1].map(s => {
    const p = poros(s * .115, .42);
    box(p, .2, .4, .22, celana, 0, -.2, 0); box(p, .21, .09, .3, hitam, 0, -.375, .04);
    return p;
  });
  box(g, .48, .48, .27, batik, 0, .66, 0);
  [-.135, .135].forEach(z => [[-.14, .8], [.14, .8], [0, .66], [-.14, .52], [.14, .52]].forEach(([x, y]) => {
    box(g, .075, .075, .02, motif, x, y, z).rotation.z = Math.PI / 4;
  }));
  const tangan = [-1, 1].map(s => {
    const p = poros(s * .35, .86);
    box(p, .21, .2, .25, batik, 0, -.07, 0); box(p, .19, .38, .22, kulit, 0, -.28, 0);
    if (s < 0) { box(p, .09, .3, .26, '#2563eb', -.13, -.42, .08); box(p, .07, .26, .275, '#f8fafc', -.13, -.42, .08); }
    return p;
  });
  box(g, .4, .38, .36, kulit, 0, 1.09, 0);
  box(g, .43, .14, .39, '#171717', 0, 1.25, -.015); box(g, .43, .26, .08, '#171717', 0, 1.13, -.2);
  box(g, .45, .19, .41, hitam, 0, 1.39, 0); // peci
  [-1, 1].forEach(s => {
    box(g, .155, .125, .012, hitam, s * .098, 1.135, .186);
    box(g, .12, .09, .012, '#e0f2fe', s * .098, 1.135, .193);
    box(g, .045, .06, .012, hitam, s * .098, 1.135, .2);
    box(g, .1, .03, .02, hitam, s * .098, 1.23, .19);
  });
  box(g, .06, .022, .012, hitam, 0, 1.155, .19);
  box(g, .2, .05, .025, hitam, 0, 1.005, .19); // kumis
  box(g, .14, .03, .02, '#7f1d1d', 0, .945, .19);
  g.userData = { kaki, tangan };
  return g;
}

class GuruGLM {
  constructor(sc, label) {
    this.badan = new T.Group();
    this.av = modelGuru(); this.av.scale.setScalar(.64);
    this.badan.add(this.av); sc.add(this.badan);
    this.tag = document.createElement('span');
    this.tag.className = 'tag guru'; this.tag.textContent = 'GLM';
    label.appendChild(this.tag);
    this.n = 5 + Math.floor(Math.random() * 30);
    this.badan.position.copy(this.titik(this.n));
    this.diam = 1; this.rute = []; this.t = 0; this.lambai = false;
  }
  titik(n) { const p = posKotak(n); p.x += .2; p.z -= .2; return p; }
  perbarui(dt, waktu) {
    const { kaki, tangan } = this.av.userData, b = this.badan;
    let ayun = 0;
    if (!this.rute.length) {
      this.diam -= dt;
      const tengok = Math.sin(waktu * .9) * .5;
      b.rotation.y += (tengok - b.rotation.y) * Math.min(1, dt * 4);
      if (this.diam <= 0) {
        let tuju = this.n + (Math.random() < .5 ? -1 : 1) * (2 + Math.floor(Math.random() * 8));
        if (tuju < 2 || tuju > 99) tuju = 2 * this.n - tuju;
        for (let k = this.n; k !== tuju;) { k += Math.sign(tuju - this.n); this.rute.push(k); }
        this.t = 0; this.dari = b.position.clone();
      }
    } else {
      this.t += dt / .72;
      const t = Math.min(1, this.t), ke = this.titik(this.rute[0]);
      b.position.lerpVectors(this.dari, ke, t);
      if (Math.abs(ke.y - this.dari.y) > .01) b.position.y += Math.sin(t * Math.PI) * .3;
      const hadap = Math.atan2(ke.x - this.dari.x, ke.z - this.dari.z);
      const beda = Math.atan2(Math.sin(hadap - b.rotation.y), Math.cos(hadap - b.rotation.y));
      b.rotation.y += beda * Math.min(1, dt * 10);
      ayun = Math.sin(waktu * 9) * .65;
      if (t === 1) {
        this.n = this.rute.shift(); this.t = 0; this.dari = b.position.clone();
        if (!this.rute.length) { this.diam = 1.5 + Math.random() * 3; this.lambai = Math.random() < .5; }
      }
    }
    kaki[0].rotation.x = ayun; kaki[1].rotation.x = -ayun;
    tangan[0].rotation.x = -ayun * .5;
    const angkat = !this.rute.length && this.lambai;
    tangan[1].rotation.x = angkat ? 0 : ayun;
    tangan[1].rotation.z = angkat ? 2.6 + Math.sin(waktu * 7) * .3 : 0;
  }
  label(cam, w, h) {
    const v = this.badan.position.clone(); v.y += 1.08; v.project(cam);
    this.tag.style.display = v.z < 1 ? '' : 'none';
    this.tag.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
  }
}

export class Papan3D {
  constructor(canvas, label, { ringan }) {
    this.canvas = canvas; this.label = label; this.ringan = ringan;
    this.r = renderer(canvas, ringan);
    this.sc = new T.Scene();
    this.cam = new T.PerspectiveCamera(34, 2, .1, 120);
    this.sc.add(new T.HemisphereLight(0xffffff, 0x8b7bd8, 1.7));
    const d = new T.DirectionalLight(0xffffff, 2.1);
    d.position.set(-7, 16, 10); d.castShadow = true;
    Object.assign(d.shadow.camera, { left: -10, right: 10, top: 12, bottom: -10 });
    d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -.0006; this.sc.add(d);
    this.pemain = new Map(); this.anim = new Set(); this.percik = [];
    this.tetap = null; this.dekor = null; this.ikut = false; this.idSaya = null;
    this.titik = new T.Vector3(0, 1.35, 0); this.putar = 0;
    this.jam = new T.Clock(); this.hidup = false;
    let x0 = null;
    canvas.addEventListener('pointerdown', e => { x0 = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (x0 === null) return;
      this.putar = Math.max(-.9, Math.min(.9, this.putar - (e.clientX - x0) * .004)); x0 = e.clientX;
    });
    ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { x0 = null; }));
  }

  daduLempar() { (this.dadu ||= new Dadu3D()).lempar(); }
  daduMendarat(n) { return this.dadu.mendarat(n); }
  daduBatal() { this.dadu?.selesai(); }

  bangun(tangga, ular, tema, hadiah) {
    if (this.tetap) buang(this.tetap);
    if (this.dekor) buang(this.dekor);
    const g = this.tetap = new T.Group();
    this.tangga = tangga; this.ular = ular; this.kurva = {};
    const pal = { pelangi: [0x8b5cf6, 0xa855f7, 0x3b82f6, 0x7c3aed, 0xec4899], hutan: [0x16a34a, 0x65a30d, 0x0d9488, 0x15803d, 0xca8a04], angkasa: [0x4338ca, 0x6d28d9, 0x0369a1, 0x312e81, 0xa21caf] }[tema] || [];
    for (let n = 1; n <= 100; n++) {
      const p = posKotak(n), cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const x = cv.getContext('2d'), col = n === 100 ? 0xf59e0b : pal[(n * 3 + Math.floor((n - 1) / 10)) % 5];
      x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, 128, 128);
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 8; x.strokeRect(6, 6, 116, 116);
      x.fillStyle = '#fff'; x.font = 'bold 58px sans-serif'; x.textAlign = 'center'; x.fillText(n, 64, 84);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
      const s = M(col);
      box(g, .95, p.y, .95, [s, s, M(0xffffff, { map: tx }), s, s, s], p.x, p.y / 2, p.z);
    }
    box(g, 11, .35, 11, { pelangi: 0xf5d0fe, hutan: 0xbbf7d0, angkasa: 0x1e1b4b }[tema], 0, -.17, 0);
    this.kepala = []; this.kado = [];
    Object.entries(ular).forEach(([a, b], i) => {
      const A = posKotak(+a), B = posKotak(+b), pts = [], arah = i % 2 ? -1 : 1;
      const samping = new T.Vector3(B.z - A.z, 0, A.x - B.x).normalize();
      const liuk = Math.max(2, Math.round(Math.hypot(B.x - A.x, B.z - A.z) / 1.7));
      for (let k = 0; k <= 28; k++) {
        const t = k / 28, v = A.clone().lerp(B, t);
        v.addScaledVector(samping, Math.sin(t * Math.PI * liuk) * .34 * arah * Math.min(1, t * 5));
        v.y += .2 + Math.sin(t * Math.PI) * .38 + Math.pow(Math.max(0, 1 - t / .16), 2) * .42;
        pts.push(v);
      }
      const kv = new T.CatmullRomCurve3(pts);
      this.kurva[a] = kv;
      const [warna, gelap, perut] = CORAK[i % CORAK.length];
      const m = new T.Mesh(badanUlar(kv, this.ringan), new T.MeshStandardMaterial({ map: teksturSisik(warna, gelap, perut), roughness: .38, side: T.DoubleSide }));
      m.castShadow = m.receiveShadow = true; g.add(m);
      const k = kepalaUlar(warna, gelap, perut);
      k.position.copy(pts[0]); k.position.y += .06;
      const hadap = pts[0].clone().sub(pts[4]).setY(0).normalize().multiplyScalar(.75).add(new T.Vector3(0, 0, .85));
      k.userData.arah = Math.atan2(hadap.x, hadap.z); k.userData.fase = i * 1.7;
      k.rotation.order = 'YXZ'; k.rotation.set(-.12, k.userData.arah, 0);
      g.add(k); this.kepala.push(k);
    });
    if (hadiah?.aktif) hadiah.kotak.forEach((n, i) => {
      const k = kotakHadiah(), p = posKotak(n);
      k.position.set(p.x, p.y + .5, p.z); k.userData = { n, y: p.y + .5, fase: i * .9 };
      g.add(k); this.kado.push(k);
    });
    Object.entries(tangga).forEach(([a, b]) => {
      const A = posKotak(+a), B = posKotak(+b); A.y += .1; B.y += .35;
      const dir = B.clone().sub(A), L = dir.length(), t = new T.Group(), rel = M(0x22d3ee), anak = M(0xa5f3fc);
      box(t, .065, L, .065, rel, -.21, L / 2, 0); box(t, .065, L, .065, rel, .21, L / 2, 0);
      for (let y = .2; y < L; y += .33) box(t, .42, .05, .05, anak, 0, y, 0);
      t.position.copy(A); t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()); g.add(t);
    });
    const p = posKotak(100), emas = M(0xfacc15, { roughness: .25, metalness: .35 });
    const cup = new T.Mesh(new T.CylinderGeometry(.3, .15, .46, 24), emas);
    cup.position.set(p.x - .2, p.y + .66, p.z - .25); cup.castShadow = true; g.add(cup);
    box(g, .13, .28, .13, emas, p.x - .2, p.y + .3, p.z - .25); box(g, .44, .16, .44, emas, p.x - .2, p.y + .08, p.z - .25);
    this.sc.add(g);
    this.buatDekor(tema);
    this.guru ||= new GuruGLM(this.sc, this.label);
  }

  buatDekor(tema) {
    const g = this.dekor = new T.Group();
    if (tema === 'pelangi') {
      [0xf87171, 0xfb923c, 0xfacc15, 0x4ade80, 0xa78bfa].forEach((c, i) => {
        const m = new T.Mesh(new T.TorusGeometry(8.6 - i * .42, .21, 8, 64, Math.PI), new T.MeshBasicMaterial({ color: c }));
        m.position.set(0, .5, -6.5); g.add(m);
      });
      [[-9, 4, -3], [9, 5, -4], [-8, 7, -6]].forEach(([x, y, z]) => {
        [[0, 0, 1], [1, -.2, .75], [-1, -.25, .7]].forEach(([dx, dy, s]) => {
          const m = new T.Mesh(new T.SphereGeometry(s, 16, 12), M(0xffffff)); m.position.set(x + dx, y + dy, z); g.add(m);
        });
      });
    } else if (tema === 'hutan') {
      for (let i = 0; i < 16; i++) {
        const sisi = i % 2 ? 1 : -1, x = sisi * (6.3 + (i * 7 % 5) * .7), z = 5 - (i >> 1) * 1.6, s = .8 + (i * 3 % 4) * .18;
        box(g, .25 * s, .8 * s, .25 * s, 0x78350f, x, .4 * s, z);
        [0, 1, 2].forEach(k => {
          const m = new T.Mesh(new T.ConeGeometry((1 - k * .24) * s, 1.2 * s, 8), M(k % 2 ? 0x16a34a : 0x15803d));
          m.position.set(x, (1.25 + k * .6) * s, z); m.castShadow = true; g.add(m);
        });
      }
    } else {
      const v = [];
      for (let i = 0; i < 500; i++) v.push((Math.random() - .5) * 70, Math.random() * 30, -8 - Math.random() * 30);
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
      g.add(new T.Points(geo, new T.PointsMaterial({ color: 0xffffff, size: .12 })));
      [[-9.5, 6, -5, 1.5, 0xf472b6], [9.5, 7.5, -6, 2, 0xfbbf24], [8, 2.5, 2, .8, 0x38bdf8]].forEach(([x, y, z, s, c]) => {
        const m = new T.Mesh(new T.SphereGeometry(s, 24, 18), M(c)); m.position.set(x, y, z); g.add(m);
      });
    }
    this.sc.add(g);
  }

  // Posisi berdiri: beberapa pemain di kotak yang sama digeser supaya tidak menumpuk
  tempat(id, n) {
    const p = posKotak(n);
    const teman = [...this.pemain].filter(([, q]) => q.posisi === n).map(([k]) => k).sort();
    const i = teman.indexOf(id);
    if (teman.length > 1 && i >= 0) {
      const a = i / teman.length * Math.PI * 2, rad = .27;
      p.x += Math.cos(a) * rad; p.z += Math.sin(a) * rad;
    }
    return p;
  }

  taruh(id, data, barang, saya) {
    let q = this.pemain.get(id);
    const kunci = JSON.stringify(data.tampilan);
    if (!q) {
      q = { posisi: data.posisi, sibuk: false, kunci: '', badan: new T.Group(), tag: document.createElement('span') };
      q.tag.className = 'tag' + (saya ? ' saya' : '');
      this.label.appendChild(q.tag);
      this.sc.add(q.badan);
      this.pemain.set(id, q);
      if (saya) this.idSaya = id;
      q.badan.position.copy(this.tempat(id, q.posisi));
    } else if (!q.sibuk && q.posisi !== data.posisi) {
      const dari = q.posisi; q.posisi = data.posisi;
      this.jalan(id, dari, data.posisi, data.posisi);
    }
    q.nama = data.nama;
    q.tag.textContent = (saya ? 'Kamu' : data.nama) + ' · ' + q.posisi;
    if (q.kunci !== kunci) {
      if (q.av) buang(q.av);
      q.av = buatAvatar(data.tampilan, barang);
      q.av.scale.setScalar(.58);
      q.badan.add(q.av); q.kunci = kunci;
    }
  }

  cabut(id) {
    const q = this.pemain.get(id);
    if (!q) return;
    q.gelembung?.remove();
    buang(q.badan); q.tag.remove(); this.pemain.delete(id);
  }

  // Gelembung emoji di atas karakter selama ±2,5 detik
  reaksi(id, emoji) {
    const q = this.pemain.get(id);
    if (!q) return;
    q.gelembung?.remove();
    const g = q.gelembung = document.createElement('span');
    g.className = 'gelembung';
    const e = document.createElement('i'); e.textContent = emoji; g.appendChild(e);   // animasi di <i>, posisi di <span>
    this.label.appendChild(g);
    setTimeout(() => { if (q.gelembung === g) q.gelembung = null; g.remove(); }, 2600);
  }

  kosongkan() { [...this.pemain.keys()].forEach(id => this.cabut(id)); this.idSaya = null; }

  tween(ms, f) {
    return new Promise(ok => {
      const a = { t0: performance.now(), ms, f, ok };
      this.anim.add(a);
      // jaga-jaga bila tab di latar belakang (frame berhenti)
      setTimeout(() => { if (this.anim.delete(a)) { f(1); ok(); } }, ms + 400);
    });
  }

  async lompat(q, tujuan, ms = 230) {
    const a = q.badan.position.clone(), d = tujuan.clone().sub(a);
    if (d.x * d.x + d.z * d.z > .01) q.badan.rotation.y = Math.atan2(d.x, d.z);
    await this.tween(ms, t => {
      q.badan.position.lerpVectors(a, tujuan, t);
      q.badan.position.y += Math.sin(t * Math.PI) * .45;
    });
    if (q.av?.userData.jejak && !this.ringan) this.percikan(q.badan.position, q.av.userData.jejak);
  }

  async jalan(id, dari, darat, akhir) {
    const q = this.pemain.get(id);
    if (!q) return;
    q.sibuk = true;
    const beda = darat - dari;
    if (Math.abs(beda) <= 7) {
      for (let n = dari; n !== darat;) { n += Math.sign(beda); if (id === this.idSaya) this.onGerak?.('langkah'); await this.lompat(q, posKotak(n)); }
    } else await this.lompat(q, posKotak(darat), 700);
    if (akhir !== darat) {
      if (id === this.idSaya) this.onGerak?.(akhir > darat ? 'tangga' : 'ular');
      if (this.kurva[darat] && this.ular[darat] === akhir) {
        const kv = this.kurva[darat];
        await this.tween(1500, t => { q.badan.position.copy(kv.getPointAt(t * t * (3 - 2 * t))); q.badan.position.y += .17; });
      } else {
        const a = posKotak(darat), b = posKotak(akhir);
        await this.tween(1500, t => { q.badan.position.lerpVectors(a, b, t); q.badan.position.y += .25 + Math.abs(Math.sin(t * 18)) * .1; });
      }
    }
    q.posisi = akhir;
    q.tag.textContent = (id === this.idSaya ? 'Kamu' : q.nama) + ' · ' + akhir;
    q.badan.position.copy(this.tempat(id, akhir));
    q.badan.rotation.y = 0;
    q.sibuk = false;
  }

  percikan(p, warna) {
    for (let i = 0; i < 6; i++) {
      const m = box(this.sc, .08, .08, .08, new T.MeshBasicMaterial({ color: warna, transparent: true }), p.x, p.y + .1, p.z);
      m.castShadow = false;
      this.percik.push({ m, umur: 0, v: new T.Vector3((Math.random() - .5) * 1.6, .8 + Math.random(), (Math.random() - .5) * 1.6) });
    }
  }

  frame = () => {
    if (!this.hidup) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(this.jam.getDelta(), .05), kini = performance.now();
    for (const a of this.anim) {
      const t = Math.min(1, (kini - a.t0) / a.ms);
      a.f(t);
      if (t === 1) { this.anim.delete(a); a.ok(); }
    }
    this.percik = this.percik.filter(s => {
      s.umur += dt; s.m.position.addScaledVector(s.v, dt); s.v.y -= 3 * dt;
      s.m.material.opacity = 1 - s.umur;
      if (s.umur < 1) return true;
      buang(s.m); return false;
    });
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) {
      this.w = w; this.h = h; this.r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.fov = w / h < 1.9 ? 2 * Math.atan(Math.tan(17 * Math.PI / 180) * 1.9 / (w / h)) * 180 / Math.PI : 34;
      this.cam.updateProjectionMatrix();
    }
    const saya = this.pemain.get(this.idSaya);
    const fokus = this.ikut && saya ? saya.badan.position : new T.Vector3(0, 1.35, 0);
    this.titik.lerp(fokus, .06);
    const jarak = this.ikut ? 8 : 17, naik = this.ikut ? 5.2 : 10.3, datar = Math.sqrt(jarak * jarak - naik * naik);
    const tuju = new T.Vector3(Math.sin(this.putar) * datar, naik, Math.cos(this.putar) * datar).add(this.titik);
    this.cam.position.lerp(tuju, .08);
    this.cam.lookAt(this.titik);

    // hanya tampilkan 30 pemain terdekat
    let urut = [...this.pemain];
    if (urut.length > 30 && saya) urut.sort((a, b) => a[1].badan.position.distanceToSquared(saya.badan.position) - b[1].badan.position.distanceToSquared(saya.badan.position));
    urut.forEach(([, q], i) => {
      const tampil = i < 30;
      q.badan.visible = tampil;
      q.av?.userData.sayap?.forEach(s => { s.rotation.y = s.userData.s * (.35 + Math.sin(kini * .005) * .3); });
      const v = q.badan.position.clone(); v.y += .98; v.project(this.cam);
      q.tag.style.display = tampil && v.z < 1 ? '' : 'none';
      q.tag.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
      if (q.gelembung) {
        q.gelembung.style.display = q.tag.style.display;
        q.gelembung.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h - 20}px)`;
      }
    });
    const dt2 = kini * .001;
    if (this.guru) { this.guru.perbarui(dt, dt2); this.guru.label(this.cam, w, h); }
    this.kepala?.forEach(k => {
      const f = dt2 + k.userData.fase;
      k.rotation.y = k.userData.arah + Math.sin(f * 1.3) * .22;
      const l = Math.pow(Math.max(0, Math.sin(f * 2.2)), 3);
      k.userData.lidah.scale.z = .15 + l;
      k.userData.lidah.visible = l > .02;
    });
    this.kado?.forEach(k => {
      k.rotation.y = dt2 * 1.2 + k.userData.fase;
      k.position.y = k.userData.y + Math.sin(dt2 * 2.4 + k.userData.fase) * .08;
      k.visible = !urut.some(([, q]) => q.posisi === k.userData.n);
    });
    this.r.render(this.sc, this.cam);
    this.dadu?.gambar(this.r, w / h, kini);
  };

  mulai() { if (!this.hidup) { this.hidup = true; this.w = 0; this.frame(); } }
  henti() { this.hidup = false; }
}

export class PratinjauAvatar {
  constructor(canvas, ringan) {
    this.canvas = canvas;
    this.r = renderer(canvas, ringan);
    this.sc = new T.Scene();
    this.cam = new T.PerspectiveCamera(32, 1, .1, 50);
    this.cam.position.set(0, 1.55, 5.1); this.cam.lookAt(0, .78, 0);
    this.sc.add(new T.HemisphereLight(0xffffff, 0x8b7bd8, 1.8));
    const d = new T.DirectionalLight(0xffffff, 2); d.position.set(-3, 6, 5); d.castShadow = true; this.sc.add(d);
    const p = new T.Mesh(new T.CylinderGeometry(1, 1.1, .18, 48), M(0x8b5cf6));
    p.position.y = -.09; p.receiveShadow = true; this.sc.add(p);
    this.hidup = false;
  }
  pasang(tampilan, barang) {
    if (this.av) buang(this.av);
    this.av = buatAvatar(tampilan, barang);
    if (tampilan.hewan && !tampilan.hewan.endsWith('-0')) this.av.position.x = -.3;
    this.sc.add(this.av);
  }
  frame = () => {
    if (!this.hidup) return;
    requestAnimationFrame(this.frame);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) {
      this.w = w; this.h = h; this.r.setSize(w, h, false);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    }
    const t = performance.now();
    if (this.av) {
      this.av.rotation.y = Math.sin(t * .0007) * .75;
      this.av.userData.sayap?.forEach(s => { s.rotation.y = s.userData.s * (.35 + Math.sin(t * .005) * .3); });
    }
    this.r.render(this.sc, this.cam);
  };
  mulai() { if (!this.hidup) { this.hidup = true; this.w = 0; this.frame(); } }
  henti() { this.hidup = false; }
}
