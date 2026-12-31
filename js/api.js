const CLAVE_TOKEN_PERSISTENTE = 'construtrack-token-v3';
const CLAVE_COLA_OFFLINE = 'construtrack-cola-offline-v1';

const Api = {
  base: CONFIG.api,
  token: null,
  servidor: {},
  _latido: null,
  _sincronizandoOffline: false,

  prefijo() {
    try { return sessionStorage.getItem('construtrack-demo') === '1' ? '/demo' : ''; } catch (e) { return ''; }
  },
  esDemo() {
    return this.prefijo() === '/demo';
  },

  _mostrarReconectando(texto) {
    const barra = document.getElementById('conexion');
    if (!barra) return;
    barra.innerHTML = texto
      ? `<div class="aviso-conexion"><span class="girando"></span> ${texto}</div>`
      : '';
  },

  _iniciarLatido() {
    if (this._latido || !this.base || !this.base.startsWith('https://')) return;
    this._latido = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetch(this.base + '/api/estado', { signal: AbortSignal.timeout(10000) }).catch(() => { });
      }
    }, 240000);
  },

  _leerTokenGuardado() {
    try {
      if (this.esDemo()) return sessionStorage.getItem('construtrack-token');
      const enSesion = sessionStorage.getItem('construtrack-token');
      if (enSesion) return enSesion;
      const enLocal = localStorage.getItem(CLAVE_TOKEN_PERSISTENTE);
      if (enLocal) return enLocal;
      const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
      if (pNat && typeof pNat.obtenerSesionNativa === 'function') {
        const nativo = String(pNat.obtenerSesionNativa() || '').trim();
        if (nativo) {
          localStorage.setItem(CLAVE_TOKEN_PERSISTENTE, nativo);
          return nativo;
        }
      }
    } catch (e) { }
    return null;
  },

  async conectar(alEsperar) {
    this.token = this._leerTokenGuardado();
    if (!navigator.onLine && this.token) {
      return this.servidor;
    }
    const inicio = Date.now();
    for (let intento = 1; ; intento++) {
      try {
        const respuesta = await fetch(this.base + '/api/estado', { signal: AbortSignal.timeout(12000) });
        const estado = await respuesta.json();
        if (estado.servidor === 'Java') {
          this.servidor = estado;
          this._mostrarReconectando('');
          this._iniciarLatido();
          setTimeout(() => this.sincronizarColaOffline(), 1200);
          return estado;
        }
      } catch (e) {
        if (!navigator.onLine && intento >= 2) {
          this._mostrarReconectando('Modo sin conexión activo · Las marcas GPS se guardarán en el dispositivo.');
          return this.servidor;
        }
      }
      const segundos = Math.round((Date.now() - inicio) / 1000);
      if (alEsperar) alEsperar(intento, segundos);
      await new Promise((r) => setTimeout(r, Math.min(2000 * intento, 5000)));
    }
  },

  guardarToken(token) {
    this.token = token;
    try {
      if (token) {
        sessionStorage.setItem('construtrack-token', token);
        if (!this.esDemo()) {
          localStorage.setItem(CLAVE_TOKEN_PERSISTENTE, token);
          const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
          if (pNat && typeof pNat.guardarSesionNativa === 'function') {
            pNat.guardarSesionNativa(token);
          }
        }
      } else {
        sessionStorage.removeItem('construtrack-token');
        sessionStorage.removeItem('construtrack-demo');
        localStorage.removeItem(CLAVE_TOKEN_PERSISTENTE);
        const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
        if (pNat && typeof pNat.guardarSesionNativa === 'function') {
          pNat.guardarSesionNativa('');
        }
      }
    } catch (e) { }
  },

  leerColaOffline() {
    try {
      let crudo = localStorage.getItem(CLAVE_COLA_OFFLINE);
      const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
      if (!crudo && pNat && typeof pNat.leerColaOffline === 'function') {
        crudo = pNat.leerColaOffline();
      }
      const lista = crudo ? JSON.parse(crudo) : [];
      return Array.isArray(lista) ? lista : [];
    } catch (e) {
      return [];
    }
  },

  guardarColaOffline(lista) {
    const json = JSON.stringify(lista || []);
    try { localStorage.setItem(CLAVE_COLA_OFFLINE, json); } catch (e) { }
    try {
      const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
      if (pNat && typeof pNat.guardarColaOffline === 'function') {
        pNat.guardarColaOffline(json);
      }
    } catch (e) { }
  },

  encolarMarcaOffline(tipo, datos) {
    const cola = this.leerColaOffline();
    const ahora = new Date();
    const hhmm = String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
    cola.push({
      tipo,
      datos: { ...(datos || {}) },
      capturadoIso: ahora.toISOString(),
      horaLocal: hhmm,
    });
    this.guardarColaOffline(cola);
    const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
    if (pNat && typeof pNat.mostrarNotificacion === 'function') {
      pNat.mostrarNotificacion(
        'Asistencia guardada sin conexión',
        `Tu ${tipo} (${hhmm}) se enviará automáticamente al recuperar señal.`
      );
    }
    return {
      offline: true,
      pendientes: cola.length,
      mensaje: `Sin señal móvil: tu ${tipo} con coordenadas GPS quedó guardada en el teléfono (${hhmm}) y se enviará sola al volver internet.`,
    };
  },

  async sincronizarColaOffline() {
    if (this._sincronizandoOffline || !this.token || !navigator.onLine) return 0;
    const cola = this.leerColaOffline();
    if (!cola.length) return 0;
    this._sincronizandoOffline = true;
    const restantes = [];
    let enviados = 0;
    try {
      for (const item of cola) {
        try {
          const carga = { ...(item.datos || {}) };
          const selloOffline = `[Capturado sin señal a las ${item.horaLocal || ''}]`.trim();
          carga.nota = carga.nota ? `${carga.nota} ${selloOffline}` : selloOffline;
          const ruta = item.tipo === 'salida' ? '/api/asistencia/salida' : '/api/asistencia/entrada';
          await this.pedir('POST', ruta, carga);
          enviados += 1;
        } catch (err) {
          if (err && err.codigo === 0) {
            restantes.push(item);
          }
        }
      }
      this.guardarColaOffline(restantes);
      if (enviados > 0) {
        if (typeof aviso === 'function') {
          aviso(`Se sincronizaron ${enviados} marca(s) de asistencia guardadas sin conexión.`);
        }
        const pNatSync = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
        if (pNatSync && typeof pNatSync.mostrarNotificacion === 'function') {
          pNatSync.mostrarNotificacion(
            'Asistencia sincronizada',
            `Se enviaron ${enviados} registro(s) guardados sin conexión.`
          );
        }
        if (typeof vistaActual === 'function' && vistaActual()) {
          try { vistaActual().dibujar(); } catch (e) { }
        }
      }
    } finally {
      this._sincronizandoOffline = false;
    }
    return enviados;
  },

  async pedir(metodo, ruta, cuerpo) {
    const cabeceras = { 'Content-Type': 'application/json' };
    if (this.token) cabeceras.Authorization = 'Bearer ' + this.token;
    const esLectura = metodo === 'GET';
    const maxIntentos = esLectura ? 4 : 2;
    let respuesta;

    for (let intento = 1; intento <= maxIntentos; intento++) {
      try {
        respuesta = await fetch(this.base + this.prefijo() + ruta, {
          method: metodo,
          headers: cabeceras,
          body: cuerpo ? JSON.stringify(cuerpo) : undefined,
          signal: AbortSignal.timeout(35000),
        });
      } catch (e) {
        if (esLectura && intento < maxIntentos) {
          this._mostrarReconectando('Reconectando con el servidor…');
          await new Promise((r) => setTimeout(r, intento * 1800));
          continue;
        }
        this._mostrarReconectando('');
        const error = new Error(esLectura
          ? 'No hay conexión con el servidor. Espera unos segundos e intenta de nuevo.'
          : 'Se interrumpió la conexión con el servidor. Recarga antes de reintentar para evitar registros duplicados.');
        error.codigo = 0;
        throw error;
      }

      if ([502, 503, 504].includes(respuesta.status) && intento < maxIntentos) {
        this._mostrarReconectando('El servidor está despertando, reintentando automáticamente…');
        await new Promise((r) => setTimeout(r, intento * 2500));
        continue;
      }
      break;
    }

    this._mostrarReconectando('');
    const datos = await respuesta.json().catch(() => ({}));
    if (respuesta.status === 401 && !['/api/login', '/api/registro'].includes(ruta)) this.guardarToken(null);
    if (!respuesta.ok) {
      const error = new Error(datos.error || 'Error ' + respuesta.status);
      error.codigo = respuesta.status;
      throw error;
    }
    return datos;
  },

  async blob(ruta) {
    const respuesta = await fetch(this.base + this.prefijo() + ruta, { headers: { Authorization: 'Bearer ' + this.token } });
    if (!respuesta.ok) {
      const datos = await respuesta.json().catch(() => ({}));
      throw new Error(datos.error || 'No se pudo abrir el archivo.');
    }
    const disposicion = respuesta.headers.get('Content-Disposition') || '';
    const nombre = (disposicion.match(/filename="([^"]+)"/) || [])[1] || 'archivo';
    return { nombre, tipo: respuesta.headers.get('Content-Type') || '', datos: await respuesta.blob() };
  },

  async descargar(ruta) {
    const respuesta = await fetch(this.base + this.prefijo() + ruta, { headers: { Authorization: 'Bearer ' + this.token } });
    if (!respuesta.ok) {
      const datos = await respuesta.json().catch(() => ({}));
      throw new Error(datos.error || 'No se pudo descargar el reporte.');
    }
    const disposicion = respuesta.headers.get('Content-Disposition') || '';
    const nombre = (disposicion.match(/filename="([^"]+)"/) || [])[1] || 'reporte.txt';
    const blob = await respuesta.blob();
    const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
    if (pNat && typeof pNat.guardarArchivo === 'function') {
      const dataUrl = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result));
        fr.onerror = () => rej(new Error('No se pudo preparar el archivo en el dispositivo.'));
        fr.readAsDataURL(blob);
      });
      pNat.guardarArchivo(nombre, blob.type || respuesta.headers.get('Content-Type') || 'application/octet-stream', dataUrl);
      return nombre;
    }
    if (typeof esDispositivoIOS === 'function' && esDispositivoIOS() && navigator.canShare && typeof File === 'function') {
      try {
        const arch = new File([blob], nombre, { type: blob.type || respuesta.headers.get('Content-Type') || 'application/octet-stream' });
        if (navigator.canShare({ files: [arch] })) {
          await navigator.share({ files: [arch], title: nombre });
          return nombre;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return nombre;
      }
    }
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    return nombre;
  },

  async iniciarSesion(identificador, clave) {
    const datos = await this.pedir('POST', '/api/login', { identificador, clave });
    if (datos.token) this.guardarToken(datos.token);
    return datos;
  },
  async completarDosPasos(desafio, codigo) {
    const datos = await this.pedir('POST', '/api/login/dos-pasos', { desafio, codigo });
    this.guardarToken(datos.token);
    return datos;
  },
  dosPasos: () => Api.pedir('GET', '/api/dos-pasos'),
  iniciarDosPasos: () => Api.pedir('POST', '/api/dos-pasos/iniciar'),
  activarDosPasos: (codigo) => Api.pedir('POST', '/api/dos-pasos/activar', { codigo }),
  desactivarDosPasos: (clave, codigo) => Api.pedir('POST', '/api/dos-pasos/desactivar', { clave, codigo }),
  async entrarDemo(clave, rol) {
    try { sessionStorage.setItem('construtrack-demo', '1'); } catch (e) { throw new Error('Tu navegador no permite guardar la sesión.'); }
    try {
      const datos = await this.pedir('POST', '/api/demo/acceso', { clave, rol });
      this.guardarToken(datos.token);
      return datos;
    } catch (e) {
      sessionStorage.removeItem('construtrack-demo');
      throw e;
    }
  },
  async registrar(datos) {
    const respuesta = await this.pedir('POST', '/api/registro', datos);
    this.guardarToken(respuesta.token);
    return respuesta;
  },
  unirse: (codigo) => Api.pedir('POST', '/api/unirse', { codigo }),
  confirmarCorreo: (codigo) => Api.pedir('POST', '/api/verificacion', { codigo }),
  reenviarCodigo: () => Api.pedir('POST', '/api/verificacion/reenviar'),
  olvideClave: (correo) => Api.pedir('POST', '/api/clave/olvido', { correo }),
  restablecerClave: (token, clave, confirmacion) => Api.pedir('POST', '/api/clave/restablecer', { token, clave, confirmacion }),
  async cerrarSesion() {
    try { await this.pedir('POST', '/api/logout'); } catch (e) { }
    this.guardarToken(null);
  },
  estado: () => Api.pedir('GET', '/api/estado'),
  publico: () => Api.pedir('GET', '/api/publico'),
  yo: () => Api.pedir('GET', '/api/yo'),
  crearEmpresa: (nombre, codigoReferido = '') => Api.pedir('POST', '/api/empresas', { nombre, codigoReferido }),
  cambiarEmpresa: (empresa) => Api.pedir('POST', '/api/sesion/empresa', { empresa }),
  eliminarEmpresa: (datos) => Api.pedir('POST', '/api/empresas/eliminar', datos),

  planesPublicos: () => Api.pedir('GET', '/api/planes'),
  miSuscripcion: () => Api.pedir('GET', '/api/suscripcion'),
  reportarPagoSuscripcion: (datos) => Api.pedir('POST', '/api/suscripcion/pagos', datos),
  adminLicencias: () => Api.pedir('GET', '/api/admin/licencias'),
  adminAprobarPrueba: (datos) => Api.pedir('POST', '/api/admin/licencias/aprobar-prueba', datos),
  adminCambiarPlan: (datos) => Api.pedir('POST', '/api/admin/licencias/cambiar-plan', datos),
  adminSuspenderEmpresa: (datos) => Api.pedir('POST', '/api/admin/licencias/suspender', datos),
  adminRevisarPago: (datos) => Api.pedir('POST', '/api/admin/licencias/revisar-pago', datos),
  adminComprobante: (empresa, archivoId) =>
    Api.blob(`/api/admin/licencias/comprobante/${encodeURIComponent(archivoId)}?empresa=${encodeURIComponent(empresa || '')}`),

  async marcarEntrada(datos) {
    if (!navigator.onLine) return Api.encolarMarcaOffline('entrada', datos);
    try {
      return await Api.pedir('POST', '/api/asistencia/entrada', datos || {});
    } catch (e) {
      if (e && e.codigo === 0) return Api.encolarMarcaOffline('entrada', datos);
      throw e;
    }
  },
  async marcarSalida(datos) {
    if (!navigator.onLine) return Api.encolarMarcaOffline('salida', datos);
    try {
      return await Api.pedir('POST', '/api/asistencia/salida', datos || {});
    } catch (e) {
      if (e && e.codigo === 0) return Api.encolarMarcaOffline('salida', datos);
      throw e;
    }
  },
  porConfirmar: () => Api.pedir('GET', '/api/asistencia/por-confirmar'),
  revisarAsistencia: (cedula, fecha, entrada, estado) =>
    Api.pedir('PUT', `/api/asistencia/${encodeURIComponent(cedula)}/${fecha}/verificacion`, { entrada, estado }),
  codigoObra: (codigo) => Api.pedir('GET', `/api/obras/${encodeURIComponent(codigo)}/codigo-asistencia`),
  listarUsuarios: () => Api.pedir('GET', '/api/usuarios'),
  verUsuario: (cedula) => Api.pedir('GET', '/api/usuarios/' + encodeURIComponent(cedula)),
  registrarUsuario: (datos) => Api.pedir('POST', '/api/usuarios', datos),
  modificarUsuario: (cedula, datos) => Api.pedir('PUT', '/api/usuarios/' + encodeURIComponent(cedula), datos),
  actualizarFotoPerfil: (foto) => Api.pedir('PUT', '/api/perfil/foto', { foto: foto || '' }),
  opcionesPersonal: () => Api.pedir('GET', '/api/personal/opciones'),
  ubicaciones: (fecha) => Api.pedir('GET', '/api/asistencia/ubicaciones?fecha=' + encodeURIComponent(fecha || '')),

  novedades: (categoria) => Api.pedir('GET', '/api/novedades?categoria=' + categoria),
  tablero: () => Api.pedir('GET', '/api/novedades?vista=tablero'),
  opcionesNovedades: (categoria) => Api.pedir('GET', '/api/novedades/opciones?categoria=' + categoria),
  registrarNovedad: (datos) => Api.pedir('POST', '/api/novedades', datos),
  revisarNovedad: (id, estado, nota) => Api.pedir('PUT', `/api/novedades/${id}/revision`, { estado, nota }),

  subirArchivo: (datos) => Api.pedir('POST', '/api/archivos', datos),
  archivo: (id) => Api.blob('/api/archivos/' + encodeURIComponent(id)),

  areas: () => Api.pedir('GET', '/api/areas'),
  crearArea: (nombre, supervisor) => Api.pedir('POST', '/api/areas', { nombre, supervisor }),
  cambiarSupervisorArea: (area, supervisor) => Api.pedir('POST', '/api/areas/supervisor', { area, supervisor }),
  eliminarArea: (area) => Api.pedir('POST', '/api/areas/eliminar', { area }),
  incluirEnArea: (cedula, area) => Api.pedir('POST', '/api/areas/incluir', { cedula, area }),
  sacarDeArea: (cedula) => Api.pedir('POST', '/api/areas/sacar', { cedula }),
  catalogo: () => Api.pedir('GET', '/api/catalogo'),
  agregarCatalogo: (tipo, nombre) => Api.pedir('POST', '/api/catalogo/' + tipo, { nombre }),
  quitarCatalogo: (tipo, nombre) => Api.pedir('POST', `/api/catalogo/${tipo}/quitar`, { nombre }),

  talento: () => Api.pedir('GET', '/api/talento'),
  pendientesEgreso: (cedula) => Api.pedir('GET', '/api/talento/pendientes/' + encodeURIComponent(cedula)),
  registrarEgreso: (cedula, datos) => Api.pedir('POST', '/api/talento/egresos/' + encodeURIComponent(cedula), datos),
  eliminarFicha: (id) => Api.pedir('POST', `/api/talento/egresos/${id}/eliminar-ficha`),
  descargarExpediente: (id) => Api.descargar(`/api/talento/egresos/${id}/expediente`),

  inventario: () => Api.pedir('GET', '/api/inventario'),
  crearArticulo: (datos) => Api.pedir('POST', '/api/inventario', datos),
  editarArticulo: (codigo, datos) => Api.pedir('PUT', '/api/inventario/' + encodeURIComponent(codigo), datos),
  eliminarArticulo: (codigo) => Api.pedir('DELETE', '/api/inventario/' + encodeURIComponent(codigo)),
  entregarArticulo: (codigo, datos) => Api.pedir('POST', `/api/inventario/${encodeURIComponent(codigo)}/entregas`, datos),
  devolverArticulo: (id, condicion, nota) => Api.pedir('PUT', `/api/inventario/entregas/${id}/devolucion`, { condicion, nota }),
  herramientasDe: (cedula) => Api.pedir('GET', '/api/inventario/a-cargo/' + encodeURIComponent(cedula)),

  estadisticas: (periodo) => Api.pedir('GET', '/api/estadisticas?periodo=' + periodo),
  alertas: (periodo) => Api.pedir('GET', '/api/supervision/alertas?periodo=' + periodo),
  horasExtra: () => Api.pedir('GET', '/api/horas-extra'),
  revisarHorasExtra: (cedula, fecha, estado) =>
    Api.pedir('PUT', `/api/horas-extra/${encodeURIComponent(cedula)}/${fecha}`, { estado }),
  descargarReporte: (tipo, formato, periodo) =>
    Api.descargar(`/api/reportes/${tipo}?formato=${formato}&periodo=${periodo}`),

  obras: () => Api.pedir('GET', '/api/obras'),
  crearObra: (datos) => Api.pedir('POST', '/api/obras', datos),
  editarObra: (codigo, datos) => Api.pedir('PUT', '/api/obras/' + encodeURIComponent(codigo), datos),
  eliminarObra: (codigo) => Api.pedir('DELETE', '/api/obras/' + encodeURIComponent(codigo)),
  asignarObra: (cedula, obra) => Api.pedir('PUT', `/api/usuarios/${encodeURIComponent(cedula)}/obra`, { obra }),
  iniciarObra: (codigo) => Api.pedir('POST', `/api/obras/${encodeURIComponent(codigo)}/inicio`),
  concluirObra: (codigo) => Api.pedir('POST', `/api/obras/${encodeURIComponent(codigo)}/conclusion`),
  reportarRetraso: (codigo, motivo, nuevaFecha) =>
    Api.pedir('POST', `/api/obras/${encodeURIComponent(codigo)}/retrasos`, { motivo, nuevaFecha }),
  revisarRetraso: (codigo, id) => Api.pedir('PUT', `/api/obras/${encodeURIComponent(codigo)}/retrasos/${id}/revision`),

  invitaciones: () => Api.pedir('GET', '/api/invitaciones'),
  crearInvitacion: (datos) => Api.pedir('POST', '/api/invitaciones', datos),
  configuracionInvitaciones: () => Api.pedir('GET', '/api/invitaciones/configuracion'),
  enviarInvitacion: (codigo, correo) =>
    Api.pedir('POST', `/api/invitaciones/${encodeURIComponent(codigo)}/enviar`, { correo }),
  cancelarInvitacion: (codigo) => Api.pedir('DELETE', '/api/invitaciones/' + encodeURIComponent(codigo)),
};

window.sincronizarColaOffline = () => Api.sincronizarColaOffline();
window.addEventListener('online', () => {
  Api._mostrarReconectando('');
  Api.sincronizarColaOffline();
});
