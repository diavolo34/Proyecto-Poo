const esc = (texto) => String(texto ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const $ = (selector, raiz = document) => raiz.querySelector(selector);

function puenteNativo() {
  if (typeof window === 'undefined') return null;
  return window.ConstruTrackIOS || window.ConstruTrackAndroid || window.ConstruTrackNativo || null;
}

function esAppIOS() {
  return Boolean(typeof window !== 'undefined' && window.ConstruTrackIOS);
}

function esAppAndroid() {
  return Boolean(typeof window !== 'undefined' && window.ConstruTrackAndroid);
}

function esAppNativa() {
  return esAppIOS() || esAppAndroid();
}

function esDispositivoIOS() {
  if (typeof navigator === 'undefined') return false;
  if (esAppIOS()) return true;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function esPwaStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    esAppNativa()
    || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true
  );
}

function registrarServiceWorkerSeguro() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js?v=3.1.0').catch(() => {});
  });
}

const DIAS = { LU: 'lunes', MA: 'martes', MI: 'miércoles', JU: 'jueves', VI: 'viernes', SA: 'sábado', DO: 'domingo' };

function textoDias(dias) {
  const lista = dias.split(',').map((d) => DIAS[d]);
  return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1] : lista[0];
}

const fecha = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '—');

const fechaCorta = (iso) => (iso ? String(iso).slice(5, 10).split('-').reverse().join('/') : '—');

const formatoHoras = (minutos) => {
  const h = Math.round((minutos || 0) / 6) / 10;
  return (Number.isInteger(h) ? String(h) : h.toFixed(1).replace('.', ',')) + ' h';
};

const iniciales = (nombre) => String(nombre || '?').split(' ').slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';

function avatarHtml(sujeto, claseExtra = '', interactivo = false) {
  const nombre = typeof sujeto === 'object' && sujeto ? (sujeto.nombre || '') : String(sujeto || '');
  const foto = typeof sujeto === 'object' && sujeto ? (sujeto.foto || '') : '';
  const clases = ('avatar' + (foto ? ' avatar-con-foto' : '') + (claseExtra ? ' ' + claseExtra : '')).trim();
  if (foto && /^data:image\/(jpeg|png|webp);base64,/i.test(foto)) {
    const attrZoom = interactivo
      ? ` data-ver-foto-perfil="${esc(foto)}" data-nombre-foto-perfil="${esc(nombre || 'Fotografía de personal')}" role="button" tabindex="0" title="Ver fotografía de ${esc(nombre)}"`
      : '';
    return `<span class="${clases}"${attrZoom}><img src="${esc(foto)}" alt="${esc('Foto de ' + (nombre || 'usuario'))}"></span>`;
  }
  return `<span class="${clases}" aria-hidden="true">${esc(iniciales(nombre))}</span>`;
}

document.addEventListener('click', (ev) => {
  const disparador = ev.target.closest && ev.target.closest('[data-ver-foto-perfil]');
  if (!disparador) return;
  const src = disparador.dataset.verFotoPerfil;
  const titulo = disparador.dataset.nombreFotoPerfil || 'Fotografía registrada';
  if (!src) return;
  Modal.abrir(titulo, `
    <div class="vista-documento"><img src="${esc(src)}" alt="${esc(titulo)}" style="max-height:62vh;border-radius:14px"></div>
    <div class="acciones"><button type="button" class="btn btn-primario" data-cerrar>Cerrar</button></div>
  `);
});

const SelectorFotoPerfil = {
  LADO: 256,
  CALIDAD: 0.82,

  html(id, fotoInicial = '', etiqueta = 'Fotografía de identificación', ayuda = 'Toma una foto con la cámara o elige una imagen JPG, PNG o WEBP.') {
    const limpia = fotoInicial && /^data:image\/(jpeg|png|webp);base64,/i.test(fotoInicial) ? fotoInicial : '';
    return `<div class="campo selector-foto-campo" data-selector-foto="${esc(id)}">
      <span class="etiqueta">${esc(etiqueta)}</span>
      <input type="hidden" name="foto" id="${esc(id)}-valor" value="${esc(limpia)}">
      <input type="file" id="${esc(id)}-archivo" accept="image/jpeg,image/png,image/webp" class="solo-lector" tabindex="-1">
      <div class="selector-foto-caja">
        <div class="selector-foto-previa" id="${esc(id)}-previa">
          ${limpia
            ? `<img src="${esc(limpia)}" alt="Vista previa de fotografía">`
            : '<span class="selector-foto-icono" aria-hidden="true">📷</span>'}
        </div>
        <div class="selector-foto-controles">
          <div class="selector-foto-botones">
            <button type="button" class="btn btn-secundario btn-chico" data-foto-camara="${esc(id)}">📷 Usar cámara</button>
            <button type="button" class="btn btn-contorno btn-chico" data-foto-subir="${esc(id)}">🖼 Subir foto</button>
            <button type="button" class="btn btn-enlace btn-chico texto-rojo${limpia ? '' : ' oculto'}" data-foto-quitar="${esc(id)}">Quitar</button>
          </div>
          <span class="ayuda" style="margin:0">${esc(ayuda)}</span>
        </div>
      </div>
    </div>`;
  },

  async recortarCuadrada(fuente) {
    const bmp = fuente instanceof HTMLVideoElement ? fuente : await createImageBitmap(fuente);
    const ancho = bmp.videoWidth || bmp.width;
    const alto = bmp.videoHeight || bmp.height;
    if (!ancho || !alto) throw new Error('No se pudo procesar la imagen seleccionada.');
    const ladoOrigen = Math.min(ancho, alto);
    const sx = Math.round((ancho - ladoOrigen) / 2);
    const sy = Math.round((alto - ladoOrigen) / 2);
    const canvas = document.createElement('canvas');
    canvas.width = this.LADO;
    canvas.height = this.LADO;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.LADO, this.LADO);
    ctx.drawImage(bmp, sx, sy, ladoOrigen, ladoOrigen, 0, 0, this.LADO, this.LADO);
    if (typeof bmp.close === 'function') {
      try { bmp.close(); } catch (e) { }
    }
    return canvas.toDataURL('image/jpeg', this.CALIDAD);
  },

  abrirCamaraModal(modoInicial = 'user') {
    return new Promise((resolver) => {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        resolver(null);
        return;
      }
      let stream = null;
      let facing = modoInicial;
      let resuelto = false;

      const detener = () => {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
      };

      const contenedor = document.createElement('div');
      contenedor.className = 'modal-fondo modal-camara-perfil-fondo';
      contenedor.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Capturar fotografía">
        <div class="modal-cabecera">
          <h2>Capturar fotografía</h2>
          <button type="button" class="btn btn-enlace" data-cerrar-cam aria-label="Cerrar">✕</button>
        </div>
        <div class="camara-perfil-marco">
          <video id="video-camara-perfil" autoplay playsinline muted></video>
          <div class="camara-perfil-guia" aria-hidden="true"></div>
        </div>
        <p class="pequeno suave" id="estado-camara-perfil" style="text-align:center;margin:8px 0">Centra el rostro dentro del círculo e ilumina bien el área.</p>
        <div class="acciones" style="justify-content:space-between;flex-wrap:wrap">
          <button type="button" class="btn btn-contorno btn-chico" id="btn-girar-camara-perfil">🔄 Cambiar cámara</button>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn btn-secundario" data-cerrar-cam>Cancelar</button>
            <button type="button" class="btn btn-primario" id="btn-disparar-camara-perfil">📷 Capturar</button>
          </div>
        </div>
      </div>`;
      document.body.appendChild(contenedor);

      const video = contenedor.querySelector('#video-camara-perfil');
      const estadoTxt = contenedor.querySelector('#estado-camara-perfil');
      const btnCapturar = contenedor.querySelector('#btn-disparar-camara-perfil');

      const cerrar = (resultado) => {
        if (resuelto) return;
        resuelto = true;
        detener();
        contenedor.remove();
        resolver(resultado);
      };

      const iniciarStream = async () => {
        detener();
        btnCapturar.disabled = true;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 640 } },
            audio: false,
          });
          video.srcObject = stream;
          await video.play().catch(() => { });
          btnCapturar.disabled = false;
          estadoTxt.textContent = 'Centra el rostro dentro del círculo y pulsa «Capturar».';
        } catch (e) {
          cerrar(null);
        }
      };

      contenedor.querySelectorAll('[data-cerrar-cam]').forEach((b) => b.addEventListener('click', () => cerrar(undefined)));
      contenedor.querySelector('#btn-girar-camara-perfil').addEventListener('click', () => {
        facing = facing === 'user' ? 'environment' : 'user';
        iniciarStream();
      });
      btnCapturar.addEventListener('click', async () => {
        try {
          const dataUrl = await this.recortarCuadrada(video);
          cerrar(dataUrl);
        } catch (e) {
          aviso(e.message || 'No se pudo capturar la foto.', 'error');
        }
      });

      iniciarStream();
    });
  },

  montar(raiz, id, opciones = {}) {
    const caja = raiz.querySelector(`[data-selector-foto="${id}"]`);
    if (!caja) return null;
    const inputOculto = caja.querySelector(`#${id}-valor`);
    const inputArchivo = caja.querySelector(`#${id}-archivo`);
    const previa = caja.querySelector(`#${id}-previa`);
    const btnCamara = caja.querySelector(`[data-foto-camara="${id}"]`);
    const btnSubir = caja.querySelector(`[data-foto-subir="${id}"]`);
    const btnQuitar = caja.querySelector(`[data-foto-quitar="${id}"]`);

    const actualizarValor = (dataUrl) => {
      const limpio = dataUrl || '';
      inputOculto.value = limpio;
      previa.innerHTML = limpio
        ? `<img src="${esc(limpio)}" alt="Vista previa de fotografía">`
        : '<span class="selector-foto-icono" aria-hidden="true">📷</span>';
      btnQuitar.classList.toggle('oculto', !limpio);
      if (typeof opciones.alCambiar === 'function') opciones.alCambiar(limpio);
    };

    btnSubir.addEventListener('click', () => {
      inputArchivo.value = '';
      inputArchivo.click();
    });

    btnCamara.addEventListener('click', async () => {
      const capturada = await this.abrirCamaraModal(opciones.camaraTrasera ? 'environment' : 'user');
      if (capturada === null) {
        inputArchivo.setAttribute('capture', opciones.camaraTrasera ? 'environment' : 'user');
        inputArchivo.value = '';
        inputArchivo.click();
        setTimeout(() => inputArchivo.removeAttribute('capture'), 1000);
      } else if (typeof capturada === 'string' && capturada) {
        actualizarValor(capturada);
      }
    });

    inputArchivo.addEventListener('change', async () => {
      const archivo = inputArchivo.files && inputArchivo.files[0];
      if (!archivo) return;
      if (!/^image\/(jpeg|png|webp)$/i.test(archivo.type)) {
        aviso('Elige una fotografía en formato JPG, PNG o WEBP.', 'error');
        return;
      }
      try {
        const comprimida = await this.recortarCuadrada(archivo);
        actualizarValor(comprimida);
      } catch (e) {
        aviso(e.message || 'No se pudo cargar la fotografía.', 'error');
      }
    });

    btnQuitar.addEventListener('click', () => actualizarValor(''));

    return {
      obtener: () => inputOculto.value,
      establecer: actualizarValor,
    };
  },
};

const chip = (texto, color) => `<span class="chip chip-${color}">${esc(texto)}</span>`;
const chipRol = (rol) => chip(rol, { Gerente: 'morado', Supervisor: 'azul', Empleado: 'gris' }[rol] || 'gris');
const chipEstado = (estado) => chip(estado, {
  Pendiente: 'amarillo', Aprobada: 'verde', Rechazada: 'rojo',
  Vigente: 'azul', Usado: 'verde', Cancelado: 'gris', Vencido: 'amarillo',
  Planificado: 'gris', 'En curso': 'azul', Concluido: 'verde',
  Operativo: 'verde', 'En mantenimiento': 'amarillo', 'De baja': 'gris',
}[estado] || 'gris');

function aviso(texto, tipo = 'ok') {
  let zona = $('#avisos');
  if (!zona) {
    zona = document.createElement('div');
    zona.id = 'avisos';
    zona.setAttribute('aria-live', 'polite');
    document.body.appendChild(zona);
  }
  const elemento = document.createElement('div');
  elemento.className = 'aviso' + (tipo === 'error' ? ' aviso-error' : tipo === 'aviso' ? ' aviso-alerta' : '');
  elemento.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  elemento.textContent = (tipo === 'ok' ? '✓ ' : '⚠ ') + texto;
  zona.appendChild(elemento);
  setTimeout(() => elemento.remove(), tipo === 'error' ? 6000 : 3500);
}

const Modal = {
  anterior: null,
  alCerrar: null,
  abrir(titulo, html, alCerrar, opciones = {}) {
    this.cerrar();
    this.anterior = document.activeElement;
    this.alCerrar = alCerrar || null;
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo' + (opciones.hoja ? ' modal-hoja' : '');
    fondo.id = 'modal';
    fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
      <div class="modal-tirador" aria-hidden="true"></div>
      <div class="modal-cabecera"><h2 id="modal-titulo">${esc(titulo)}</h2>
      <button type="button" class="btn btn-enlace" data-cerrar aria-label="Cerrar">✕</button></div>${html}</div>`;
    const abiertoEn = Date.now();
    fondo.addEventListener('click', (e) => {
      if (e.target.closest('[data-cerrar]')) {
        this.cerrar();
        return;
      }
      if (e.target === fondo && Date.now() - abiertoEn >= 320) {
        this.cerrar();
      }
    });
    document.body.appendChild(fondo);
    document.documentElement.classList.add('modal-abierto');
    const primero = fondo.querySelector('input, select, textarea, button:not([data-cerrar])');
    if (primero) primero.focus();
    return fondo;
  },
  cerrar() {
    const fondo = $('#modal');
    const alCerrar = this.alCerrar;
    this.alCerrar = null;
    document.documentElement.classList.remove('modal-abierto');
    if (fondo) {
      fondo.remove();
      if (this.anterior) this.anterior.focus();
    }
    if (alCerrar) alCerrar();
  },
  abierto: () => Boolean($('#modal')),
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Modal.abierto()) Modal.cerrar(); });

const LOGO = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1E4E79"/>
  <path d="M8 23V13l8-5 8 5v10h-5v-6h-6v6z" fill="#fff"/><rect x="21" y="6" width="3" height="7" fill="#E07A1F"/></svg>`;

document.addEventListener('input', (evento) => {
  const campo = evento.target;
  if (campo.matches && campo.matches('[data-solo-numeros]')) {
    const limpio = campo.value.replace(/[^0-9]/g, '').slice(0, 10);
    if (limpio !== campo.value) campo.value = limpio;
  }
});

function datosFormulario(formulario) {
  const datos = {};
  new FormData(formulario).forEach((valor, clave) => {
    datos[clave] = datos[clave] !== undefined ? datos[clave] + ',' + valor : valor;
  });
  return datos;
}

const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.1 1.5 12c1.2 2.9 5 7 10.5 7s9.3-4.1 10.5-7C21.3 9.1 17.5 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"/></svg>';
const OJO_TACHADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.3 2 2 3.3l3.2 3.2C3.3 7.9 2.1 9.9 1.5 12c1.2 2.9 5 7 10.5 7 1.9 0 3.6-.5 5.1-1.3l3.6 3.6 1.3-1.3L3.3 2zM12 16.5A4.5 4.5 0 0 1 7.6 11l1.8 1.8a2.2 2.2 0 0 0 2.8 2.8l1.8 1.8c-.6.1-1.3.1-2 .1zM12 5c5.5 0 9.3 4.1 10.5 7-.5 1.3-1.5 2.8-2.9 4.1l-3.3-3.3A4.5 4.5 0 0 0 11.2 7.7L8.7 5.3C9.7 5.1 10.8 5 12 5z"/></svg>';

function ojoDeClave(campo) {
  campo.dataset.ojo = '1';
  const envoltura = document.createElement('div');
  envoltura.className = 'campo-clave';
  campo.parentNode.insertBefore(envoltura, campo);
  envoltura.appendChild(campo);
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'ver-clave';
  boton.setAttribute('aria-label', 'Mostrar la clave');
  boton.setAttribute('aria-pressed', 'false');
  boton.title = 'Mostrar la clave';
  boton.innerHTML = OJO;
  boton.addEventListener('click', () => {
    const mostrar = campo.type === 'password';
    campo.type = mostrar ? 'text' : 'password';
    boton.innerHTML = mostrar ? OJO_TACHADO : OJO;
    boton.setAttribute('aria-pressed', String(mostrar));
    boton.setAttribute('aria-label', mostrar ? 'Ocultar la clave' : 'Mostrar la clave');
    boton.title = boton.getAttribute('aria-label');
    campo.focus();
  });
  envoltura.appendChild(boton);
}

new MutationObserver(() => {
  document.querySelectorAll('input[type=password]:not([data-ojo])').forEach(ojoDeClave);
}).observe(document.documentElement, { childList: true, subtree: true });

const Adjuntos = {
  ACEPTA: 'image/jpeg,image/png,image/webp,application/pdf',
  MAXIMO: 5 * 1024 * 1024,
  LADO_MAXIMO: 1800,

  aBase64(blob) {
    return new Promise((resolver, rechazar) => {
      const lector = new FileReader();
      lector.onload = () => resolver(String(lector.result));
      lector.onerror = () => rechazar(new Error('No se pudo leer el archivo.'));
      lector.readAsDataURL(blob);
    });
  },

  async comprimir(archivo) {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, this.LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const contexto = lienzo.getContext('2d');
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise((resolver) => lienzo.toBlob(resolver, 'image/jpeg', 0.82));
    return blob && blob.size < archivo.size ? blob : archivo;
  },

  async subir(archivo, persona, confidencial) {
    if (!archivo) throw new Error('Elige el archivo.');
    const esImagen = /^image\/(jpeg|png|webp)$/.test(archivo.type);
    if (!esImagen && archivo.type !== 'application/pdf') throw new Error('Solo se aceptan fotos (JPG, PNG o WEBP) o documentos PDF.');
    let contenido = archivo;
    if (esImagen) {
      try { contenido = await this.comprimir(archivo); } catch (e) { contenido = archivo; }
    }
    if (contenido.size > this.MAXIMO) throw new Error('El archivo pesa más de 5 MB. Toma la foto con menos resolución o reduce el PDF.');
    const nombre = esImagen && contenido !== archivo ? archivo.name.replace(/\.[^.]+$/, '') + '.jpg' : archivo.name;
    return Api.subirArchivo({ nombre, datos: await this.aBase64(contenido), persona: persona || '', confidencial: Boolean(confidencial) });
  },

  campo(id, etiqueta, requerido, ayuda) {
    return `<div class="campo"><label for="${id}">${esc(etiqueta)}${requerido ? ' *' : ''}</label>
      <input id="${id}" type="file" accept="${this.ACEPTA}" ${requerido ? 'required' : ''}>
      <span class="ayuda">${esc(ayuda || 'Foto o PDF, hasta 5 MB. Las fotos se reducen antes de enviarse.')}</span></div>`;
  },

  async descargarBlob(blob, nombre, tipoMime) {
    const nativo = puenteNativo();
    if (nativo && typeof nativo.guardarArchivo === 'function') {
      const b64 = await this.aBase64(blob);
      nativo.guardarArchivo(nombre, tipoMime || blob.type || 'application/octet-stream', b64);
      return;
    }
    if (esDispositivoIOS() && navigator.canShare && typeof File === 'function') {
      try {
        const arch = new File([blob], nombre, { type: tipoMime || blob.type || 'application/octet-stream' });
        if (navigator.canShare({ files: [arch] })) {
          await navigator.share({ files: [arch], title: nombre });
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    aviso('Documento descargado: ' + nombre);
  },

  async abrir(id) {
    try {
      const archivo = await Api.archivo(id);
      if (archivo.tipo.startsWith('image/')) {
        const url = URL.createObjectURL(archivo.datos);
        const m = Modal.abrir(archivo.nombre, `<div class="vista-documento"><img src="${url}" alt="${esc(archivo.nombre)}"></div>
          <div class="acciones"><button type="button" class="btn btn-secundario" id="btn-descargar-adj-img">Descargar</button>
          <button type="button" class="btn btn-primario" data-cerrar>Cerrar</button></div>`, () => URL.revokeObjectURL(url));
        const btnDesc = m.querySelector('#btn-descargar-adj-img');
        if (btnDesc) btnDesc.addEventListener('click', () => this.descargarBlob(archivo.datos, archivo.nombre, archivo.tipo));
        return;
      }
      await this.descargarBlob(archivo.datos, archivo.nombre, archivo.tipo);
    } catch (e) {
      aviso(e.message, 'error');
    }
  },

  boton(id, texto) {
    return id ? `<button type="button" class="btn btn-enlace btn-chico" data-adjunto="${esc(id)}">${esc(texto || 'Ver documento')}</button>` : '';
  },
};

document.addEventListener('click', (evento) => {
  const boton = evento.target.closest && evento.target.closest('[data-adjunto]');
  if (boton) Adjuntos.abrir(boton.dataset.adjunto);
});

const Mapa = {
  distancia(a, b) {
    const r = 6371000;
    const rad = (g) => (g * Math.PI) / 180;
    const dLat = rad(b.latitud - a.latitud);
    const dLon = rad(b.longitud - a.longitud);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitud)) * Math.cos(rad(b.latitud)) * Math.sin(dLon / 2) ** 2;
    return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
  },
  texto(metros) {
    return metros < 1000 ? Math.round(metros) + ' m' : (metros / 1000).toFixed(1).replace('.', ',') + ' km';
  },
  enlace(p) {
    return `https://www.openstreetmap.org/?mlat=${p.latitud}&mlon=${p.longitud}#map=17/${p.latitud}/${p.longitud}`;
  },
  boton(punto, titulo, obra) {
    if (!punto) return '<span class="pequeno suave">Sin ubicación</span>';
    return `<button type="button" class="btn btn-enlace btn-chico" data-mapa='${esc(JSON.stringify({ punto, titulo, obra: obra || null }))}'>📍 Ver en el mapa</button>`;
  },
  abrir(punto, titulo, obra) {
    const margen = 0.004;
    const lats = [punto.latitud];
    const lons = [punto.longitud];
    if (obra && obra.latitud !== null && obra.latitud !== undefined) {
      lats.push(obra.latitud);
      lons.push(obra.longitud);
    }
    const caja = [Math.min(...lons) - margen, Math.min(...lats) - margen, Math.max(...lons) + margen, Math.max(...lats) + margen]
      .map((n) => n.toFixed(6)).join(',');
    const distancia = obra && obra.latitud !== null && obra.latitud !== undefined ? Mapa.distancia(punto, obra) : null;
    Modal.abrir(titulo, `<div class="marco-mapa"><iframe title="Mapa de la marca" loading="lazy" referrerpolicy="no-referrer"
        src="https://www.openstreetmap.org/export/embed.html?bbox=${caja}&layer=mapnik&marker=${punto.latitud},${punto.longitud}"></iframe></div>
      <p class="pequeno">${punto.latitud.toFixed(5)}, ${punto.longitud.toFixed(5)}${punto.precision ? ' · precisión del GPS: ' + Math.round(punto.precision) + ' m' : ''}
        ${distancia !== null ? `<br><strong>A ${Mapa.texto(distancia)} de ${esc(obra.nombre)}</strong>${obra.radio ? ` (radio permitido: ${obra.radio} m)` : ''}` : ''}
        <br><span class="suave">Cartografía © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL)</span></p>
      <div class="acciones"><a class="btn btn-secundario" href="${Mapa.enlace(punto)}" target="_blank" rel="noopener noreferrer">Abrir en OpenStreetMap</a>
        <button type="button" class="btn btn-primario" data-cerrar>Cerrar</button></div>`);
  },
};

document.addEventListener('click', (evento) => {
  const boton = evento.target.closest && evento.target.closest('[data-mapa]');
  if (!boton) return;
  const datos = JSON.parse(boton.dataset.mapa);
  Mapa.abrir(datos.punto, datos.titulo, datos.obra);
});

const FotoAsistencia = {
  boton(registro, titulo) {
    if (!registro || !registro.fotoEntrada) {
      return '<span class="pequeno suave" style="margin-left:6px">· Sin foto</span>';
    }
    const payload = {
      id: registro.fotoEntrada,
      titulo: titulo || 'Foto verificada de entrada',
      direccion: registro.direccionEntrada || '',
      nota: registro.notaEntrada || '',
      ubicacion: registro.ubicacionEntrada || null,
    };
    return `<button type="button" class="btn btn-enlace btn-chico" style="margin-left:6px" data-foto-marca='${esc(JSON.stringify(payload))}'>📷 Ver foto</button>`;
  },
  async abrir(datos) {
    try {
      const archivo = await Api.archivo(datos.id);
      const url = URL.createObjectURL(archivo.datos);
      const u = datos.ubicacion;
      const coords = u ? `${Number(u.latitud).toFixed(6)}, ${Number(u.longitud).toFixed(6)}${u.precision ? ` (±${Math.round(u.precision)} m)` : ''}` : '';
      const m = Modal.abrir(datos.titulo || archivo.nombre, `
        <div class="vista-documento"><img src="${url}" alt="${esc(datos.titulo || archivo.nombre)}"></div>
        ${(datos.direccion || datos.nota || coords) ? `<div class="ficha-evidencia-gps">
          ${datos.direccion ? `<div><strong>Sitio detectado:</strong> ${esc(datos.direccion)}</div>` : ''}
          ${coords ? `<div><strong>Coordenadas GPS:</strong> ${esc(coords)}</div>` : ''}
          ${datos.nota ? `<div><strong>Nota en obra:</strong> ${esc(datos.nota)}</div>` : ''}
        </div>` : ''}
        <div class="acciones">
          ${u ? `<a class="btn btn-secundario" href="${Mapa.enlace(u)}" target="_blank" rel="noopener noreferrer">📍 Abrir ubicación</a>` : ''}
          <button type="button" class="btn btn-secundario" id="btn-descargar-foto-gps">Descargar foto</button>
          <button type="button" class="btn btn-primario" data-cerrar>Cerrar</button>
        </div>`, () => URL.revokeObjectURL(url));
      const btnDescFoto = m.querySelector('#btn-descargar-foto-gps');
      if (btnDescFoto) btnDescFoto.addEventListener('click', () => Adjuntos.descargarBlob(archivo.datos, archivo.nombre, archivo.tipo));
    } catch (e) {
      aviso(e.message, 'error');
    }
  },
};

document.addEventListener('click', (evento) => {
  const boton = evento.target.closest && evento.target.closest('[data-foto-marca]');
  if (!boton) return;
  FotoAsistencia.abrir(JSON.parse(boton.dataset.fotoMarca));
});

function confirmar(titulo, mensaje, textoBoton, peligro) {
  return new Promise((resolver) => {
    let respuesta = false;
    const modal = Modal.abrir(titulo, `<p>${mensaje}</p><div class="acciones">
      <button type="button" class="btn btn-secundario" data-cerrar>Cancelar</button>
      <button type="button" class="btn ${peligro ? 'btn-peligro' : 'btn-primario'}" id="confirmar-accion">${esc(textoBoton)}</button></div>`,
    () => resolver(respuesta));
    modal.querySelector('#confirmar-accion').addEventListener('click', () => {
      respuesta = true;
      Modal.cerrar();
    });
  });
}

const InstalarIOS = {
  abrirGuia() {
    if (esAppIOS()) {
      aviso('¡Ya estás usando la aplicación nativa de ConstruTrack para iOS!');
      return;
    }
    if (esDispositivoIOS() && esPwaStandalone()) {
      aviso('¡ConstruTrack ya está instalada en la pantalla de inicio de tu iPhone!');
      return;
    }
    const enIOS = esDispositivoIOS();
    const iconoCompartirSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E4E79" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
    const iconoMasSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E07A1F" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`;

    Modal.abrir('Instalar ConstruTrack en iPhone o iPad', `
      <div class="ios-guia-cuerpo">
        <div class="ios-guia-cabecera">
          <img src="img/apple-touch-icon.png" width="56" height="56" alt="ConstruTrack iOS" class="ios-guia-icono">
          <div>
            <span class="chip chip-azul">Compatible con iPhone y iPad · iOS 15+</span>
            <h3 style="margin:4px 0 2px">ConstruTrack para iOS</h3>
            <p class="pequeno suave" style="margin:0">Cámara GPS en vivo, Face ID / Touch ID y pantalla completa sin barras.</p>
          </div>
        </div>
        ${enIOS ? '' : `<div class="mensaje mensaje-info pequeno" style="margin:0">
          Abre <strong>${esc(location.origin)}</strong> desde el navegador <strong>Safari</strong> de tu iPhone o iPad y sigue estos 2 pasos:
        </div>`}
        <ol class="ios-guia-pasos">
          <li>
            <span class="ios-guia-icono-paso">${iconoCompartirSvg}</span>
            <div>
              <strong>1. Toca el botón «Compartir» en Safari</strong>
              <p class="pequeno suave" style="margin:2px 0 0">Está en la barra inferior de tu iPhone (o arriba a la derecha en iPad).</p>
            </div>
          </li>
          <li>
            <span class="ios-guia-icono-paso">${iconoMasSvg}</span>
            <div>
              <strong>2. Elige «Agregar a pantalla de inicio» y pulsa «Agregar»</strong>
              <p class="pequeno suave" style="margin:2px 0 0">El ícono oficial de ConstruTrack aparecerá junto a tus demás aplicaciones con acceso directo y Face ID.</p>
            </div>
          </li>
        </ol>
        <div class="acciones">
          <button type="button" class="btn btn-primario" data-cerrar>Entendido</button>
        </div>
      </div>
    `);
  },
};

const InstalarWebApp = {
  eventoDiferido: null,

  detectarPlataforma() {
    if (typeof navigator === 'undefined') return 'web';
    if (esDispositivoIOS()) return 'ios';
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('android')) return 'android';
    if (ua.includes('win')) return 'windows';
    if (ua.includes('mac')) return 'macos';
    if (ua.includes('linux')) return 'linux';
    return 'web';
  },

  disponibleEnUnClic() {
    return Boolean(this.eventoDiferido);
  },

  async instalar() {
    if (esAppNativa() || esPwaStandalone()) {
      aviso('¡ConstruTrack ya se está ejecutando como aplicación instalada en tu dispositivo!');
      return;
    }
    if (esDispositivoIOS()) {
      InstalarIOS.abrirGuia();
      return;
    }
    if (this.eventoDiferido) {
      const promptActual = this.eventoDiferido;
      this.eventoDiferido = null;
      try {
        promptActual.prompt();
        const resultado = await promptActual.userChoice;
        if (resultado && resultado.outcome === 'accepted') {
          aviso('¡Instalando ConstruTrack en tu dispositivo!');
        }
      } catch (_) {
        this.abrirCentroModal();
      }
      return;
    }
    this.abrirCentroModal();
  },

  abrirCentroModal() {
    const plat = this.detectarPlataforma();
    const esMac = plat === 'macos';
    const esWin = plat === 'windows';
    const pasosPwa = esMac
      ? 'En <strong>Chrome o Edge</strong> haz clic en el ícono <strong>⊕ Instalar ConstruTrack</strong> en la barra de direcciones. En <strong>Safari (macOS Sonoma+)</strong> abre <strong>Archivo → Agregar al Dock</strong>.'
      : 'En <strong>Google Chrome, Microsoft Edge o Brave</strong> haz clic en el ícono <strong>⊕ Instalar ConstruTrack</strong> a la derecha de la barra de direcciones (o abre el menú <strong>⋮ → Guardar y compartir → Instalar ConstruTrack</strong>).';

    const m = Modal.abrir('Instalar o Descargar ConstruTrack (v3.1.0)', `
      <div class="ios-guia-cuerpo">
        <div class="ios-guia-cabecera">
          <img src="img/icon-192.png" width="56" height="56" alt="ConstruTrack" class="ios-guia-icono">
          <div>
            <span class="chip chip-azul">Multiplataforma · Windows · Mac · Android · iOS</span>
            <h3 style="margin:4px 0 2px">Elige cómo instalar ConstruTrack</h3>
            <p class="pequeno suave" style="margin:0">Ventana dedicada sin barras del navegador, acceso directo en el Escritorio y conexión en tiempo real.</p>
          </div>
        </div>
        <ol class="ios-guia-pasos">
          <li>
            <span class="ios-guia-icono-paso" aria-hidden="true">🌐</span>
            <div>
              <strong>Opción 1 · Instalar Web App directa desde el navegador (Windows / Mac / Linux)</strong>
              <p class="pequeno suave" style="margin:4px 0 0">${pasosPwa}</p>
            </div>
          </li>
          <li>
            <span class="ios-guia-icono-paso" aria-hidden="true">💻</span>
            <div>
              <strong>Opción 2 · Ejecutable nativo para Windows PC (.exe · 32 KB)${esWin ? ' · Recomendado para tu PC' : ''}</strong>
              <p class="pequeno suave" style="margin:4px 0 8px">Descarga <code>ConstruTrack_PC.exe</code> (Windows 10 y 11). Al abrirlo crea automáticamente el ícono oficial en tu Escritorio y Menú Inicio.</p>
              <a class="btn btn-primario btn-chico" href="descargas/ConstruTrack_PC.exe" download="ConstruTrack_PC.exe">💻 Descargar ConstruTrack_PC.exe</a>
            </div>
          </li>
          <li>
            <span class="ios-guia-icono-paso" aria-hidden="true">📱</span>
            <div>
              <strong>Opción 3 · Teléfonos Android (.apk) y iPhone / iPad (iOS)</strong>
              <p class="pequeno suave" style="margin:4px 0 8px">Lleva el control de asistencia con fotografía GPS, código QR y huella / Face ID en obra.</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px">
                <a class="btn btn-secundario btn-chico" href="descargas/ConstruTrack.apk" download="ConstruTrack.apk">📱 Descargar APK Android</a>
                <button type="button" class="btn btn-contorno btn-chico" id="modal-ir-guia-ios">🍏 Guía para iPhone / iPad</button>
              </div>
            </div>
          </li>
        </ol>
        <div class="acciones">
          <a class="btn btn-secundario" href="app.html">Abrir versión Web</a>
          <button type="button" class="btn btn-primario" data-cerrar>Listo</button>
        </div>
      </div>
    `);
    const btnGuiaIos = m && m.querySelector('#modal-ir-guia-ios');
    if (btnGuiaIos) {
      btnGuiaIos.addEventListener('click', () => {
        Modal.cerrar();
        InstalarIOS.abrirGuia();
      });
    }
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    InstalarWebApp.eventoDiferido = ev;
    document.documentElement.classList.add('pwa-instalable');
  });
  window.addEventListener('appinstalled', () => {
    InstalarWebApp.eventoDiferido = null;
    document.documentElement.classList.remove('pwa-instalable');
    aviso('¡ConstruTrack quedó instalada correctamente en tu dispositivo!');
  });
}

document.addEventListener('click', (ev) => {
  if (!ev.target || !ev.target.closest) return;
  const btnIos = ev.target.closest('[data-instalar-ios]');
  if (btnIos) {
    ev.preventDefault();
    InstalarIOS.abrirGuia();
    return;
  }
  const btnPwa = ev.target.closest('[data-instalar-pwa]');
  if (btnPwa) {
    ev.preventDefault();
    InstalarWebApp.instalar();
    return;
  }
  const btnCentro = ev.target.closest('[data-abrir-descargas]');
  if (btnCentro) {
    ev.preventDefault();
    InstalarWebApp.abrirCentroModal();
  }
});

if (typeof document !== 'undefined' && esAppIOS()) {
  document.documentElement.classList.add('es-app-ios');
}
