// La casa en maqueta de desaigsaloun. Todo se modela por código: no hay fotos ni modelos que descargar.
// Medidas en metros. Cada cuarto es un grupo con su origen al centro del piso.
import * as T from './three.js?v=1';

const W = 5.2, H = 2.8, D = 4.4, MURO = 0.14, LOSA = 0.2;
const { PI, sin, cos, min, max, abs, floor, random: _r } = Math;
const lim = (v, a = 0, b = 1) => min(b, max(a, v));
const suave = (v) => { const t = lim(v); return t * t * (3 - 2 * t); };
const mez = (a, b, t) => a + (b - a) * t;

/* Azar repetible: la casa sale igual en cada visita */
let semilla = 7;
const azar = (a = 1, b) => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};

/* ---------- Materiales dibujados ---------- */
const reloj = { value: 0 };

function lienzo(ancho, alto, dibuja, { metros = 1, metrosY = metros, color = true } = {}) {
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  dibuja(c.getContext('2d'), ancho, alto);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(1 / metros, 1 / metrosY);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function madera(tonos, veta, tablas = 8, metros = 1.6) {
  return lienzo(512, 512, (x, w, h) => {
    const a = w / tablas;
    for (let i = 0; i < tablas; i++) {
      const corte = azar(h);
      for (const [y0, y1] of [[0, corte], [corte, h]]) {
        x.fillStyle = tonos[floor(azar(tonos.length))];
        x.fillRect(i * a, y0, a, y1 - y0);
        x.save(); x.beginPath(); x.rect(i * a, y0, a, y1 - y0); x.clip();
        x.strokeStyle = veta;
        for (let k = 0; k < 16; k++) {
          x.globalAlpha = azar(0.05, 0.28); x.lineWidth = azar(0.5, 2);
          const px = i * a + azar(a), o = azar(5);
          x.beginPath(); x.moveTo(px, y0);
          for (let y = y0; y <= y1 + 24; y += 24) x.lineTo(px + sin(y * 0.018 + o) * 4, y);
          x.stroke();
        }
        x.restore();
        x.globalAlpha = 0.5; x.fillStyle = veta; x.fillRect(i * a, y0, a, 1.5);
      }
      x.fillRect(i * a, 0, 1.5, h); x.globalAlpha = 1;
    }
  }, { metros });
}

function marmol(base, nubes, venas, metros = 1.5) {
  return lienzo(512, 512, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const px = azar(w), py = azar(h), r = azar(30, 130), g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, nubes[floor(azar(nubes.length))]); g.addColorStop(1, 'transparent');
      x.globalAlpha = 0.35; x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 26; i++) {
      let px = azar(-50, w), py = azar(-50, h), ang = azar(0.3, 1.2);
      const gorda = azar() > 0.75;
      x.strokeStyle = venas[floor(azar(venas.length))];
      for (let k = 0; k < 70; k++) {
        ang += azar(-0.35, 0.35) + (0.75 - ang) * 0.08;
        const nx = px + cos(ang) * 9, ny = py + sin(ang) * 9;
        x.globalAlpha = azar(0.15, 0.75); x.lineWidth = gorda ? azar(1.5, 5) : azar(0.4, 1.6);
        x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
        px = nx; py = ny;
      }
    }
    x.globalAlpha = 1;
  }, { metros });
}

/* Mosaico de pasta: cuartos de círculo que forman flores */
const mosaico = (a, b, c) => lienzo(256, 256, (x, w) => {
  const m = w / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    x.save(); x.translate(i * m, j * m); x.beginPath(); x.rect(0, 0, m, m); x.clip();
    x.fillStyle = a; x.fillRect(0, 0, m, m);
    x.fillStyle = b;
    for (const [p, q] of [[0, 0], [m, m]]) { x.beginPath(); x.arc(p, q, m * 0.62, 0, 7); x.fill(); }
    x.fillStyle = a;
    for (const [p, q] of [[0, 0], [m, m]]) { x.beginPath(); x.arc(p, q, m * 0.42, 0, 7); x.fill(); }
    x.fillStyle = c;
    for (const [p, q] of [[0, 0], [m, m]]) { x.beginPath(); x.arc(p, q, m * 0.2, 0, 7); x.fill(); }
    x.beginPath(); x.arc(m / 2, m / 2, m * 0.09, 0, 7); x.fill();
    x.restore();
    x.strokeStyle = 'rgba(40,25,15,.28)'; x.lineWidth = 1.5; x.strokeRect(i * m, j * m, m, m);
  }
}, { metros: 0.8 });

const azulejo = (tonos, junta) => lienzo(256, 256, (x, w) => {
  x.fillStyle = junta; x.fillRect(0, 0, w, w);
  const n = 6, m = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    x.fillStyle = tonos[floor(azar(tonos.length))];
    x.fillRect(i * m + 1.5, j * m + 1.5, m - 3, m - 3);
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(i * m + 4, j * m + 3, m - 9, 3);
  }
}, { metros: 0.72 });

const trama = () => lienzo(128, 128, (x, w) => {
  const im = x.createImageData(w, w);
  for (let i = 0; i < w * w; i++) {
    const px = i % w, py = (i / w) | 0;
    const v = 128 + 50 * sin(px * PI / 2) * cos(py * PI / 2) + azar(-45, 45);
    im.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(im, 0, 0);
}, { metros: 0.35, color: false });

const tapete = (fondo, figuras) => lienzo(512, 360, (x, w, h) => {
  x.fillStyle = fondo; x.fillRect(0, 0, w, h);
  figuras(x, w, h);
  for (let i = 0; i < 4200; i++) {
    x.globalAlpha = azar(0.04, 0.16); x.fillStyle = azar() > 0.5 ? '#fff' : '#000';
    x.fillRect(azar(w), azar(h), azar(2, 7), 1);
  }
}, { metros: 1 });

/* ---------- Materiales ---------- */
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.88, vertexColors: true, ...o });
let M;
function* materiales() {
  const tela = trama();
  const paño = (c, o) => std(c, { bumpMap: tela, bumpScale: 0.7, roughness: 0.95, ...o });
  const vetaN = madera(['#7a4a2c', '#87543a', '#6e4126', '#8f5c3b'], '#3a1d0d', 5, 1.1); yield;
  const vetaE = madera(['#c99a66', '#d3a572', '#bf8f5b', '#dab07f'], '#7c4f27', 6, 1.2); yield;
  const verdeT = marmol('#1f4a3b', ['#2f6b54', '#123329', '#3f7d63'], ['#cfe3d6', '#8fbfa6', '#0c231c']); yield;
  const rojoT = marmol('#8e2b2a', ['#a94038', '#6d1c20', '#b9574a'], ['#f3ded3', '#e2a896', '#4a1014']); yield;
  return {
    paño,
    nogal: std('#ffffff', { map: vetaN, roughness: 0.55 }),
    encino: std('#ffffff', { map: vetaE, roughness: 0.6 }),
    laton: std('#d9a441', { metalness: 0.95, roughness: 0.26 }),
    negro: std('#1d1e20', { roughness: 0.5, metalness: 0.3 }),
    yeso: std('#efe9dc', { roughness: 0.9 }),
    barro: std('#b65b37', { roughness: 0.85 }),
    vidrio: std('#8fb3a6', { roughness: 0.12, transparent: true, opacity: 0.45 }),
    verdeM: std('#ffffff', { map: verdeT, roughness: 0.16 }),
    rojoM: std('#ffffff', { map: rojoT, roughness: 0.16 }),
    hoja: std('#3f7a45', { side: T.DoubleSide, roughness: 0.6 }),
    hoja2: std('#79984a', { side: T.DoubleSide, roughness: 0.65 }),
    tallo: std('#5a6b35'),
    papel: std('#fff3da', { emissive: '#ffca7a', emissiveIntensity: 0, roughness: 1 }),
    foco: std('#fff6e0', { emissive: '#ffd28a', emissiveIntensity: 0, roughness: 1 }),
    libros: ['#1d3157', '#dfa722', '#8c2b2f', '#e9e2d2', '#2f5d4b', '#c9663d'].map((c) => std(c)),
  };
}

/* Telas y hojas que se mecen: el movimiento vive en la tarjeta gráfica */
function mecer(m, expr) {
  m = m.clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = reloj;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${expr}`);
  };
  m.customProgramCacheKey = () => expr;
  return m;
}

/* ---------- Taller de muebles ---------- */
const N = new T.Vector3(), P = new T.Vector3(), MT = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), UNO = new T.Vector3(1, 1, 1);

// Las texturas se proyectan en metros, así la veta mide lo mismo en todos los muebles
function enMetros(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    N.fromBufferAttribute(n, i); P.fromBufferAttribute(p, i);
    const ax = abs(N.x), ay = abs(N.y), az = abs(N.z);
    if (ay >= ax && ay >= az) { uv[i * 2] = P.x; uv[i * 2 + 1] = P.z; }
    else if (ax >= az) { uv[i * 2] = P.z; uv[i * 2 + 1] = P.y; }
    else { uv[i * 2] = P.x; uv[i * 2 + 1] = P.y; }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

class Mueble {
  constructor(nombre, pos = [0, 0, 0], giro = 0, modo = 'cae') {
    this.nombre = nombre; this.modo = modo; this.partes = new Map(); this.llega = 0; this.salto = 0;
    this.g = new T.Group(); this.g.position.set(...pos); this.g.rotation.y = giro; this.g.userData.mueble = this;
    this.base = this.g.position.clone(); this.giro = giro;
  }
  pon(mat, geo, p = [0, 0, 0], r = [0, 0, 0], { uv = true } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(MT.compose(P.set(...p), Q.setFromEuler(E.set(...r)), UNO));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    if (uv) enMetros(g);
    if (!this.partes.has(mat)) this.partes.set(mat, []);
    this.partes.get(mat).push(g);
    return this;
  }
  // Une todo por material y oscurece un poco lo que está cerca del piso
  fin({ piso = this.base.y < 0.1 && this.modo === 'cae', roce = true } = {}) {
    for (const [mat, lista] of this.partes) {
      const g = T.mergeGeometries(lista);
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const v = piso ? mez(0.62, 1, suave(p.getY(i) / 0.5)) : 1; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      const m = new T.Mesh(g, mat); m.castShadow = !mat.transparent; m.receiveShadow = true;
      this.g.add(m);
    }
    this.partes.clear();
    this.roce = roce;
    return this;
  }
  colores(mat, lista) { this.tinte = { mat, lista, i: 0, meta: new T.Color(lista[0]) }; mat.color.set(lista[0]); return this; }
}

const caja = (w, h, d, r = 0.03, s = 2) => new T.RoundedBoxGeometry(w, h, d, s, min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0);
const cil = (a, b, h, s = 28) => new T.CylinderGeometry(a, b, h, s).translate(0, h / 2, 0);
const bola = (r, x = 1, y = 1, z = 1, s = 20) => new T.SphereGeometry(r, s, floor(s * 0.7)).scale(x, y, z);
const v3 = (a) => new T.Vector3(...a);
const tubo = (pts, r, seg = 24, lados = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v3)), seg, r, lados);
const torno = (perfil, s = 28) => new T.LatheGeometry(perfil.map(([x, y]) => new T.Vector2(x, y)), s);
const aro = (r, g, s = 36) => new T.TorusGeometry(r, g, 8, s);

/* Hoja con nervadura y caída */
function hojaGeo(largo, ancho, caida) {
  const g = new T.PlaneGeometry(1, 1, 4, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const a = ancho * Math.pow(sin(PI * Math.pow(v, 0.75)), 0.8);
    p.setXYZ(i, u * a / 2, abs(u) * a * 0.18 - v * v * caida, v * largo);
  }
  g.computeVertexNormals();
  return g;
}
function planta(m, n, alto, largo, ancho, mat, y0 = 0.4) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + azar(-0.3, 0.3), h = y0 + alto * mez(0.35, 1, i / n), r = mez(0.34, 0.08, i / n) * alto;
    const x = cos(a) * r, z = sin(a) * r;
    m.pon(M.tallo, tubo([[0, y0, 0], [x * 0.35, mez(y0, h, 0.6), z * 0.35], [x, h, z]], 0.011, 8, 5));
    const t = azar(0.8, 1.15);
    m.pon(mat, hojaGeo(largo * t, ancho * t, largo * 0.4), [x, h, z], [mez(0.1, -0.6, i / n), PI / 2 - a, 0]);
  }
}
function cortina(mat, ancho, alto) {
  const g = new T.PlaneGeometry(ancho, alto, 56, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / ancho, v = p.getY(i) / alto + 0.5;
    p.setZ(i, sin(u * 44) * mez(0.055, 0.04, v) + sin(u * 17 + 1) * 0.02);
  }
  g.computeVertexNormals();
  return new Mueble('cortina').pon(mat, g, [0, alto / 2, 0]);
}
function libros(m, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const h = azar(0.025, 0.045);
    m.pon(M.libros[floor(azar(6))], caja(azar(0.2, 0.27), h, azar(0.15, 0.19), 0.005, 1), [x, y, z], [0, azar(-0.25, 0.25), 0]);
    y += h;
  }
  return y;
}

/* ---------- El cascarón de cada cuarto ---------- */
// La sombra de contacto se calcula en el piso y los muros: oscurece rincones y lo que queda pegado a un mueble.
const CAJAS = 12;
class Cuarto {
  constructor(nombre, { muro, piso, ventana = [-1.1, 1.3, 0.35, 2.35], fondo }) {
    this.nombre = nombre; this.g = new T.Group(); this.muebles = []; this.t = 0; this.meta = 0;
    this.c = Array.from({ length: CAJAS }, () => new T.Vector3(0, -50, 0));
    this.m = Array.from({ length: CAJAS }, () => new T.Vector4(0, 0, 0, 0));
    this.muro = { mat: this.sombreado(std(muro[0], { roughness: 0.94, vertexColors: false })), lista: muro, i: 0, meta: new T.Color(muro[0]) };
    const exterior = std('#e8e2d6', { vertexColors: false });
    const pisoM = this.sombreado(piso);
    exterior.shadowSide = this.muro.mat.shadowSide = T.DoubleSide; // sin esto se cuela luz por la esquina
    const pone = (mat, w, h, d, x, y, z) => {
      const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); enMetros(g);
      const k = new T.Mesh(g, mat); k.castShadow = k.receiveShadow = true; this.g.add(k); return k;
    };
    const mu = this.muro.mat;
    pone(exterior, W + MURO, LOSA, D + MURO, -MURO / 2, -LOSA / 2 - 0.012, -MURO / 2);
    this.piso = pone(pisoM, W, 0.024, D, 0, -0.012, 0);
    const atras = pone(fondo ? this.sombreado(fondo) : mu, W + MURO, H, MURO, -MURO / 2, H / 2, -D / 2 - MURO / 2);
    const [z0, z1, y0, y1] = ventana, x = -W / 2 - MURO / 2;
    const lados = [
      pone(mu, MURO, y0, D + 0.1, x, y0 / 2, -0.05), pone(mu, MURO, H - y1, D + 0.1, x, (H + y1) / 2, -0.05),
      pone(mu, MURO, y1 - y0, z0 + D / 2 + 0.1, x, (y0 + y1) / 2, (z0 - D / 2 - 0.1) / 2), pone(mu, MURO, y1 - y0, D / 2 - z1, x, (y0 + y1) / 2, (z1 + D / 2) / 2),
    ];
    [atras, ...lados].forEach((k) => { k.userData.muro = this; });
    // Herrería de la ventana y zoclo
    const marco = new Mueble('ventana');
    const barra = (w, h, d, y, z) => marco.pon(M.negro, caja(w, h, d, 0.008, 1), [x, y, z]);
    for (const y of [y0, (y0 + y1) / 2 + 0.25, y1 - 0.04]) barra(0.06, 0.04, z1 - z0, y, (z0 + z1) / 2);
    for (let i = 0; i <= 3; i++) barra(0.06, y1 - y0, 0.04, y0, mez(z0 + 0.02, z1 - 0.02, i / 3));
    marco.pon(M.yeso, caja(0.3, 0.05, z1 - z0 + 0.1, 0.012, 1), [x + 0.06, y0 - 0.045, (z0 + z1) / 2]);
    this.g.add(marco.fin({ piso: false }).g);
  }
  sombreado(mat) {
    const c = this.c, m = this.m;
    mat.vertexColors = false;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uC = { value: c }; s.uniforms.uM = { value: m };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec3 vNo;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position; vNo=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vQ; varying vec3 vNo; uniform vec3 uC[${CAJAS}]; uniform vec4 uM[${CAJAS}];
float rincon(float d){ return 1.-.4*exp(-max(d,0.)/.42)-.16*exp(-max(d,0.)/.07); }`)
        .replace('#include <aomap_fragment>', `
float oc = mix(rincon(vQ.x+${(W / 2).toFixed(2)}),1.,abs(vNo.x))*mix(rincon(vQ.z+${(D / 2).toFixed(2)}),1.,abs(vNo.z))*mix(rincon(vQ.y),1.,abs(vNo.y));
for(int i=0;i<${CAJAS};i++){ vec3 q=max(abs(vQ-uC[i])-uM[i].xyz,0.); float d=length(q); oc*=1.-uM[i].w*(.5*exp(-d/.07)+.28*exp(-d/.32)); }
reflectedLight.indirectDiffuse*=oc; reflectedLight.directDiffuse*=mix(1.,oc,.45); reflectedLight.indirectSpecular*=oc;`);
    };
    mat.customProgramCacheKey = () => 'cuarto';
    return mat;
  }
  mete(...lista) {
    for (const m of lista) { m.orden = this.muebles.length; this.muebles.push(m); this.g.add(m.g); }
    return this;
  }
  cierra() {
    // Cajas de contacto a partir del tamaño real de cada mueble
    const b = new T.Box3(), con = this.muebles.filter((m) => m.roce).slice(0, CAJAS);
    this.g.updateMatrixWorld(true);
    con.forEach((m, i) => {
      b.setFromObject(m.g); m.i = i;
      b.getCenter(this.c[i]); b.getSize(P);
      this.m[i].x = P.x / 2 * 0.94; this.m[i].y = P.y / 2; this.m[i].z = P.z / 2 * 0.94;
    });
    this.dura = 0.8 + this.muebles.length * 0.11;
    return this;
  }
}

/* ---------- Los cuatro cuartos ---------- */
function* sala() {
  const c = new Cuarto('sala', {
    muro: ['#2f5f4d', '#c8553d', '#e4dccb', '#27406b'],
    piso: std('#ffffff', { map: madera(['#b98556', '#c4915f', '#ad7a4c', '#cb9a6a'], '#6b3f1d', 7, 1.6), roughness: 0.5 }),
  });
  yield;
  const vino = M.paño('#7c2230'), ocre = M.paño('#dfa722'), crema = M.paño('#efe4d0');

  const alf = new Mueble('tapete', [0.3, 0, -0.1], 0, 'brota');
  const tex = tapete('#e9dcc4', (x, w, h) => {
    x.fillStyle = '#c9663d'; x.beginPath(); x.arc(w * 0.2, h * 0.95, h * 0.52, 0, 7); x.fill();
    x.fillStyle = '#1f4a3b'; x.beginPath(); x.arc(w * 0.86, h * 0.1, h * 0.46, 0, 7); x.fill();
    x.strokeStyle = '#7c2230'; x.lineWidth = 16; x.beginPath(); x.arc(w * 0.2, h * 0.95, h * 0.72, 0, 7); x.stroke();
    x.fillStyle = '#dfa722'; x.beginPath(); x.arc(w * 0.62, h * 0.66, h * 0.13, 0, 7); x.fill();
  });
  tex.repeat.set(1 / 3.3, 1 / 2.3); tex.offset.set(0.5, 0.5);
  alf.pon(std('#ffffff', { map: tex, roughness: 1 }), caja(3.3, 0.025, 2.3, 0.012, 1)).fin({ piso: false, roce: false }); yield;

  const s = new Mueble('sofa', [0.3, 0, -1.5]);
  s.pon(vino, caja(2.6, 0.26, 0.98, 0.09, 4), [0, 0.13, 0]).pon(vino, caja(2.6, 0.5, 0.26, 0.12, 4), [0, 0.34, -0.36]);
  for (const x of [-1.2, 1.2]) s.pon(vino, caja(0.26, 0.5, 0.98, 0.12, 4), [x, 0.15, 0]);
  for (const x of [-0.72, 0, 0.72]) {
    s.pon(vino, caja(0.715, 0.2, 0.74, 0.08, 4), [x, 0.37, 0.1]);
    s.pon(vino, caja(0.7, 0.46, 0.22, 0.1, 4), [x, 0.53, -0.2], [-0.17, 0, 0]);
  }
  s.pon(ocre, caja(0.46, 0.44, 0.15, 0.07, 4), [-0.78, 0.57, 0.02], [-0.3, 0.25, 0.1]);
  s.pon(crema, caja(0.4, 0.38, 0.14, 0.065, 4), [-0.45, 0.57, 0.1], [-0.35, -0.12, -0.12]);
  for (const x of [-1.15, 1.15]) for (const z of [-0.38, 0.38]) s.pon(M.nogal, cil(0.028, 0.02, 0.14, 12), [x, 0, z]);
  s.fin().colores(vino, ['#7c2230', '#2d4a86', '#d9752f', '#e8ddca', '#356b52']); yield;

  const me = new Mueble('mesa', [0.25, 0.02, -0.08]);
  me.pon(M.verdeM, caja(1.15, 0.07, 0.7, 0.034, 3), [0, 0.34, 0]);
  for (const [x, z] of [[-0.34, -0.12], [0.36, -0.1], [0.02, 0.16]]) me.pon(M.verdeM, cil(0.125, 0.125, 0.34), [x, 0, z]);
  const y = libros(me, 0.28, 0.41, 0.02, 3);
  me.pon(M.laton, bola(0.05), [0.28, y + 0.05, 0.02]);
  me.pon(M.yeso, torno([[0, 0], [0.1, 0], [0.15, 0.06], [0.16, 0.1], [0.145, 0.1], [0.12, 0.04], [0, 0.03]]), [-0.26, 0.41, 0]);
  for (const [a, b] of [[-0.3, 0], [-0.22, 0.03], [-0.26, -0.05]]) me.pon(M.hoja2, bola(0.045), [a, 0.485, b]);
  me.fin(); yield;

  const b = new Mueble('butaca', [-1.6, 0, 0.55], 1.25);
  b.pon(ocre, cil(0.44, 0.42, 0.24, 36), [0, 0.12, 0]).pon(ocre, bola(0.4, 1, 0.26, 1, 28), [0, 0.4, 0.02]);
  for (let i = 0; i < 11; i++) { const a = mez(-1.75, 1.75, i / 10); b.pon(ocre, caja(0.185, 0.44 + 0.16 * cos(a * 0.9), 0.15, 0.072, 3), [sin(a) * 0.41, 0.17, -cos(a) * 0.41], [0.08, -a, 0]); }
  b.pon(M.nogal, cil(0.3, 0.3, 0.12, 28)).fin().colores(ocre, ['#dfa722', '#b9472f', '#f0e6d4', '#4f7f6a', '#34528f']); yield;

  const p = new Mueble('planta', [-2.1, 0, -1.72]);
  p.pon(M.barro, torno([[0, 0], [0.17, 0], [0.24, 0.36], [0.26, 0.37], [0.26, 0.42], [0.21, 0.42], [0.2, 0.36], [0, 0.36]]));
  planta(p, 15, 1.25, 0.5, 0.3, mecer(M.hoja, 'transformed.x+=sin(uT*.9+position.y*3.)*.022*max(position.y-.4,0.); transformed.z+=cos(uT*.7+position.x*4.)*.018*max(position.y-.4,0.);'), 0.38);
  p.fin(); yield;

  const l = new Mueble('lampara', [2.05, 0, -1.35]);
  l.pon(M.verdeM, cil(0.2, 0.22, 0.09)).pon(M.laton, tubo([[0, 0.08, 0], [0.12, 1.1, 0.02], [0, 1.95, 0.18], [-0.55, 2.2, 0.55], [-1, 1.95, 0.86], [-1.06, 1.82, 0.9]], 0.018, 60, 10));
  l.pon(M.laton, torno([[0.03, 0.17], [0.1, 0.15], [0.2, 0.06], [0.235, -0.04], [0.225, -0.04], [0.19, 0.05], [0.09, 0.13], [0, 0.15]], 36), [-1.06, 1.68, 0.9]);
  l.pon(M.foco, bola(0.085), [-1.06, 1.67, 0.9]).fin({ roce: false }); yield;

  const q = new Mueble('cuadro', [0.3, 1.28, -D / 2 + 0.03], 0, 'muro');
  const arte = lienzo(512, 340, (x, w, h) => {
    x.fillStyle = '#f0e4cc'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#dfa722'; x.beginPath(); x.arc(w * 0.33, h * 0.42, 78, 0, 7); x.fill();
    x.fillStyle = '#7c2230'; x.beginPath(); x.moveTo(0, h); x.bezierCurveTo(w * 0.2, h * 0.45, w * 0.42, h * 0.6, w * 0.62, h); x.fill();
    x.fillStyle = '#1d3157'; x.beginPath(); x.moveTo(w * 0.4, h); x.bezierCurveTo(w * 0.6, h * 0.35, w * 0.85, h * 0.4, w, h * 0.62); x.lineTo(w, h); x.fill();
    x.strokeStyle = '#1f4a3b'; x.lineWidth = 7; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w * 0.82, h * 0.2, 12 + i * 15, 0, 7); x.stroke(); }
  });
  arte.repeat.set(1 / 1.5, 1); arte.offset.set(0.5, -0.04);
  q.pon(M.nogal, caja(1.6, 1.08, 0.05, 0.008, 1)).pon(std('#fff', { map: arte }), new T.PlaneGeometry(1.5, 1), [0, 0.54, 0.028]);
  q.fin({ roce: false }); yield;
  const pu = new Mueble('puf', [1.85, 0, 0.75]);
  const ver = M.paño('#4f7f6a');
  pu.pon(ver, caja(0.62, 0.36, 0.62, 0.16, 5)).fin().colores(ver, ['#4f7f6a', '#c9663d', '#efe4d0', '#7c2230']); yield;

  const lino = mecer(M.paño('#efe6d6', { side: T.DoubleSide }), 'transformed.x+=0.; transformed.z+=sin(uT*.8+position.x*5.)*.05*(1.-smoothstep(0.,2.3,position.y));');
  const c1 = cortina(lino, 0.75, 2.4).fin({ piso: false, roce: false }), c2 = cortina(lino, 0.75, 2.4).fin({ piso: false, roce: false }); yield;
  for (const [k, z] of [[c1, -1.25], [c2, 1.5]]) { k.modo = 'cuelga'; k.base.set(-W / 2 + 0.13, 0.05, z); k.giro = PI / 2; k.g.rotation.y = PI / 2; k.g.position.copy(k.base); }
  const riel = new Mueble('riel', [-W / 2 + 0.13, 2.47, 0.1], 0, 'muro').pon(M.laton, cil(0.014, 0.014, 3.7, 10), [0, 0, -1.85], [PI / 2, 0, 0]).fin({ roce: false }); yield;
  c.luz = [0.99, 1.62, -0.45];
  c.gato = [1.02, 0.57, -1.42, -0.5];
  return c.mete(alf, s, q, p, c1, c2, riel, b, l, pu, me).cierra();
}

function* comedor() {
  const c = new Cuarto('comedor', {
    muro: ['#d99a1c', '#b9472f', '#eadfca', '#3d6b58'],
    piso: std('#ffffff', { map: mosaico('#ead9b8', '#b65b37', '#274a3d'), roughness: 0.45 }),
  });
  yield;
  const t = new Mueble('mesa', [0.25, 0, 0.1]);
  t.pon(M.nogal, cil(0.98, 0.94, 0.06, 56), [0, 0.7, 0]).pon(M.nogal, torno([[0, 0], [0.42, 0], [0.42, 0.05], [0.2, 0.1], [0.13, 0.3], [0.16, 0.55], [0.34, 0.7], [0, 0.7]], 36));
  t.pon(M.yeso, torno([[0, 0], [0.13, 0], [0.24, 0.1], [0.26, 0.13], [0.24, 0.13], [0.12, 0.03], [0, 0.025]], 32), [0.02, 0.76, 0]);
  for (const [a, b, y] of [[-0.07, 0.02, 0.88], [0.09, 0.04, 0.88], [0, -0.09, 0.88], [0.02, 0.1, 0.89], [0.01, 0.01, 0.95]]) t.pon(M.hoja2, bola(0.062, 1.1, 0.95, 1, 14), [a, y, b]);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.5, x = cos(a) * 0.68, z = sin(a) * 0.68;
    t.pon(M.yeso, cil(0.155, 0.11, 0.018, 28), [x, 0.76, z]).pon(M.barro, cil(0.1, 0.07, 0.014, 24), [x, 0.776, z]);
    t.pon(M.vidrio, torno([[0, 0], [0.035, 0], [0.04, 0.11], [0.036, 0.11], [0.032, 0.01], [0, 0.01]], 18), [cos(a + 0.34) * 0.68, 0.76, sin(a + 0.34) * 0.68]);
  }
  t.fin(); yield;

  // Cuatro sillas, todas distintas
  const silla = (n, ang, col, lista) => {
    const m = new Mueble('silla', [0.25 + cos(ang) * 1.14, 0, 0.1 + sin(ang) * 1.14], PI / 2 - ang + PI);
    const te = col ? M.paño(col) : M.encino, md = n % 2 ? M.encino : M.nogal;
    for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.19], [0.19, -0.19]]) m.pon(n === 2 ? M.negro : md, tubo([[x * 1.12, 0, z * 1.15], [x, 0.44, z]], 0.018, 2, 8));
    m.pon(te, caja(0.46, 0.07, 0.44, 0.034, 3), [0, 0.43, 0]);
    if (n === 0) { m.pon(md, tubo([[-0.2, 0.45, -0.19], [-0.23, 0.78, -0.25], [0, 0.88, -0.29], [0.23, 0.78, -0.25], [0.2, 0.45, -0.19]], 0.019, 30)); for (const x of [-0.1, 0, 0.1]) m.pon(md, tubo([[x * 0.9, 0.46, -0.19], [x, 0.85, -0.28]], 0.01, 2, 6)); }
    if (n === 1) { m.pon(te, caja(0.48, 0.3, 0.07, 0.034, 3), [0, 0.6, -0.23], [-0.14, 0, 0]); for (const x of [-0.18, 0.18]) m.pon(md, tubo([[x, 0.44, -0.18], [x, 0.7, -0.24]], 0.016, 2, 6)); }
    if (n === 2) m.pon(te, caja(0.46, 0.46, 0.08, 0.04, 4), [0, 0.46, -0.21], [-0.13, 0, 0]);
    if (n === 3) for (let i = 0; i < 3; i++) m.pon(md, caja(0.44, 0.075, 0.025, 0.012, 2), [0, 0.56 + i * 0.12, -0.215 - i * 0.018], [-0.13, 0, 0]);
    if (n === 3) for (const x of [-0.19, 0.19]) m.pon(md, tubo([[x, 0.44, -0.19], [x, 0.9, -0.27]], 0.016, 2, 6));
    m.fin();
    return col ? m.colores(te, lista) : m;
  };
  const si = [
    silla(0, -2.4, '#7c2230', ['#7c2230', '#27406b', '#e9dcc4']), silla(1, -0.75, '#27406b', ['#27406b', '#c9663d', '#356b52']),
    silla(2, 0.62, '#356b52', ['#356b52', '#7c2230', '#efe4d0']), silla(3, 2.3, null),
  ]; yield;

  const la = new Mueble('lampara', [0.25, 1.95, 0.1], 0, 'cuelga');
  la.pon(M.papel, bola(0.46, 1, 0.82, 1, 36));
  for (let i = 1; i < 9; i++) { const f = PI * i / 9; la.pon(M.papel, aro(sin(f) * 0.464, 0.006, 40), [0, cos(f) * 0.38, 0], [PI / 2, 0, 0]); }
  la.pon(M.negro, cil(0.008, 0.008, 0.9, 6), [0, 0.36, 0]).fin({ roce: false }); yield;

  const cr = new Mueble('credenza', [0.5, 0, -1.9]);
  cr.pon(M.encino, caja(2.2, 0.55, 0.46, 0.03, 2), [0, 0.2, 0]);
  for (const x of [-0.73, 0, 0.73]) { cr.pon(M.encino, caja(0.69, 0.48, 0.02, 0.008, 1), [x, 0.235, 0.232]); cr.pon(M.laton, bola(0.018, 1, 1, 1, 10), [x + 0.27, 0.48, 0.258]); }
  for (const x of [-0.95, 0.95]) for (const z of [-0.16, 0.16]) cr.pon(M.negro, cil(0.017, 0.013, 0.2, 10), [x, 0, z]);
  cr.pon(M.barro, torno([[0, 0], [0.09, 0], [0.15, 0.12], [0.12, 0.28], [0.05, 0.36], [0.06, 0.42], [0.045, 0.42], [0.04, 0.35], [0, 0.35]]), [-0.75, 0.75, 0]);
  cr.pon(M.yeso, torno([[0, 0], [0.07, 0], [0.11, 0.1], [0.06, 0.22], [0.035, 0.3], [0.03, 0.3], [0, 0.28]]), [-0.45, 0.75, 0.04]);
  libros(cr, 0.75, 0.75, 0, 5); cr.fin(); yield;

  const es = new Mueble('espejo', [0.5, 1.75, -D / 2 + 0.03], 0, 'muro');
  es.pon(M.laton, aro(0.48, 0.028, 56)).pon(std('#d9dfdc', { metalness: 1, roughness: 0.06 }), new T.CylinderGeometry(0.47, 0.47, 0.02, 56), [0, 0, 0], [PI / 2, 0, 0]).fin({ roce: false }); yield;

  const p = new Mueble('planta', [2.05, 0, -1.75]);
  p.pon(M.yeso, torno([[0, 0], [0.16, 0], [0.22, 0.2], [0.2, 0.4], [0.17, 0.4], [0.17, 0.34], [0, 0.34]]));
  p.pon(M.nogal, tubo([[0, 0.3, 0], [0.04, 0.8, 0.02], [-0.02, 1.25, 0]], 0.022, 12, 7));
  planta(p, 22, 0.95, 0.3, 0.14, mecer(M.hoja2, 'transformed.x+=sin(uT+position.y*3.)*.02*max(position.y-.8,0.);'), 0.95); p.fin(); yield;
  c.luz = [0.25, 1.55, 0.1];
  c.gato = [-1.55, 0.0, 1.25, 0.7];
  return c.mete(t, ...si, cr, es, p, la).cierra();
}

function* recamara() {
  const c = new Cuarto('recamara', {
    muro: ['#34528f', '#b7664a', '#e6ddcd', '#3d6b58'],
    piso: std('#ffffff', { map: madera(['#8d6242', '#996d4b', '#80573a', '#a37753'], '#472811', 7, 1.6), roughness: 0.5 }),
  });
  yield;
  const lana = M.paño('#27406b'), lino = M.paño('#f2ebdf'), vino = M.paño('#8c2f36');
  const cab = new Mueble('cabecera', [0.3, 0, -D / 2 + 0.02], 0, 'muro');
  for (let i = 0; i < 15; i++) cab.pon(lana, caja(0.245, H - 0.04, 0.13, 0.06, 4), [-1.75 + i * 0.25, 0, 0.065]);
  cab.fin({ piso: false, roce: false }).colores(lana, ['#27406b', '#7c2230', '#dfa722', '#356b52', '#d8cbb5']); yield;

  const tap = new Mueble('tapete', [0.3, 0, 0.35], 0, 'brota');
  const tex = tapete('#e7dcc8', (x, w, h) => { for (let i = 0; i < 9; i++) { x.fillStyle = ['#c9663d', '#e7dcc8', '#dfa722'][i % 3]; x.fillRect(i * w / 9, 0, w / 9 * 0.55, h); } });
  tex.repeat.set(1 / 3.4, 1 / 2.2); tex.offset.set(0.5, 0.5);
  tap.pon(std('#fff', { map: tex, roughness: 1 }), caja(3.4, 0.025, 2.2, 0.012, 1)).fin({ piso: false, roce: false }); yield;

  const ca = new Mueble('cama', [0.3, 0.02, -0.92]);
  ca.pon(M.nogal, caja(1.96, 0.2, 2.14, 0.04, 2), [0, 0.1, 0]).pon(lino, caja(1.86, 0.26, 2.04, 0.1, 4), [0, 0.28, 0]);
  ca.pon(lino, caja(2, 0.2, 1.45, 0.095, 5), [0, 0.42, 0.33]).pon(lino, caja(2.02, 0.12, 0.34, 0.058, 4), [0, 0.54, -0.28]);
  ca.pon(vino, caja(2.06, 0.15, 0.62, 0.07, 4), [0, 0.5, 0.66]);
  for (const x of [-0.46, 0.46]) ca.pon(lino, caja(0.78, 0.46, 0.2, 0.095, 5), [x, 0.5, -0.82], [-0.42, 0, 0]);
  const oc = M.paño('#dfa722');
  for (const x of [-0.32, 0.34]) ca.pon(oc, caja(0.5, 0.36, 0.16, 0.075, 4), [x, 0.53, -0.56], [-0.5, 0.06, 0]);
  for (const x of [-0.88, 0.88]) for (const z of [-0.95, 0.95]) ca.pon(M.nogal, cil(0.03, 0.025, 0.12, 10), [x, 0, z]);
  ca.fin().colores(vino, ['#8c2f36', '#dfa722', '#356b52', '#c9663d']); yield;

  const buro = (x, pila) => {
    const m = new Mueble('buro', [x, 0, -1.72]);
    m.pon(M.nogal, cil(0.25, 0.25, 0.42, 36), [0, 0.04, 0]).pon(M.laton, cil(0.255, 0.255, 0.02, 36), [0, 0.46, 0]);
    m.pon(M.barro, torno([[0, 0], [0.08, 0], [0.1, 0.07], [0.05, 0.15], [0.02, 0.22], [0, 0.22]]), [0, 0.48, 0]);
    m.pon(M.papel, torno([[0.17, 0], [0.11, 0.22], [0.105, 0.22], [0.165, 0]], 32), [0, 0.66, 0]).pon(M.foco, bola(0.05, 1, 1, 1, 12), [0, 0.74, 0]);
    if (pila) libros(m, 0.02, 0.48, 0.17, 2);
    return m.fin();
  };
  const ba = new Mueble('banca', [0.3, 0.02, 0.62]);
  const tb = M.paño('#e0b98c');
  ba.pon(tb, caja(1.35, 0.15, 0.42, 0.07, 4), [0, 0.3, 0]);
  for (const x of [-0.55, 0.55]) for (const z of [-0.14, 0.14]) ba.pon(M.nogal, cil(0.022, 0.018, 0.32, 10), [x, 0, z]);
  ba.fin().colores(tb, ['#e0b98c', '#4f7f6a', '#7c2230']); yield;

  const p = new Mueble('planta', [-2.12, 0, -1.75]);
  p.pon(M.yeso, torno([[0, 0], [0.18, 0], [0.22, 0.3], [0.19, 0.3], [0.17, 0.25], [0, 0.25]]));
  planta(p, 12, 0.95, 0.44, 0.22, mecer(M.hoja, 'transformed.x+=sin(uT*.8+position.y*3.)*.024*max(position.y-.3,0.);'), 0.26); p.fin(); yield;

  const tela = mecer(M.paño('#d8c9b0', { side: T.DoubleSide }), 'transformed.x+=0.; transformed.z+=sin(uT*.8+position.x*5.)*.05*(1.-smoothstep(0.,2.3,position.y));');
  const c1 = cortina(tela, 0.75, 2.4).fin({ piso: false, roce: false }), c2 = cortina(tela, 0.75, 2.4).fin({ piso: false, roce: false }); yield;
  for (const [k, z] of [[c1, -1.25], [c2, 1.5]]) { k.modo = 'cuelga'; k.base.set(-W / 2 + 0.13, 0.05, z); k.giro = PI / 2; k.g.rotation.y = PI / 2; k.g.position.copy(k.base); }
  const riel = new Mueble('riel', [-W / 2 + 0.13, 2.47, 0.1], 0, 'muro').pon(M.negro, cil(0.014, 0.014, 3.7, 10), [0, 0, -1.85], [PI / 2, 0, 0]).fin({ roce: false }); yield;
  c.luz = [1.35, 1.25, -1.2];
  c.gato = [0.75, 0.66, -0.2, 0.4];
  return c.mete(cab, tap, ca, buro(-1.02, true), buro(1.62, false), ba, p, c1, c2, riel).cierra();
}

function* cocina() {
  const c = new Cuarto('cocina', {
    muro: ['#e2c9b4', '#8c2f36', '#e9e2d2', '#3d6b58'],
    piso: std('#ffffff', { map: mosaico('#e9dfcf', '#8c2f36', '#2c2a2a'), roughness: 0.42 }),
    fondo: std('#ffffff', { map: azulejo(['#e9d9c3', '#e3cfb5', '#efe2cf', '#dcc5a8', '#e8d3bb'], '#b99e82'), roughness: 0.22 }),
  });
  yield;
  const verde = std('#234a3c', { roughness: 0.55 });
  const g = new Mueble('gabinetes', [0, 0, -1.9]);
  g.pon(M.negro, caja(3.85, 0.1, 0.5, 0.01, 1), [0.65, 0, -0.02]).pon(verde, caja(3.9, 0.76, 0.58, 0.012, 1), [0.65, 0.1, 0]);
  for (let i = 0; i < 6; i++) { const x = -1.3 + 0.325 + i * 0.65; g.pon(verde, caja(0.62, 0.7, 0.022, 0.01, 1), [x, 0.13, 0.29]); g.pon(M.laton, caja(0.22, 0.018, 0.022, 0.008, 1), [x, 0.73, 0.315]); }
  g.pon(M.yeso, caja(3.94, 0.045, 0.64, 0.01, 1), [0.65, 0.86, 0.01]);
  g.pon(M.negro, caja(0.72, 0.012, 0.46, 0.005, 1), [1.3, 0.905, 0]);
  for (const [x, z] of [[1.13, -0.1], [1.47, -0.1], [1.13, 0.12], [1.47, 0.12]]) g.pon(M.negro, aro(0.075, 0.009, 20), [x, 0.925, z], [PI / 2, 0, 0]);
  g.pon(M.laton, tubo([[-0.1, 0.9, -0.2], [-0.1, 1.22, -0.2], [-0.1, 1.28, -0.1], [-0.1, 1.2, 0.02]], 0.014, 24, 8));
  // Olla, tablas y frascos
  g.pon(M.barro, torno([[0, 0], [0.13, 0], [0.15, 0.08], [0.14, 0.16], [0.145, 0.17], [0.05, 0.2], [0, 0.2]]), [1.13, 0.93, -0.1]).pon(M.barro, bola(0.022, 1, 1, 1, 10), [1.13, 1.14, -0.1]);
  g.pon(M.encino, caja(0.28, 0.4, 0.022, 0.01, 2), [0.45, 0.905, -0.24], [-0.1, 0, 0]).pon(M.nogal, caja(0.2, 0.3, 0.02, 0.01, 2), [0.62, 0.905, -0.2], [-0.12, 0, 0]);
  g.fin().colores(verde, ['#234a3c', '#27406b', '#7c2230', '#c9983a']); yield;

  const al = new Mueble('alacena', [-1.98, 0, -1.87]);
  al.pon(verde, caja(0.98, 2.35, 0.64, 0.012, 1));
  for (const x of [-0.24, 0.24]) { al.pon(verde, caja(0.465, 2.2, 0.022, 0.01, 1), [x, 0.1, 0.32]); al.pon(M.laton, caja(0.018, 0.42, 0.024, 0.008, 1), [x > 0 ? 0.06 : -0.06, 1, 0.345]); }
  al.fin(); yield;

  const re = new Mueble('repisa', [0.55, 1.62, -D / 2 + 0.14], 0, 'muro');
  re.pon(M.nogal, caja(2.5, 0.05, 0.26, 0.01, 1));
  for (const x of [-0.95, -0.72, -0.49]) re.pon(M.yeso, torno([[0, 0], [0.06, 0], [0.095, 0.1], [0.085, 0.1], [0.05, 0.015], [0, 0.015]], 20), [x, 0.05, 0]);
  for (let i = 0; i < 5; i++) re.pon(i % 2 ? M.barro : M.yeso, cil(0.12, 0.1, 0.022, 24), [-0.12, 0.05 + i * 0.024, 0]);
  re.pon(M.vidrio, cil(0.06, 0.06, 0.2, 18), [0.22, 0.05, 0]).pon(M.encino, cil(0.062, 0.062, 0.03, 18), [0.22, 0.25, 0]);
  re.pon(M.vidrio, cil(0.06, 0.06, 0.15, 18), [0.4, 0.05, 0]).pon(M.encino, cil(0.062, 0.062, 0.03, 18), [0.4, 0.2, 0]);
  re.pon(M.barro, cil(0.085, 0.065, 0.13, 20), [0.95, 0.05, 0]);
  planta(re, 12, 0.22, 0.18, 0.09, mecer(M.hoja, 'transformed.x+=sin(uT+position.x*8.)*.008;'), 0.16);
  re.fin({ roce: false }); yield;

  const is = new Mueble('isla', [0.35, 0, 0.35]);
  is.pon(M.rojoM, caja(2.2, 0.08, 0.95, 0.02, 2), [0, 0.86, 0]).pon(M.rojoM, caja(2.06, 0.86, 0.8, 0.012, 1));
  is.pon(M.encino, torno([[0, 0], [0.12, 0], [0.24, 0.09], [0.25, 0.12], [0.23, 0.12], [0.11, 0.03], [0, 0.025]], 30), [-0.55, 0.94, 0]);
  for (const [x, z, k] of [[-0.64, 0, 1], [-0.48, 0.05, 1], [-0.55, -0.08, 0], [-0.55, 0.1, 0]]) is.pon(k ? M.libros[5] : M.hoja2, bola(0.07, 1, 0.94, 1, 16), [x, 1.05, z]);
  libros(is, 0.45, 0.94, -0.1, 2);
  is.fin(); yield;

  const banco = (x, k) => {
    const m = new Mueble('banco', [x, 0, 1.22]), a = M.paño(k);
    m.pon(a, cil(0.2, 0.19, 0.08, 28), [0, 0.62, 0]);
    for (let i = 0; i < 4; i++) { const r = i * PI / 2 + PI / 4; m.pon(M.negro, tubo([[cos(r) * 0.22, 0, sin(r) * 0.22], [cos(r) * 0.13, 0.63, sin(r) * 0.13]], 0.012, 2, 8)); }
    return m.pon(M.negro, aro(0.185, 0.009, 28), [0, 0.24, 0], [PI / 2, 0, 0]).fin().colores(a, [k, '#7c2230', '#27406b', '#efe4d0']);
  };
  const cuelga = (x) => {
    const m = new Mueble('lampara', [x, 1.72, 0.35], 0, 'cuelga');
    m.pon(M.laton, torno([[0.025, 0.24], [0.05, 0.22], [0.09, 0.12], [0.2, 0.02], [0.205, 0], [0.19, 0.01], [0.08, 0.11], [0, 0.2]], 36)).pon(M.foco, bola(0.06, 1, 1, 1, 14), [0, 0.05, 0]);
    return m.pon(M.negro, cil(0.007, 0.007, 1.1, 6), [0, 0.22, 0]).fin({ roce: false });
  };
  c.luz = [0.35, 1.55, 0.35];
  c.gato = [0.98, 0.94, 0.42, 0.5];
  return c.mete(al, g, re, is, banco(-0.1, '#dfa722'), banco(0.85, '#dfa722'), cuelga(-0.2), cuelga(0.9)).cierra();
}

/* ---------- Azotea, banqueta y jacaranda ---------- */
function* exterior() {
  const raiz = new T.Group(), piezas = [];
  const AN = W * 2 + MURO, techo = new Mueble('azotea', [W / 2 - MURO / 2, 2 * (H + LOSA), -MURO / 2], 0, 'cae');
  const cal = std('#ece5d8');
  techo.pon(cal, caja(AN + 0.3, LOSA, D + 0.4, 0.02, 1), [0, -LOSA, 0]); yield;
  techo.pon(cal, caja(AN + 0.3, 0.42, 0.12, 0.02, 1), [0, 0, -D / 2 - 0.1]).pon(cal, caja(0.12, 0.42, D + 0.4, 0.02, 1), [-AN / 2 - 0.09, 0, 0]).pon(cal, caja(0.12, 0.42, D + 0.4, 0.02, 1), [AN / 2 + 0.09, 0, 0]); yield;
  techo.pon(M.barro, caja(AN + 0.4, 0.05, 0.2, 0.01, 1), [0, 0.42, -D / 2 - 0.1]); yield;
  const suelo = new Mueble('banqueta', [W / 2 - MURO / 2, -LOSA - 0.02, 0.9], 0, 'brota');
  suelo.pon(std('#b9b4a9'), caja(AN + 2.5, 0.16, D + 2.2, 0.05, 2), [-0.95, -0.16, -0.2]);

  const tinaco = new Mueble('tinaco', [4.6, 2 * (H + LOSA), -1.3]);
  tinaco.pon(cal, caja(1.2, 0.3, 1.2, 0.02, 1)).pon(M.negro, torno([[0, 0], [0.46, 0], [0.48, 0.1], [0.46, 0.3], [0.48, 0.5], [0.46, 0.7], [0.42, 0.84], [0.16, 1], [0.16, 1.06], [0, 1.08]], 36), [0, 0.3, 0]);
  const macetas = new Mueble('macetas', [-1.6, 2 * (H + LOSA), -1.2]);
  for (const [x, z, e] of [[0, 0, 1], [0.75, -0.3, 0.75], [0.35, 0.65, 0.6]]) {
    const t = new Mueble('x'); t.pon(M.barro, cil(0.26 * e, 0.19 * e, 0.4 * e, 24)); planta(t, 11, 0.9 * e, 0.42 * e, 0.18 * e, M.hoja, 0.36 * e);
    for (const [mat, l] of t.partes) for (const g of l) macetas.pon(mat, g, [x, 0, z]);
  }
  const ropa = new Mueble('tendedero', [1.5, 2 * (H + LOSA), -0.5]);
  for (const x of [-1.3, 1.3]) ropa.pon(M.negro, cil(0.025, 0.025, 1.45, 8), [x, 0, 0]);
  ropa.pon(M.negro, tubo([[-1.3, 1.42, 0], [0, 1.34, 0], [1.3, 1.42, 0]], 0.008, 12, 5)); yield;
  const viento = 'transformed.z+=sin(uT*1.7+position.x*3.+position.y*2.)*.1*smoothstep(1.4,.3,position.y);';
  for (const [x, w, h, k] of [[-0.68, 1, 0.95, '#dfa722'], [0.28, 0.62, 0.7, '#f2ebdf'], [0.92, 0.46, 0.82, '#8c2f36']]) ropa.pon(mecer(std(k, { side: T.DoubleSide }), viento), new T.PlaneGeometry(w, h, 12, 10), [x, 1.36 - h / 2, 0]);

  const jac = new Mueble('jacaranda', [-3.95, -LOSA - 0.02, 1.1]);
  const tronco = std('#5b4233');
  jac.pon(tronco, tubo([[0, 0, 0], [0.08, 1.1, 0], [-0.05, 2.1, 0.05], [0.25, 3, 0]], 0.11, 20, 9)); yield;
  for (const f of [[[0, 1.9, 0], [-0.5, 2.6, 0.2], [-0.8, 3.3, 0.2]], [[0, 2.1, 0], [0.5, 2.7, 0.2], [0.85, 3.2, 0.3]]]) jac.pon(tronco, tubo(f, 0.055, 12, 7));
  const flor = mecer(std('#8d6cc9', { roughness: 1 }), 'transformed.x+=sin(uT*.8+position.y*2.)*.03*max(position.y-2.,0.);'), flor2 = mecer(std('#a98ae0', { roughness: 1 }), 'transformed.x+=sin(uT*.8+position.y*2.)*.03*max(position.y-2.,0.);');
  for (let i = 0; i < 46; i++) {
    const a = azar(6.28), r = azar(0.2, 1.15), y = 3.35 + azar(-0.5, 0.75) * (1.25 - r * 0.6);
    const g = new T.IcosahedronGeometry(azar(0.2, 0.42), 1); jac.pon(i % 3 ? flor : flor2, g, [cos(a) * r + 0.05, y, sin(a) * r * 0.8 + 0.1], [azar(3), azar(3), 0]);
  }
  for (let i = 0; i < 40; i++) jac.pon(flor2, new T.CircleGeometry(azar(0.02, 0.05), 5), [azar(-1.3, 1.5), 0.012, azar(-0.9, 1.1)], [-PI / 2, 0, 0]);
  let i = 0;
  for (const m of [suelo, jac, techo, tinaco, macetas, ropa]) { m.fin({ piso: false }); m.orden = i++; piezas.push(m); raiz.add(m.g); yield; } yield;
  return { raiz, piezas };
}

/* ---------- El gato de la casa ---------- */
function gato() {
  const pelo = std('#26242a', { roughness: 0.75 }), ojo = std('#f0c53a', { emissive: '#f0c53a', emissiveIntensity: 0.5 }), rosa = std('#c98a86');
  const g = new T.Group(), m = new Mueble('gato');
  m.pon(pelo, torno([[0, 0], [0.12, 0], [0.15, 0.06], [0.145, 0.14], [0.105, 0.25], [0.07, 0.32], [0, 0.34]], 24).scale(1, 1, 1.12));
  for (const x of [-0.048, 0.048]) m.pon(pelo, caja(0.056, 0.2, 0.06, 0.026, 3), [x, 0, 0.115], [-0.1, 0, 0]).pon(pelo, bola(0.036, 1, 0.7, 1.3, 12), [x, 0.022, 0.15]);
  m.fin({ piso: false }); g.add(m.g); m.g.userData.mueble = m;
  const ca = new Mueble('gato', [0, 0.37, 0.05]);
  ca.pon(pelo, bola(0.095, 1.06, 0.92, 0.96, 22)).pon(pelo, bola(0.045, 1.1, 0.75, 1, 12), [0, -0.028, 0.072]).pon(rosa, bola(0.011, 1.2, 0.8, 0.8, 8), [0, -0.012, 0.117]);
  for (const x of [-1, 1]) { ca.pon(pelo, new T.CylinderGeometry(0.002, 0.04, 0.085, 5), [x * 0.056, 0.098, 0], [0, 0.6, -x * 0.22]); ca.pon(ojo, bola(0.015, 1, 1.15, 0.5, 12), [x * 0.037, 0.014, 0.084]); }
  ca.fin({ piso: false }); m.g.add(ca.g); ca.g.userData.mueble = m;
  const co = new Mueble('gato', [0.02, 0.035, -0.12]);
  co.pon(pelo, tubo([[0, 0, 0], [0.16, 0, -0.02], [0.24, 0.02, 0.08], [0.22, 0.05, 0.2], [0.17, 0.1, 0.22]], 0.026, 26, 9)).fin({ piso: false });
  m.g.add(co.g); co.g.userData.mueble = m;
  m.g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { m, cabeza: ca.g, cola: co.g };
}

/* ---------- Luz por hora ---------- */
const LUZ = {
  '10am': { sol: [-1, 0.86, 0.5], c: '#ffedcf', i: 3.5, cielo: '#dcebf2', ci: 1.0, amb: 0.6, lam: 0 },
  medio: { sol: [-0.75, 1, 0.8], c: '#fff3dc', i: 3.1, cielo: '#e8eff0', ci: 1.1, amb: 0.62, lam: 0.12 },
  '6pm': { sol: [-1, 0.4, 0.42], c: '#ff9440', i: 4.4, cielo: '#e9a27e', ci: 0.75, amb: 0.4, lam: 0.4 },
  tarde: { sol: [-1, 0.52, 0.62], c: '#ffb070', i: 2.5, cielo: '#9db2dc', ci: 0.85, amb: 0.45, lam: 0.6 },
  '10pm': { sol: [-0.8, 1, 0.5], c: '#86a5e8', i: 0.55, cielo: '#34466f', ci: 0.5, amb: 0.13, lam: 1 },
};
for (const l of Object.values(LUZ)) { l.sol = v3(l.sol).normalize(); l.c = new T.Color(l.c); l.cielo = new T.Color(l.cielo); }
const luzEntre = (a, b, t, o) => {
  o.sol.copy(a.sol).lerp(b.sol, t).normalize(); o.c.copy(a.c).lerp(b.c, t); o.cielo.copy(a.cielo).lerp(b.cielo, t);
  for (const k of ['i', 'ci', 'amb', 'lam']) o[k] = mez(a[k], b[k], t);
  return o;
};
const luzNueva = () => ({ sol: new T.Vector3(), c: new T.Color(), cielo: new T.Color(), i: 0, ci: 0, amb: 0, lam: 0 });

/* ---------- Escena ---------- */
const respiro = () => new Promise((ok) => setTimeout(ok, 0));
// Trabaja en ratos de pocos milisegundos para no trabar el teléfono
async function porPartes(g, descanso = 0) {
  let t = performance.now();
  for (;;) {
    const { done, value } = g.next();
    if (done) return value;
    if (performance.now() - t > 6) { await new Promise((ok) => setTimeout(ok, descanso)); t = performance.now(); }
  }
}

export async function crearEscena(lienzoEl, { quieto = false, movil = false } = {}) {
  const R = new T.WebGLRenderer({ canvas: lienzoEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  let nitidez = min(devicePixelRatio || 1, movil ? 1.75 : 2);
  R.setPixelRatio(nitidez);

  const S = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 120);
  // Cielo sencillo para los reflejos del mármol y el latón
  {
    const e = new T.Scene(), pm = new T.PMREMGenerator(R);
    const p = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: '#8c8a85', side: T.BackSide })));
    p('#ffffff', 5, 7, 9, -9, 3, 2); p('#ffffff', 2.4, 12, 4, 2, 9.5, 2); p('#ffe9c8', 1.8, 4, 8, 8, 2, 6); p('#3a3a3a', 1, 20, 20, 0, -9.5, 0);
    S.environment = pm.fromScene(e, 0.03).texture; pm.dispose();
  }
  await respiro();
  M = await porPartes(materiales());

  const C = [];
  C.push(await porPartes(sala())); S.add(C[0].g);
  const fuera = { raiz: new T.Group(), piezas: [] };
  const G = gato(); S.add(G.m.g);
  const LUGAR = [[0, 1], [0, 0], [1, 1], [1, 0]]; // sala y recámara arriba, comedor y cocina abajo

  const sol = new T.DirectionalLight('#fff', 3); sol.castShadow = true;
  sol.shadow.mapSize.setScalar(movil ? 1024 : 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; sol.shadow.radius = 3;
  const cielo = new T.HemisphereLight('#fff', '#8a6a4c', 1);
  const foco = new T.SpotLight('#ffc27a', 0, 9, 1.15, 0.85, 1.6); foco.castShadow = true;
  foco.shadow.mapSize.setScalar(movil ? 512 : 1024); foco.shadow.bias = -0.002; foco.shadow.normalBias = 0.03; foco.shadow.radius = 5; foco.shadow.camera.near = 0.3;
  S.add(sol, sol.target, cielo, foco, foco.target);
  const CUATRO = [0, 1, 2, 3], bombillas = CUATRO.map(() => { const p = new T.PointLight('#ffb765', 0, 7.5, 1.7); S.add(p); return p; });

  // Sombra suave debajo de la maqueta: la despega del fondo
  const sombraT = lienzo(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.45, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  sombraT.repeat.set(1, 1);
  const sombras = CUATRO.map(() => { const s = new T.Mesh(new T.PlaneGeometry(W * 1.75, D * 1.9), new T.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false, opacity: 0.55 })); s.rotation.x = -PI / 2; S.add(s); return s; });

  /* Estado */
  const meta = { e: 0, p: 0, hora: 0 }, real = { e: 0, p: 0, hora: 0 };
  let vacia = true, ancho = 1, alto = 1, huecos = [], t = 0, pideSombra = true, vida = 0;
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const L = luzNueva(), L1 = luzNueva(), L2 = luzNueva(), TG = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();
  const CRUDO = new T.Color('#a9aaa6');

  const luzDe = (i, p, o) => {
    if (i === 0) return real.hora < 1 ? luzEntre(LUZ['10am'], LUZ['6pm'], real.hora, o) : luzEntre(LUZ['6pm'], LUZ['10pm'], real.hora - 1, o);
    if (i === 1) return luzEntre(LUZ.medio, LUZ.medio, 0, o);
    if (i === 2) return luzEntre(LUZ.tarde, LUZ.tarde, 0, o);
    if (i === 3) return luzEntre(LUZ['10am'], LUZ.medio, 0.4, o);
    const k = lim((p - 0.5) / 0.42) * 2;
    return k < 1 ? luzEntre(LUZ.medio, LUZ['6pm'], k, o) : luzEntre(LUZ['6pm'], LUZ['10pm'], k - 1, o);
  };

  // Posición de cada cuarto: separados mientras se visitan, juntos al formar la casa
  let abre = 1;
  const lugar = (i, o) => {
    const [x, y] = LUGAR[i], sep = abre * 15;
    return o.set(x * (W + MURO) + (x - 0.5) * sep * 0.66, y * (H + LOSA) + (y - 0.5) * sep * (alto > ancho ? 0.95 : 0.45), 0);
  };
  const distancia = (w, h, hueco) => {
    const tg = Math.tan(cam.fov * PI / 360);
    return max(h / (2 * tg) * (alto / hueco.h), w / (2 * tg) * (alto / hueco.w));
  };
  const VISTA = [{ a: 0.56, b: 0.36 }, { a: 0.46, b: 0.42 }, { a: 0.6, b: 0.4 }, { a: 0.48, b: 0.38 }, { a: 0.26, b: 0.16 }];
  const encuadre = (i, p, o) => {
    const h = huecos[i] || { x: ancho / 2, y: alto / 2, w: ancho * 0.6, h: alto * 0.7 }, v = VISTA[i];
    if (i < 4) { lugar(i, o.t); o.t.x -= 0.02; o.t.y += 1.12; o.d = distancia(6.75, 5.0, h); }
    else { const c = suave(p / 0.4); o.t.set(W / 2 - 0.75 * c, mez(H, H + 0.72, c), 0); o.d = distancia(mez(17, 14.4, c), mez(11, 9.1, c), h); }
    const giro = (p - 0.5) * (i === 4 ? 0.2 : 0.26);
    o.a = v.a + giro; o.b = v.b; o.hx = h.x; o.hy = h.y;
    return o;
  };
  const q1 = { t: new T.Vector3() }, q2 = { t: new T.Vector3() };

  function llegada(m, a, dt) {
    const g = m.g;
    g.visible = a > 0.001;
    if (!g.visible) return;
    let y = 0, sy = 1, s = 1;
    if (m.modo === 'cae') {
      if (a < 0.55) { const u = a / 0.55; y = (1 - u * u) * 2.8; s = mez(0.86, 1, u); }
      else { const u = (a - 0.55) / 0.45; y = u < 0.6 ? 0.07 * sin(PI * u / 0.6) : 0; sy = 1 - 0.09 * sin(PI * u) * (1 - u); }
    } else if (m.modo === 'cuelga') { const u = 1 - Math.pow(1 - a, 3); y = (1 - u) * 1.9; }
    else if (m.modo === 'muro') { s = a < 1 ? mez(0.7, 1, 1 - Math.pow(1 - a, 3)) : 1; }
    else { const u = a - 1; s = max(0.001, 1 + 2.3 * u * u * u + 1.3 * u * u); }
    if (m.salto > 0) { m.salto = max(0, m.salto - dt / 0.5); const u = 1 - m.salto; y += 0.22 * sin(PI * min(1, u / 0.7)) * (u < 0.7 ? 1 : 0); sy *= 1 - 0.08 * sin(PI * lim((u - 0.7) / 0.3)); pideSombra = true; }
    g.position.set(m.base.x, m.base.y + y, m.base.z);
    g.scale.set(s * (2 - sy), s * sy, s * (2 - sy));
    if (m.modo === 'cuelga' && m.nombre === 'lampara' && !quieto) { const amp = 0.012 + 0.16 * (1 - a) + m.salto * 0.1; g.rotation.z = sin(t * 1.5 + m.base.x) * amp; g.rotation.x = cos(t * 1.2 + m.base.x) * amp * 0.6; }
    if (m.nombre === 'lampara' && m.modo === 'cae') g.rotation.z = sin(a * PI) * 0.06;
    if (a < 1) pideSombra = true;
  }

  let cuadro = 0;
  function paso(dt) {
    t += dt; reloj.value = quieto ? 0 : t; vida = min(1, vida + dt / 0.9); cuadro++;
    const k = quieto ? 1 : 1 - Math.exp(-dt * 6.5);
    const antes = real.e + real.p + real.hora;
    real.e += ((quieto ? Math.round(meta.e) : meta.e) - real.e) * k; real.p += (meta.p - real.p) * k; real.hora += (meta.hora - real.hora) * (quieto ? 1 : 1 - Math.exp(-dt * 4));
    if (abs(real.e + real.p + real.hora - antes) > 1e-4) pideSombra = true;
    raton.sx += (raton.x - raton.sx) * (1 - Math.exp(-dt * 4)); raton.sy += (raton.y - raton.sy) * (1 - Math.exp(-dt * 4));

    const i = min(3, floor(real.e)), f = suave(real.e - i), pCasa = real.e > 3.5 ? real.p : 0;
    const enCasa = lim(real.e - 3);
    abre = mez(1, 0.16 * (1 - suave(pCasa / 0.38)), suave(enCasa));

    // Cuartos
    const foc = Math.round(real.e);
    CUATRO.forEach((n) => {
      const c = C[n]; sombras[n].visible = false;
      if (!c) return;
      lugar(n, c.g.position);
      c.g.position.y += quieto ? 0 : sin(t * 0.8 + n) * 0.035 * abre;
      c.g.visible = abs(real.e - n) < 0.97 || real.e > 3.02;
      sombras[n].visible = c.g.visible && abre > 0.02;
      sombras[n].position.set(c.g.position.x + 0.5, c.g.position.y - 0.75, 0.35); sombras[n].material.opacity = 0.5 * lim(abre * 5);
      c.meta = n === 0 ? (vacia ? 0 : 1) : (abs(meta.e - n) < 0.55 || meta.e > n || c.visto ? 1 : 0);
      if (n > 0 && c.meta) c.visto = true;
      if (meta.e > 3.2) c.meta = 1;
      if (quieto) c.t = c.meta * c.dura; else c.t = c.meta ? min(c.dura, c.t + dt) : max(0, c.t - dt * 1.7);
      if (!c.g.visible) return;
      for (const m of c.muebles) {
        const a = lim((c.t - m.orden * 0.11) / 0.8); m.llega = a;
        llegada(m, a, dt);
        if (m.i !== undefined) c.m[m.i].w = m.modo === 'cae' ? suave((a - 0.35) / 0.2) : a;
        if (m.tinte) m.tinte.mat.color.lerp(m.tinte.meta, 1 - Math.exp(-dt * 7));
      }
      const pint = n === 0 ? suave(c.t / c.dura) : 1;
      A.set(0, 0, 0); c.tono ??= c.muro.mat.color.clone();
      c.tono.lerp(c.muro.meta, 1 - Math.exp(-dt * 6));
      c.muro.mat.color.copy(CRUDO).lerp(c.tono, pint);
      if (n === 0) c.piso.material.color.copy(CRUDO).lerp(BLANCO, pint);
    });

    // Azotea, calle y árbol
    fuera.raiz.visible = pCasa > 0.2;
    if (fuera.raiz.visible) for (const m of fuera.piezas) { llegada(m, lim((pCasa - 0.26 - m.orden * 0.028) / 0.13), dt); }

    // Gato: en cada cuarto está en un lugar distinto
    const gc = real.e > 3.75 && pCasa > 0.5 ? 4 : min(3, foc), casa = C[gc] || C[0], pg = casa.gato;
    const listo = gc === 4 ? lim((pCasa - 0.5) / 0.04) : lim((casa.t - casa.dura + 0.35) / 0.35);
    if (gc === 4) { G.m.g.position.set(-2.2, 2 * (H + LOSA), 1.4); G.m.g.rotation.y = 0.5; }
    else { G.m.g.position.copy(casa.g.position).add(A.set(pg[0], pg[1], pg[2])); G.m.g.rotation.y = pg[3]; }
    G.m.salto = max(0, G.m.salto - dt / 0.6);
    const br = sin(PI * (1 - G.m.salto)) * (G.m.salto > 0 ? 1 : 0);
    G.m.g.visible = listo > 0 && (gc < 4 ? casa.g.visible : true); G.m.g.position.y += br * 0.4;
    const eg = suave(listo) * (gc === 4 ? 1.7 : 1.12), re = quieto ? 0 : sin(t * 1.7) * 0.012;
    G.m.g.scale.set(eg * (1 + re), eg * (1 - re * 0.5), eg);
    if (!quieto) { G.cola.rotation.y = sin(t * 1.3) * 0.22 + sin(t * 3.1) * 0.06; G.cabeza.rotation.y = mez(sin(t * 0.37) * 0.35, raton.sx * 0.9, 0.55); G.cabeza.rotation.x = -raton.sy * 0.25; G.cabeza.rotation.z = sin(t * 0.5) * 0.05; }

    // Luz
    luzDe(i, i === 0 ? 0 : real.p, L1); luzDe(min(4, i + 1), i + 1 === 4 ? pCasa : 0, L2); luzEntre(L1, L2, f, L);
    const ap = i === 0 && f < 0.5 ? suave(C[0].t / C[0].dura) : 1;
    encuadre(i, i === meta0() ? real.p : (i < meta.e ? 1 : 0), q1); encuadre(min(4, i + 1), i + 1 === meta0() ? real.p : 0, q2);
    TG.copy(q1.t).lerp(q2.t, f);
    const radio = mez(4.6, 10.5, suave(enCasa));
    sol.color.copy(L.c); sol.intensity = L.i; sol.target.position.copy(TG); sol.position.copy(TG).addScaledVector(L.sol, 22);
    const sc = sol.shadow.camera;
    if (abs(sc.right - radio) > 0.05) { sc.left = -radio; sc.right = radio; sc.top = radio; sc.bottom = -radio; sc.near = 4; sc.far = 42; sc.updateProjectionMatrix(); }
    cielo.color.copy(L.cielo); cielo.intensity = L.ci; S.environmentIntensity = L.amb;
    const lam = L.lam * ap;
    M.papel.emissiveIntensity = lam * 1.25; M.foco.emissiveIntensity = lam * 3.2;
    const cf = C[min(3, foc)] || C[0];
    foco.position.copy(cf.g.position).add(A.set(...cf.luz)); foco.target.position.copy(foco.position).add(A.set(0, -2, 0.05));
    foco.intensity = lam * 46 * (1 - enCasa) * cf.muebles[0].llega;
    C.forEach((c, n) => { bombillas[n].position.copy(c.g.position).add(A.set(c.luz[0], c.luz[1] - 0.05, c.luz[2] + 0.25)); bombillas[n].intensity = c.g.visible ? lam * mez(n === min(3, foc) ? 9 : 0, 15, enCasa) : 0; });

    // Cámara
    const viaje = quieto ? 0 : sin(PI * f) * 0.42, d = mez(q1.d, q2.d, f) * (1 + viaje) * mez(1.09, 1, 1 - Math.pow(1 - vida, 3));
    const qa = quieto ? 0 : 1;
    const a = mez(q1.a, q2.a, f) + qa * (raton.sx * 0.11 + sin(t * 0.35) * 0.018), b = mez(q1.b, q2.b, f) + qa * (-raton.sy * 0.06 + sin(t * 0.27) * 0.01);
    cam.position.set(TG.x + d * sin(a) * cos(b), TG.y + d * sin(b), TG.z + d * cos(a) * cos(b)); cam.near = max(0.5, d - 26); cam.far = d + 40;
    cam.lookAt(TG);
    cam.setViewOffset(ancho, alto, ancho / 2 - mez(q1.hx, q2.hx, f), alto / 2 - mez(q1.hy, q2.hy, f), ancho, alto);

    if (pideSombra || cuadro % 3 === 0) R.shadowMap.needsUpdate = true;
    pideSombra = false;
    R.render(S, cam);
  }
  const BLANCO = new T.Color('#ffffff');
  const meta0 = () => Math.round(meta.e);

  /* Tocar los muebles */
  const rayo = new T.Raycaster(), pt = new T.Vector2();
  function apunta(x, y) {
    pt.set(x / ancho * 2 - 1, 1 - y / alto * 2); rayo.setFromCamera(pt, cam);
    const visibles = [G.m.g, ...C.filter((c) => c.g.visible).map((c) => c.g)].filter((g) => g.visible);
    for (const h of rayo.intersectObjects(visibles, true)) {
      let o = h.object, visto = true, hallado = null;
      for (let k = o; k; k = k.parent) { if (!k.visible) visto = false; if (!hallado && (k.userData.mueble || k.userData.muro)) hallado = k.userData; }
      if (visto && hallado) return hallado;
      if (visto) return null;
    }
    return null;
  }
  const siguiente = (x) => { x.i = (x.i + 1) % x.lista.length; x.meta.set(x.lista[x.i]); };
  const sirve = (u) => u && (u.muro || u.mueble?.tinte || u.mueble?.nombre === 'gato');

  // Los demás cuartos llegan después, ya compilados, para que entrar a uno no dé tirones
  async function completar() {
    for (const f of [comedor, recamara, cocina]) {
      const c = await porPartes(f(), 30); await R.compileAsync(c.g, cam, S);
      S.add(c.g); C.push(c); await respiro();
    }
    const e = await porPartes(exterior(), 30); await R.compileAsync(e.raiz, cam, S);
    S.add(e.raiz); Object.assign(fuera, e);
  }
  await R.compileAsync(S, cam); await respiro();

  return {
    paso, completar,
    medir(w, h, hs) {
      ancho = w; alto = h; huecos = hs; cam.aspect = w / h;
      R.setPixelRatio(nitidez); R.setSize(w, h, false); pideSombra = true;
    },
    bajarNitidez() { if (nitidez <= 1) return false; nitidez = max(1, nitidez - 0.35); R.setPixelRatio(nitidez); R.setSize(ancho, alto, false); return true; },
    ir(e, p, hora) { meta.e = e; meta.p = p; meta.hora = hora; },
    saltar() { Object.assign(real, meta); },
    vaciar(v) { vacia = v; },
    estaVacia: () => vacia,
    raton(x, y) { raton.x = x; raton.y = y; },
    sobre: (x, y) => sirve(apunta(x, y)),
    tocar(x, y) {
      const u = apunta(x, y);
      if (!sirve(u)) return null;
      if (u.mueble) { u.mueble.salto = 1; if (u.mueble.tinte) siguiente(u.mueble.tinte); return u.mueble.nombre; }
      siguiente(u.muro.muro); return 'muro';
    },
    // Cambia muro y muebles del cuarto que se está viendo
    otrosColores() {
      const c = C[min(3, Math.round(real.e))]; if (!c) return; siguiente(c.muro);
      c.muebles.forEach((m, n) => { if (m.tinte) setTimeout(() => { siguiente(m.tinte); m.salto = 1; }, n * 45); });
    },
    info: () => ({ ...R.info.render, nitidez, real: { ...real } }),
  };
}
