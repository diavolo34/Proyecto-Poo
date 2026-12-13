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

function enrutar() {
  const { nombre, parametros } = ruta();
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
  const vista = vistaActual() || VISTAS[0];
  if (vista.id !== nombre) history.replaceState(null, '', '#' + vista.id);
  dibujarApp(vista);
}

function dibujarApp(vista) {
  const u = estado.usuario;
  const disponibles = VISTAS.filter((v) => v.disponible() && !v.oculta);
  const grupos = [...new Set(disponibles.map((v) => v.grupo))];
  $('#raiz').innerHTML = `<a class="saltar" href="#principal">Saltar al contenido</a>
    <div class="app">
      <header class="barra-superior">
        <a class="marca" href="index.html">${LOGO} ConstruTrack</a>
        ${Api.esDemo() ? '<span class="chip chip-amarillo" title="Datos de prueba que se reinician con el servidor">Demo privada</span>' : ''}
        ${u.empresa ? `<span class="empresa-actual ocultar-movil" title="Tu empresa">${esc(u.empresa)}</span>` : ''}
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
