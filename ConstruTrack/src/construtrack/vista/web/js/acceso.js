const DIAPOSITIVAS_ACCESO = [
  { img: 'img/acceso-bg-1.jpg', leyenda: 'Control de asistencia y operaciones en múltiples frentes de obra' },
  { img: 'img/acceso-bg-2.jpg', leyenda: 'Supervisión ejecutiva en tiempo real desde cualquier dispositivo' },
  { img: 'img/acceso-bg-3.jpg', leyenda: 'Coordinación diaria de cuadrillas con puntualidad comprobable' },
  { img: 'img/acceso-bg-4.jpg', leyenda: 'Custodia responsable de herramientas, equipos y dotación' },
];

let temporizadorCarruselAcceso = null;

function marcoAcceso(contenido, opciones = {}) {
  if (temporizadorCarruselAcceso) {
    clearInterval(temporizadorCarruselAcceso);
    temporizadorCarruselAcceso = null;
  }
  const claseExtra = opciones.bienvenida ? ' pagina-acceso-bienvenida' : (opciones.onboarding ? ' pagina-acceso-onboarding' : '');
  const ocultarMarcaSuperior = Boolean(opciones.ocultarMarca);
  $('#raiz').innerHTML = `<div class="pagina-acceso${claseExtra}">
    <div class="acceso-carrusel" aria-hidden="true">
      ${DIAPOSITIVAS_ACCESO.map((d, i) => `
        <div class="acceso-slide${i === 0 ? ' activo' : ''}" style="background-image:url('${d.img}')"></div>
      `).join('')}
      <div class="acceso-velo"></div>
    </div>
    <div class="acceso-envoltorio">
      <main class="acceso-caja${opciones.bienvenida ? ' acceso-caja-bienvenida' : ''}" id="principal">
        ${ocultarMarcaSuperior ? '' : `<a class="marca" href="#inicio">${LOGO} ConstruTrack</a>`}
        ${contenido}
        <div class="acceso-pie">
          <div class="acceso-pie-enlaces">
            ${(typeof esAppNativa === 'function' ? esAppNativa() : Boolean(typeof window !== 'undefined' && window.ConstruTrackAndroid)) ? '' : '<a href="index.html">Sitio web</a><span aria-hidden="true">·</span>'}
            ${(typeof esDispositivoIOS === 'function' && esDispositivoIOS() && typeof esPwaStandalone === 'function' && !esPwaStandalone()) ? '<button type="button" class="btn-texto-pie" data-instalar-ios>🍏 Instalar en iPhone</button><span aria-hidden="true">·</span>' : ((typeof esAppNativa === 'function' && !esAppNativa() && typeof esPwaStandalone === 'function' && !esPwaStandalone()) ? '<button type="button" class="btn-texto-pie" data-instalar-pwa>💻 Instalar App</button><span aria-hidden="true">·</span>' : '')}
            <button type="button" class="btn-texto-pie" data-abrir-tutorial>Tutorial</button>
            <span aria-hidden="true">·</span>
            <button type="button" class="btn-texto-pie" data-abrir-soporte>Soporte</button>
            <span aria-hidden="true">·</span>
            <button type="button" class="btn-texto-pie" data-abrir-legal>Términos y privacidad</button>
          </div>
          <div class="pequeno suave" style="margin-top:8px">© ConstruTrack <strong>v${esc(CONFIG.version || '3.1.0')}</strong> · <strong>AteStackDev</strong> · <a href="mailto:atestackdev@gmail.com">atestackdev@gmail.com</a></div>
        </div>
      </main>
      <div class="acceso-indicadores" aria-hidden="true">
        <span class="acceso-leyenda" id="acceso-leyenda">${esc(DIAPOSITIVAS_ACCESO[0].leyenda)}</span>
        <div class="acceso-puntos">
          ${DIAPOSITIVAS_ACCESO.map((_, i) => `<button type="button" class="acceso-punto${i === 0 ? ' activo' : ''}" data-slide="${i}" tabindex="-1"></button>`).join('')}
        </div>
      </div>
    </div>
  </div>`;

  document.querySelectorAll('[data-abrir-soporte]').forEach((b) => b.addEventListener('click', () => {
    if (typeof Soporte !== 'undefined') Soporte.abrir();
  }));
  document.querySelectorAll('[data-abrir-tutorial]').forEach((b) => b.addEventListener('click', () => {
    if (typeof Tutorial !== 'undefined') Tutorial.abrirModalBienvenida();
  }));
  document.querySelectorAll('[data-abrir-legal]').forEach((b) => b.addEventListener('click', () => {
    if (typeof Legal !== 'undefined') Legal.abrir('terminos');
  }));

  const slides = [...document.querySelectorAll('.acceso-slide')];
  const puntos = [...document.querySelectorAll('.acceso-punto')];
  const leyenda = $('#acceso-leyenda');
  let actual = 0;

  const irASlide = (nuevo) => {
    if (!slides.length || !slides[0].isConnected) {
      if (temporizadorCarruselAcceso) clearInterval(temporizadorCarruselAcceso);
      return;
    }
    actual = (nuevo + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('activo', i === actual));
    puntos.forEach((p, i) => p.classList.toggle('activo', i === actual));
    if (leyenda) leyenda.textContent = DIAPOSITIVAS_ACCESO[actual].leyenda;
  };

  puntos.forEach((p) => p.addEventListener('click', () => {
    irASlide(Number(p.dataset.slide));
  }));

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    temporizadorCarruselAcceso = setInterval(() => irASlide(actual + 1), 5200);
  }
}

function mostrarErrorFormulario(formulario, mensaje) {
  const caja = formulario.querySelector('.mensaje-error');
  caja.textContent = mensaje;
  caja.classList.remove('oculto');
}

function pantallaOnboardingInicial() {
  let pasoActual = 0;
  const finalizar = () => {
    if (typeof Tutorial !== 'undefined') Tutorial.marcarBienvenidaVista();
    location.hash = 'inicio';
    if (location.hash === '#inicio') enrutar();
  };

  const dibujarPaso = () => {
    const lista = typeof PASOS_BIENVENIDA !== 'undefined' ? PASOS_BIENVENIDA : [];
    if (!lista.length) {
      finalizar();
      return;
    }
    const p = lista[pasoActual];
    const esUltimo = pasoActual === lista.length - 1;
    marcoAcceso(`
      <div class="onb-barra-top">
        <span class="onb-marca-mini">${LOGO} <strong>ConstruTrack</strong></span>
        <button type="button" class="btn btn-enlace btn-chico" id="onb-omitir">Omitir →</button>
      </div>
      <div class="tutorial-ilustracion">${ILUSTRACIONES_TUTORIAL[pasoActual]}</div>
      <div class="tutorial-meta">
        <span class="chip chip-azul">${esc(p.etiqueta)}</span>
        <span class="pequeno suave">Paso ${pasoActual + 1} de ${lista.length}</span>
      </div>
      <h1 class="onb-titulo">${esc(p.titulo)}</h1>
      <p class="onb-resumen">${esc(p.resumen)}</p>
      <ul class="tutorial-lista-puntos">
        ${p.puntos.map((item) => `<li><span>✓</span> ${esc(item)}</li>`).join('')}
      </ul>
      <div class="onb-acciones">
        <div class="tutorial-indicadores" aria-label="Progreso del tutorial">
          ${lista.map((_, i) => `<button type="button" class="tutorial-dot${i === pasoActual ? ' activo' : ''}" data-onb-dot="${i}" aria-label="Ir al paso ${i + 1}"></button>`).join('')}
        </div>
        <div class="onb-botones">
          ${pasoActual > 0 ? '<button type="button" class="btn btn-contorno" id="onb-anterior">Atrás</button>' : ''}
          <button type="button" class="btn btn-primario" id="onb-siguiente">${esUltimo ? 'Comenzar ahora' : 'Siguiente →'}</button>
        </div>
      </div>
    `, { onboarding: true, ocultarMarca: true });

    $('#onb-omitir').addEventListener('click', finalizar);
    const btnAnt = $('#onb-anterior');
    if (btnAnt) {
      btnAnt.addEventListener('click', () => {
        pasoActual -= 1;
        if (typeof Ajustes !== 'undefined') Ajustes.ejecutarTransicionVista(dibujarPaso);
        else dibujarPaso();
      });
    }
    $('#onb-siguiente').addEventListener('click', () => {
      if (esUltimo) {
        finalizar();
      } else {
        pasoActual += 1;
        if (typeof Ajustes !== 'undefined') Ajustes.ejecutarTransicionVista(dibujarPaso);
        else dibujarPaso();
      }
    });
    document.querySelectorAll('[data-onb-dot]').forEach((d) => d.addEventListener('click', () => {
      pasoActual = Number(d.dataset.onbDot);
      dibujarPaso();
    }));
  };

  dibujarPaso();
}

async function iniciarSesionConHuellaEnPantalla(boton, contenedorError) {
  if (typeof Biometria === 'undefined' || !Biometria.estaConfigurada()) return;
  const textoOriginal = boton.innerHTML;
  boton.disabled = true;
  boton.textContent = 'Verificando huella…';
  if (contenedorError) contenedorError.classList.add('oculto');
  try {
    const cred = await Biometria.obtenerCredencialesConHuella();
    const sesion = await Api.iniciarSesion(cred.identificador, cred.clave);
    if (sesion.dosPasos) {
      pantallaDosPasos(sesion.desafio, { identificador: cred.identificador, clave: cred.clave });
      return;
    }
    estado.usuario = sesion.usuario;
    estado.cuenta = sesion.cuenta;
    const pendienteInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
    location.hash = sesion.pendiente ? 'unirse' : (pendienteInv ? 'unirse' : 'asistencia');
    enrutar();
  } catch (e) {
    boton.disabled = false;
    boton.innerHTML = textoOriginal;
    if (e && (e.cancelado || e.name === 'NotAllowedError')) return;
    const mensaje = (e && e.message) || 'No se pudo iniciar sesión con huella. Usa tu clave.';
    if (contenedorError) {
      contenedorError.textContent = mensaje;
      contenedorError.classList.remove('oculto');
    } else {
      aviso(mensaje, 'error');
    }
  }
}

function pantallaBienvenida() {
  const codigoInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
  const iconoArqui = typeof AVATAR_ARQUI_SVG !== 'undefined' ? AVATAR_ARQUI_SVG : '';
  const bioInfo = typeof Biometria !== 'undefined' && Biometria.estaConfigurada() ? Biometria.infoGuardada() : null;
  marcoAcceso(`
    <div class="bienvenida-hero">
      <div class="bienvenida-top-acciones">
        <span class="bienvenida-badge">v${esc(CONFIG.version || '3.0.7')} · Corporativo</span>
        <button type="button" class="bienvenida-btn-guia" id="btn-bienvenida-tutorial">🎓 Cómo funciona</button>
      </div>
      <div class="bienvenida-emblema">${LOGO}</div>
      <h1 class="bienvenida-nombre">ConstruTrack</h1>
      <p class="bienvenida-eslogan">Gestión de asistencia verificada con GPS, proyectos y talento humano en tiempo real.</p>
    </div>

    ${codigoInv ? `<div class="mensaje mensaje-info pequeno" role="status">
      Código de invitación listo: <strong>${esc(codigoInv)}</strong>. Inicia sesión o regístrate para sumarte a la empresa.
    </div>` : ''}

    <div class="bienvenida-acciones">
      ${bioInfo ? `<button class="btn btn-primario btn-bloque btn-grande bienvenida-btn-huella" type="button" id="btn-bienvenida-huella">
        <span aria-hidden="true">👆</span> Iniciar sesión con huella${bioInfo.nombre ? ' · ' + esc(bioInfo.nombre.split(' ')[0]) : ''}
      </button>` : ''}
      <a class="btn ${bioInfo ? 'btn-contorno' : 'btn-primario btn-grande bienvenida-btn-principal'} btn-bloque" href="#login">
        ${bioInfo ? 'Iniciar sesión con correo o clave' : 'Iniciar sesión'}
      </a>
      <a class="btn btn-secundario btn-bloque bienvenida-btn-empresa" href="#registro?tipo=gerente">
        Crear empresa
      </a>
      <button class="btn btn-contorno btn-bloque" type="button" id="btn-bienvenida-soporte">
        Contactar con soporte
      </button>
    </div>

    <div class="bienvenida-unirse-linea">
      <span>¿Te invitaron con un código <code>CT-XXXX-XXXX</code>?</span>
      <a href="#registro">Unirme a una empresa →</a>
    </div>

    <section class="bienvenida-arqui" aria-label="Asistente inteligente Arqui">
      <div class="bienvenida-arqui-cabecera">
        <div class="bienvenida-arqui-identidad">
          <span class="bienvenida-arqui-avatar">${iconoArqui}</span>
          <div>
            <div class="bienvenida-arqui-titulo">Arqui <span class="arqui-estado-pill">En línea</span></div>
            <div class="pequeno suave">Asistente virtual de ConstruTrack</div>
          </div>
        </div>
        <button type="button" class="btn btn-enlace btn-chico" id="btn-abrir-arqui-directo">Abrir chat</button>
      </div>
      <div class="bienvenida-arqui-chips">
        <button type="button" data-pregunta-arqui="¿Cómo creo mi empresa?">¿Cómo creo mi empresa?</button>
        <button type="button" data-pregunta-arqui="Tengo un código de invitación">Código de invitación</button>
        <button type="button" data-pregunta-arqui="¿Cómo funciona la foto con GPS?">Foto y GPS</button>
      </div>
      <form class="bienvenida-arqui-form" id="form-arqui-bienvenida" novalidate>
        <label for="input-arqui-bienvenida" class="solo-lector">Pregúntale a Arqui</label>
        <input id="input-arqui-bienvenida" autocomplete="off" placeholder="Pregúntale algo a Arqui…">
        <button type="submit" class="btn btn-primario btn-chico">Preguntar</button>
      </form>
    </section>
  `, { bienvenida: true, ocultarMarca: true });

  $('#btn-bienvenida-soporte').addEventListener('click', () => {
    if (typeof Soporte !== 'undefined') Soporte.abrir();
  });
  const btnHuellaBienvenida = $('#btn-bienvenida-huella');
  if (btnHuellaBienvenida) {
    btnHuellaBienvenida.addEventListener('click', () => iniciarSesionConHuellaEnPantalla(btnHuellaBienvenida, null));
  }
  $('#btn-bienvenida-tutorial').addEventListener('click', () => {
    if (typeof Tutorial !== 'undefined') Tutorial.abrirModalBienvenida();
  });
  $('#btn-abrir-arqui-directo').addEventListener('click', () => {
    if (typeof ChatUI !== 'undefined') ChatUI.abrirConPregunta();
  });
  document.querySelectorAll('[data-pregunta-arqui]').forEach((chipBtn) => {
    chipBtn.addEventListener('click', () => {
      if (typeof ChatUI !== 'undefined') ChatUI.abrirConPregunta(chipBtn.dataset.preguntaArqui);
    });
  });
  $('#form-arqui-bienvenida').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const pregunta = $('#input-arqui-bienvenida').value.trim();
    $('#input-arqui-bienvenida').value = '';
    if (typeof ChatUI !== 'undefined') ChatUI.abrirConPregunta(pregunta);
  });
}

function pantallaLogin() {
  const codigoInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
  const bioInfo = typeof Biometria !== 'undefined' && Biometria.estaConfigurada() ? Biometria.infoGuardada() : null;
  marcoAcceso(`
    <div class="acceso-volver-fila"><a class="acceso-volver" href="#inicio">← Volver al inicio</a></div>
    <h1>Inicia sesión para continuar</h1>
    <p class="bajada">Usa tu correo o tu cédula y tu clave${bioInfo ? ', o entra en un toque con tu huella.' : '.'}</p>
    ${codigoInv ? `<div class="mensaje mensaje-info pequeno" role="status">Código <strong>${esc(codigoInv)}</strong> listo para canjear. Inicia sesión para sumarte a la nueva empresa.</div>` : ''}
    ${bioInfo ? `<div class="bio-acceso-rapido">
      <button type="button" class="btn btn-secundario btn-bloque bio-btn-login" id="btn-login-huella">
        <span aria-hidden="true">👆</span>
        <span><strong>Iniciar sesión con huella</strong>${bioInfo.nombre ? `<small>Cuenta vinculada: ${esc(bioInfo.nombre)}</small>` : ''}</span>
      </button>
    </div>
    <div class="separador">o ingresa con tu clave</div>` : ''}
    <form id="form-login" novalidate>
      <div class="campo"><label for="identificador">Correo o cédula *</label>
        <input id="identificador" name="identificador" autocomplete="username" required placeholder="tu@correo.com o 30000001" value="${esc(bioInfo ? bioInfo.identificador : '')}"></div>
      <div class="campo"><label for="clave">Clave *</label>
        <input id="clave" name="clave" type="password" autocomplete="current-password" required></div>
      <p class="enlace-olvido"><a href="#recuperar">¿Olvidaste tu clave?</a></p>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Continuar</button>
    </form>
    <div class="separador">¿Primera vez en ConstruTrack?</div>
    <a class="btn btn-contorno btn-bloque" href="#registro">Crear una cuenta</a>
    ${Api.servidor.demo ? `<div class="demo-usuarios"><strong>Usuarios de prueba</strong> (clic para completar):<br>
      <button class="btn btn-enlace" data-demo="carlos.mendez@construtrack.demo|gerente123">Gerente</button>·
      <button class="btn btn-enlace" data-demo="20000001|super123">Supervisor</button>·
      <button class="btn btn-enlace" data-demo="30000001|emp123">Empleado</button>·
      <button class="btn btn-enlace" data-demo="rosa.gutierrez@correo.com|rosa1234">Sin empresa</button>
    </div>` : ''}`);
  const formulario = $('#form-login');
  const btnLoginHuella = $('#btn-login-huella');
  if (btnLoginHuella) {
    btnLoginHuella.addEventListener('click', () => iniciarSesionConHuellaEnPantalla(btnLoginHuella, formulario.querySelector('.mensaje-error')));
  }
  document.querySelectorAll('[data-demo]').forEach((boton) => boton.addEventListener('click', () => {
    const [id, clave] = boton.dataset.demo.split('|');
    $('#identificador').value = id;
    $('#clave').value = clave;
    $('#clave').focus();
  }));
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const { identificador, clave } = datosFormulario(formulario);
    if (!identificador.trim() || !clave) {
      mostrarErrorFormulario(formulario, 'Escribe tu correo o cédula y tu clave.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    boton.textContent = 'Entrando…';
    try {
      const sesion = await Api.iniciarSesion(identificador, clave);
      if (sesion.dosPasos) {
        pantallaDosPasos(sesion.desafio, { identificador, clave });
        return;
      }
      estado.usuario = sesion.usuario;
      estado.cuenta = sesion.cuenta;
      if (typeof Biometria !== 'undefined') {
        const nombreBio = (sesion.usuario && sesion.usuario.nombre)
          || (sesion.cuenta && `${sesion.cuenta.nombre || ''} ${sesion.cuenta.apellido || ''}`.trim())
          || identificador;
        await Biometria.ofrecerPrimeraVez({ identificador, clave, nombre: nombreBio });
      }
      const pendienteInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
      location.hash = sesion.pendiente ? 'unirse' : (pendienteInv ? 'unirse' : 'asistencia');
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      $('#clave').select();
    } finally {
      boton.disabled = false;
      boton.textContent = 'Continuar';
    }
  });
  $('#identificador').focus();
}

let tokenRestablecer = null;

function guardarTokenRestablecer(token) {
  tokenRestablecer = token || null;
  try {
    if (token) sessionStorage.setItem('construtrack-token-restablecer', token);
    else sessionStorage.removeItem('construtrack-token-restablecer');
  } catch (e) { }
}

function leerTokenRestablecer() {
  if (tokenRestablecer) return tokenRestablecer;
  try {
    tokenRestablecer = sessionStorage.getItem('construtrack-token-restablecer') || null;
  } catch (e) { }
  return tokenRestablecer;
}

function iniciarEnfriamientoBoton(boton, textoNormal, segundos = 30) {
  let restante = segundos;
  boton.disabled = true;
  boton.textContent = `${textoNormal} (${restante} s)`;
  const timer = setInterval(() => {
    if (!boton.isConnected) {
      clearInterval(timer);
      return;
    }
    restante -= 1;
    if (restante <= 0) {
      clearInterval(timer);
      boton.disabled = false;
      boton.textContent = textoNormal;
    } else {
      boton.textContent = `${textoNormal} (${restante} s)`;
    }
  }, 1000);
}

function pantallaDosPasos(desafio, credBio = null) {
  marcoAcceso(`
    <h1>Verificación en dos pasos</h1>
    <p class="bajada">Abre tu aplicación de autenticación (Google Authenticator, Microsoft Authenticator…) y escribe
      el código de 6 dígitos de ConstruTrack.</p>
    <form id="form-dos-pasos" novalidate>
      <div class="campo"><label for="codigo-dos-pasos">Código *</label>
        <input id="codigo-dos-pasos" name="codigo" class="codigo-grande" inputmode="numeric" autocomplete="one-time-code"
          maxlength="9" required placeholder="000000">
        <span class="ayuda">¿Perdiste el teléfono? Escribe uno de tus códigos de respaldo, por ejemplo ABCD-EF23.</span></div>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Verificar y entrar</button>
    </form>
    <button class="btn btn-enlace btn-bloque" id="volver-login" type="button">Volver a iniciar sesión</button>`);
  const formulario = $('#form-dos-pasos');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const codigo = $('#codigo-dos-pasos').value.trim();
    if (!codigo) {
      mostrarErrorFormulario(formulario, 'Escribe el código de tu aplicación.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const sesion = await Api.completarDosPasos(desafio, codigo);
      estado.usuario = sesion.usuario;
      estado.cuenta = sesion.cuenta;
      if (credBio && typeof Biometria !== 'undefined') {
        const nombreBio = (sesion.usuario && sesion.usuario.nombre)
          || (sesion.cuenta && `${sesion.cuenta.nombre || ''} ${sesion.cuenta.apellido || ''}`.trim())
          || credBio.identificador;
        await Biometria.ofrecerPrimeraVez({
          identificador: credBio.identificador,
          clave: credBio.clave,
          nombre: nombreBio,
        });
      }
      const pendienteInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
      location.hash = sesion.pendiente ? 'unirse' : (pendienteInv ? 'unirse' : 'asistencia');
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      $('#codigo-dos-pasos').select();
      boton.disabled = false;
    }
  });
  $('#volver-login').addEventListener('click', pantallaLogin);
  $('#codigo-dos-pasos').focus();
}

function pantallaRecuperar(correoInicial = '') {
  marcoAcceso(`
    <div class="acceso-volver-fila"><a class="acceso-volver" href="#inicio">← Volver al inicio</a></div>
    <h1>¿Olvidaste tu clave?</h1>
    <p class="bajada">Escribe el correo con el que te registraste y te enviaremos un enlace para elegir una clave nueva.</p>
    <div id="zona-recuperar">
      <form id="form-recuperar" novalidate>
        <div class="campo"><label for="correo-recuperar">Correo electrónico *</label>
          <input id="correo-recuperar" name="correo" type="email" autocomplete="email" required
            value="${esc(correoInicial)}" placeholder="tu@correo.com"></div>
        <div class="mensaje mensaje-error oculto" role="alert"></div>
        <button class="btn btn-primario btn-bloque" type="submit">Enviarme el enlace</button>
      </form>
    </div>
    <p class="nota-acceso">Si tu gerente creó tu usuario solo con la cédula, sin correo, pídele que te asigne una clave nueva.</p>
    <div class="separador">¿La recordaste?</div>
    <a class="btn btn-contorno btn-bloque" href="#login">Volver a iniciar sesión</a>`);
  const zona = $('#zona-recuperar');
  const formulario = $('#form-recuperar');

  function mostrarPanelReenvio(correo, mensaje) {
    zona.innerHTML = `
      <div class="mensaje mensaje-info" role="status">
        ${esc(mensaje)}<br>
        <strong>Correo:</strong> ${esc(correo)}<br>
        <span class="pequeno">El enlace vence en 30 minutos y sirve una sola vez. Revisa también la carpeta de <strong>Spam</strong>.</span>
      </div>
      <div class="mensaje mensaje-error oculto" id="error-reenvio-clave" role="alert" style="margin-top:10px"></div>
      <div style="display:grid;gap:8px;margin-top:12px">
        <button type="button" class="btn btn-secundario btn-bloque" id="btn-reenviar-recuperacion">Reenviar correo</button>
        <button type="button" class="btn btn-enlace btn-bloque" id="btn-cambiar-correo-rec">Escribir otro correo</button>
      </div>`;
    const btnReenviar = $('#btn-reenviar-recuperacion');
    const cajaError = $('#error-reenvio-clave');
    iniciarEnfriamientoBoton(btnReenviar, 'Reenviar correo', 30);

    btnReenviar.addEventListener('click', async () => {
      cajaError.classList.add('oculto');
      btnReenviar.disabled = true;
      btnReenviar.textContent = 'Reenviando…';
      try {
        const resp = await Api.olvideClave(correo);
        aviso('Correo reenviado a ' + correo + '. Revisa Recibidos y Spam.');
        if (resp && resp.mensaje) {
          zona.querySelector('.mensaje-info').innerHTML = `${esc(resp.mensaje)}<br>
            <strong>Correo:</strong> ${esc(correo)}<br>
            <span class="pequeno">Te acabamos de enviar un enlace nuevo (el anterior quedó anulado).</span>`;
        }
        iniciarEnfriamientoBoton(btnReenviar, 'Reenviar correo', 30);
      } catch (e) {
        cajaError.textContent = e.message;
        cajaError.classList.remove('oculto');
        btnReenviar.disabled = false;
        btnReenviar.textContent = 'Reenviar correo';
      }
    });

    $('#btn-cambiar-correo-rec').addEventListener('click', () => pantallaRecuperar(correo));
  }

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const correo = $('#correo-recuperar').value.trim();
    if (!correo.includes('@')) {
      mostrarErrorFormulario(formulario, 'Escribe el correo con el que te registraste.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    boton.textContent = 'Enviando…';
    try {
      const respuesta = await Api.olvideClave(correo);
      mostrarPanelReenvio(correo, respuesta.mensaje);
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      boton.disabled = false;
      boton.textContent = 'Enviarme el enlace';
    }
  });
  $('#correo-recuperar').focus();
}

function pantallaRestablecer(parametros) {
  const tokenUrl = parametros.get('token') || new URLSearchParams(location.search).get('restablecer');
  if (tokenUrl) {
    guardarTokenRestablecer(tokenUrl.trim());
    history.replaceState(null, '', location.pathname + '#restablecer');
  }
  const tokenActivo = leerTokenRestablecer();
  if (!tokenActivo) {
    marcoAcceso(`
      <h1>Enlace no válido</h1>
      <p class="mensaje mensaje-error" role="alert">Este enlace para restablecer la clave no es válido o ya se usó.</p>
      <a class="btn btn-primario btn-bloque" href="#recuperar">Pedir un enlace nuevo</a>`);
    return;
  }
  marcoAcceso(`
    <h1>Elige una clave nueva</h1>
    <p class="bajada">Al guardarla, se cerrarán las sesiones abiertas con tu clave anterior.</p>
    <form id="form-restablecer" novalidate>
      <div class="campo"><label for="clave-nueva">Clave nueva *</label>
        <input id="clave-nueva" name="clave" type="password" autocomplete="new-password" required>
        <span class="ayuda">Mínimo 8 caracteres, con letras y números.</span></div>
      <div class="campo"><label for="clave-confirmacion">Repite la clave nueva *</label>
        <input id="clave-confirmacion" name="confirmacion" type="password" autocomplete="new-password" required></div>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Guardar clave nueva</button>
    </form>
    <p class="nota-acceso">¿El enlace venció? <a href="#recuperar" id="pedir-otro-enlace">Solicitar o reenviar otro correo</a>.</p>`);
  const pedirOtro = $('#pedir-otro-enlace');
  if (pedirOtro) pedirOtro.addEventListener('click', () => guardarTokenRestablecer(null));
  const formulario = $('#form-restablecer');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const { clave, confirmacion } = datosFormulario(formulario);
    if (clave !== confirmacion) {
      mostrarErrorFormulario(formulario, 'Las dos claves no coinciden. Escríbelas de nuevo.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    try {
      const respuesta = await Api.restablecerClave(tokenActivo, clave, confirmacion);
      guardarTokenRestablecer(null);
      Api.guardarToken(null);
      estado.usuario = null;
      estado.cuenta = null;
      aviso(respuesta.mensaje);
      location.hash = 'login';
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      boton.disabled = false;
      boton.textContent = 'Guardar clave nueva';
    }
  });
  $('#clave-nueva').focus();
}

function pantallaRegistro(parametros) {
  if (parametros.get('codigo') && typeof guardarInvitacionPendiente === 'function') {
    guardarInvitacionPendiente(parametros.get('codigo'));
  }
  const codigoInv = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
  const refUrl = (parametros.get('ref') || '').trim().toUpperCase();
  const planUrl = (parametros.get('plan') || '').trim().toUpperCase();
  if (planUrl) {
    try {
      if (planUrl === 'PRUEBA_GUIADA') sessionStorage.removeItem('construtrack-plan-elegido');
      else sessionStorage.setItem('construtrack-plan-elegido', planUrl);
    } catch (e) { }
  }
  const NOMBRES_PLAN_REGISTRO = {
    PRUEBA_GUIADA: 'Prueba Guiada · 1 mes gratuito (sujeta a aprobación de AteStackDev)',
    BASICO: 'Plan Básico · $4,99/mes ($49,99/año · hasta 5 usuarios y 1 proyecto)',
    CUADRILLA: 'Plan Cuadrilla · $14,99/mes ($149/año · hasta 15 usuarios y 3 proyectos)',
    CONSTRUCTORA_PRO: 'Constructora Pro · $24,99/mes ($249/año · hasta 45 usuarios y 12 proyectos)',
    CORPORATIVO: 'Plan Corporativo · $39,99/mes ($390/año · Usuarios y proyectos ilimitados)',
  };
  marcoAcceso(`
    <div class="acceso-volver-fila"><a class="acceso-volver" href="#inicio">← Volver al inicio</a></div>
    <h1>Crea tu cuenta</h1>
    <p class="bajada">Elige cómo vas a usar ConstruTrack.</p>
    ${planUrl ? `<div class="mensaje mensaje-info pequeno" role="status">
      Plan seleccionado: <strong>${esc(NOMBRES_PLAN_REGISTRO[planUrl] || planUrl.replace('_', ' '))}</strong>. Completa tus datos para registrar tu empresa.
    </div>` : ''}
    ${codigoInv ? `<div class="mensaje mensaje-info pequeno" role="status">
      Código de invitación detectado: <strong>${esc(codigoInv)}</strong>.<br>
      ¿Ya tienes cuenta en ConstruTrack con otra empresa? <a href="#login"><strong>Inicia sesión aquí</strong></a> para unirte directamente con tu misma cuenta.
    </div>` : ''}
    <form id="form-registro" novalidate>
      <fieldset class="opciones-rol">
        <legend class="solo-lector">¿Cómo usarás ConstruTrack?</legend>
        <label class="opcion-rol"><input type="radio" name="tipo" value="unirme" checked>
          <span><strong>Me uno a una empresa</strong><span class="pequeno suave">Mi gerente me dará un código de registro (empleado o supervisor).</span></span></label>
        <label class="opcion-rol"><input type="radio" name="tipo" value="gerente">
          <span><strong>Soy gerente: crear mi empresa</strong><span class="pequeno suave">Creo la empresa e invito a mi personal.</span></span></label>
      </fieldset>
      <div class="campo oculto" id="campo-empresa"><label for="r-empresa">Nombre de la empresa *</label>
        <input id="r-empresa" name="empresa" autocomplete="organization" maxlength="60" placeholder="Ej.: Constructora Los Andes">
        <span class="ayuda">Serás su Gerente: podrás solicitar tu mes gratuito o activar un plan comercial.</span>
        <div style="margin-top:8px">
          <label for="r-referido" class="pequeno suave">Código de referido (opcional)</label>
          <input id="r-referido" name="codigoReferido" maxlength="40" value="${esc(refUrl)}" placeholder="Ej.: REF-OBRAS-9K2M">
        </div>
      </div>
      <div class="campo"><label for="correo">Correo electrónico *</label>
        <input id="correo" name="correo" type="email" autocomplete="email" required>
        <span class="ayuda">Lo usarás para iniciar sesión.</span></div>
      <div class="fila">
        <div class="campo"><label for="nombre">Nombre *</label><input id="nombre" name="nombre" autocomplete="given-name" required></div>
        <div class="campo"><label for="apellido">Apellido *</label><input id="apellido" name="apellido" autocomplete="family-name" required></div>
      </div>
      <div class="fila">
        <div class="campo"><label for="documento">Cédula o DNI *</label><input id="documento" name="documento" required inputmode="numeric" pattern="[0-9]{6,10}" data-solo-numeros>
          <span class="ayuda">Solo números, sin V, puntos ni guiones.</span></div>
        <div class="campo"><label for="telefono">Teléfono *</label><input id="telefono" name="telefono" type="tel" autocomplete="tel" required>
          <span class="ayuda">Ej.: +58 412 1234567</span></div>
      </div>
      <div class="fila">
        <div class="campo"><label for="clave-nueva">Clave *</label><input id="clave-nueva" name="clave" type="password" autocomplete="new-password" required>
          <span class="ayuda">Mínimo 8 caracteres, con letras y números.</span></div>
        <div class="campo"><label for="confirmacion">Repite la clave *</label><input id="confirmacion" name="confirmacion" type="password" autocomplete="new-password" required></div>
      </div>
      ${typeof SelectorFotoPerfil !== 'undefined' ? SelectorFotoPerfil.html(
        'reg-foto',
        '',
        'Fotografía de usuario (para tu ficha en las empresas)',
        'Opcional · Toma una selfie o sube tu foto para identificarte en el registro de personal de cada empresa.'
      ) : ''}
      <label class="consentimiento-legal" for="acepto-terminos">
        <input id="acepto-terminos" type="checkbox" required>
        <span>He leído y acepto los <button type="button" class="btn-texto-pie" data-ver-terminos>Términos de Uso y la Política de Privacidad</button>, incluyendo el uso puntual de cámara y ubicación GPS al registrar asistencia laboral.</span>
      </label>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Crear cuenta</button>
    </form>
    <div class="separador">¿Ya tienes cuenta?</div>
    <a class="btn btn-contorno btn-bloque" href="#login">Iniciar sesión</a>`);
  const formulario = $('#form-registro');
  if (typeof SelectorFotoPerfil !== 'undefined') {
    SelectorFotoPerfil.montar(formulario, 'reg-foto');
  }
  const btnVerTerminos = formulario.querySelector('[data-ver-terminos]');
  if (btnVerTerminos) {
    btnVerTerminos.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof Legal !== 'undefined') Legal.abrir('privacidad');
    });
  }
  $('#correo').value = parametros.get('correo') || '';
  const empresa = $('#r-empresa');
  const alternarTipo = () => {
    const esGerente = formulario.querySelector('input[name=tipo]:checked').value === 'gerente';
    $('#campo-empresa').classList.toggle('oculto', !esGerente);
    empresa.required = esGerente;
    formulario.querySelector('button[type=submit]').textContent = esGerente ? 'Crear cuenta y empresa' : 'Crear cuenta';
  };
  formulario.querySelectorAll('input[name=tipo]').forEach((r) => r.addEventListener('change', alternarTipo));
  if (parametros.get('tipo') === 'gerente') formulario.querySelector('input[value=gerente]').checked = true;
  alternarTipo();
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const faltan = [...formulario.querySelectorAll('[required]')].filter((c) => (c.type === 'checkbox' ? !c.checked : !c.value.trim()));
    if (faltan.length) {
      if (faltan.some((c) => c.id === 'acepto-terminos') && faltan.length === 1) {
        mostrarErrorFormulario(formulario, 'Debes aceptar los Términos de Uso y la Política de Privacidad para crear tu cuenta.');
        $('#acepto-terminos').focus();
        return;
      }
      const nombres = faltan
        .filter((c) => c.id !== 'acepto-terminos')
        .map((c) => formulario.querySelector(`label[for="${c.id}"]`).textContent.replace(' *', '').toLowerCase());
      mostrarErrorFormulario(formulario, 'Completa: ' + nombres.join(', ') + '.');
      faltan[0].focus();
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const datosReg = datosFormulario(formulario);
      const sesion = await Api.registrar(datosReg);
      estado.cuenta = sesion.cuenta;
      estado.usuario = sesion.usuario;
      if (typeof Biometria !== 'undefined') {
        await Biometria.ofrecerPrimeraVez({
          identificador: datosReg.correo,
          clave: datosReg.clave,
          nombre: `${datosReg.nombre || ''} ${datosReg.apellido || ''}`.trim() || datosReg.correo,
        });
      }
      if (sesion.pendiente) {
        aviso(sesion.cuenta && sesion.cuenta.verificada === false
          ? 'Cuenta creada. Te enviamos un código a tu correo para confirmarlo.'
          : 'Cuenta creada. Ingresa el código de invitación de tu empresa para continuar.');
        location.hash = 'unirse';
      } else {
        const pendAprob = sesion.usuario && sesion.usuario.suscripcion && !sesion.usuario.suscripcion.permiteOperar;
        aviso(pendAprob
          ? `Empresa «${sesion.usuario.empresa}» creada. Solicitud de prueba enviada a AteStackDev.`
          : `Tu empresa «${sesion.usuario.empresa}» está lista.`);
        location.hash = pendAprob ? 'mi-suscripcion' : 'registro-personal';
      }
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
    } finally {
      boton.disabled = false;
    }
  });
  (parametros.get('tipo') === 'gerente' ? empresa : parametros.get('correo') ? $('#nombre') : $('#correo')).focus();
}

function pantallaVerificarCorreo() {
  marcoAcceso(`
    <h1>Confirma tu correo</h1>
    <p class="bajada">Te enviamos un código de 6 dígitos a <strong>${esc(estado.cuenta.correo)}</strong>.
      Escríbelo para activar tu cuenta.</p>
    <form id="form-verificar" novalidate>
      <div class="campo"><label for="codigo-correo">Código de 6 dígitos *</label>
        <input id="codigo-correo" name="codigo" class="codigo-grande" inputmode="numeric" autocomplete="one-time-code"
          maxlength="6" required placeholder="000000"></div>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Confirmar correo</button>
    </form>
    <p class="nota-acceso">¿No te llegó el código? Revisa también tu carpeta de Spam.</p>
    <button class="btn btn-secundario btn-bloque" id="reenviar-codigo" type="button" style="margin-top:8px">Reenviar correo</button>
    <button class="btn btn-enlace btn-bloque" id="salir-verificar">Cerrar sesión</button>`);
  const formulario = $('#form-verificar');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const codigo = $('#codigo-correo').value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(codigo)) {
      mostrarErrorFormulario(formulario, 'Escribe los 6 dígitos del código.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const respuesta = await Api.confirmarCorreo(codigo);
      estado.cuenta = respuesta.cuenta;
      aviso(respuesta.mensaje);
      if (respuesta.usuario) {
        estado.usuario = respuesta.usuario;
        const pendAprob = respuesta.usuario.suscripcion && !respuesta.usuario.suscripcion.permiteOperar;
        location.hash = respuesta.usuario.rol === 'Gerente'
          ? (pendAprob ? 'mi-suscripcion' : 'registro-personal')
          : 'asistencia';
      }
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      boton.disabled = false;
    }
  });
  $('#reenviar-codigo').addEventListener('click', async () => {
    const btnReenviar = $('#reenviar-codigo');
    btnReenviar.disabled = true;
    btnReenviar.textContent = 'Reenviando…';
    try {
      aviso((await Api.reenviarCodigo()).mensaje);
      iniciarEnfriamientoBoton(btnReenviar, 'Reenviar correo', 30);
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      aviso(e.message, 'error');
      btnReenviar.disabled = false;
      btnReenviar.textContent = 'Reenviar correo';
    }
  });
  $('#salir-verificar').addEventListener('click', cerrarSesion);
  $('#codigo-correo').focus();
}

function pantallaUnirse() {
  const codigoPrevio = typeof leerInvitacionPendiente === 'function' ? leerInvitacionPendiente() : '';
  const esAdminGlobal = Boolean(estado.cuenta && estado.cuenta.esSuperAdmin);
  marcoAcceso(`
    <h1>¡Hola, ${esc(estado.cuenta.nombre)}! Únete a tu empresa</h1>
    <p class="bajada">Tu cuenta ya está activa. Escribe el código de registro que te envió tu gerente
      o crea una empresa nueva si eres gerente.</p>
    ${esAdminGlobal ? `<button type="button" class="btn btn-primario btn-bloque" id="btn-unirse-panel-maestro" style="margin-bottom:12px">👑 Abrir Panel Maestro de Licencias</button>` : ''}
    <form id="form-unirse" novalidate>
      <div class="campo"><label for="codigo">Código de registro *</label>
        <input id="codigo" name="codigo" class="codigo-grande" autocomplete="off" placeholder="CT-XXXX-XXXX" value="${esc(codigoPrevio)}" required>
        <span class="ayuda">Puedes escribirlo en minúsculas; los espacios se ignoran.</span></div>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Unirme a la empresa</button>
    </form>
    <p class="pequeno suave" style="margin-top:14px">¿No tienes código? Pídeselo a tu gerente.${Api.servidor.demo ? ' Para probar: <strong>CT-RQ7K-4M2P</strong>' : ''}</p>
    <div class="separador">¿Eres gerente?</div>
    <details class="crear-empresa">
      <summary class="btn btn-contorno btn-bloque">Crear mi empresa</summary>
      <form id="form-empresa" novalidate style="margin-top:12px">
        <div class="campo"><label for="u-empresa">Nombre de la empresa *</label>
          <input id="u-empresa" name="nombre" autocomplete="organization" maxlength="60" required placeholder="Ej.: Constructora Los Andes"></div>
        <div class="mensaje mensaje-error oculto" role="alert"></div>
        <button class="btn btn-primario btn-bloque" type="submit">Crear empresa y entrar como gerente</button>
      </form>
    </details>
    <button class="btn btn-enlace btn-bloque" id="salir-unirse">Cerrar sesión</button>`);
  const btnAdminUnirse = $('#btn-unirse-panel-maestro');
  if (btnAdminUnirse && typeof Suscripcion !== 'undefined') {
    btnAdminUnirse.addEventListener('click', () => Suscripcion.abrirModalPanelMaestro());
  }
  const formEmpresa = $('#form-empresa');
  formEmpresa.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    try {
      const respuesta = await Api.crearEmpresa($('#u-empresa').value);
      estado.usuario = respuesta.usuario;
      aviso(respuesta.mensaje);
      const pendAprob = respuesta.usuario && respuesta.usuario.suscripcion && !respuesta.usuario.suscripcion.permiteOperar;
      location.hash = pendAprob ? 'mi-suscripcion' : 'registro-personal';
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formEmpresa, e.message);
    }
  });
  const formulario = $('#form-unirse');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    try {
      const respuesta = await Api.unirse($('#codigo').value);
      if (typeof guardarInvitacionPendiente === 'function') guardarInvitacionPendiente(null);
      estado.usuario = respuesta.usuario;
      aviso(respuesta.mensaje);
      location.hash = 'asistencia';
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.message);
      $('#codigo').select();
    }
  });
  $('#salir-unirse').addEventListener('click', cerrarSesion);
  $('#codigo').focus();
}

function pantallaDemo() {
  const activa = Boolean(Api.servidor.demoPrivada);
  marcoAcceso(`
    <h1>Demostración privada</h1>
    <p class="bajada">Entra a una empresa de prueba con datos de ejemplo. Los cambios se borran cuando el servidor se reinicia.</p>
    ${activa ? `<form id="form-demo" novalidate>
      <div class="campo"><label for="clave-demo">Clave de demostración *</label>
        <input id="clave-demo" name="clave" type="password" autocomplete="off" required></div>
      <div class="campo"><label for="rol-demo">Entrar como</label>
        <select id="rol-demo" name="rol"><option>Gerente</option><option>Supervisor</option><option>Empleado</option></select></div>
      <div class="mensaje mensaje-error oculto" role="alert"></div>
      <button class="btn btn-primario btn-bloque" type="submit">Entrar a la demo</button>
    </form>` : '<p class="mensaje mensaje-info">La demostración privada no está activada en este servidor.</p>'}
    <div class="separador">¿Tienes una cuenta real?</div>
    <a class="btn btn-contorno btn-bloque" href="#login">Iniciar sesión</a>`);
  if (!activa) return;
  const formulario = $('#form-demo');
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!$('#clave-demo').value) {
      mostrarErrorFormulario(formulario, 'Escribe la clave de demostración.');
      return;
    }
    const boton = formulario.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const sesion = await Api.entrarDemo($('#clave-demo').value, $('#rol-demo').value);
      estado.usuario = sesion.usuario;
      estado.cuenta = sesion.cuenta;
      aviso('Entraste a la demostración como ' + sesion.usuario.rol.toLowerCase() + '.');
      location.hash = 'asistencia';
      enrutar();
    } catch (e) {
      mostrarErrorFormulario(formulario, e.codigo === 401 ? 'Clave de demostración incorrecta.' : e.message);
      $('#clave-demo').select();
    } finally {
      boton.disabled = false;
    }
  });
  $('#clave-demo').focus();
}
