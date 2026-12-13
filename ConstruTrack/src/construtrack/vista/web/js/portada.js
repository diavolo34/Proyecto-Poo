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
  location.href = 'app.html#registro' + (correo ? '?correo=' + encodeURIComponent(correo) : '');
});

// Pestañas interactivas de Soluciones (estilo GeoVictoria)
document.querySelectorAll('[data-solucion]').forEach((boton) => {
  boton.addEventListener('click', () => {
    const destino = boton.dataset.solucion;
    document.querySelectorAll('[data-solucion]').forEach((b) => {
      const activo = b === boton;
      b.classList.toggle('activo', activo);
      b.setAttribute('aria-selected', String(activo));
      const panel = document.getElementById(b.dataset.solucion);
      if (panel) panel.classList.toggle('oculto', !activo);
    });
  });
});

// Selector interactivo del Tutorial paso a paso por rol
document.querySelectorAll('[data-tutorial]').forEach((boton) => {
  boton.addEventListener('click', () => {
    document.querySelectorAll('[data-tutorial]').forEach((b) => {
      const activo = b === boton;
      b.classList.toggle('activo', activo);
      b.setAttribute('aria-selected', String(activo));
      const panel = document.getElementById(b.dataset.tutorial);
      if (panel) panel.classList.toggle('oculto', !activo);
    });
  });
});

const cifra = (valor, texto) =>
  `<div class="lp-cifra"><span class="lp-cifra-valor">${esc(valor)}</span><span class="lp-cifra-texto">${esc(texto)}</span></div>`;

(async function cargarDatosEnVivo() {
  const estado = $('#estado-servidor');
  await Api.conectar((intento, segundos) => {
    if (intento === 2) {
      estado.innerHTML = '<span class="girando"></span> Despertando servidor…';
    } else if (intento > 2) {
      estado.innerHTML = `<span class="girando"></span> Conectando (${segundos} s)…`;
    }
  });
  estado.innerHTML = '<span style="color:#4ade80">●</span> Servidor en línea';
  try {
    const datos = await Api.publico();
    const promedio = typeof datos.avancePromedio === 'number' ? datos.avancePromedio
      : Math.round(datos.obras.reduce((s, o) => s + o.avance, 0) / Math.max(1, datos.obras.length));
    const obrasActivas = typeof datos.obrasActivas === 'number' ? datos.obrasActivas : datos.obras.length;
    const cifras = [
      [datos.personal, 'Colaboradores registrados'],
      [datos.presentes, 'En obra en este momento'],
      [obrasActivas, 'Proyectos activos'],
      [promedio + '%', 'Avance promedio de cronograma'],
    ];

    if (typeof datos.empresas === 'number') {
      cifras.unshift([datos.empresas, datos.empresas === 1 ? 'Empresa activa en plataforma' : 'Empresas activas en plataforma']);
    }
    $('#cifras').innerHTML = datos.empresas === 0
      ? `<div class="lp-primera"><p class="lp-primera-titulo">Plataforma lista para producción corporativa</p>
          <p>Registra tu constructora en menos de dos minutos, configura tus proyectos con geocerca GPS e invita a tu equipo con códigos únicos.</p>
          <a class="btn btn-primario btn-grande" href="app.html#registro?tipo=gerente">Registrar mi empresa</a></div>`
      : cifras.map(([valor, texto]) => cifra(valor, texto)).join('');
    $('#lista-obras').innerHTML = datos.obras.map((o) => `
      <article class="lp-obra">
        <div class="lp-obra-cabeza"><img src="img/icono-obra.svg" width="48" height="48" alt="">
          <div><h4>${esc(o.nombre)}</h4><p>${esc(o.ubicacion)}</p></div></div>
        <div class="barra-avance" role="progressbar" aria-valuenow="${o.avance}" aria-valuemin="0" aria-valuemax="100"
          aria-label="Avance del plazo de ${esc(o.nombre)}"><span style="width:${o.avance}%"></span></div>
        <p class="lp-obra-pie"><strong>${o.avance}%</strong> del plazo · conclusión estimada ${fecha(o.finEstimado)}</p>
      </article>`).join('')
      || `<p class="lp-sin-obras">Los proyectos y marcaciones de cada constructora son estrictamente privados y aislados por empresa.
        <a href="app.html#registro?tipo=gerente">Crea tu empresa</a> para gestionar tus proyectos.</p>`;
    $('#titulo-obras').hidden = datos.obras.length === 0;
    if (datos.empresas === 0) $('#lista-obras').innerHTML = '';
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

ChatUI.montar({ usuario: () => null, alCambiar: () => {} });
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
    }, 280);
  }, 3000);
}());
