const Biometria = (() => {
  const CLAVE_BOVEDA_WEB = 'construtrack-bio-boveda-v1';
  const PREFIJO_OFRECIDA = 'construtrack-bio-ofrecida-v1:';

  let cacheDisponible = null;
  let promesaPendienteNativa = null;

  const ICONO_HUELLA_SVG = `<svg class="huella-svg" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="23" fill="rgba(224,122,31,0.14)" stroke="rgba(224,122,31,0.45)" stroke-width="1.5"/>
    <path d="M16.5 18.2A9.5 9.5 0 0 1 33.5 22v3.5" fill="none" stroke="#E07A1F" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M14.5 24c0-5.4 4.3-9.8 9.5-9.8s9.5 4.4 9.5 9.8c0 4.8-1.4 8.7-3.9 11.7" fill="none" stroke="#E07A1F" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M18.5 24.2c0-3.1 2.5-5.7 5.5-5.7s5.5 2.6 5.5 5.7c0 4.1-1.3 7.6-3.8 10.4" fill="none" stroke="#1E4E79" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M22.5 24.5c0-.9.7-1.6 1.5-1.6s1.5.7 1.5 1.6c0 3.5-1.2 6.8-3.6 9.5" fill="none" stroke="#E07A1F" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M15.2 29.2c-.6 2.1-1.6 4-2.8 5.6" fill="none" stroke="#1E4E79" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  function obtenerPuenteNativoBio() {
    if (typeof window === 'undefined') return null;
    const p = (typeof puenteNativo === 'function') ? puenteNativo() : (window.ConstruTrackIOS || window.ConstruTrackAndroid || null);
    return (p && typeof p.tieneBiometria === 'function' && typeof p.guardarLoginHuella === 'function') ? p : null;
  }

  function esNativoConHuella() {
    return Boolean(obtenerPuenteNativoBio());
  }

  function bytesABase64(bytes) {
    let bin = '';
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin);
  }

  function base64ABytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function disponible() {
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      try {
        return Boolean(nativo.tieneBiometria());
      } catch (e) {
        return false;
      }
    }
    if (cacheDisponible !== null) return cacheDisponible;
    try {
      if (
        typeof window !== 'undefined'
        && window.isSecureContext
        && window.PublicKeyCredential
        && typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        && window.crypto
        && window.crypto.subtle
      ) {
        cacheDisponible = Boolean(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
        return cacheDisponible;
      }
    } catch (e) { }
    cacheDisponible = false;
    return false;
  }

  function leerBovedaWeb() {
    try {
      const crudo = localStorage.getItem(CLAVE_BOVEDA_WEB);
      if (!crudo) return null;
      const obj = JSON.parse(crudo);
      return obj && obj.credId && obj.iv && obj.ct && obj.k ? obj : null;
    } catch (e) {
      return null;
    }
  }

  function estaConfigurada() {
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      try {
        return Boolean(nativo.tieneLoginHuellaGuardado());
      } catch (e) {
        return false;
      }
    }
    return Boolean(leerBovedaWeb());
  }

  function infoGuardada() {
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      try {
        if (!nativo.tieneLoginHuellaGuardado()) return null;
        return {
          nombre: String(nativo.nombreLoginHuella() || '').trim(),
          identificador: String(nativo.identificadorLoginHuella() || '').trim(),
        };
      } catch (e) {
        return null;
      }
    }
    const b = leerBovedaWeb();
    return b ? { nombre: b.nombre || '', identificador: b.identificador || '' } : null;
  }

  function tieneHuellaPara(identificador) {
    const info = infoGuardada();
    if (!info || !identificador) return false;
    return info.identificador.toLowerCase() === String(identificador).trim().toLowerCase();
  }

  function claveOfrecida(identificador) {
    return PREFIJO_OFRECIDA + String(identificador || '').trim().toLowerCase();
  }

  function yaOfrecida(identificador) {
    if (!identificador) return true;
    try {
      return localStorage.getItem(claveOfrecida(identificador)) === '1';
    } catch (e) {
      return false;
    }
  }

  function marcarOfrecida(identificador) {
    if (!identificador) return;
    try {
      localStorage.setItem(claveOfrecida(identificador), '1');
    } catch (e) { }
  }

  function desactivar() {
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      try {
        nativo.borrarLoginHuella();
      } catch (e) { }
    }
    try {
      localStorage.removeItem(CLAVE_BOVEDA_WEB);
    } catch (e) { }
  }

  if (typeof window !== 'undefined') {
    window.__recibirLoginHuellaNativo = (id, clave) => {
      if (promesaPendienteNativa && promesaPendienteNativa.tipo === 'login') {
        const { resolver } = promesaPendienteNativa;
        promesaPendienteNativa = null;
        resolver({ identificador: id, clave });
      }
    };
    window.__eventoHuellaNativa = (tipo, detalle) => {
      if (!promesaPendienteNativa) return;
      const actual = promesaPendienteNativa;
      promesaPendienteNativa = null;
      if (tipo === 'guardado' && actual.tipo === 'guardar') {
        actual.resolver(true);
      } else {
        const err = new Error(detalle || (tipo === 'cancelado' ? 'Verificación con huella cancelada.' : 'No se pudo verificar la huella.'));
        err.cancelado = tipo === 'cancelado';
        actual.rechazar(err);
      }
    };
  }

  async function activar(identificador, clave, nombreMostrar) {
    const idLimpio = String(identificador || '').trim();
    const nombreLimpio = String(nombreMostrar || idLimpio).trim();
    if (!idLimpio || !clave) {
      throw new Error('Ingresa tu correo o cédula y tu clave para activar la huella.');
    }
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      return new Promise((resolver, rechazar) => {
        promesaPendienteNativa = { tipo: 'guardar', resolver, rechazar };
        nativo.guardarLoginHuella(idLimpio, clave, nombreLimpio);
      });
    }
    if (!(await disponible())) {
      throw new Error('Este dispositivo o navegador no cuenta con lector biométrico compatible.');
    }
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(idLimpio.slice(0, 64));
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'ConstruTrack · AteStackDev' },
        user: {
          id: userId,
          name: idLimpio,
          displayName: nombreLimpio,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'discouraged',
        },
        timeout: 60000,
        attestation: 'none',
      },
    });
    if (!cred || !cred.rawId) {
      throw new Error('No se completó el registro biométrico en el dispositivo.');
    }
    const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const rawKey = new Uint8Array(await crypto.subtle.exportKey('raw', aesKey));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const payload = new TextEncoder().encode(JSON.stringify({ identificador: idLimpio, clave }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, payload));
    localStorage.setItem(CLAVE_BOVEDA_WEB, JSON.stringify({
      credId: bytesABase64(new Uint8Array(cred.rawId)),
      iv: bytesABase64(iv),
      ct: bytesABase64(ct),
      k: bytesABase64(rawKey),
      identificador: idLimpio,
      nombre: nombreLimpio,
    }));
    marcarOfrecida(idLimpio);
    return true;
  }

  async function obtenerCredencialesConHuella() {
    const nativo = obtenerPuenteNativoBio();
    if (nativo) {
      return new Promise((resolver, rechazar) => {
        promesaPendienteNativa = { tipo: 'login', resolver, rechazar };
        nativo.solicitarLoginHuella();
      });
    }
    const boveda = leerBovedaWeb();
    if (!boveda) {
      throw new Error('Aún no has activado el inicio con huella en este dispositivo.');
    }
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const asercion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ type: 'public-key', id: base64ABytes(boveda.credId) }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    if (!asercion) {
      throw new Error('Verificación biométrica cancelada.');
    }
    const aesKey = await crypto.subtle.importKey('raw', base64ABytes(boveda.k), { name: 'AES-GCM' }, false, ['decrypt']);
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ABytes(boveda.iv) }, aesKey, base64ABytes(boveda.ct));
    return JSON.parse(new TextDecoder().decode(plano));
  }

  async function ofrecerPrimeraVez({ identificador, clave, nombre }) {
    try {
      if (!identificador || !clave || (typeof Api !== 'undefined' && Api.esDemo())) return false;
      if (!(await disponible())) return false;
      if (tieneHuellaPara(identificador) || yaOfrecida(identificador)) return false;
      marcarOfrecida(identificador);
    } catch (e) {
      return false;
    }

    return new Promise((resolver) => {
      let terminado = false;
      const finalizar = (resultado) => {
        if (terminado) return;
        terminado = true;
        resolver(resultado);
      };
      const nombreVisible = nombre || identificador;
      const modal = Modal.abrir('Iniciar sesión con huella', `
        <div class="bio-modal-cuerpo">
          <div class="bio-modal-icono">${ICONO_HUELLA_SVG}</div>
          <span class="chip chip-azul">Acceso rápido y seguro</span>
          <h3 class="bio-modal-titulo">¿Activar acceso con huella para ${esc(nombreVisible)}?</h3>
          <p class="suave pequeno bio-modal-texto">
            La próxima vez que abras ConstruTrack podrás entrar en un solo toque con tu huella dactilar o reconocimiento biométrico, sin escribir tu contraseña.
          </p>
          <ul class="bio-modal-puntos pequeno">
            <li><span>✓</span> Tu huella nunca sale de tu teléfono ni se envía al servidor.</li>
            <li><span>✓</span> Credenciales cifradas en la bóveda segura del dispositivo.</li>
            <li><span>✓</span> Puedes desactivarlo cuando quieras desde Mi perfil o Seguridad.</li>
          </ul>
          <div class="mensaje mensaje-error oculto" id="bio-modal-error" role="alert"></div>
          <div class="acciones bio-modal-acciones">
            <button type="button" class="btn btn-contorno" id="btn-bio-ahora-no">Ahora no</button>
            <button type="button" class="btn btn-primario" id="btn-bio-activar-ahora">👆 Activar huella</button>
          </div>
        </div>
      `, () => finalizar(false));

      const btnNo = modal.querySelector('#btn-bio-ahora-no');
      const btnSi = modal.querySelector('#btn-bio-activar-ahora');
      const cajaError = modal.querySelector('#bio-modal-error');

      btnNo.addEventListener('click', () => {
        Modal.cerrar();
        finalizar(false);
      });

      btnSi.addEventListener('click', async () => {
        cajaError.classList.add('oculto');
        btnSi.disabled = true;
        btnSi.textContent = 'Verificando huella…';
        try {
          await activar(identificador, clave, nombreVisible);
          terminado = true;
          Modal.cerrar();
          aviso('¡Inicio de sesión con huella activado en este dispositivo!');
          resolver(true);
        } catch (e) {
          btnSi.disabled = false;
          btnSi.textContent = '👆 Activar huella';
          if (e && (e.cancelado || e.name === 'NotAllowedError')) {
            cajaError.textContent = 'Se canceló la lectura de huella. Pulsa «Activar huella» para intentarlo o «Ahora no» para continuar.';
          } else {
            cajaError.textContent = (e && e.message) || 'No se pudo activar la huella en este dispositivo.';
          }
          cajaError.classList.remove('oculto');
        }
      });
    });
  }

  function abrirModalActivarManual(usuarioActual, alCambiar) {
    const identificadorSugerido = (usuarioActual && (usuarioActual.correo || usuarioActual.cedula)) || '';
    const nombreSugerido = (usuarioActual && usuarioActual.nombre) || identificadorSugerido;
    const modal = Modal.abrir('Configurar inicio con huella', `
      <form id="form-activar-huella-manual" novalidate>
        <div class="bio-modal-cuerpo" style="text-align:left;align-items:stretch">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px">
            <div class="bio-modal-icono" style="width:44px;height:44px;margin:0">${ICONO_HUELLA_SVG}</div>
            <div>
              <strong>Vincular huella en este dispositivo</strong>
              <div class="pequeno suave">Cuenta: ${esc(nombreSugerido)} (${esc(identificadorSugerido)})</div>
            </div>
          </div>
          <p class="suave pequeno">Por seguridad, confirma tu clave actual una única vez para cifrar tu acceso con huella dactilar en este dispositivo.</p>
          <div class="campo">
            <label for="bio-clave-confirmar">Tu clave actual *</label>
            <input id="bio-clave-confirmar" name="clave" type="password" autocomplete="current-password" required>
          </div>
          <div class="mensaje mensaje-error oculto" role="alert"></div>
          <div class="acciones">
            <button type="button" class="btn btn-contorno" data-cerrar>Cancelar</button>
            <button type="submit" class="btn btn-primario">👆 Verificar y activar huella</button>
          </div>
        </div>
      </form>
    `);
    const form = modal.querySelector('#form-activar-huella-manual');
    const errEl = form.querySelector('.mensaje-error');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const clave = modal.querySelector('#bio-clave-confirmar').value;
      if (!clave) {
        errEl.textContent = 'Escribe tu clave actual.';
        errEl.classList.remove('oculto');
        return;
      }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      btn.textContent = 'Verificando…';
      errEl.classList.add('oculto');
      try {
        await Api.iniciarSesion(identificadorSugerido, clave);
        await activar(identificadorSugerido, clave, nombreSugerido);
        Modal.cerrar();
        aviso('¡Inicio de sesión con huella activado!');
        if (alCambiar) alCambiar();
      } catch (e) {
        btn.disabled = false;
        btn.textContent = '👆 Verificar y activar huella';
        errEl.textContent = (e && e.name === 'NotAllowedError')
          ? 'Se canceló la verificación biométrica del dispositivo.'
          : ((e && e.message) || 'No se pudo activar la huella.');
        errEl.classList.remove('oculto');
      }
    });
  }

  return {
    ICONO_HUELLA_SVG,
    disponible,
    estaConfigurada,
    infoGuardada,
    tieneHuellaPara,
    yaOfrecida,
    activar,
    desactivar,
    obtenerCredencialesConHuella,
    ofrecerPrimeraVez,
    abrirModalActivarManual,
  };
})();
