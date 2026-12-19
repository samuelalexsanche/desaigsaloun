// desaigsaloun. El scroll lleva la cámara por la casa; la escena vive en escena.js.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (t) => { t = lim(t); return t * t * (3 - 2 * t); };

const lienzo = $('#casa'), rotulo = $('.rotulo'), contacto = $('#contacto');
const tramos = $$('.tramo'), nota = $('.nota'), botones = $$('[data-ir]'), dos = $$('.dos > div');
const NOTAS = {
  vacia: 'Así empieza todo: muros en bruto y nada más.',
  '10am': 'Llega lo básico. Toca el sofá o el muro para cambiarles el color.',
  '6pm': 'Se suman la butaca, el cuadro y los cojines.',
  '10pm': 'Y en la noche, los detalles: velas, libros y una manta.',
};
let casa = null, medidas = [], alto = 1, altoLienzo = 1, vacia = false, horaVista = '10am';

/* ---------- Dónde va el recorrido ---------- */
function medir() {
  alto = $('.panel').offsetHeight;
  medidas = tramos.map((s) => ({ a: s.offsetTop, b: s.offsetTop + s.offsetHeight - alto }));
  altoLienzo = lienzo.clientHeight;
  casa?.medir(lienzo.clientWidth, altoLienzo, tramos.map((s) => {
    const p = $('.panel', s).getBoundingClientRect(), h = $('.hueco', s).getBoundingClientRect();
    return { x: h.left + h.width / 2, y: h.top - p.top + h.height / 2, w: h.width, h: h.height };
  }));
}

// Posición en el recorrido: entero = cuarto, fracción = viaje entre dos cuartos, p = avance dentro del cuarto
function lugar() {
  const y = scrollY;
  for (let i = medidas.length - 1; i >= 0; i--) {
    const { a, b } = medidas[i];
    if (y >= a) return y <= b || i === medidas.length - 1 ? { e: i, p: lim((y - a) / Math.max(1, b - a)) } : { e: i + (y - b) / (medidas[i + 1].a - b), p: 1 };
  }
  return { e: 0, p: 0 };
}
// Cada hora se queda un momento antes de seguir a la siguiente
const horaDe = (p) => suave((p - 0.06) / 0.38) + suave((p - 0.53) / 0.38);

const ponTexto = (el, v) => { if (el.textContent !== v) el.textContent = v; };
let temaVisto = '', activoVisto = 0;
function alBajar() {
  const { e, p } = lugar(), cerca = Math.round(e), hora = e === 0 ? horaDe(p) : 2;
  casa?.ir(e, e > 3.5 && cerca === 4 && e < 4 ? 0 : p, hora);

  const h = hora < 0.5 ? '10am' : hora < 1.5 ? '6pm' : '10pm';
  const etapa = vacia ? 'vacia' : h;
  if (etapa !== horaVista) {
    horaVista = etapa; ponTexto(nota, NOTAS[etapa]);
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ir === etapa)));
  }
  let tema = cerca === 0 ? etapa : tramos[cerca].dataset.tema;
  if (cerca === 4 && e === 4) tema = p > 0.86 ? '10pm' : p > 0.64 ? '6pm' : 'casa';
  if (tema !== temaVisto) { temaVisto = tema; raiz.dataset.tema = tema; }

  const activo = Math.abs(e - cerca) < 0.3 ? cerca : -1;
  if (activo !== activoVisto) { activoVisto = activo; tramos.forEach((s, i) => s.classList.toggle('activo', i === activo)); }
  dos.forEach((d, i) => d.classList.toggle('turno', (p < 0.52 ? 0 : 1) === i));
  rotulo.style.transform = `translate3d(0,${-Math.max(0, scrollY - medidas[0].b) * 0.9}px,0)`;
  rotulo.style.visibility = e > 0.98 ? 'hidden' : 'visible';
}

/* ---------- Horas ---------- */
botones.forEach((b) => b.addEventListener('click', () => {
  const h = b.dataset.ir;
  vacia = h === 'vacia'; casa?.vaciar(vacia);
  const { a, b: fin } = medidas[0], f = { vacia: 0, '10am': 0, '6pm': 0.5, '10pm': 0.96 }[h];
  scrollTo({ top: a + (fin - a) * f, behavior: quieto ? 'auto' : 'smooth' });
  alBajar();
}));

// Con teclado: al enfocar un enlace de otro cuarto, la página viaja a ese cuarto
tramos.forEach((s, i) => s.addEventListener('focusin', () => {
  if (raiz.classList.contains('con3d') && !s.classList.contains('activo')) scrollTo({ top: medidas[i].a + 2, behavior: 'auto' });
}));

/* ---------- Escena ---------- */
async function montar() {
  const { crearEscena } = await import('./escena.js?v=2');
  const movil = matchMedia('(max-width: 899px), (pointer: coarse)').matches;
  casa = await crearEscena(lienzo, { quieto, movil });
  medir(); alBajar(); casa.saltar(); casa.vaciar(vacia);

  let antes = 0, lentos = 0, muestras = 0;
  const cuadro = (t) => {
    requestAnimationFrame(cuadro);
    // Se detiene cuando el contacto ya tapó la maqueta o la pestaña está oculta
    if (document.hidden || contacto.getBoundingClientRect().top <= 0) { antes = 0; return; }
    const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0.016, real = t - antes;
    if (antes && real < 400 && muestras < 400) { muestras++; if (real > 27) lentos++; if (muestras % 40 === 0) { if (lentos > 18) casa.bajarNitidez(); lentos = 0; } }
    antes = t;
    casa.paso(dt);
  };
  casa.paso(0.016);
  lienzo.classList.add('lista');
  requestAnimationFrame(cuadro);
  window.casa3d = casa;
  // Primero se amuebla la sala; el resto de la casa se arma mientras tanto
  setTimeout(() => casa.completar(), scrollY > 8 ? 0 : 1200);

  /* Mouse: la maqueta gira un poco y el gato te sigue con la mirada */
  let baja = null, pausa = 0;
  addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    if (!quieto) casa.raton(ev.clientX / innerWidth * 2 - 1, ev.clientY / innerHeight * 2 - 1);
    if (ev.timeStamp - pausa < 70) return;
    pausa = ev.timeStamp;
    raiz.classList.toggle('toca', !ocupado(ev.target) && casa.sobre(ev.clientX, ev.clientY));
  }, { passive: true });
  const ocupado = (n) => !!n.closest?.('a, button, select, .contacto, .pie, .fija');
  addEventListener('pointerdown', (ev) => { baja = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }; }, { passive: true });
  addEventListener('click', (ev) => {
    if (!baja || ocupado(ev.target) || Math.hypot(ev.clientX - baja.x, ev.clientY - baja.y) > 8 || ev.timeStamp - baja.t > 600) return;
    casa.tocar(ev.clientX, ev.clientY);
  });
  $$('[data-colores]').forEach((b) => b.addEventListener('click', () => casa.otrosColores()));
}

medir(); alBajar();
addEventListener('scroll', alBajar, { passive: true });
new ResizeObserver(() => { medir(); alBajar(); }).observe(document.body);
addEventListener('resize', () => { medir(); alBajar(); });
document.fonts?.ready.then(() => { medir(); alBajar(); });
const listo = () => montar().catch((err) => {
  // Sin 3D la página sigue completa: cada cuarto queda como una banda de color con su texto
  console.warn('Sin 3D:', err.message); casa = null; raiz.classList.remove('con3d'); delete raiz.dataset.tema; medir();
});
if (document.readyState === 'complete') listo(); else addEventListener('load', listo, { once: true });

/* ---------- Contacto: no hay servidor, el mensaje sale desde el correo de la persona ---------- */
const CORREO = 'oscardelgado@gmail.com';
const frase = $('#frase'), aviso = $('.aviso', frase);
const texto = () => {
  const { espacio, estado, tiempo } = frase.elements;
  return `Hola, quiero cambiar ${espacio.value}. Hoy está ${estado.value} y me gustaría terminar ${tiempo.value}.`;
};
frase.addEventListener('submit', (e) => {
  e.preventDefault();
  location.href = `mailto:${CORREO}?subject=${encodeURIComponent(`Cotización para ${frase.elements.espacio.value}`)}&body=${encodeURIComponent(texto())}`;
  aviso.textContent = `Si tu correo no se abrió, copia el mensaje y mándalo a ${CORREO}.`;
});
$('#copiar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(texto()); aviso.textContent = `Mensaje copiado. Mándalo a ${CORREO}.`; }
  catch { aviso.textContent = `Tu navegador no dejó copiar. Escríbenos a ${CORREO} o llama al 33 4590 1812.`; }
});
$$('[data-espacio]').forEach((a) => a.addEventListener('click', () => { frase.elements.espacio.value = a.dataset.espacio; }));

/* La barra fija del teléfono se quita cuando ya se ven los datos de contacto */
const fija = $('.fija');
new IntersectionObserver(([e]) => fija.classList.toggle('oculta', e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: '0px 0px -40% 0px' }).observe(contacto);
