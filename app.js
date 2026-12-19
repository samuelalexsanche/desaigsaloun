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

  // Las otras horas se piden después de la primera foto, para no frenar la carga
  const cargar = (img) => {
    const b = img.dataset.src;
    if (!b) return Promise.resolve();
    img.sizes = '(max-aspect-ratio: 1/1) 170vw, 100vw';
    img.srcset = `${b}-960.webp 960w, ${b}-1600.webp 1600w, ${b}-2400.webp 2400w`;
    img.src = `${b}-1600.webp`;
    delete img.dataset.src;
    return img.decode().catch(() => {});
  };

  let tocado = false;
  const pasoEnVista = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      if (scrollY > 8) { tocado = true; poner(e.target.dataset.paso); }
    });
  }, { rootMargin: '-99% 0px 0px 0px' });

  const irA = (hora) => {
    tocado = true;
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
    const primera = dia.querySelector('.f-10am');
    await primera.decode().catch(() => {});
    const vacia = dia.querySelector('.f-vacia');
    await cargar(vacia);
    dia.querySelectorAll('.foto[data-src]').forEach(cargar);
    pasos.forEach((p) => pasoEnVista.observe(p));
    // Momento de entrada: la sala aparece vacía y se amuebla. Una sola vez y solo arriba de la página.
    if (quieto.matches || tocado || scrollY > 8 || !vacia.naturalWidth) return;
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
