const estado = { usuario: null, cuenta: null, periodo: 'ultimos7' };

function capturarTokenRestablecerInicial() {
  try {
    const q = new URLSearchParams(location.search);
    const desdeQuery = q.get('restablecer');
    const partesHash = location.hash.slice(1).split('?');
    const desdeHash = partesHash[0] === 'restablecer' ? new URLSearchParams(partesHash[1] || '').get('token') : null;
    const token = (desdeQuery || desdeHash || '').trim();
    if (token) {
      sessionStorage.setItem('construtrack-token-restablecer', token);
      const urlLimpia = location.pathname + '#restablecer';
      history.replaceState(null, '', urlLimpia);
    }
  } catch (e) { }
}

(async function iniciar() {
  capturarTokenRestablecerInicial();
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
    if (typeof Ajustes !== 'undefined') Ajustes.ejecutarTransicionVista(() => pantallaRestablecer(parametros));
    else pantallaRestablecer(parametros);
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
    const pintarAcceso = () => {
      if (nombre === 'registro') pantallaRegistro(parametros);
      else if (nombre === 'recuperar') pantallaRecuperar();
      else if (nombre === 'demo') pantallaDemo();
      else pantallaLogin();
    };
    if ($('.acceso-caja') && typeof Ajustes !== 'undefined') Ajustes.ejecutarTransicionVista(pintarAcceso);
    else pintarAcceso();
    return;
  }
  if (!estado.usuario) {
    const pintarPendiente = () => {
      if (estado.cuenta && estado.cuenta.verificada === false) pantallaVerificarCorreo();
      else pantallaUnirse();
    };
    if ($('.acceso-caja') && typeof Ajustes !== 'undefined') Ajustes.ejecutarTransicionVista(pintarPendiente);
    else pintarPendiente();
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
  const yaEnApp = Boolean($('.app'));
  if (yaEnApp && typeof Ajustes !== 'undefined') {
    Ajustes.ejecutarTransicionVista(() => dibujarApp(vista));
  } else {
    dibujarApp(vista);
  }
}

function inicialesEmpresa(nombre) {
  const partes = String(nombre || 'CT').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'CT';
  return partes.length === 1
    ? partes[0].slice(0, 2).toUpperCase()
    : (partes[0][0] + partes[1][0]).toUpperCase();
}

function renderSelectorEmpresa(u) {
  if (!u.empresa) return '';
  const empresas = (u.empresas && u.empresas.length ? u.empresas : [{ nombre: u.empresa, rol: u.rol, puesto: u.puesto, activo: true, actual: true }])
    .filter((e) => e.activo !== false);
  const subtituloCuenta = u.correo || u.nombre || '';
  return `<details class="selector-empresa" id="selector-empresa">
    <summary class="selector-empresa-boton" title="Cambiar de empresa o sumarte a otra">
      <span class="selector-empresa-avatar" aria-hidden="true">${esc(inicialesEmpresa(u.empresa))}</span>
      <span class="selector-empresa-nombre">${esc(u.empresa)}</span>
      <span class="selector-empresa-flecha" aria-hidden="true">▾</span>
    </summary>
    <div class="selector-empresa-menu" role="menu" aria-label="Selector de empresas">
      <div class="meta-switcher-cabecera">
        <div>
          <div class="meta-switcher-titulo">Cambiar de empresa</div>
          <div class="meta-switcher-subtitulo">${esc(subtituloCuenta)}</div>
        </div>
        <span class="meta-switcher-contador">${empresas.length} ${empresas.length === 1 ? 'empresa' : 'empresas'}</span>
      </div>
      <div class="meta-switcher-lista">
        ${empresas.map((e) => {
          const esActual = Boolean(e.actual || e.nombre === u.empresa);
          const sublinea = e.puesto ? `${e.puesto} · ${e.rol}` : e.rol;
          return `<button type="button" class="selector-empresa-opcion${esActual ? ' activa' : ''}"
            data-cambiar-empresa="${esc(e.nombre)}" role="menuitem">
            <span class="meta-empresa-avatar${esActual ? ' activa' : ''}" aria-hidden="true">${esc(inicialesEmpresa(e.nombre))}</span>
            <span class="meta-empresa-info">
              <strong class="meta-empresa-nombre">${esc(e.nombre)}</strong>
              <span class="meta-empresa-puesto">${esc(sublinea)}</span>
            </span>
            <span class="meta-empresa-estado">
              ${esActual
                ? '<span class="selector-empresa-marca" aria-label="Empresa activa">✓</span>'
                : '<span class="meta-ingresar">Ingresar →</span>'}
            </span>
          </button>`;
        }).join('')}
      </div>
      ${Api.esDemo() ? '' : `<div class="selector-empresa-acciones">
        <button type="button" class="selector-empresa-accion" id="btn-crear-otra">
          <span class="meta-accion-icono" aria-hidden="true">＋</span>
          <span>Crear nueva empresa</span>
        </button>
        <button type="button" class="selector-empresa-accion" id="btn-unirse-otra">
          <span class="meta-accion-icono" aria-hidden="true">🔑</span>
          <span>Unirme con código de invitación</span>
        </button>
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

document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  const selector = $('#selector-empresa');
  if (selector && selector.open) selector.open = false;
});

function dibujarApp(vista) {
  const u = estado.usuario;
  const disponibles = VISTAS.filter((v) => v.disponible() && !v.oculta);
  const grupos = [...new Set(disponibles.map((v) => v.grupo))];
  $('#raiz').innerHTML = `<a class="saltar" href="#principal">Saltar al contenido</a>
    <div class="app">
      <header class="barra-superior">
        <a class="marca" href="index.html" aria-label="ConstruTrack">${LOGO}<span class="marca-texto">ConstruTrack</span></a>
        ${Api.esDemo() ? '<span class="chip chip-amarillo" title="Datos de prueba que se reinician con el servidor">Demo privada</span>' : ''}
        ${renderSelectorEmpresa(u)}
        <span class="espacio"></span>
        <a class="usuario-barra-btn" href="#mi-perfil" title="Abrir mi perfil y ajustes en esta empresa">
          <span class="ocultar-movil">${esc(u.nombre)}</span><span class="ocultar-movil">${chipRol(u.rol)}</span>
          <span class="avatar" aria-hidden="true">${esc(iniciales(u.nombre))}</span>
        </a>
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
  if (typeof Ajustes !== 'undefined') Ajustes.cargarParaUsuario(u);
  const selector = $('#selector-empresa');
  if (selector) {
    selector.querySelectorAll('[data-cambiar-empresa]').forEach((btn) => btn.addEventListener('click', async () => {
      const destino = btn.dataset.cambiarEmpresa;
      if (destino === u.empresa) {
        selector.open = false;
        return;
      }
      btn.disabled = true;
      const estadoEtiqueta = btn.querySelector('.meta-ingresar');
      if (estadoEtiqueta) estadoEtiqueta.textContent = 'Entrando…';
      try {
        const respuesta = await Api.cambiarEmpresa(destino);
        selector.open = false;
        estado.usuario = respuesta.usuario;
        aviso(respuesta.mensaje);
        enrutar();
      } catch (e) {
        btn.disabled = false;
        if (estadoEtiqueta) estadoEtiqueta.textContent = 'Ingresar →';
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
