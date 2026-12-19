// desaigsaloun. Sin librerías: la portada cambia de hora y el contacto arma el mensaje.
(() => {
  const raiz = document.documentElement;
  raiz.classList.add('js');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  /* Portada */
  const dia = document.querySelector('.dia');
  const nota = dia.querySelector('.nota');
  const botones = [...dia.querySelectorAll('[data-ir]')];
  const pasos = [...dia.querySelectorAll('.paso')];
  const NOTAS = {
    vacia: 'Así empieza todo: muros en bruto y un foco.',
    '10am': 'La luz entra directa. El muro es mate para que no rebote.',
    '6pm': 'El sol baja y cruza la sala. El verde se vuelve cálido.',
    '10pm': 'Una sola lámpara alcanza cuando está en su lugar.',
  };

  const poner = (hora) => {
    if (dia.dataset.hora === hora) return;
    dia.dataset.hora = hora;
    nota.textContent = NOTAS[hora];
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ir === hora)));
  };

  // Las otras horas se piden cuando la página ya cargó, en el mismo formato que eligió el navegador
  const primera = dia.querySelector('.f-10am');
  const cargar = (img) => {
    const b = img.dataset.src;
    if (!b) return Promise.resolve();
    delete img.dataset.src;
    const ext = primera.currentSrc.endsWith('.avif') ? 'avif' : 'webp';
    img.sizes = primera.sizes;
    img.srcset = [720, 960, 1280, 1600].map((m) => `${b}-${m}.${ext} ${m}w`).join(', ');
    return img.decode().catch(() => {});
  };
  const cargarResto = () => dia.querySelectorAll('.foto[data-src]').forEach(cargar);

  let tocado = false;
  const pasoEnVista = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      if (scrollY > 8) { tocado = true; cargarResto(); poner(e.target.dataset.paso); }
    });
  }, { rootMargin: '-99% 0px 0px 0px' });

  const irA = (hora) => {
    tocado = true;
    cargarResto();
    const paso = pasos.find((p) => p.dataset.paso === hora);
    const recorre = paso && !quieto.matches && paso.offsetHeight;
    if (recorre) {
      const y = hora === '10am' ? 0 : dia.offsetTop + paso.offsetTop + paso.offsetHeight * 0.5 - innerHeight;
      scrollTo({ top: y, behavior: 'smooth' });
    }
    poner(hora);
  };
  botones.forEach((b) => b.addEventListener('click', () => irA(b.dataset.ir)));

  const arrancar = async () => {
    pasos.forEach((p) => pasoEnVista.observe(p));
    if (document.readyState !== 'complete') await new Promise((ok) => addEventListener('load', ok, { once: true }));
    const vacia = dia.querySelector('.f-vacia');
    if (navigator.connection?.saveData) return; // con ahorro de datos, las demás solo si la persona las pide
    await cargar(vacia);
    // Las de tarde y noche, al primer gesto o un momento después
    addEventListener('scroll', cargarResto, { once: true, passive: true });
    setTimeout(cargarResto, 3500);
    // Momento de entrada: la sala aparece vacía y se amuebla. Una sola vez, arriba de la página
    // y solo si la red fue rápida: cambiar la foto cuando la persona ya está leyendo estorba.
    if (quieto.matches || tocado || scrollY > 8 || !vacia.naturalWidth || performance.now() > 4000) return;
    vacia.style.transition = 'none';
    poner('vacia');
    vacia.getBoundingClientRect();
    setTimeout(() => {
      vacia.style.transition = '';
      if (!tocado) poner('10am');
    }, 1100);
  };
  arrancar();

  /* Contacto: no hay servidor, así que el mensaje sale desde el correo de la persona */
  const CORREO = 'oscardelgado@gmail.com';
  const frase = document.getElementById('frase');
  const aviso = frase.querySelector('.aviso');
  const texto = () => {
    const { espacio, estado, tiempo } = frase.elements;
    return `Hola, quiero cambiar ${espacio.value}. Hoy está ${estado.value} y me gustaría terminar ${tiempo.value}.`;
  };
  frase.addEventListener('submit', (e) => {
    e.preventDefault();
    const asunto = `Cotización para ${frase.elements.espacio.value}`;
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto())}`;
    aviso.textContent = `Si tu correo no se abrió, copia el mensaje y mándalo a ${CORREO}.`;
  });
  document.getElementById('copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(texto());
      aviso.textContent = `Mensaje copiado. Mándalo a ${CORREO}.`;
    } catch {
      aviso.textContent = `Tu navegador no dejó copiar. Escríbenos a ${CORREO} o llama al 33 4590 1812.`;
    }
  });
  document.querySelectorAll('[data-espacio]').forEach((a) =>
    a.addEventListener('click', () => { frase.elements.espacio.value = a.dataset.espacio; }));

  /* La barra fija del teléfono se quita cuando ya se ven los datos de contacto */
  const fija = document.querySelector('.fija');
  new IntersectionObserver(([e]) => fija.classList.toggle('oculta', e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: '0px 0px -40% 0px' })
    .observe(document.getElementById('contacto'));
})();
