/**
 * NEXUS STORE 5.0 · Efectos de experiencia premium (solo presentación).
 *
 * - Barra de progreso de lectura y cabecera compacta al hacer scroll.
 * - Resplandor que sigue al cursor (solo con puntero fino).
 * - Inclinación 3D con brillo en las tarjetas de producto.
 * - Parallax suave en la portada.
 * - Revelado escalonado de secciones al entrar en pantalla.
 *
 * Todo es progresivo: si el navegador no soporta una API, o si la persona prefiere
 * menos movimiento (prefers-reduced-motion), el sitio se muestra completo y estático.
 * No modifica datos, rutas, autenticación ni llamadas a la API.
 */

const SELECTOR_REVELADO = [
  '.nexus-section-header',
  '.nexus-benefits-row > div',
  '.nexus-live-stats',
  '.nexus-collection',
  '.nexus-promo-panel',
  '.nexus-footer-group',
  '.nexus-footer-intro',
  '.nexus-catalog-head',
  '.nx-marquee',
  '.nexus-product-card',
  '.nexus-shell main .card:not(.nexus-product-card)',
].join(',');

const TARJETA = '.nexus-product-card';

export function iniciarEfectos(doc = document, win = window) {
  if (!doc || !win) return () => {};

  const raiz = doc.documentElement;
  const cuerpo = doc.body;
  const consulta = (q) => (typeof win.matchMedia === 'function' ? win.matchMedia(q).matches : false);
  const reducir = consulta('(prefers-reduced-motion: reduce)');
  const puntero = consulta('(hover: hover) and (pointer: fine)');
  const limpiezas = [];

  /* ---------- Scroll: progreso + cabecera compacta ---------- */
  let programado = false;
  const alScroll = () => {
    if (programado) return;
    programado = true;
    win.requestAnimationFrame(() => {
      const max = raiz.scrollHeight - win.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, win.scrollY / max)) : 0;
      raiz.style.setProperty('--nx-scroll', p.toFixed(4));
      cuerpo.classList.toggle('nx-scrolled', win.scrollY > 24);
      programado = false;
    });
  };
  win.addEventListener('scroll', alScroll, { passive: true });
  win.addEventListener('resize', alScroll, { passive: true });
  alScroll();
  limpiezas.push(() => {
    win.removeEventListener('scroll', alScroll);
    win.removeEventListener('resize', alScroll);
    cuerpo.classList.remove('nx-scrolled');
    raiz.style.removeProperty('--nx-scroll');
  });

  if (reducir) return () => limpiezas.forEach((f) => f());

  /* ---------- Resplandor del cursor ---------- */
  if (puntero) {
    const brillo = doc.createElement('div');
    brillo.className = 'nx-cursor-glow';
    brillo.setAttribute('aria-hidden', 'true');
    cuerpo.appendChild(brillo);
    let cuadro = 0;
    const mover = (e) => {
      if (cuadro) return;
      cuadro = win.requestAnimationFrame(() => {
        brillo.style.setProperty('--cx', `${e.clientX}px`);
        brillo.style.setProperty('--cy', `${e.clientY}px`);
        brillo.classList.add('is-on');
        cuadro = 0;
      });
    };
    const salir = () => brillo.classList.remove('is-on');
    doc.addEventListener('pointermove', mover, { passive: true });
    doc.documentElement.addEventListener('mouseleave', salir);
    limpiezas.push(() => {
      doc.removeEventListener('pointermove', mover);
      doc.documentElement.removeEventListener('mouseleave', salir);
      brillo.remove();
    });

    /* ---------- Inclinación 3D de tarjetas + parallax de portada ---------- */
    const inclinar = (e) => {
      const objetivo = e.target;
      if (!objetivo || typeof objetivo.closest !== 'function') return;
      const tarjeta = objetivo.closest(TARJETA);
      if (tarjeta) {
        const r = tarjeta.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          tarjeta.classList.add('nx-tilting');
          tarjeta.style.setProperty('--nx-mx', `${(x * 100).toFixed(1)}%`);
          tarjeta.style.setProperty('--nx-my', `${(y * 100).toFixed(1)}%`);
          tarjeta.style.setProperty('--nx-rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
          tarjeta.style.setProperty('--nx-ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
        }
      }
      const portada = objetivo.closest('.nexus-hero');
      if (portada) {
        const r = portada.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          portada.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
          portada.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
        }
      }
    };
    const restaurar = (e) => {
      const objetivo = e.target;
      if (!objetivo || typeof objetivo.closest !== 'function') return;
      const tarjeta = objetivo.closest(TARJETA);
      if (tarjeta && !(e.relatedTarget && tarjeta.contains(e.relatedTarget))) {
        tarjeta.classList.remove('nx-tilting');
        ['--nx-mx', '--nx-my', '--nx-rx', '--nx-ry'].forEach((p) => tarjeta.style.removeProperty(p));
      }
      const portada = objetivo.closest('.nexus-hero');
      if (portada && !(e.relatedTarget && portada.contains(e.relatedTarget))) {
        portada.style.removeProperty('--px');
        portada.style.removeProperty('--py');
      }
    };
    doc.addEventListener('pointermove', inclinar, { passive: true });
    doc.addEventListener('pointerout', restaurar, true);
    limpiezas.push(() => {
      doc.removeEventListener('pointermove', inclinar);
      doc.removeEventListener('pointerout', restaurar, true);
    });
  }

  /* ---------- Revelado escalonado al entrar en pantalla ---------- */
  if ('IntersectionObserver' in win && 'MutationObserver' in win) {
    raiz.classList.add('nx-js');
    const vistos = new WeakSet();
    const temporizadores = new Set();

    const observador = new win.IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        const el = entrada.target;
        observador.unobserve(el);
        el.classList.add('is-in');
        // Al terminar la entrada se devuelve el control a los estilos originales (hover, etc.).
        const t = win.setTimeout(() => {
          el.classList.remove('nx-reveal', 'is-in');
          el.style.removeProperty('--nx-i');
          temporizadores.delete(t);
        }, 1700);
        temporizadores.add(t);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });

    const escanear = () => {
      const nuevos = Array.from(doc.querySelectorAll(SELECTOR_REVELADO)).filter((el) => !vistos.has(el));
      nuevos.forEach((el, i) => {
        vistos.add(el);
        el.style.setProperty('--nx-i', String(i % 9));
        el.classList.add('nx-reveal');
        observador.observe(el);
      });
    };

    let pendiente = 0;
    const mutaciones = new win.MutationObserver(() => {
      if (pendiente) return;
      pendiente = win.requestAnimationFrame(() => { pendiente = 0; escanear(); });
    });
    const montaje = doc.getElementById('root') || cuerpo;
    mutaciones.observe(montaje, { childList: true, subtree: true });
    escanear();

    limpiezas.push(() => {
      mutaciones.disconnect();
      observador.disconnect();
      temporizadores.forEach((t) => win.clearTimeout(t));
      raiz.classList.remove('nx-js');
      doc.querySelectorAll('.nx-reveal').forEach((el) => el.classList.remove('nx-reveal', 'is-in'));
    });
  }

  return () => limpiezas.forEach((f) => f());
}

export default iniciarEfectos;
