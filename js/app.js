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
  verificarActualizacionOta(true);
  window.addEventListener('hashchange', enrutar);
  enrutar();
}());

function compararSemver(a, b) {
  const pa = String(a || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

async function verificarActualizacionOta(silencioso = true) {
  try {
    const resp = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!resp.ok) return null;
    const info = await resp.json();
    const versionLocal = (typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.8';
    const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
    const baseNativa = (pNat && typeof pNat.versionApp === 'function')
      ? String(pNat.versionApp())
      : null;
    const enIosNativo = typeof esAppIOS === 'function' && esAppIOS();

    if (info.versionWeb && compararSemver(info.versionWeb, versionLocal) > 0) {
      if (!silencioso) {
        aviso(`Aplicando actualización v${info.versionWeb} en línea…`);
        setTimeout(() => location.replace(location.pathname + '?r=' + Date.now() + location.hash), 450);
      } else {
        let barra = $('#aviso-ota');
        if (!barra) {
          barra = document.createElement('div');
          barra.id = 'aviso-ota';
          barra.className = 'aviso-ota-flotante';
          barra.innerHTML = `<span>✨ Nueva versión <strong>v${esc(info.versionWeb)}</strong> disponible sin reinstalar</span>
            <button type="button" class="btn btn-primario btn-chico" id="btn-aplicar-ota">Actualizar ahora</button>`;
          document.body.appendChild(barra);
          $('#btn-aplicar-ota').addEventListener('click', () => {
            location.replace(location.pathname + '?r=' + Date.now() + location.hash);
          });
        }
      }
      return info;
    }

    if (!enIosNativo && baseNativa && info.versionApkMinima && compararSemver(info.versionApkMinima, baseNativa) > 0 && !silencioso) {
      aviso(`Tu base Android es v${baseNativa}. Descarga la actualización nativa v${info.versionApkActual} desde el botón de Android.`, 'aviso');
      return info;
    }

    if (!silencioso) {
      const etiquetaNativa = baseNativa ? (` · ${enIosNativo ? 'iOS' : 'APK'} v${baseNativa}`) : '';
      aviso(`Ya tienes la última versión activa (v${versionLocal}${etiquetaNativa}).`);
    }
    return info;
  } catch (e) {
    if (!silencioso) aviso('No se pudo comprobar actualizaciones en este momento.', 'error');
    return null;
  }
}
window.verificarActualizacionOta = verificarActualizacionOta;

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
      if (nombre === 'onboarding') pantallaOnboardingInicial();
      else if (!nombre && typeof Tutorial !== 'undefined' && !Tutorial.vioBienvenida() && !leerInvitacionPendiente()) pantallaOnboardingInicial();
      else if (nombre === 'login') pantallaLogin();
      else if (nombre === 'registro') pantallaRegistro(parametros);
      else if (nombre === 'recuperar') pantallaRecuperar();
      else if (nombre === 'demo') pantallaDemo();
      else pantallaBienvenida();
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
      <div class="ct-switcher-cabecera">
        <div>
          <div class="ct-switcher-titulo">Cambiar de empresa</div>
          <div class="ct-switcher-subtitulo">${esc(subtituloCuenta)}</div>
        </div>
        <span class="ct-switcher-contador">${empresas.length} ${empresas.length === 1 ? 'empresa' : 'empresas'}</span>
      </div>
      <div class="ct-switcher-lista">
        ${empresas.map((e) => {
          const esActual = Boolean(e.actual || e.nombre === u.empresa);
          const etiquetaLic = e.esExenta ? ' · ★ Exenta' : (e.licenciaEstado ? ` · ${e.licenciaEstado}` : '');
          const sublinea = (e.puesto ? `${e.puesto} · ${e.rol}` : e.rol) + etiquetaLic;
          return `<button type="button" class="selector-empresa-opcion${esActual ? ' activa' : ''}"
            data-cambiar-empresa="${esc(e.nombre)}" role="menuitem">
            <span class="ct-empresa-avatar${esActual ? ' activa' : ''}" aria-hidden="true">${esc(inicialesEmpresa(e.nombre))}</span>
            <span class="ct-empresa-info">
              <strong class="ct-empresa-nombre">${esc(e.nombre)}</strong>
              <span class="ct-empresa-puesto">${esc(sublinea)}</span>
            </span>
            <span class="ct-empresa-estado">
              ${esActual
                ? '<span class="selector-empresa-marca" aria-label="Empresa activa">✓</span>'
                : '<span class="ct-ingresar">Ingresar →</span>'}
            </span>
          </button>`;
        }).join('')}
      </div>
      ${Api.esDemo() ? '' : `<div class="selector-empresa-acciones">
        <button type="button" class="selector-empresa-accion" id="btn-crear-otra">
          <span class="ct-accion-icono" aria-hidden="true">＋</span>
          <span>Crear nueva empresa</span>
        </button>
        <button type="button" class="selector-empresa-accion" id="btn-unirse-otra">
          <span class="ct-accion-icono" aria-hidden="true">🔑</span>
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
      const pendAprob = respuesta.usuario && respuesta.usuario.suscripcion && !respuesta.usuario.suscripcion.permiteOperar;
      location.hash = pendAprob ? 'mi-suscripcion' : 'registro-personal';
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
  cerrarMenuLateralMovil();
});

function alternarMenuLateralMovil(forzar) {
  const appEl = $('.app');
  const btn = $('#abrir-menu-lateral');
  if (!appEl) return false;
  const abrir = typeof forzar === 'boolean' ? forzar : !appEl.classList.contains('menu-movil-abierto');
  appEl.classList.toggle('menu-movil-abierto', abrir);
  document.documentElement.classList.toggle('menu-lateral-abierto', abrir);
  if (btn) {
    btn.setAttribute('aria-expanded', String(abrir));
    btn.setAttribute('aria-label', abrir ? 'Cerrar menú lateral' : 'Abrir menú lateral');
  }
  return abrir;
}

function cerrarMenuLateralMovil() {
  const appEl = $('.app');
  if (appEl && appEl.classList.contains('menu-movil-abierto')) {
    alternarMenuLateralMovil(false);
    return true;
  }
  return false;
}
window.cerrarMenuLateralMovil = cerrarMenuLateralMovil;

function animarContadoresVista(contenedor) {
  if (!contenedor || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  contenedor.querySelectorAll('.cifra .valor').forEach((el, idx) => {
    const textoOriginal = el.textContent.trim();
    const coincidencia = textoOriginal.match(/^(\d+(?:[.,]\d+)?)\s*(%|h|km|m)?$/i);
    if (!coincidencia) return;
    const usaComa = coincidencia[1].includes(',');
    const objetivo = parseFloat(coincidencia[1].replace(',', '.'));
    if (!Number.isFinite(objetivo) || objetivo <= 0) return;
    const sufijo = coincidencia[2] ? (textoOriginal.includes(' ' + coincidencia[2]) ? ' ' + coincidencia[2] : coincidencia[2]) : '';
    const decimales = coincidencia[1].includes('.') || usaComa ? 1 : 0;
    const duracion = 420 + Math.min(idx * 55, 220);
    const inicio = performance.now();
    const paso = (ahora) => {
      if (!el.isConnected) return;
      const t = Math.min(1, (ahora - inicio) / duracion);
      const ease = 1 - ((1 - t) ** 3);
      const actual = objetivo * ease;
      const formateado = decimales ? actual.toFixed(decimales) : String(Math.round(actual));
      el.textContent = (usaComa ? formateado.replace('.', ',') : formateado) + sufijo;
      if (t < 1) requestAnimationFrame(paso);
      else el.textContent = textoOriginal;
    };
    requestAnimationFrame(paso);
  });
}

function animarInformacionVista(contenedor) {
  if (!contenedor) return;
  animarContadoresVista(contenedor);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  contenedor.querySelectorAll('.cifra, .tarjeta, .kanban-columna, .alerta').forEach((el, i) => {
    el.style.setProperty('--orden-anim', String(Math.min(i, 10)));
    el.classList.add('info-animada');
  });
}

function dibujarApp(vista) {
  document.documentElement.classList.remove('menu-lateral-abierto');
  const u = estado.usuario;
  const disponibles = VISTAS.filter((v) => v.disponible() && !v.oculta);
  const grupos = [...new Set(disponibles.map((v) => v.grupo))];
  $('#raiz').innerHTML = `<a class="saltar" href="#principal">Saltar al contenido</a>
    <div class="app">
      <header class="barra-superior">
        <button class="btn-hamburguesa-app" id="abrir-menu-lateral" type="button" aria-expanded="false" aria-controls="menu-lateral-app" aria-label="Abrir menú lateral">
          <span class="hamburguesa-lineas" aria-hidden="true"></span>
        </button>
        <a class="marca" href="#asistencia" aria-label="ConstruTrack · Inicio del panel">${LOGO}<span class="marca-texto">ConstruTrack</span></a>
        ${Api.esDemo() ? '<span class="chip chip-amarillo ocultar-movil" title="Datos de prueba que se reinician con el servidor">Demo privada</span>' : ''}
        ${renderSelectorEmpresa(u)}
        <span class="espacio"></span>
        <button class="btn-tutorial-barra ocultar-movil-chico" id="abrir-guia-barra" type="button" title="Abrir tutorial interactivo">
          <span aria-hidden="true">🎓</span><span class="ocultar-movil">Tutorial</span>
        </button>
        <a class="usuario-barra-btn" href="#mi-perfil" title="Abrir mi perfil y ajustes en esta empresa">
          <span class="ocultar-movil">${esc(u.nombre)}</span><span class="ocultar-movil">${chipRol(u.rol)}</span>
          ${avatarHtml(u)}
        </a>
        <button class="btn btn-secundario btn-chico" id="cerrar-sesion" aria-label="Cerrar sesión">Salir</button>
      </header>
      <div class="lateral-velo" id="lateral-velo" aria-hidden="true"></div>
      <nav class="lateral" id="menu-lateral-app" aria-label="Menú principal">
        <div class="lateral-cabecera-movil">
          <div class="lateral-usuario-movil">
            ${avatarHtml(u)}
            <div class="lateral-usuario-datos">
              <strong>${esc(u.nombre)}</strong>
              <span>${esc(u.empresa || 'ConstruTrack')} · ${esc(u.rol)}</span>
            </div>
          </div>
          <button type="button" class="lateral-cerrar-movil" id="cerrar-menu-lateral" aria-label="Cerrar menú">✕</button>
        </div>
        <div class="lateral-lista-opciones">
          ${grupos.map((g) => (g ? `<div class="titulo-lateral">${esc(g)}</div>` : '') + disponibles.filter((v) => v.grupo === g).map((v, idx) => {
            const bloqueadoPlan = typeof Suscripcion !== 'undefined' && !Suscripcion.moduloPermitido(u, v.id);
            const candado = bloqueadoPlan ? '<span class="lateral-candado" aria-label="Requiere plan superior" title="Incluido en un plan superior">🔒</span>' : '';
            return `<a href="#${v.id}" style="--item-idx:${idx}" ${v.id === vista.id ? 'aria-current="page"' : ''}${bloqueadoPlan ? ' class="lateral-item-bloqueado"' : ''}><span class="lateral-icono" aria-hidden="true">${v.icono}</span><span class="lateral-texto">${esc(v.titulo)}</span>${candado}</a>`;
          }).join('')).join('')}
        </div>
        <div class="lateral-acciones-movil">
          <button type="button" class="btn btn-contorno btn-chico btn-bloque" id="abrir-guia-lateral">🎓 Ver tutorial de uso</button>
        </div>
        <div class="firma-lateral">© ConstruTrack <strong>v${esc(CONFIG.version || '3.1.0')}</strong> · <strong>AteStackDev</strong><br><a href="mailto:atestackdev@gmail.com">atestackdev@gmail.com</a> · <button type="button" class="btn-texto-pie" id="abrir-legal-lateral" style="font-size:11.5px">Términos y privacidad</button>${(typeof esAppNativa === 'function' && !esAppNativa() && typeof esPwaStandalone === 'function' && !esPwaStandalone()) ? ' · <button type="button" class="btn-texto-pie" data-abrir-descargas style="font-size:11.5px">💻 Instalar App</button>' : ''}</div>
      </nav>
      <main class="contenido" id="principal" tabindex="-1"><p class="vacio"><span class="girando"></span> Cargando…</p></main>
    </div>`;
  $('#cerrar-sesion').addEventListener('click', cerrarSesion);
  const btnMenuMovil = $('#abrir-menu-lateral');
  const btnCerrarMovil = $('#cerrar-menu-lateral');
  const veloMovil = $('#lateral-velo');
  if (btnMenuMovil) btnMenuMovil.addEventListener('click', () => alternarMenuLateralMovil());
  if (btnCerrarMovil) btnCerrarMovil.addEventListener('click', () => cerrarMenuLateralMovil());
  if (veloMovil) veloMovil.addEventListener('click', () => cerrarMenuLateralMovil());
  $('#menu-lateral-app').querySelectorAll('a[href^="#"]').forEach((enlace) => {
    enlace.addEventListener('click', () => {
      enlace.classList.add('pulsado');
      cerrarMenuLateralMovil();
    });
  });
  const btnLegalLateral = $('#abrir-legal-lateral');
  if (btnLegalLateral && typeof Legal !== 'undefined') {
    btnLegalLateral.addEventListener('click', () => {
      cerrarMenuLateralMovil();
      Legal.abrir('terminos');
    });
  }
  const btnGuiaLateral = $('#abrir-guia-lateral');
  if (btnGuiaLateral && typeof Tutorial !== 'undefined') {
    btnGuiaLateral.addEventListener('click', () => {
      cerrarMenuLateralMovil();
      Tutorial.abrirGuiaPanel(u);
    });
  }
  const btnGuiaBarra = $('#abrir-guia-barra');
  if (btnGuiaBarra && typeof Tutorial !== 'undefined') {
    btnGuiaBarra.addEventListener('click', () => Tutorial.abrirGuiaPanel(u));
  }
  if (typeof Ajustes !== 'undefined') Ajustes.cargarParaUsuario(u);
  if (typeof Tutorial !== 'undefined') Tutorial.verificarPrimeraVezEnPanel(u);
  const selector = $('#selector-empresa');
  if (selector) {
    selector.querySelectorAll('[data-cambiar-empresa]').forEach((btn) => btn.addEventListener('click', async () => {
      const destino = btn.dataset.cambiarEmpresa;
      if (destino === u.empresa) {
        selector.open = false;
        return;
      }
      btn.disabled = true;
      const estadoEtiqueta = btn.querySelector('.ct-ingresar');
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
    if (btnUnirse) {
      btnUnirse.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selector.open = false;
        setTimeout(() => abrirModalUnirseEmpresa(leerInvitacionPendiente()), 40);
      });
    }
    const btnCrear = $('#btn-crear-otra');
    if (btnCrear) {
      btnCrear.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selector.open = false;
        setTimeout(() => abrirModalCrearEmpresa(), 40);
      });
    }
  }
  document.title = vista.titulo + ' · ConstruTrack';
  const principal = contenido();
  vista.dibujar().then(() => {
    if (principal.isConnected) {
      if (typeof Suscripcion !== 'undefined' && vista.id !== 'mi-suscripcion' && vista.id !== 'admin-licencias') {
        const banner = Suscripcion.bannerEstadoEnApp(u);
        if (banner) principal.insertAdjacentHTML('afterbegin', banner);
      }
      animarInformacionVista(principal);
    }
  }).catch((e) => {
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
  location.hash = 'inicio';
  enrutar();
}

if (typeof registrarServiceWorkerSeguro === 'function') {
  registrarServiceWorkerSeguro();
}
