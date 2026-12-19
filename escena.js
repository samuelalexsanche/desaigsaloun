// La casa en maqueta de desaigsaloun. Todo se modela por código: no hay fotos ni modelos que descargar.
// Medidas en metros. Cada cuarto es un grupo con su origen al centro del piso.
import * as T from './three.js?v=2';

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

/* ---------- Sombras con penumbra ---------- */
// Nítidas donde el objeto toca y suaves conforme se aleja, como las de una ventana real.
// shadowRadius > 0: cuánto se abre la penumbra; < 0: suavidad fija (lámpara).
function sombrasSuaves(muestras) {
  const k = 'shadowmap_pars_fragment', c = T.ShaderChunk[k];
  if (c.includes('vogel')) return;
  const a = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  T.ShaderChunk[k] = c.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 tx = 1.0 / shadowMapSize;
    float giro = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853; // vogel
    float abre = - shadowRadius;
    if ( shadowRadius > 0.0 ) {
      float suma = 0.0, n = 0.0;
      for ( int i = 0; i < 6; i ++ ) {
        float q = sqrt( ( float( i ) + 0.5 ) / 6.0 ) * 16.0, w = float( i ) * 2.3999632 + giro;
        float z = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( w ), sin( w ) ) * q * tx ) );
        if ( z < shadowCoord.z ) { suma += z; n += 1.0; }
      }
      abre = n < 0.5 ? 1.2 : clamp( ( shadowCoord.z - suma / n ) * shadowRadius, 1.2, 18.0 );
    }
    shadow = 0.0;
    for ( int i = 0; i < ${muestras}; i ++ ) {
      float q = sqrt( ( float( i ) + 0.5 ) / ${muestras}.0 ) * abre, w = float( i ) * 2.3999632 + giro;
      shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( w ), sin( w ) ) * q * tx, shadowCoord.z );
    }
    shadow /= ${muestras}.0;
    ` + c.slice(b);
}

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
// Piso de madera: la misma veta da color, relieve y brillo
const duela = (...a) => { const map = madera(...a); return std('#ffffff', { map, bumpMap: map, bumpScale: 0.25, roughness: 0.6 }); };
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.88, vertexColors: true, ...o });
let M;
function* materiales() {
  const tela = trama();
  // La tela aclara en las orillas, como el terciopelo
  const paño = (c, o) => {
    const m = std(c, { bumpMap: tela, bumpScale: 0.9, roughness: 0.96, ...o });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float orilla = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6);\noutgoingLight += (reflectedLight.indirectDiffuse * 1.5 + reflectedLight.directDiffuse * .5) * orilla;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'pano';
    return m;
  };
  const vetaN = madera(['#7a4a2c', '#87543a', '#6e4126', '#8f5c3b'], '#3a1d0d', 5, 1.1); yield;
  const vetaE = madera(['#c99a66', '#d3a572', '#bf8f5b', '#dab07f'], '#7c4f27', 6, 1.2); yield;
  const verdeT = marmol('#1f4a3b', ['#2f6b54', '#123329', '#3f7d63'], ['#cfe3d6', '#8fbfa6', '#0c231c']); yield;
  const rojoT = marmol('#8e2b2a', ['#a94038', '#6d1c20', '#b9574a'], ['#f3ded3', '#e2a896', '#4a1014']); yield;
  return {
    paño,
    nogal: std('#ffffff', { map: vetaN, roughness: 0.55 }),
    encino: std('#ffffff', { map: vetaE, roughness: 0.6 }),
    grano: lienzo(256, 256, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const v = floor(azar(90, 170)); x.globalAlpha = 0.35; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(azar(w), azar(w), azar(1, 6), azar(1, 3), azar(3), 0, 7); x.fill(); } }, { metros: 0.9, color: false }),
    cristal: std('#dfe9ea', { roughness: 0.04, transparent: true, opacity: 0.13 }),
    cera: std('#f4ead6', { emissive: '#ff9a3c', emissiveIntensity: 0, roughness: 0.6 }),
    llama: std('#ffe2a0', { emissive: '#ffa636', emissiveIntensity: 0, roughness: 1 }),
    mimbre: std('#c39a63', { roughness: 0.9 }),
    paja: std('#d9bd8a', { roughness: 1, side: T.DoubleSide }),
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

const PASOS = [[0.035, 0.26], [0.11, 0.26], [0.26, 0.24]];
const COLA = [];
function* rematar() { while (COLA.length) { yield* COLA[0]; COLA.shift(); } }
const yaRematado = () => { for (const _ of rematar()); };
class Mueble {
  constructor(nombre, pos = [0, 0, 0], giro = 0, modo = 'cae') {
    this.fase = 0; this.t = 0;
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
    g.userData = { tapa: !/Tube|Torus|Plane|Circle/.test(geo.type) && !geo.userData.suelta };
    if (!this.partes.has(mat)) this.partes.set(mat, []);
    this.partes.get(mat).push(g);
    return this;
  }
  en(fase) { this.fase = fase; return this; }
  // Une todo por material. A cada punto le calcula qué tan encerrado está entre las otras piezas
  // y el piso: así se oscurecen las juntas entre cojines, las patas y los rincones.
  fin({ piso = this.base.y < 0.1 && this.modo === 'cae', roce = true } = {}) {
    COLA.push(this.remate(this.partes, piso)); this.partes = new Map(); this.roce = roce;
    return this;
  }
  // Va por pasos: es el cálculo más pesado y no debe trabar el scroll
  *remate(partes, piso) {
    const todas = [...partes].flatMap(([mat, l]) => l.map((g) => { g.computeBoundingBox(); return { g, hoja: mat.side === T.DoubleSide || mat === M.tallo, b: g.boundingBox }; }));
    for (const a of todas) {
      yield;
      const p = a.g.attributes.position, n = a.g.attributes.normal, c = new Float32Array(p.count * 3).fill(1);
      const cerca = a.hoja ? [] : todas.filter((o) => o !== a && !o.hoja && o.g.userData.tapa && o.b.min.x < a.b.max.x + 0.25 && o.b.max.x > a.b.min.x - 0.25 && o.b.min.y < a.b.max.y + 0.25 && o.b.max.y > a.b.min.y - 0.25 && o.b.min.z < a.b.max.z + 0.25 && o.b.max.z > a.b.min.z - 0.25).slice(0, 16)
        .map(({ b }) => [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) * 0.45, (b.max.y - b.min.y) * 0.45, (b.max.z - b.min.z) * 0.45]);
      if (cerca.length || piso) for (let i = 0; i < p.count; i++) {
        if (i % 400 === 399) yield;
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
        let luz = 1;
        for (const [h, f] of PASOS) {
          const qx = x + nx * h, qy = y + ny * h, qz = z + nz * h;
          let d = piso ? qy + 0.02 : h;
          for (const o of cerca) {
            const dx = max(abs(qx - o[0]) - o[3], 0), dy = max(abs(qy - o[1]) - o[4], 0), dz = max(abs(qz - o[2]) - o[5], 0);
            d = min(d, dx * dx + dy * dy + dz * dz < d * d ? Math.sqrt(dx * dx + dy * dy + dz * dz) : d);
          }
          luz -= f * (1 - lim(d / h));
        }
        c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = max(0.3, luz);
      }
      a.g.setAttribute('color', new T.BufferAttribute(c, 3));
    }
    for (const [mat, lista] of partes) {
      yield;
      const m = new T.Mesh(T.mergeGeometries(lista), mat); m.castShadow = !mat.transparent; m.receiveShadow = true;
      this.g.add(m);
    }
  }
  colores(mat, lista) { this.tinte = { mat, lista, i: 0, meta: new T.Color(lista[0]) }; mat.color.set(lista[0]); return this; }
}

const caja = (w, h, d, r = 0.03, s = 2) => new T.RoundedBoxGeometry(w, h, d, s, min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0);
// Cojín relleno: orillas redondas, panza y arrugas leves
function cojin(w, h, d, r = 0.08, { bulto = 0.03, arruga = 0.005, n = 9 } = {}) {
  let g = new T.BoxGeometry(2, 2, 2, n, n, n);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g);
  const p = g.attributes.position, a = w / 2, b = h / 2, c = d / 2, f = azar(20);
  r = min(r, a * 0.98, b * 0.98, c * 0.98);
  const e = (v) => v * (1.42 - 0.42 * v * v), q = (v, m) => max(-m, min(m, v));
  for (let i = 0; i < p.count; i++) {
    const x = e(p.getX(i)), y = e(p.getY(i)), z = e(p.getZ(i));
    P.set(x * a, y * b, z * c); N.set(q(P.x, a - r), q(P.y, b - r), q(P.z, c - r));
    const o = P.clone().sub(N), l = o.length() || 1;
    const ar = arruga * (sin(x * 5 + f + sin(z * 4) * 1.4) * sin(z * 6 + f * 1.3) + 0.5 * sin((x + z * 0.6) * 13 + f));
    P.copy(N).addScaledVector(o, r / l);
    P.x += bulto * 0.4 * x * (1 - y * y) * (1 - z * z); P.y += (bulto * y + ar * abs(y)) * (1 - x * x * 0.9) * (1 - z * z * 0.9); P.z += (bulto * 0.5 * z + ar * abs(z)) * (1 - y * y) * (1 - x * x);
    p.setXYZ(i, P.x, P.y + b, P.z);
  }
  g.computeVertexNormals();
  return g;
}
// Costura que recorre la orilla de un cojín
const vivo = (w, d, y, r = 0.05) => { const a = w / 2, b = d / 2, k = r * 0.3, pts = [[-a + r, -b], [a - r, -b], [a - k, -b + k], [a, -b + r], [a, b - r], [a - k, b - k], [a - r, b], [-a + r, b], [-a + k, b - k], [-a, b - r], [-a, -b + r], [-a + k, -b + k]]; return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, y, z)), true, 'catmullrom', 0.4), 72, 0.0065, 5, true); };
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

function velas(m, lista) {
  for (const [x, y, z, h, r = 0.032] of lista) m.pon(M.cera, cil(r, r, h, 18), [x, y, z]).pon(M.negro, cil(0.002, 0.002, 0.014, 5), [x, y + h, z]).pon(M.llama, bola(0.009, 1, 2.1, 1, 10), [x, y + h + 0.026, z]);
  return m;
}
const copa = (m, x, y, z) => m.pon(M.vidrio, torno([[0, 0], [0.034, 0.002], [0.005, 0.01], [0.004, 0.085], [0.035, 0.115], [0.04, 0.15], [0.03, 0.2], [0.028, 0.2], [0.037, 0.15], [0, 0.1]], 20), [x, y, z]);
function pampas(m, x, y, z, n = 7, alto = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = azar(6.28), k = azar(0.05, 0.16), h = alto * azar(0.75, 1.1);
    m.pon(M.paja, tubo([[x, y, z], [x + cos(a) * k * 0.4, y + h * 0.6, z + sin(a) * k * 0.4], [x + cos(a) * k, y + h, z + sin(a) * k]], 0.003, 8, 4));
    m.pon(M.paja, bola(0.022, 1, 3.6, 1, 8), [x + cos(a) * k, y + h + 0.03, z + sin(a) * k], [sin(a) * 0.3, 0, -cos(a) * 0.3]);
  }
  return m;
}
function pantuflas(m, mat) {
  for (const [x, g] of [[0, 0.15], [0.14, -0.1]]) m.pon(M.paja, caja(0.095, 0.018, 0.25, 0.009, 2), [x, 0, 0], [0, g, 0]).pon(mat, cojin(0.1, 0.06, 0.13, 0.03, { bulto: 0.01, n: 5 }), [x - sin(g) * 0.05, 0.012, -0.055], [0, g, 0]);
  return m;
}
function cesto(m, r = 0.22, h = 0.3) {
  for (let i = 0; i < 12; i++) m.pon(M.mimbre, aro(r * mez(0.82, 1, i / 11), 0.0145, 30), [0, 0.014 + i * h / 12, 0], [PI / 2, 0, 0]);
  return m.pon(M.mimbre, cil(r * 0.8, r * 0.78, 0.02, 24));
}
// Manta que cae sobre un brazo o una orilla: perfil [x, y] y ancho en z
function manta(mat, perfil, ancho) {
  const c = new T.CatmullRomCurve3(perfil.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'catmullrom', 0.3), g = new T.PlaneGeometry(1, 1, 34, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i); c.getPointAt(lim(u), P);
    const cae = abs(u - 0.5) * 2, o = sin(v * 21 + u * 3) * 0.013 * cae + sin(v * 9 + 1) * 0.008;
    p.setXYZ(i, P.x + (u < 0.5 ? -o : o) * cae, P.y + o * (1 - cae) + 0.012, v * ancho * (1 + 0.06 * sin(u * 8)));
  }
  g.computeVertexNormals();
  return [mat, g];
}

/* ---------- El cascarón de cada cuarto ---------- */
// La sombra de contacto se calcula en el piso y los muros: oscurece rincones y lo que queda pegado a un mueble.
const CAJAS = 14;
class Cuarto {
  constructor(nombre, { muro, piso, ventana = [-1.1, 1.3, 0.35, 2.35], fondo }) {
    this.nombre = nombre; this.g = new T.Group(); this.muebles = []; this.t = 0; this.meta = 0;
    this.c = Array.from({ length: CAJAS }, () => new T.Vector3(0, -50, 0));
    this.m = Array.from({ length: CAJAS }, () => new T.Vector4(0, 0, 0, 0));
    this.muro = { mat: this.sombreado(std(muro[0], { roughness: 0.94, bumpMap: M.grano, bumpScale: 0.5 })), lista: muro, i: 0, meta: new T.Color(muro[0]) };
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
    // Zoclo, vidrio y contactos: los detalles que tiene cualquier cuarto de verdad
    if (!fondo) marco.pon(M.yeso, caja(W, 0.11, 0.022, 0.007, 1), [0, 0, -D / 2 + 0.011]);
    marco.pon(M.yeso, caja(0.022, 0.11, D, 0.007, 1), [-W / 2 + 0.011, 0, 0]);
    for (const [y, h] of fondo ? [] : [[0.3, 0.075], [1.12, 0.12]]) marco.pon(M.yeso, caja(0.075, h, 0.012, 0.006, 1), [2.38, y, -D / 2 + 0.006]).pon(M.negro, caja(0.018, 0.022, 0.006, 0.002, 1), [2.38, y + h / 2 - 0.011, -D / 2 + 0.013]);
    marco.pon(M.cristal, new T.PlaneGeometry(z1 - z0, y1 - y0), [x, (y0 + y1) / 2, (z0 + z1) / 2], [0, PI / 2, 0]);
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
    yaRematado();
    // Cajas de contacto a partir del tamaño real de cada mueble
    const b = new T.Box3(), con = this.muebles.filter((m) => m.roce).slice(0, CAJAS);
    this.g.updateMatrixWorld(true);
    con.forEach((m, i) => {
      b.setFromObject(m.g); m.i = i;
      if (m.nombre === 'planta') { b.min.set(m.base.x - 0.24, 0, m.base.z - 0.24); b.max.set(m.base.x + 0.24, 0.4, m.base.z + 0.24); } // solo la maceta: las hojas no tocan nada
      b.getCenter(this.c[i]); b.getSize(P);
      this.m[i].x = P.x / 2 * 0.94; this.m[i].y = P.y / 2; this.m[i].z = P.z / 2 * 0.94;
    });
    // Cada cosa tiene su turno: en la sala depende de la hora; en los demás cuartos, de cuánto llevas ahí
    for (const f of [0, 1, 2]) this.muebles.filter((m) => m.fase === f).forEach((m, i, l) => {
      m.espera = [0, 0.95, 1.9][f] + i * (f ? 0.15 : 0.1);
      m.hora = f ? f - 1 + mez(0.12, 0.86, l.length > 1 ? i / (l.length - 1) : 0) : -1;
    });
    this.lleno = 0; this.edad = 0;
    return this;
  }
}

/* ---------- Los cuatro cuartos ---------- */
function* sala() {
  const c = new Cuarto('sala', {
    muro: ['#2f5f4d', '#c8553d', '#e4dccb', '#27406b'],
    piso: duela(['#b98556', '#c4915f', '#ad7a4c', '#cb9a6a'], '#6b3f1d', 7, 1.6),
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
  s.pon(vino, cojin(2.6, 0.26, 0.98, 0.07, { bulto: 0.004, arruga: 0.002, n: 12 }), [0, 0.13, 0]).pon(vino, cojin(2.6, 0.5, 0.26, 0.11, { bulto: 0.01, n: 12 }), [0, 0.34, -0.36]);
  for (const x of [-1.2, 1.2]) s.pon(vino, cojin(0.27, 0.5, 0.98, 0.11, { bulto: 0.016 }), [x, 0.15, 0]);
  for (const x of [-0.72, 0, 0.72]) {
    s.pon(vino, cojin(0.71, 0.2, 0.74, 0.065, { bulto: 0.022, arruga: 0.007, n: 12 }), [x, 0.37, 0.1]).pon(vino, vivo(0.7, 0.73, 0), [x, 0.545, 0.1]);
    s.pon(vino, cojin(0.7, 0.46, 0.2, 0.085, { bulto: 0.035, arruga: 0.009, n: 12 }), [x, 0.54, -0.19], [-0.17, 0, 0]); yield;
  }
  for (const x of [-1.15, 1.15]) for (const z of [-0.38, 0.38]) s.pon(M.nogal, cil(0.028, 0.02, 0.14, 12), [x, 0, z]);
  s.fin().colores(vino, ['#7c2230', '#2d4a86', '#d9752f', '#e8ddca', '#356b52']); yield;

  const co = new Mueble('cojines', [0.3, 0.55, -1.5]).en(1);
  co.pon(ocre, cojin(0.47, 0.45, 0.13, 0.06, { bulto: 0.05, arruga: 0.01 }), [-0.8, 0.03, 0.03], [-0.32, 0.25, 0.1]);
  co.pon(crema, cojin(0.4, 0.38, 0.12, 0.055, { bulto: 0.045, arruga: 0.01 }), [-0.45, 0.03, 0.13], [-0.38, -0.12, -0.12]);
  const rayas = M.paño('#ffffff', { map: lienzo(128, 128, (x, w) => { x.fillStyle = '#efe4d0'; x.fillRect(0, 0, w, w); x.fillStyle = '#1f4a3b'; for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 12, w); }, { metros: 0.24 }) });
  co.pon(rayas, cojin(0.42, 0.4, 0.12, 0.055, { bulto: 0.045, arruga: 0.01 }), [0.05, 0.03, 0.04], [-0.3, 0.1, 0.05]);
  co.fin({ roce: false }); yield;

  const me = new Mueble('mesa', [0.25, 0.02, -0.08]);
  me.pon(M.verdeM, caja(1.15, 0.07, 0.7, 0.034, 3), [0, 0.34, 0]);
  for (const [x, z] of [[-0.34, -0.12], [0.36, -0.1], [0.02, 0.16]]) me.pon(M.verdeM, cil(0.125, 0.125, 0.34), [x, 0, z]);
  me.fin(); yield;

  const li = new Mueble('libros', [0.25, 0.43, -0.08]).en(1);
  const y = libros(li, 0.3, 0, 0.04, 3);
  li.pon(M.laton, bola(0.045), [0.3, y + 0.045, 0.04]).fin({ roce: false });
  const fr = new Mueble('frutero', [0.25, 0.43, -0.08]).en(1);
  fr.pon(M.yeso, torno([[0, 0], [0.1, 0], [0.15, 0.06], [0.16, 0.1], [0.145, 0.1], [0.12, 0.04], [0, 0.03]]), [-0.3, 0, -0.05]);
  for (const [a, b] of [[-0.34, -0.05], [-0.26, -0.02], [-0.3, -0.1]]) fr.pon(M.hoja2, bola(0.045), [a, 0.075, b]);
  fr.fin({ roce: false }); yield;

  // De noche: velas, copas, manta, repisa, mesita con lámpara, cesto y pantuflas
  const ve = velas(new Mueble('velas', [0.25, 0.43, -0.08]).en(2).pon(M.laton, cil(0.17, 0.17, 0.012, 36), [0, 0, 0.16]), [[-0.05, 0.012, 0.15, 0.13], [0.05, 0.012, 0.11, 0.085, 0.038], [0.05, 0.012, 0.21, 0.06, 0.036]]).fin({ roce: false });
  const cp = new Mueble('copas', [0.25, 0.43, -0.08]).en(2); copa(cp, -0.12, 0, -0.2); copa(cp, 0.02, 0, -0.23); cp.fin({ roce: false });
  const punto = M.paño('#ffffff', { side: T.DoubleSide, map: lienzo(128, 128, (x, w) => { x.fillStyle = '#e8d7b4'; x.fillRect(0, 0, w, w); x.fillStyle = '#c9663d'; x.fillRect(0, 12, w, 10); x.fillRect(0, 30, w, 4); x.fillStyle = 'rgba(90,60,30,.25)'; for (let i = 0; i < w; i += 5) x.fillRect(i, 0, 1.5, w); }, { metros: 0.3 }) });
  const ma = new Mueble('manta', [-0.9, 0, -1.4]).en(2); ma.pon(...manta(punto, [[-0.165, 0.24], [-0.165, 0.5], [-0.13, 0.64], [0, 0.675], [0.14, 0.64], [0.19, 0.585], [0.42, 0.6]], 0.52)).fin({ piso: false, roce: false }); yield;
  const rp = new Mueble('repisa', [1.83, 1.2, -D / 2 + 0.12], 0, 'muro').en(2);
  for (const h of [0, 0.5]) rp.pon(M.nogal, caja(1.02, 0.035, 0.22, 0.006, 1), [0, h, 0]);
  for (const x of [-0.4, 0.4]) rp.pon(M.laton, caja(0.014, 0.56, 0.014, 0.004, 1), [x, -0.03, 0.09]).pon(M.laton, caja(0.014, 0.56, 0.014, 0.004, 1), [x, -0.03, -0.09]);
  for (let i = 0, x = -0.34; i < 9; i++) { const g = azar(0.024, 0.045), h = azar(0.19, 0.27); rp.pon(M.libros[floor(azar(6))], caja(g, h, azar(0.13, 0.17), 0.004, 1), [x + g / 2, 0.035, 0], [0, 0, i === 8 ? -0.16 : 0]); x += g + 0.003; }
  rp.pon(M.barro, torno([[0, 0], [0.06, 0], [0.09, 0.07], [0.07, 0.16], [0.035, 0.2], [0.04, 0.23], [0.03, 0.23], [0, 0.19]]), [0.25, 0.035, 0]);
  rp.pon(M.yeso, torno([[0, 0], [0.05, 0], [0.07, 0.1], [0.03, 0.2], [0.026, 0.2], [0, 0.18]]), [-0.27, 0.535, 0]); pampas(rp, -0.27, 0.7, 0, 7, 0.28);
  libros(rp, 0.12, 0.535, 0, 4); rp.pon(M.laton, aro(0.06, 0.012, 28), [0.36, 0.6, 0]);
  rp.fin({ roce: false }); yield;
  const mt = new Mueble('mesita', [-1.4, 0, -1.72]).en(2);
  mt.pon(M.nogal, cil(0.24, 0.24, 0.03, 40), [0, 0.5, 0]).pon(M.nogal, cil(0.03, 0.03, 0.5, 14)).pon(M.nogal, cil(0.15, 0.17, 0.025, 32));
  mt.pon(M.verdeM, torno([[0, 0], [0.07, 0], [0.1, 0.07], [0.07, 0.16], [0.02, 0.2], [0.012, 0.26], [0, 0.26]], 32), [0, 0.53, 0]).pon(M.papel, torno([[0.18, 0], [0.12, 0.2], [0.117, 0.2], [0.176, 0]], 36), [0, 0.74, 0]).pon(M.foco, bola(0.045, 1, 1, 1, 12), [0, 0.81, 0]);
  mt.fin(); yield;
  const ce = cesto(new Mueble('cesto', [-1.95, 0, 1.62]).en(2)); ce.pon(crema, cojin(0.3, 0.2, 0.28, 0.09, { bulto: 0.04, arruga: 0.02 }), [0, 0.18, 0], [0.2, 0.5, 0.1]).pon(ocre, cojin(0.2, 0.16, 0.24, 0.07, { bulto: 0.03, arruga: 0.02 }), [0.06, 0.27, 0.03], [-0.2, 0, 0.3]).fin();
  const pf = pantuflas(new Mueble('pantuflas', [1.0, 0.026, -0.72], 0.25).en(2), crema).fin({ roce: false }); yield;

  // Reloj de pared: las manecillas siguen la hora de la página
  const rl = new Mueble('reloj', [-1.35, 2.02, -D / 2 + 0.03], 0, 'muro');
  rl.pon(M.nogal, new T.CylinderGeometry(0.23, 0.23, 0.04, 48), [0, 0, 0], [PI / 2, 0, 0]).pon(M.yeso, new T.CylinderGeometry(0.205, 0.205, 0.006, 48), [0, 0, 0.022], [PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) rl.pon(M.negro, caja(0.008, i % 3 ? 0.018 : 0.034, 0.004, 0.001, 1), [sin(i * PI / 6) * 0.178, cos(i * PI / 6) * 0.178 - 0.012, 0.027], [0, 0, -i * PI / 6]);
  rl.fin({ roce: false });
  c.manecillas = [[0.014, 0.1], [0.009, 0.155]].map(([g, l], i) => { const k = new Mueble('reloj', [0, 0, 0.03 + i * 0.005]).pon(i ? M.laton : M.negro, caja(g, l, 0.004, 0.001, 1), [0, -0.015, 0]).fin({ piso: false, roce: false }); rl.g.add(k.g); return k.g; });

    const b = new Mueble('butaca', [-1.6, 0, 0.55], 1.25);
  b.en(1).pon(ocre, cil(0.44, 0.42, 0.24, 36), [0, 0.12, 0]).pon(ocre, bola(0.4, 1, 0.26, 1, 28), [0, 0.4, 0.02]);
  for (let i = 0; i < 11; i++) { const a = mez(-1.75, 1.75, i / 10); b.pon(ocre, cojin(0.19, 0.44 + 0.16 * cos(a * 0.9), 0.15, 0.07, { bulto: 0.012, arruga: 0.003, n: 6 }), [sin(a) * 0.41, 0.17, -cos(a) * 0.41], [0.08, -a, 0]); }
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
  q.en(1).pon(M.nogal, caja(1.6, 1.08, 0.05, 0.008, 1)).pon(std('#fff', { map: arte }), new T.PlaneGeometry(1.5, 1), [0, 0.54, 0.028]);
  q.fin({ roce: false }); yield;
  const pu = new Mueble('puf', [1.85, 0, 0.75]);
  const ver = M.paño('#4f7f6a');
  pu.en(1).pon(ver, cojin(0.64, 0.37, 0.64, 0.14, { bulto: 0.03, arruga: 0.008, n: 14 })).pon(ver, vivo(0.6, 0.6, 0.18, 0.14)).fin().colores(ver, ['#4f7f6a', '#c9663d', '#efe4d0', '#7c2230']); yield;

  const lino = mecer(M.paño('#efe6d6', { side: T.DoubleSide }), 'transformed.x+=0.; transformed.z+=sin(uT*.8+position.x*5.)*.05*(1.-smoothstep(0.,2.3,position.y));');
  const c1 = cortina(lino, 0.75, 2.4).fin({ piso: false, roce: false }), c2 = cortina(lino, 0.75, 2.4).fin({ piso: false, roce: false }); yield;
  for (const [k, z] of [[c1, -1.25], [c2, 1.5]]) { k.modo = 'cuelga'; k.base.set(-W / 2 + 0.13, 0.05, z); k.giro = PI / 2; k.g.rotation.y = PI / 2; k.g.position.copy(k.base); }
  const riel = new Mueble('riel', [-W / 2 + 0.13, 2.47, 0.1], 0, 'muro').pon(M.laton, cil(0.014, 0.014, 3.7, 10), [0, 0, -1.85], [PI / 2, 0, 0]).fin({ roce: false }); yield;
  c.luz = [0.99, 1.62, -0.45];
  c.gato = [1.02, 0.585, -1.38, -0.5]; c.posa = s; c.lampara = l;
  yield;
  return c.mete(alf, s, riel, c1, c2, me, l, rl, p, b, q, co, fr, li, pu, mt, rp, ma, ve, cp, ce, pf).cierra();
}

function* comedor() {
  const c = new Cuarto('comedor', {
    muro: ['#d99a1c', '#b9472f', '#eadfca', '#3d6b58'],
    piso: std('#ffffff', { map: mosaico('#ead9b8', '#b65b37', '#274a3d'), roughness: 0.45 }),
  });
  yield;
  const t = new Mueble('mesa', [0.25, 0, 0.1]);
  t.pon(M.nogal, cil(0.98, 0.94, 0.06, 56), [0, 0.7, 0]).pon(M.nogal, torno([[0, 0], [0.42, 0], [0.42, 0.05], [0.2, 0.1], [0.13, 0.3], [0.16, 0.55], [0.34, 0.7], [0, 0.7]], 36));
  t.fin(); yield;
  const sv = new Mueble('servicio', [0.25, 0.76, 0.1]).en(2), fl = new Mueble('frutero', [0.25, 0.76, 0.1]).en(2);
  fl.pon(M.yeso, torno([[0, 0], [0.13, 0], [0.24, 0.1], [0.26, 0.13], [0.24, 0.13], [0.12, 0.03], [0, 0.025]], 32), [0.02, 0, 0]);
  for (const [a, b, y] of [[-0.07, 0.02, 0.12], [0.09, 0.04, 0.12], [0, -0.09, 0.12], [0.02, 0.1, 0.13], [0.01, 0.01, 0.19]]) fl.pon(M.hoja2, bola(0.062, 1.1, 0.95, 1, 14), [a, y, b]);
  fl.fin({ roce: false });
  const lino = M.paño('#efe4d0');
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.5, x = cos(a) * 0.68, z = sin(a) * 0.68;
    sv.pon(lino, caja(0.4, 0.006, 0.3, 0.002, 1), [x, 0, z], [0, PI / 2 - a, 0]).pon(M.yeso, torno([[0, 0], [0.1, 0], [0.155, 0.016], [0.152, 0.02], [0.1, 0.007], [0, 0.007]], 32), [x, 0.006, z]).pon(M.barro, torno([[0, 0], [0.07, 0], [0.105, 0.014], [0.102, 0.018], [0.07, 0.006], [0, 0.006]], 28), [x, 0.015, z]);
    for (const k of [-1, 1]) sv.pon(M.laton, caja(0.012, 0.004, 0.17, 0.002, 1), [cos(a + k * 0.27) * 0.68, 0.007, sin(a + k * 0.27) * 0.68], [0, PI / 2 - a, 0]);
    copa(sv, cos(a + 0.36) * 0.52, 0, sin(a + 0.36) * 0.52);
  }
  sv.fin({ roce: false });
  const vl = velas(new Mueble('velas', [0.25, 0.76, 0.1]).en(2), [[-0.3, 0, 0.12, 0.2, 0.014], [0.3, 0, -0.14, 0.24, 0.014]]);
  for (const [x, z] of [[-0.3, 0.12], [0.3, -0.14]]) vl.pon(M.laton, cil(0.02, 0.05, 0.03, 24), [x, 0, z]);
  vl.fin({ roce: false }); yield;

  // Cuatro sillas, todas distintas
  const silla = (n, ang, col, lista) => {
    const m = new Mueble('silla', [0.25 + cos(ang) * 1.14, 0, 0.1 + sin(ang) * 1.14], PI / 2 - ang + PI);
    const te = col ? M.paño(col) : M.encino, md = n % 2 ? M.encino : M.nogal;
    for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.19], [0.19, -0.19]]) m.pon(n === 2 ? M.negro : md, tubo([[x * 1.12, 0, z * 1.15], [x, 0.44, z]], 0.018, 2, 8));
    m.pon(te, col ? cojin(0.47, 0.075, 0.45, 0.035, { bulto: 0.014, arruga: 0.002, n: 8 }) : caja(0.46, 0.04, 0.44, 0.018, 3), [0, 0.435, 0]);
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

  const cr = new Mueble('credenza', [0.5, 0, -1.9]).en(1);
  cr.pon(M.encino, caja(2.2, 0.55, 0.46, 0.03, 2), [0, 0.2, 0]);
  for (const x of [-0.73, 0, 0.73]) { cr.pon(M.encino, caja(0.69, 0.48, 0.02, 0.008, 1), [x, 0.235, 0.232]); cr.pon(M.laton, bola(0.018, 1, 1, 1, 10), [x + 0.27, 0.48, 0.258]); }
  for (const x of [-0.95, 0.95]) for (const z of [-0.16, 0.16]) cr.pon(M.negro, cil(0.017, 0.013, 0.2, 10), [x, 0, z]);
  cr.pon(M.barro, torno([[0, 0], [0.09, 0], [0.15, 0.12], [0.12, 0.28], [0.05, 0.36], [0.06, 0.42], [0.045, 0.42], [0.04, 0.35], [0, 0.35]]), [-0.75, 0.75, 0]);
  cr.pon(M.yeso, torno([[0, 0], [0.07, 0], [0.11, 0.1], [0.06, 0.22], [0.035, 0.3], [0.03, 0.3], [0, 0.28]]), [-0.45, 0.75, 0.04]);
  libros(cr, 0.75, 0.75, 0, 5); pampas(cr, -0.75, 1.1, 0, 8, 0.34); cr.fin(); yield;

  const es = new Mueble('espejo', [0.5, 1.75, -D / 2 + 0.03], 0, 'muro').en(1);
  es.pon(M.laton, aro(0.48, 0.028, 56)).pon(std('#d9dfdc', { metalness: 1, roughness: 0.06 }), new T.CylinderGeometry(0.47, 0.47, 0.02, 56), [0, 0, 0], [PI / 2, 0, 0]).fin({ roce: false }); yield;

  const p = new Mueble('planta', [2.05, 0, -1.75]).en(1);
  p.pon(M.yeso, torno([[0, 0], [0.16, 0], [0.22, 0.2], [0.2, 0.4], [0.17, 0.4], [0.17, 0.34], [0, 0.34]]));
  p.pon(M.nogal, tubo([[0, 0.3, 0], [0.04, 0.8, 0.02], [-0.02, 1.25, 0]], 0.022, 12, 7));
  planta(p, 22, 0.95, 0.3, 0.14, mecer(M.hoja2, 'transformed.x+=sin(uT+position.y*3.)*.02*max(position.y-.8,0.);'), 0.95); p.fin(); yield;
  c.luz = [0.25, 1.55, 0.1];
  c.gato = [-1.55, 0.0, 1.25, 0.7]; c.posa = t; c.lampara = la;
  yield;
  return c.mete(t, ...si, la, cr, es, p, sv, fl, vl).cierra();
}

function* recamara() {
  const c = new Cuarto('recamara', {
    muro: ['#34528f', '#b7664a', '#e6ddcd', '#3d6b58'],
    piso: duela(['#8d6242', '#996d4b', '#80573a', '#a37753'], '#472811', 7, 1.6),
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
  ca.pon(M.nogal, caja(1.96, 0.2, 2.14, 0.03, 2), [0, 0.1, 0]).pon(lino, cojin(1.86, 0.26, 2.04, 0.08, { bulto: 0.01, n: 12 }), [0, 0.28, 0]);
  ca.pon(lino, cojin(2.02, 0.2, 1.45, 0.08, { bulto: 0.03, arruga: 0.013, n: 18 }), [0, 0.41, 0.33]).pon(lino, cojin(2.04, 0.12, 0.36, 0.055, { bulto: 0.015, arruga: 0.01, n: 14 }), [0, 0.54, -0.28]); yield;
  ca.pon(vino, cojin(2.08, 0.17, 0.64, 0.07, { bulto: 0.022, arruga: 0.012, n: 15 }), [0, 0.49, 0.66]); yield;
  for (const x of [-0.46, 0.46]) ca.pon(lino, cojin(0.78, 0.46, 0.18, 0.08, { bulto: 0.06, arruga: 0.012, n: 12 }), [x, 0.5, -0.82], [-0.42, 0, 0]);
  const oc = M.paño('#dfa722'), cj = new Mueble('cojines', [0.3, 0.02, -0.92]).en(1);
  for (const x of [-0.32, 0.34]) cj.pon(oc, cojin(0.5, 0.36, 0.14, 0.065, { bulto: 0.05, arruga: 0.01 }), [x, 0.54, -0.55], [-0.5, 0.06, 0]);
  cj.modo = 'cae'; cj.fin({ piso: false, roce: false });
  for (const x of [-0.88, 0.88]) for (const z of [-0.95, 0.95]) ca.pon(M.nogal, cil(0.03, 0.025, 0.12, 10), [x, 0, z]);
  ca.fin().colores(vino, ['#8c2f36', '#dfa722', '#356b52', '#c9663d']); yield;

  const buro = (x, pila) => {
    const m = new Mueble('buro', [x, 0, -1.72]).en(1);
    m.pon(M.nogal, cil(0.25, 0.25, 0.42, 36), [0, 0.04, 0]).pon(M.laton, cil(0.255, 0.255, 0.02, 36), [0, 0.46, 0]);
    m.pon(M.barro, torno([[0, 0], [0.08, 0], [0.1, 0.07], [0.05, 0.15], [0.02, 0.22], [0, 0.22]]), [0, 0.48, 0]);
    m.pon(M.papel, torno([[0.17, 0], [0.11, 0.22], [0.105, 0.22], [0.165, 0]], 32), [0, 0.66, 0]).pon(M.foco, bola(0.05, 1, 1, 1, 12), [0, 0.74, 0]);
    if (pila) libros(m, 0.02, 0.48, 0.17, 2);
    return m.fin();
  };
  const ba = new Mueble('banca', [0.3, 0.02, 0.62]).en(1);
  const tb = M.paño('#e0b98c');
  ba.pon(tb, cojin(1.35, 0.15, 0.42, 0.06, { bulto: 0.02, n: 12 }), [0, 0.3, 0]).pon(tb, vivo(1.34, 0.41, 0.375));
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
  const pf = pantuflas(new Mueble('pantuflas', [1.62, 0.026, -0.35], -0.5).en(2), vino).fin({ roce: false });
  const ch = new Mueble('charola', [-0.1, 0.665, -0.42], 0.2).en(2); ch.pon(M.encino, caja(0.46, 0.022, 0.3, 0.01, 2)).pon(M.barro, torno([[0, 0], [0.035, 0], [0.045, 0.075], [0.04, 0.075], [0.032, 0.01], [0, 0.01]], 24), [-0.13, 0.022, 0.03]); libros(ch, 0.09, 0.022, 0, 2); ch.fin({ roce: false });
  const mb = new Mueble('manta', [0.75, 0, 0.62]).en(2);
  mb.pon(M.paño('#ead9b8'), cojin(0.4, 0.09, 0.36, 0.04, { bulto: 0.012, arruga: 0.012, n: 12 }), [0, 0.475, 0]).pon(vino, cojin(0.34, 0.06, 0.3, 0.028, { bulto: 0.01, arruga: 0.01 }), [0, 0.565, 0]).fin({ piso: false, roce: false });
  const ct = cesto(new Mueble('cesto', [2.1, 0, 0.75]).en(2)); pampas(ct, 0, 0.1, 0, 12, 0.75); ct.fin(); yield;
  c.gato = [0.75, 0.66, -0.2, 0.4]; c.posa = ca;
  const bu = [buro(-1.02, true), buro(1.62, false)]; c.lampara = bu[1];
  yield;
  return c.mete(cab, tap, ca, riel, c1, c2, ...bu, cj, ba, p, ch, mb, pf, ct).cierra();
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
  // Olla, tablas, aceite y utensilios
  const ol = new Mueble('olla', [0, 0, -1.9]).en(2);
  ol.pon(M.barro, torno([[0, 0], [0.13, 0], [0.15, 0.08], [0.14, 0.16], [0.145, 0.17], [0.05, 0.2], [0, 0.2]]), [1.13, 0.93, -0.1]).pon(M.barro, bola(0.022, 1, 1, 1, 10), [1.13, 1.14, -0.1]);
  ol.pon(M.encino, caja(0.28, 0.4, 0.022, 0.01, 2), [0.45, 0.905, -0.24], [-0.1, 0, 0]).pon(M.nogal, caja(0.2, 0.3, 0.02, 0.01, 2), [0.62, 0.905, -0.2], [-0.12, 0, 0]);
  ol.pon(M.yeso, cil(0.055, 0.05, 0.13, 20), [1.78, 0.905, -0.1]); for (let i = 0; i < 5; i++) ol.pon(M.encino, tubo([[1.78, 0.95, -0.1], [1.78 + azar(-0.07, 0.07), 1.2 + azar(0.06), -0.1 + azar(-0.05, 0.05)]], 0.007, 2, 6));
  ol.pon(M.vidrio, torno([[0, 0], [0.035, 0], [0.037, 0.14], [0.014, 0.19], [0.014, 0.24], [0, 0.24]], 18), [0.85, 0.905, -0.12]).pon(M.encino, cil(0.011, 0.011, 0.025, 10), [0.85, 1.145, -0.12]);
  ol.fin({ piso: false, roce: false });
  g.fin().colores(verde, ['#234a3c', '#27406b', '#7c2230', '#c9983a']); yield;

  const al = new Mueble('alacena', [-1.98, 0, -1.87]);
  al.pon(verde, caja(0.98, 2.35, 0.64, 0.012, 1));
  for (const x of [-0.24, 0.24]) { al.pon(verde, caja(0.465, 2.2, 0.022, 0.01, 1), [x, 0.1, 0.32]); al.pon(M.laton, caja(0.018, 0.42, 0.024, 0.008, 1), [x > 0 ? 0.06 : -0.06, 1, 0.345]); }
  al.fin(); yield;

  const re = new Mueble('repisa', [0.55, 1.62, -D / 2 + 0.14], 0, 'muro').en(1);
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
  const ta = new Mueble('fruta', [0.35, 0, 0.35]).en(2);
  ta.pon(M.encino, torno([[0, 0], [0.12, 0], [0.24, 0.09], [0.25, 0.12], [0.23, 0.12], [0.11, 0.03], [0, 0.025]], 30), [-0.55, 0.94, 0]);
  for (const [x, z, k] of [[-0.64, 0, 1], [-0.48, 0.05, 1], [-0.55, -0.08, 0], [-0.55, 0.1, 0]]) ta.pon(k ? M.libros[5] : M.hoja2, bola(0.07, 1, 0.94, 1, 16), [x, 1.05, z]);
  const pn = new Mueble('pan', [0.35, 0.94, 0.35]).en(2);
  pn.pon(M.nogal, caja(0.46, 0.024, 0.27, 0.011, 2), [0.02, 0, 0.12], [0, 0.18, 0]).pon(std('#b9773a', { roughness: 0.9 }), cojin(0.25, 0.1, 0.12, 0.05, { bulto: 0.012, arruga: 0.005 }), [-0.04, 0.024, 0.12], [0, 0.3, 0]);
  for (let i = 0; i < 3; i++) pn.pon(std('#e9c791', { roughness: 1 }), caja(0.018, 0.085, 0.1, 0.008, 2), [0.13 + i * 0.026, 0.026, 0.1], [0, 0.3, -0.35 - i * 0.25]);
  pn.pon(M.laton, caja(0.02, 0.004, 0.17, 0.001, 1), [0.2, 0.026, 0.19], [0, 1.2, 0]).pon(M.negro, caja(0.024, 0.016, 0.1, 0.006, 1), [0.32, 0.026, 0.235], [0, 1.2, 0]).fin({ roce: false });
  ta.fin({ piso: false, roce: false }); is.fin(); yield;

  const banco = (x, k) => {
    const m = new Mueble('banco', [x, 0, 1.22]).en(1), a = M.paño(k);
    m.pon(a, cil(0.2, 0.19, 0.05, 32), [0, 0.62, 0]).pon(a, bola(0.198, 1, 0.22, 1, 28), [0, 0.67, 0]);
    for (let i = 0; i < 4; i++) { const r = i * PI / 2 + PI / 4; m.pon(M.negro, tubo([[cos(r) * 0.22, 0, sin(r) * 0.22], [cos(r) * 0.13, 0.63, sin(r) * 0.13]], 0.012, 2, 8)); }
    return m.pon(M.negro, aro(0.185, 0.009, 28), [0, 0.24, 0], [PI / 2, 0, 0]).fin().colores(a, [k, '#7c2230', '#27406b', '#efe4d0']);
  };
  const cuelga = (x) => {
    const m = new Mueble('lampara', [x, 1.72, 0.35], 0, 'cuelga');
    m.pon(M.laton, torno([[0.025, 0.24], [0.05, 0.22], [0.09, 0.12], [0.2, 0.02], [0.205, 0], [0.19, 0.01], [0.08, 0.11], [0, 0.2]], 36)).pon(M.foco, bola(0.06, 1, 1, 1, 14), [0, 0.05, 0]);
    return m.pon(M.negro, cil(0.007, 0.007, 1.1, 6), [0, 0.22, 0]).fin({ roce: false });
  };
  c.luz = [0.35, 1.55, 0.35];
  c.gato = [0.98, 0.94, 0.42, 0.5]; c.posa = is; const cu = [cuelga(-0.2), cuelga(0.9)]; c.lampara = cu[0];
  yield;
  return c.mete(al, g, is, ...cu, re, banco(-0.1, '#dfa722'), banco(0.85, '#dfa722'), ol, ta, pn).cierra();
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
  yaRematado();
  m.g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { m, cabeza: ca.g, cola: co.g };
}

/* ---------- Luz por hora ---------- */
const LUZ = {
  '10am': { sol: [-1, 0.86, 0.5], c: '#ffedcf', i: 2.9, cielo: '#e6eef0', ci: 1.9, amb: 0.8, lam: 0 },
  medio: { sol: [-0.75, 1, 0.8], c: '#fff3dc', i: 2.7, cielo: '#e8eff0', ci: 1.8, amb: 0.8, lam: 0.12 },
  '6pm': { sol: [-1, 0.4, 0.42], c: '#ff9440', i: 4.0, cielo: '#efb596', ci: 1.6, amb: 0.6, lam: 0.4 },
  tarde: { sol: [-1, 0.52, 0.62], c: '#ffb070', i: 2.4, cielo: '#a9badc', ci: 1.4, amb: 0.6, lam: 0.6 },
  '10pm': { sol: [-0.8, 1, 0.5], c: '#86a5e8', i: 0.55, cielo: '#34466f', ci: 0.8, amb: 0.2, lam: 1 },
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
  const pausa = async () => { if (performance.now() - t > 6) { await new Promise((ok) => setTimeout(ok, descanso)); t = performance.now(); } };
  for (;;) {
    const { done, value } = g.next();
    for (const _ of rematar()) await pausa();
    if (done) return value;
    await pausa();
  }
}

export async function crearEscena(lienzoEl, { quieto = false, movil = false } = {}) {
  const R = new T.WebGLRenderer({ canvas: lienzoEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace;
  sombrasSuaves(movil ? 9 : 18);
  R.toneMapping = T.AgXToneMapping; R.toneMappingExposure = 1.55;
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
  sol.shadow.mapSize.setScalar(movil ? 1024 : 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; 
  const cielo = new T.HemisphereLight('#fff', '#8a6a4c', 1);
  const foco = new T.SpotLight('#ffc27a', 0, 9, 1.15, 0.85, 1.6); foco.castShadow = true;
  foco.shadow.mapSize.setScalar(movil ? 512 : 1024); foco.shadow.bias = -0.002; foco.shadow.normalBias = 0.03; foco.shadow.radius = movil ? -4 : -8; foco.shadow.camera.near = 0.3;
  S.add(sol, sol.target, cielo, foco, foco.target);
  const CUATRO = [0, 1, 2, 3], bombillas = CUATRO.map(() => { const p = new T.PointLight('#ffb765', 0, 7.5, 1.7); S.add(p); return p; });

  // Sombra suave debajo de la maqueta: la despega del fondo
  const sombraT = lienzo(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.45, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  sombraT.repeat.set(1, 1);
  const sombras = CUATRO.map(() => { const s = new T.Mesh(new T.PlaneGeometry(W * 1.75, D * 1.9), new T.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false, opacity: 0.55 })); s.rotation.x = -PI / 2; S.add(s); return s; });

  // Polvo fino flotando en la luz de la ventana
  const pg = new T.BufferGeometry(), pp = new Float32Array(90 * 3);
  for (let i = 0; i < 90; i++) pp.set([azar(-2.4, 1.2), azar(0.15, 2.3), azar(-1.5, 1.9)], i * 3);
  pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  const polvo = new T.Points(pg, mecer(new T.PointsMaterial({ color: '#fff0d0', size: 0.016, transparent: true, opacity: 0, depthWrite: false }), 'transformed+=vec3(sin(uT*.23+position.y*9.),sin(uT*.17+position.x*7.),cos(uT*.2+position.z*8.))*.14;'));
  polvo.frustumCulled = false; S.add(polvo);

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
    const k = quieto ? 1 : 1 - Math.exp(-dt * 9);
    const antes = real.e + real.p + real.hora;
    real.e += ((quieto ? Math.round(meta.e) : meta.e) - real.e) * k; real.p += (meta.p - real.p) * k; real.hora += (meta.hora - real.hora) * (quieto ? 1 : 1 - Math.exp(-dt * 6));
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
      c.edad = c.meta ? c.edad + dt * (meta.e > 3.2 ? 4 : 1) : 0;
      c.lleno = quieto ? c.meta : lim(c.lleno + (c.meta ? dt / 1.4 : -dt));
      if (!c.g.visible) return;
      for (const m of c.muebles) {
        const toca = c.meta && (quieto || c.edad >= (n === 0 && m.fase ? 0 : m.espera)) && (n > 0 || real.hora >= m.hora);
        m.t = quieto ? +toca : lim(m.t + (toca ? dt / 0.75 : -dt / 0.45));
        const a = m.llega = m.t;
        llegada(m, a, dt);
        if (m.i !== undefined) c.m[m.i].w = m.modo === 'cae' ? suave((a - 0.35) / 0.2) : a;
        if (m.tinte) m.tinte.mat.color.lerp(m.tinte.meta, 1 - Math.exp(-dt * 7));
      }
      const pint = n === 0 ? suave(c.lleno) : 1;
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
    const listo = gc === 4 ? lim((pCasa - 0.5) / 0.04) : lim((casa.posa.llega - 0.8) / 0.2);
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
    const ap = i === 0 && f < 0.5 ? suave(C[0].lleno) : 1;
    encuadre(i, i === meta0() ? real.p : (i < meta.e ? 1 : 0), q1); encuadre(min(4, i + 1), i + 1 === meta0() ? real.p : 0, q2);
    TG.copy(q1.t).lerp(q2.t, f);
    const radio = mez(4.6, 10.5, suave(enCasa));
    sol.color.copy(L.c); sol.intensity = L.i; sol.target.position.copy(TG); sol.position.copy(TG).addScaledVector(L.sol, 22);
    const sc = sol.shadow.camera;
    if (abs(sc.right - radio) > 0.05) { sc.left = -radio; sc.right = radio; sc.top = radio; sc.bottom = -radio; sc.near = 4; sc.far = 42; sc.updateProjectionMatrix(); sol.shadow.radius = 38 * 0.05 * sol.shadow.mapSize.x / (2 * radio); }
    cielo.color.copy(L.cielo); cielo.intensity = L.ci; S.environmentIntensity = L.amb;
    const lam = L.lam * ap;
    M.papel.emissiveIntensity = lam * 1.25; M.foco.emissiveIntensity = lam * 3.2;
    const titila = quieto ? 1 : 1 + 0.16 * sin(t * 11) * sin(t * 7.3); M.llama.emissiveIntensity = (0.6 + lam * 5) * titila; M.cera.emissiveIntensity = lam * 0.35 * titila;
    const hr = real.hora < 1 ? 10 + real.hora * 8 : 18 + (real.hora - 1) * 4, [mh, mm] = C[0].manecillas; mh.rotation.z = -hr / 12 * 2 * PI; mm.rotation.z = -hr * 2 * PI;
    polvo.visible = C[0].g.visible && !quieto; polvo.position.copy(C[0].g.position); polvo.material.opacity = 0.5 * lim(L.i / 4) * (1 - enCasa);
    const cf = C[min(3, foc)] || C[0];
    foco.position.copy(cf.g.position).add(A.set(...cf.luz)); foco.target.position.copy(foco.position).add(A.set(0, -2, 0.05));
    foco.intensity = lam * 46 * (1 - enCasa) * cf.lampara.llega;
    C.forEach((c, n) => { bombillas[n].position.copy(c.g.position).add(A.set(c.luz[0], c.luz[1] - 0.05, c.luz[2] + 0.25)); bombillas[n].intensity = c.g.visible ? lam * c.lampara.llega * mez(n === min(3, foc) ? 9 : 0, 15, enCasa) : 0; });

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
