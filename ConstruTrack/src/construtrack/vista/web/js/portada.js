(function redirigirEnlacesDeApp() {
  const q = new URLSearchParams(location.search);
  const hashNombre = location.hash.slice(1).split('?')[0];
  if (q.has('restablecer') || ['restablecer', 'recuperar', 'registro', 'login', 'unirse', 'marcar'].includes(hashNombre)) {
    location.replace('app.html' + location.search + location.hash);
  }
}());

$('#logo-cabecera').outerHTML = LOGO;

const cabecera = $('#lp-cabecera');
const botonMenu = $('#lp-menu-boton');
function abrirMenu(abrir) {
  cabecera.classList.toggle('lp-menu-abierto', abrir);
  botonMenu.setAttribute('aria-expanded', String(abrir));
  botonMenu.setAttribute('aria-label', abrir ? 'Cerrar el menú' : 'Abrir el menú');
}
botonMenu.addEventListener('click', () => abrirMenu(!cabecera.classList.contains('lp-menu-abierto')));
$('#lp-menu').addEventListener('click', (evento) => { if (evento.target.closest('a')) abrirMenu(false); });
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && cabecera.classList.contains('lp-menu-abierto')) {
    abrirMenu(false);
    botonMenu.focus();
  }
});

$('#form-empezar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const correo = $('#correo-empezar').value.trim();
  location.href = 'app.html#registro' + (correo ? '?tipo=gerente&correo=' + encodeURIComponent(correo) : '?tipo=gerente');
});

function activarPestanaAnimada(selectorBotones, atributo) {
  const lista = [...document.querySelectorAll(selectorBotones)];
  let indicePrevio = Math.max(0, lista.findIndex((b) => b.classList.contains('activo')));
  lista.forEach((boton, idx) => {
    boton.addEventListener('click', () => {
      if (idx === indicePrevio) return;
      const haciaIzquierda = idx < indicePrevio;
      indicePrevio = idx;
      lista.forEach((b) => {
        const activo = b === boton;
        b.classList.toggle('activo', activo);
        b.setAttribute('aria-selected', String(activo));
        const panel = document.getElementById(b.dataset[atributo]);
        if (panel) {
          panel.classList.toggle('oculto', !activo);
          panel.classList.remove('lp-panel-activo', 'lp-slide-izq');
          if (activo) {
            void panel.offsetWidth;
            if (haciaIzquierda) panel.classList.add('lp-slide-izq');
            panel.classList.add('lp-panel-activo');
          }
        }
      });
    });
  });
}

activarPestanaAnimada('[data-solucion]', 'solucion');
activarPestanaAnimada('[data-tutorial]', 'tutorial');

const cifra = (valor, texto) =>
  `<div class="lp-cifra"><span class="lp-cifra-valor">${esc(valor)}</span><span class="lp-cifra-texto">${esc(texto)}</span></div>`;

(async function cargarDatosEnVivo() {
  const estado = $('#estado-servidor');
  await Api.conectar((intento, segundos) => {
    if (intento === 2) {
      estado.innerHTML = '<span class="girando"></span> Iniciando servicio…';
    } else if (intento > 2) {
      estado.innerHTML = `<span class="girando"></span> Conectando (${segundos} s)…`;
    }
  });
  estado.innerHTML = '<span style="color:#FDBA74">●</span> Servicio disponible';
  try {
    const datos = await Api.publico();
    const promedio = typeof datos.avancePromedio === 'number' ? datos.avancePromedio
      : Math.round(datos.obras.reduce((s, o) => s + o.avance, 0) / Math.max(1, datos.obras.length));
    const obrasActivas = typeof datos.obrasActivas === 'number' ? datos.obrasActivas : datos.obras.length;
    const cifras = [
      [datos.personal, 'Colaboradores gestionados'],
      [datos.presentes, 'En obra en este momento'],
      [obrasActivas, 'Proyectos en operación'],
      [promedio + '%', 'Cumplimiento promedio de plazo'],
    ];

    if (typeof datos.empresas === 'number') {
      cifras.unshift([datos.empresas, datos.empresas === 1 ? 'Empresa operando en ConstruTrack' : 'Empresas operando en ConstruTrack']);
    }
    $('#cifras').innerHTML = datos.empresas === 0
      ? `<div class="lp-primera"><p class="lp-primera-titulo">Impulsa el control y la puntualidad de tu próximo proyecto</p>
          <p>Abre el espacio corporativo de tu empresa en minutos, organiza tus obras e incorpora a tus supervisores y cuadrillas de forma inmediata.</p>
          <a class="btn btn-primario btn-grande" href="app.html#registro?tipo=gerente">Registrar mi empresa</a></div>`
      : cifras.map(([valor, texto], i) => `<div class="lp-cifra lp-panel-activo" style="animation-delay:${i * 55}ms"><span class="lp-cifra-valor" data-valor-meta="${esc(valor)}">${esc(valor)}</span><span class="lp-cifra-texto">${esc(texto)}</span></div>`).join('');
    $('#lista-obras').innerHTML = datos.obras.map((o, i) => `
      <article class="lp-obra lp-panel-activo" style="animation-delay:${i * 65}ms">
        <div class="lp-obra-cabeza"><img src="img/icono-obra.svg" width="48" height="48" alt="">
          <div><h4>${esc(o.nombre)}</h4><p>${esc(o.ubicacion)}</p></div></div>
        <div class="barra-avance" role="progressbar" aria-valuenow="${o.avance}" aria-valuemin="0" aria-valuemax="100"
          aria-label="Avance del plazo de ${esc(o.nombre)}"><span style="width:${o.avance}%"></span></div>
        <p class="lp-obra-pie"><strong>${o.avance}%</strong> del cronograma · entrega estimada ${fecha(o.finEstimado)}</p>
      </article>`).join('')
      || `<p class="lp-sin-obras">La información operativa de cada empresa es estrictamente privada y exclusiva para su equipo autorizado.
        <a href="app.html#registro?tipo=gerente">Registra tu empresa</a> para comenzar.</p>`;
    $('#titulo-obras').hidden = datos.obras.length === 0;
    if (datos.empresas === 0) $('#lista-obras').innerHTML = '';
    animarCifrasPortada();
  } catch (e) {
    $('#lista-obras').innerHTML = `<p class="lp-sin-obras">${esc(e.message)}</p>`;
  }
}());

if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  document.documentElement.classList.add('lp-animar');
  const observador = new IntersectionObserver((entradas) => entradas.forEach((entrada) => {
    if (entrada.isIntersecting) {
      entrada.target.classList.add('lp-visible');
      observador.unobserve(entrada.target);
    }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.lp-aparece').forEach((elemento) => observador.observe(elemento));
}

function animarCifrasPortada() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.lp-cifra-valor[data-valor-meta]').forEach((el, idx) => {
    const crudo = String(el.dataset.valorMeta || '');
    const m = crudo.match(/^(\d+)(%)?$/);
    if (!m) return;
    const meta = Number(m[1]);
    const sufijo = m[2] || '';
    if (!meta) return;
    const duracion = 650 + idx * 90;
    const inicio = performance.now();
    const tick = (tActual) => {
      if (!el.isConnected) return;
      const p = Math.min(1, (tActual - inicio) / duracion);
      const ease = 1 - ((1 - p) ** 3);
      el.textContent = Math.round(meta * ease) + sufijo;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = crudo;
    };
    requestAnimationFrame(tick);
  });
}

(function animarNavegacionSuperiorPortada() {
  const enlacesSeccion = [...document.querySelectorAll('.lp-nav a[href^="#"]')];
  if (!enlacesSeccion.length) return;
  const marcarActivo = (id) => {
    enlacesSeccion.forEach((a) => a.classList.toggle('lp-nav-activo', a.getAttribute('href') === '#' + id));
  };

  enlacesSeccion.forEach((enlace) => {
    enlace.addEventListener('click', () => {
      const id = enlace.getAttribute('href').slice(1);
      marcarActivo(id);
      enlace.classList.remove('lp-nav-pulso');
      void enlace.offsetWidth;
      enlace.classList.add('lp-nav-pulso');
      const destino = document.getElementById(id);
      if (destino && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        destino.classList.remove('lp-seccion-destacada');
        void destino.offsetWidth;
        destino.classList.add('lp-seccion-destacada');
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const secciones = enlacesSeccion.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const spy = new IntersectionObserver((entradas) => {
      const visible = entradas.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible && visible.target && visible.target.id) {
        marcarActivo(visible.target.id);
      }
    }, { rootMargin: '-22% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] });
    secciones.forEach((s) => spy.observe(s));
  }
}());

ChatUI.montar({ usuario: () => null, alCambiar: () => {} });
document.querySelectorAll('[data-abrir-legal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (typeof Legal !== 'undefined') Legal.abrir(btn.dataset.abrirLegal || 'terminos');
  });
});
const btnArqui = $('#lp-abrir-arqui');
if (btnArqui) {
  btnArqui.addEventListener('click', () => {
    if ($('#chat-panel').classList.contains('oculto')) ChatUI.alternar();
    else $('#chat-texto').focus();
  });
}

(function rotarPalabras() {
  const rotador = $('#lp-rotador');
  if (!rotador || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const palabras = rotador.dataset.palabras.split('|');
  const palabra = rotador.querySelector('.lp-rotador-palabra');
  let indice = 0;
  setInterval(() => {
    if (document.hidden) return;
    palabra.classList.add('lp-saliendo');
    setTimeout(() => {
      indice = (indice + 1) % palabras.length;
      palabra.textContent = palabras[indice];
      palabra.classList.remove('lp-saliendo');
      palabra.classList.add('lp-entrando');
      requestAnimationFrame(() => requestAnimationFrame(() => palabra.classList.remove('lp-entrando')));
    }, 300);
  }, 3100);
}());

(function iniciarCarruselHero() {
  const hero = $('#lp-hero');
  const slides = [...document.querySelectorAll('.lp-hero-slide')];
  const puntos = [...document.querySelectorAll('.lp-carrusel-punto')];
  const leyenda = $('#lp-hero-leyenda');
  const prev = $('#lp-hero-prev');
  const next = $('#lp-hero-next');
  if (!hero || slides.length < 2) return;

  let actual = 0;
  let temporizador = null;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mostrarSlide = (indice) => {
    actual = (indice + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('activo', i === actual));
    puntos.forEach((p, i) => {
      const esActivo = i === actual;
      p.classList.toggle('activo', false);
      p.setAttribute('aria-selected', String(esActivo));
      if (esActivo) {
        void p.offsetWidth;
        p.classList.add('activo');
      }
    });
    if (leyenda) {
      leyenda.style.opacity = '0';
      setTimeout(() => {
        leyenda.textContent = slides[actual].dataset.leyenda || '';
        leyenda.style.opacity = '1';
      }, 150);
    }
  };

  const programar = () => {
    if (temporizador) clearInterval(temporizador);
    if (!reduceMotion) {
      temporizador = setInterval(() => {
        if (!document.hidden) mostrarSlide(actual + 1);
      }, 5400);
    }
  };

  if (prev) prev.addEventListener('click', () => { mostrarSlide(actual - 1); programar(); });
  if (next) next.addEventListener('click', () => { mostrarSlide(actual + 1); programar(); });
  puntos.forEach((p) => p.addEventListener('click', () => {
    mostrarSlide(Number(p.dataset.heroSlide));
    programar();
  }));

  hero.addEventListener('mouseenter', () => { if (temporizador) clearInterval(temporizador); });
  hero.addEventListener('mouseleave', programar);
  programar();
}());

if (typeof registrarServiceWorkerSeguro === 'function') {
  registrarServiceWorkerSeguro();
}

(function iniciarSelectorPlanesPortada() {
  const toggle = $('#lp-planes-toggle');
  if (!toggle) return;
  const botones = [...toggle.querySelectorAll('[data-lp-ciclo]')];
  const tarjetas = [...document.querySelectorAll('.lp-plan-card[data-plan-mes]')];
  botones.forEach((btn) => {
    btn.addEventListener('click', () => {
      const esAnual = btn.dataset.lpCiclo === 'anual';
      botones.forEach((b) => b.classList.toggle('activo', b === btn));
      tarjetas.forEach((card) => {
        const monto = card.querySelector('.lp-js-monto');
        const unidad = card.querySelector('.lp-js-unidad');
        const sub = card.querySelector('.lp-js-sub');
        const pers = card.querySelector('.lp-js-pers');
        if (monto) monto.textContent = esAnual ? card.dataset.planAnual : card.dataset.planMes;
        if (unidad) unidad.textContent = esAnual ? 'USD / año' : 'USD / mes';
        if (sub) sub.textContent = esAnual ? ('Equivale a ' + (card.dataset.planEq.split('(')[1] || '').replace(')', '')) : card.dataset.planEq;
        if (pers) pers.textContent = esAnual ? card.dataset.planPersAnual : card.dataset.planPersMes;
      });
    });
  });
}());

(function resaltarDescargaRecomendada() {
  if (typeof InstalarWebApp === 'undefined') return;
  const plat = InstalarWebApp.detectarPlataforma();
  const clave = plat === 'windows' ? 'windows'
    : (plat === 'android' ? 'android'
      : (plat === 'ios' ? 'ios' : 'web'));
  const tarjeta = document.querySelector(`[data-plataforma-card="${clave}"]`);
  if (!tarjeta) return;
  tarjeta.classList.add('lp-descarga-recomendada');
  const badge = tarjeta.querySelector('[data-badge-recomendado]');
  if (badge) badge.hidden = false;
}());
