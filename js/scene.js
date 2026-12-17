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
  box(g, .2, .42, .22, celana, -.115, .21, 0); box(g, .2, .42, .22, celana, .115, .21, 0);
  box(g, .46, .46, .26, baju, 0, .65, 0);
  box(g, .19, .46, .22, kulit, -.335, .65, 0); box(g, .19, .46, .22, kulit, .335, .65, 0);
  box(g, .21, .16, .24, baju, -.335, .81, 0); box(g, .21, .16, .24, baju, .335, .81, 0);
  box(g, .4, .38, .36, kulit, 0, 1.07, 0);
  const rambut = ambil('rambut').warna || '#171717', topi = ambil('topi');
  box(g, .43, .1, .39, rambut, 0, 1.28, 0); box(g, .43, .28, .08, rambut, 0, 1.14, -.2);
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

function renderer(canvas, ringan) {
  const r = new T.WebGLRenderer({ canvas, antialias: !ringan, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, ringan ? 1 : 2));
  r.shadowMap.enabled = !ringan; r.shadowMap.type = T.PCFSoftShadowMap;
  return r;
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

  bangun(tangga, ular, tema) {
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
    const warnaUlar = [0xec4899, 0xf59e0b, 0xef4444, 0x38bdf8, 0xa3e635, 0xf472b6, 0xfb923c, 0xc084fc];
    Object.entries(ular).forEach(([a, b], i) => {
      const A = posKotak(+a), B = posKotak(+b), pts = [], arah = i % 2 ? -1 : 1;
      for (let k = 0; k <= 12; k++) {
        const t = k / 12, v = A.clone().lerp(B, t);
        v.x += Math.sin(t * Math.PI * 2) * .5 * arah; v.y += .22 + Math.sin(t * Math.PI) * .35; pts.push(v);
      }
      const kv = new T.CatmullRomCurve3(pts);
      this.kurva[a] = kv;
      const mat = M(warnaUlar[i % warnaUlar.length], { roughness: .25 });
      const m = new T.Mesh(new T.TubeGeometry(kv, this.ringan ? 36 : 80, .15, this.ringan ? 8 : 14), mat);
      m.castShadow = m.receiveShadow = true; g.add(m);
      [pts[0], pts[12]].forEach(q => { const e = new T.Mesh(new T.SphereGeometry(.15, 12, 12), mat); e.position.copy(q); g.add(e); });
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
    buang(q.badan); q.tag.remove(); this.pemain.delete(id);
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
    if (Math.abs(beda) <= 6) {
      for (let n = dari; n !== darat;) { n += Math.sign(beda); if (id === this.idSaya) this.onGerak?.('langkah'); await this.lompat(q, posKotak(n)); }
    } else await this.lompat(q, posKotak(darat), 700);
    if (akhir !== darat) {
      if (id === this.idSaya) this.onGerak?.(akhir > darat ? 'tangga' : 'ular');
      if (this.kurva[darat] && this.ular[darat] === akhir) {
        const kv = this.kurva[darat];
        await this.tween(1500, t => { q.badan.position.copy(kv.getPoint(t * t * (3 - 2 * t))); q.badan.position.y += .12; });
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
    });
    this.r.render(this.sc, this.cam);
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
