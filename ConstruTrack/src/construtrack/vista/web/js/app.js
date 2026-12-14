const estado = { usuario: null, cuenta: null, periodo: 'ultimos7' };

(async function iniciar() {
  const banda = $('#conexion');
  await Api.conectar((intento, segundos) => {
    if (intento >= 2) {
      banda.innerHTML = `<div class="aviso-conexion" role="status"><span class="girando"></span>
        Conectando con el servidor… ${segundos} s. Si está publicado en un plan gratuito, puede tardar hasta un minuto en despertar.</div>`;
    }
  });
  banda.innerHTML = '';
  if (Api.token) {
    try {
      const yo = await Api.yo();
      if (yo.pendiente) estado.cuenta = yo.cuenta;
      else estado.usuario = yo;
    } catch (e) {
      Api.guardarToken(null);
    }
  }
  ChatUI.montar({ usuario: () => estado.usuario, alCambiar: () => vistaActual() && vistaActual().dibujar() });
  window.addEventListener('hashchange', enrutar);
  enrutar();
}());

const RUTAS_ANTERIORES = { obras: 'proyectos', tablero: 'panel', invitaciones: 'registro-personal', 'reportes-obra': 'reportes-proyecto',
  'codigo-obra': 'codigo-proyecto' };

function ruta() {
  const [nombre, consulta] = location.hash.slice(1).split('?');
  return { nombre: RUTAS_ANTERIORES[nombre] || nombre || '', parametros: new URLSearchParams(consulta || '') };
}

const vistaActual = () => VISTAS.find((v) => v.id === ruta().nombre && v.disponible());

function guardarInvitacionPendiente(codigo) {
  try {
    if (codigo && codigo.trim()) sessionStorage.setItem('construtrack-invitacion-pendiente', codigo.trim().toUpperCase());
    else sessionStorage.removeItem('construtrack-invitacion-pendiente');
  } catch (e) { }
}

function leerInvitacionPendiente() {
  try { return sessionStorage.getItem('construtrack-invitacion-pendiente') || ''; } catch (e) { return ''; }
}

function enrutar() {
  const { nombre, parametros } = ruta();
  if (parametros.get('codigo') && /^CT-/i.test(parametros.get('codigo').trim())) {
    guardarInvitacionPendiente(parametros.get('codigo'));
  }
  if (nombre === 'restablecer') {
    pantallaRestablecer(parametros);
    return;
  }
  if (nombre === 'marcar') {
    const codigo = Marcacion.codigoDesdeTexto(location.href);
    if (codigo) Marcacion.guardarPendiente(codigo);
    history.replaceState(null, '', estado.usuario ? '#asistencia' : '#login');
    if (!estado.usuario) aviso('Inicia sesión para registrar tu marca con el código del proyecto.');
    enrutar();
    return;
  }
  if (!estado.usuario && !estado.cuenta) {
    if (nombre === 'registro') pantallaRegistro(parametros);
    else if (nombre === 'recuperar') pantallaRecuperar();
    else if (nombre === 'demo') pantallaDemo();
    else pantallaLogin();
    return;
  }
  if (!estado.usuario) {
    if (estado.cuenta && estado.cuenta.verificada === false) pantallaVerificarCorreo();
    else pantallaUnirse();
    return;
  }
  const codigoPendiente = leerInvitacionPendiente();
  if (codigoPendiente && (nombre === 'registro' || nombre === 'unirse')) {
    history.replaceState(null, '', '#asistencia');
    dibujarApp(VISTAS[0]);
    abrirModalUnirseEmpresa(codigoPendiente);
    return;
  }
  const vista = vistaActual() || VISTAS[0];
  if (vista.id !== nombre) history.replaceState(null, '', '#' + vista.id);
  dibujarApp(vista);
}

function renderSelectorEmpresa(u) {
  if (!u.empresa) return '';
  const empresas = (u.empresas && u.empresas.length ? u.empresas : [{ nombre: u.empresa, rol: u.rol, activo: true, actual: true }])
    .filter((e) => e.activo !== false);
  return `<details class="selector-empresa" id="selector-empresa">
    <summary class="selector-empresa-boton" title="Cambiar de empresa o sumarte a otra">
      <span class="selector-empresa-icono" aria-hidden="true">🏢</span>
      <span class="selector-empresa-nombre">${esc(u.empresa)}</span>
      <span class="selector-empresa-flecha" aria-hidden="true">▾</span>
    </summary>
    <div class="selector-empresa-menu" role="menu">
      <div class="selector-empresa-titulo">Mis empresas (${empresas.length})</div>
      ${empresas.map((e) => `<button type="button" class="selector-empresa-opcion${e.actual || e.nombre === u.empresa ? ' activa' : ''}"
        data-cambiar-empresa="${esc(e.nombre)}" role="menuitem">
        <div><strong>${esc(e.nombre)}</strong><span class="pequeno suave" style="display:block">${esc(e.rol)}${e.puesto ? ' · ' + esc(e.puesto) : ''}</span></div>
        ${e.actual || e.nombre === u.empresa ? '<span class="selector-empresa-marca" aria-label="Empresa activa">✓</span>' : ''}
      </button>`).join('')}
      ${Api.esDemo() ? '' : `<div class="selector-empresa-acciones">
        <button type="button" class="selector-empresa-accion" id="btn-unirse-otra">＋ Unirme a otra empresa (código)</button>
        <button type="button" class="selector-empresa-accion" id="btn-crear-otra">＋ Crear nueva empresa</button>
      </div>`}
    </div>
  </details>`;
}

function abrirModalUnirseEmpresa(codigoInicial = '') {
  const modal = Modal.abrir('Unirme a otra empresa', `<form novalidate>
    <p class="suave">Con tu misma cuenta puedes trabajar en varias empresas a la vez con el rol que te asigne cada una.
      Ingresa el código de invitación que te compartió el gerente.</p>
    <div class="campo"><label for="m-codigo-inv">Código de registro *</label>
      <input id="m-codigo-inv" name="codigo" class="codigo-grande" autocomplete="off" placeholder="CT-XXXX-XXXX"
        value="${esc(codigoInicial)}" required>
      <span class="ayuda">Tu empresa actual seguirá disponible en el selector superior.</span></div>
    <div class="mensaje mensaje-error oculto" role="alert"></div>
    <div class="acciones"><button type="button" class="btn btn-secundario" data-cerrar>Cancelar</button>
      <button class="btn btn-primario" type="submit">Unirme a esta empresa</button></div></form>`);
  const formulario = modal.querySelector('form');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const codigo = modal.querySelector('#m-codigo-inv').value.trim();
    if (!codigo) {
      mostrarErrorFormulario(formulario, 'Escribe el código de registro.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const respuesta = await Api.unirse(codigo);
      guardarInvitacionPendiente(null);
      estado.usuario = respuesta.usuario;
      Modal.cerrar();
      aviso(respuesta.mensaje);
      location.hash = 'asistencia';
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      boton.disabled = false;
    }
  });
  modal.querySelector('#m-codigo-inv').focus();
}

function abrirModalCrearEmpresa() {
  const modal = Modal.abrir('Crear nueva empresa', `<form novalidate>
    <p class="suave">Serás el <strong>Gerente</strong> de esta nueva empresa y podrás alternar entre tus empresas en cualquier momento desde la barra superior.</p>
    <div class="campo"><label for="m-nueva-empresa">Nombre de la empresa *</label>
      <input id="m-nueva-empresa" name="nombre" autocomplete="organization" maxlength="60" required placeholder="Ej.: Constructora del Este"></div>
    <div class="mensaje mensaje-error oculto" role="alert"></div>
    <div class="acciones"><button type="button" class="btn btn-secundario" data-cerrar>Cancelar</button>
      <button class="btn btn-primario" type="submit">Crear empresa</button></div></form>`);
  const formulario = modal.querySelector('form');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const nombre = modal.querySelector('#m-nueva-empresa').value.trim();
    if (!nombre) {
      mostrarErrorFormulario(formulario, 'Escribe el nombre de la nueva empresa.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const respuesta = await Api.crearEmpresa(nombre);
      estado.usuario = respuesta.usuario;
      Modal.cerrar();
      aviso(respuesta.mensaje);
      location.hash = 'registro-personal';
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      boton.disabled = false;
    }
  });
  modal.querySelector('#m-nueva-empresa').focus();
}

document.addEventListener('click', (ev) => {
  const selector = $('#selector-empresa');
  if (selector && selector.open && !selector.contains(ev.target)) selector.open = false;
}, true);

function dibujarApp(vista) {
  const u = estado.usuario;
  const disponibles = VISTAS.filter((v) => v.disponible() && !v.oculta);
  const grupos = [...new Set(disponibles.map((v) => v.grupo))];
  $('#raiz').innerHTML = `<a class="saltar" href="#principal">Saltar al contenido</a>
    <div class="app">
      <header class="barra-superior">
        <a class="marca" href="index.html">${LOGO} ConstruTrack</a>
        ${Api.esDemo() ? '<span class="chip chip-amarillo" title="Datos de prueba que se reinician con el servidor">Demo privada</span>' : ''}
        ${renderSelectorEmpresa(u)}
        <span class="espacio"></span>
        <span class="ocultar-movil">${esc(u.nombre)}</span><span class="ocultar-movil">${chipRol(u.rol)}</span>
        <span class="avatar" aria-hidden="true">${esc(iniciales(u.nombre))}</span>
        <button class="btn btn-secundario btn-chico" id="cerrar-sesion" aria-label="Cerrar sesión">Salir</button>
      </header>
      <nav class="lateral" aria-label="Menú principal">
        ${grupos.map((g) => (g ? `<div class="titulo-lateral">${esc(g)}</div>` : '') + disponibles.filter((v) => v.grupo === g).map((v) =>
          `<a href="#${v.id}" ${v.id === vista.id ? 'aria-current="page"' : ''}><span aria-hidden="true">${v.icono}</span>${esc(v.titulo)}</a>`).join('')).join('')}
        <div class="firma-lateral">Creado por <strong>AteStackDev</strong><br><a href="mailto:atestackdev@gmail.com">atestackdev@gmail.com</a></div>
      </nav>
      <main class="contenido" id="principal" tabindex="-1"><p class="vacio"><span class="girando"></span> Cargando…</p></main>
    </div>`;
  $('#cerrar-sesion').addEventListener('click', cerrarSesion);
  const selector = $('#selector-empresa');
  if (selector) {
    selector.querySelectorAll('[data-cambiar-empresa]').forEach((btn) => btn.addEventListener('click', async () => {
      const destino = btn.dataset.cambiarEmpresa;
      selector.open = false;
      if (destino === u.empresa) return;
      try {
        const respuesta = await Api.cambiarEmpresa(destino);
        estado.usuario = respuesta.usuario;
        aviso(respuesta.mensaje);
        enrutar();
      } catch (e) {
        aviso(e.message, 'error');
      }
    }));
    const btnUnirse = $('#btn-unirse-otra');
    if (btnUnirse) btnUnirse.addEventListener('click', () => { selector.open = false; abrirModalUnirseEmpresa(leerInvitacionPendiente()); });
    const btnCrear = $('#btn-crear-otra');
    if (btnCrear) btnCrear.addEventListener('click', () => { selector.open = false; abrirModalCrearEmpresa(); });
  }
  document.title = vista.titulo + ' · ConstruTrack';
  const principal = contenido();
  vista.dibujar().catch((e) => {
    if (!principal.isConnected) return;
    if (e.codigo === 401) {
      estado.usuario = null;
      aviso('Tu sesión expiró. Vuelve a entrar.', 'error');
      enrutar();
      return;
    }
    principal.innerHTML = `<div class="mensaje mensaje-error" role="alert">${esc(e.message)}</div>
      <button class="btn btn-secundario" id="reintentar">Reintentar</button>`;
    $('#reintentar').addEventListener('click', enrutar);
  });
}

async function cerrarSesion() {
  await Api.cerrarSesion();
  estado.usuario = null;
  estado.cuenta = null;
  location.hash = 'login';
  enrutar();
}
