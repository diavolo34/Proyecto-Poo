const Marcacion = (() => {
  const CLAVE_PENDIENTE = 'construtrack-marca-pendiente';
  const VIGENCIA_PENDIENTE = 3 * 60 * 1000;
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DIAS_SEM = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  function verificarSimulacionNativa() {
    try {
      const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
      if (pNat && typeof pNat.esUbicacionSimulada === 'function') {
        return Boolean(pNat.esUbicacionSimulada());
      }
    } catch (e) { }
    return false;
  }

  function leerGpsNativoRespaldo() {
    try {
      const pNat = (typeof puenteNativo === 'function') ? puenteNativo() : window.ConstruTrackAndroid;
      if (pNat && typeof pNat.obtenerUbicacionNativa === 'function') {
        const crudo = pNat.obtenerUbicacionNativa();
        if (crudo) {
          const d = JSON.parse(crudo);
          if (typeof d.latitud === 'number' && typeof d.longitud === 'number') return d;
        }
      }
    } catch (e) { }
    return null;
  }

  function ubicacionActual() {
    if (verificarSimulacionNativa()) {
      return Promise.resolve({ simulada: true });
    }
    const nativo = leerGpsNativoRespaldo();
    if (nativo && nativo.simulada) {
      return Promise.resolve({ simulada: true });
    }
    if (!navigator.geolocation) return Promise.resolve(nativo);
    return new Promise((resolver) => {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          if (verificarSimulacionNativa()) {
            resolver({ simulada: true });
            return;
          }
          resolver({ latitud: p.coords.latitude, longitud: p.coords.longitude, precision: p.coords.accuracy, simulada: false });
        },
        () => resolver(nativo),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 },
      );
    });
  }

  async function resolverDireccion(ubicacion) {
    if (!ubicacion) return '';
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(ubicacion.latitud)}&lon=${encodeURIComponent(ubicacion.longitud)}&zoom=18&addressdetails=1&accept-language=es`;
      const r = await fetch(url, { signal: AbortSignal.timeout(5500) });
      if (!r.ok) return '';
      const d = await r.json();
      if (d && d.address) {
        const a = d.address;
        const via = [a.road || a.pedestrian || a.residential || a.neighbourhood, a.house_number].filter(Boolean).join(' ');
        const zona = [a.suburb || a.quarter || a.hamlet, a.city || a.town || a.municipality || a.county, a.state].filter(Boolean);
        const partes = [via, ...zona].filter(Boolean);
        if (partes.length) return partes.slice(0, 3).join(', ');
      }
      return d && d.display_name ? String(d.display_name).split(',').slice(0, 3).join(',').trim() : '';
    } catch (e) {
      return '';
    }
  }

  function cargarMosaicoMapa(ubicacion) {
    if (!ubicacion) return Promise.resolve(null);
    return new Promise((resolver) => {
      const z = 16;
      const n = 2 ** z;
      const latRad = (ubicacion.latitud * Math.PI) / 180;
      const xFloat = ((ubicacion.longitud + 180) / 360) * n;
      const yFloat = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
      const x = Math.floor(xFloat);
      const y = Math.floor(yFloat);
      const fx = xFloat - x;
      const fy = yFloat - y;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolver(null), 4500);
      img.onload = () => {
        clearTimeout(timer);
        resolver({ img, fx, fy });
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolver(null);
      };
      img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    });
  }

  function formatearCoord(ubicacion) {
    if (!ubicacion) return 'GPS no disponible';
    const latSuf = ubicacion.latitud >= 0 ? 'N' : 'S';
    const lonSuf = ubicacion.longitud >= 0 ? 'E' : 'W';
    const prec = ubicacion.precision ? ` (±${Math.round(ubicacion.precision)} m)` : '';
    return `${Math.abs(ubicacion.latitud).toFixed(6)}°${latSuf}, ${Math.abs(ubicacion.longitud).toFixed(6)}°${lonSuf}${prec}`;
  }

  function partesTiempo(epochMs, zonaId) {
    try {
      const fecha = new Date(epochMs);
      const fmt = new Intl.DateTimeFormat('es-VE', {
        timeZone: zonaId || 'America/Caracas',
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true,
      });
      const partes = Object.fromEntries(fmt.formatToParts(fecha).map((p) => [p.type, p.value]));
      const hora = `${partes.hour || '00'}:${partes.minute || '00'}`;
      const periodo = (partes.dayPeriod || '').replace(/\s+/g, '');
      const diaSem = (partes.weekday || '').replace('.', '');
      const diaSemCap = diaSem ? diaSem[0].toUpperCase() + diaSem.slice(1) : '';
      const fechaTxt = `${partes.day} de ${(partes.month || '').replace('.', '')} ${partes.year}`;
      return { hora, periodo, diaSem: diaSemCap, fechaTxt };
    } catch (e) {
      const f = new Date(epochMs);
      const h24 = f.getHours();
      const h12 = String(h24 % 12 || 12).padStart(2, '0');
      const min = String(f.getMinutes()).padStart(2, '0');
      return {
        hora: `${h12}:${min}`,
        periodo: h24 >= 12 ? 'p.m.' : 'a.m.',
        diaSem: DIAS_SEM[f.getDay()],
        fechaTxt: `${f.getDate()} de ${MESES[f.getMonth()]} ${f.getFullYear()}`,
      };
    }
  }

  function dibujarCajaRedondeada(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function partirLineas(ctx, texto, maxAncho, maxLineas) {
    const palabras = String(texto || '').trim().split(/\s+/).filter(Boolean);
    if (!palabras.length) return [];
    const lineas = [];
    let actual = palabras[0];
    for (let i = 1; i < palabras.length; i++) {
      const prueba = actual + ' ' + palabras[i];
      if (ctx.measureText(prueba).width <= maxAncho) {
        actual = prueba;
      } else {
        lineas.push(actual);
        actual = palabras[i];
        if (lineas.length === maxLineas - 1) {
          const resto = [actual, ...palabras.slice(i + 1)].join(' ');
          actual = resto;
          break;
        }
      }
    }
    lineas.push(actual);
    return lineas.slice(0, maxLineas);
  }

  function estamparSelloEvidencia(fuente, opciones) {
    const anchoOrig = fuente.videoWidth || fuente.naturalWidth || fuente.width || 1280;
    const altoOrig = fuente.videoHeight || fuente.naturalHeight || fuente.height || 720;
    const escala = Math.min(1, 1280 / Math.max(anchoOrig, altoOrig));
    const W = Math.max(640, Math.round(anchoOrig * escala));
    const H = Math.max(480, Math.round(altoOrig * escala));

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    if (opciones.espejo) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(fuente, 0, 0, W, H);
      ctx.restore();
    } else {
      ctx.drawImage(fuente, 0, 0, W, H);
    }

    const u = Math.max(1, W / 720);
    const pad = Math.round(22 * u);

    // Degradado inferior oscuro para legibilidad total del sello de evidencia
    const grad = ctx.createLinearGradient(0, H * 0.42, 0, H);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.52)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.86)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, Math.round(H * 0.42), W, Math.round(H * 0.58));

    // Mini-mapa de ubicación verificada en la esquina inferior derecha del sello ConstruTrack
    const mapaLado = opciones.plantilla.mapa ? Math.round(122 * u) : 0;
    const anchoTextoMax = W - pad * 2 - (mapaLado ? mapaLado + Math.round(16 * u) : 0);

    if (opciones.plantilla.mapa) {
      const mx = W - pad - mapaLado;
      const my = H - pad - mapaLado;
      ctx.save();
      dibujarCajaRedondeada(ctx, mx, my, mapaLado, mapaLado, Math.round(12 * u));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.clip();

      if (opciones.mosaico && opciones.mosaico.img) {
        try {
          ctx.drawImage(opciones.mosaico.img, mx, my, mapaLado, mapaLado);
        } catch (e) {
          opciones.mosaico = null;
        }
      }
      if (!opciones.mosaico) {
        ctx.fillStyle = '#1E4E79';
        ctx.fillRect(mx, my, mapaLado, mapaLado);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 1;
        for (let g = 1; g < 4; g++) {
          ctx.beginPath();
          ctx.moveTo(mx + (mapaLado * g) / 4, my);
          ctx.lineTo(mx + (mapaLado * g) / 4, my + mapaLado);
          ctx.moveTo(mx, my + (mapaLado * g) / 4);
          ctx.lineTo(mx + mapaLado, my + (mapaLado * g) / 4);
          ctx.stroke();
        }
      }
      // Pin GPS exacto
      const px = opciones.mosaico ? mx + Math.min(mapaLado - 16, Math.max(16, opciones.mosaico.fx * mapaLado)) : mx + mapaLado / 2;
      const py = opciones.mosaico ? my + Math.min(mapaLado - 16, Math.max(16, opciones.mosaico.fy * mapaLado)) : my + mapaLado / 2;
      ctx.beginPath();
      ctx.arc(px, py, Math.round(15 * u), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 122, 31, 0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, Math.round(7 * u), 0, Math.PI * 2);
      ctx.fillStyle = '#E07A1F';
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(2.2 * u));
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Atribución ODbL requerida por OpenStreetMap en mini-mapa impreso
      ctx.font = `600 ${Math.max(8, Math.round(8.5 * u))}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(mx, my + mapaLado - Math.round(14 * u), mapaLado, Math.round(14 * u));
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('© OpenStreetMap', mx + Math.round(5 * u), my + mapaLado - Math.round(4 * u));
      ctx.restore();

      ctx.save();
      dibujarCajaRedondeada(ctx, mx, my, mapaLado, mapaLado, Math.round(12 * u));
      ctx.lineWidth = Math.max(2, Math.round(2 * u));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.stroke();
      ctx.restore();
    }

    let cursorY = H - pad;

    // 1. Sello verificado ConstruTrack
    ctx.save();
    ctx.font = `600 ${Math.round(12.5 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.fillStyle = '#F8FAFC';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 4;
    ctx.fillText('✔ Tiempo y ubicación verificados por ConstruTrack', pad, cursorY);
    ctx.restore();
    cursorY -= Math.round(18 * u);

    // 2. Caja de coordenadas GPS
    if (opciones.plantilla.coordenadas) {
      const textoCoord = 'Coordenadas: ' + formatearCoord(opciones.ubicacion);
      ctx.save();
      ctx.font = `600 ${Math.round(14 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
      const cajaH = Math.round(32 * u);
      const cajaW = Math.min(anchoTextoMax, Math.round(ctx.measureText(textoCoord).width + 22 * u));
      cursorY -= cajaH;
      dibujarCajaRedondeada(ctx, pad, cursorY, cajaW, cajaH, Math.round(7 * u));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(textoCoord, pad + Math.round(11 * u), cursorY + Math.round(21 * u));
      ctx.restore();
      cursorY -= Math.round(10 * u);
    }

    // 3. Dirección exacta del sitio
    if (opciones.plantilla.direccion && opciones.direccion) {
      ctx.save();
      ctx.font = `500 ${Math.round(15.5 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 5;
      const lineasDir = partirLineas(ctx, opciones.direccion, anchoTextoMax, 2);
      for (let i = lineasDir.length - 1; i >= 0; i--) {
        ctx.fillText(lineasDir[i], pad, cursorY);
        cursorY -= Math.round(20 * u);
      }
      ctx.restore();
      cursorY -= Math.round(4 * u);
    }

    // 4. Hora grande + barra naranja + fecha y día de la semana
    if (opciones.plantilla.tiempo) {
      const t = partesTiempo(opciones.epochMs, opciones.zonaId);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 6;
      const tamHora = Math.round(48 * u);
      ctx.font = `800 ${tamHora}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      const anchoHora = ctx.measureText(t.hora).width;
      ctx.fillText(t.hora, pad, cursorY);

      ctx.font = `700 ${Math.round(15 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
      const xPer = pad + anchoHora + Math.round(6 * u);
      ctx.fillText(t.periodo, xPer, cursorY - Math.round(24 * u));
      const anchoPer = ctx.measureText(t.periodo).width;

      // Barra vertical naranja #E07A1F
      const xBarra = xPer + anchoPer + Math.round(12 * u);
      ctx.fillStyle = '#E07A1F';
      ctx.fillRect(xBarra, cursorY - Math.round(38 * u), Math.max(3, Math.round(3.5 * u)), Math.round(40 * u));

      const xFecha = xBarra + Math.round(13 * u);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.round(15.5 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.fillText(t.fechaTxt, xFecha, cursorY - Math.round(22 * u));
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(t.diaSem, xFecha, cursorY - Math.round(3 * u));
      ctx.restore();
      cursorY -= Math.round(52 * u);
    }

    // 5. Proyecto / Trabajador / Nota con contorno oscuro legible sobre cualquier fondo de obra
    const lineasTitulo = [];
    if (opciones.plantilla.proyecto) {
      if (opciones.obraNombre) lineasTitulo.push(opciones.obraNombre);
      if (opciones.trabajadorNombre) lineasTitulo.push(`${opciones.trabajadorNombre}${opciones.empresaNombre ? ' · ' + opciones.empresaNombre : ''}`);
    }
    if (opciones.plantilla.nota && opciones.nota) {
      lineasTitulo.push(opciones.nota);
    }

    if (lineasTitulo.length) {
      ctx.save();
      ctx.font = `800 ${Math.round(21 * u)}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, Math.round(4 * u));
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillStyle = '#FFFFFF';
      const expandidas = [];
      lineasTitulo.forEach((l) => partirLineas(ctx, l, anchoTextoMax, 2).forEach((sub) => expandidas.push(sub)));
      for (let i = expandidas.length - 1; i >= 0; i--) {
        ctx.strokeText(expandidas[i], pad, cursorY);
        ctx.fillText(expandidas[i], pad, cursorY);
        cursorY -= Math.round(26 * u);
      }
      ctx.restore();
    }

    return canvas;
  }

  async function capturarEvidenciaEntrada(usuario) {
    let desfaseServidor = 0;
    let zonaServidor = 'America/Caracas';
    try {
      const est = await Api.estado();
      if (est && est.ahoraEpoch) desfaseServidor = Number(est.ahoraEpoch) - Date.now();
      if (est && est.zona) zonaServidor = est.zona;
    } catch (e) { }

    const obraNombre = (usuario && usuario.obra) ? usuario.obra : 'Asistencia en sitio';
    const trabajadorNombre = (usuario && usuario.nombre) ? usuario.nombre : '';
    const empresaNombre = (usuario && usuario.empresa) || (Api.servidor && Api.servidor.empresa) || 'ConstruTrack';

    return new Promise((resolver) => {
      let flujo = null;
      let relojHud = null;
      let resuelto = false;
      let modoCamara = 'user';
      let ubicacion = null;
      let direccion = '';
      let mosaico = null;
      let fotoDataUrl = null;
      const plantilla = { mapa: true, tiempo: true, direccion: true, coordenadas: true, proyecto: true, nota: true };

      const limpiar = () => {
        if (relojHud) clearInterval(relojHud);
        if (flujo) flujo.getTracks().forEach((p) => p.stop());
      };

      const finalizar = (resultado) => {
        if (resuelto) return;
        resuelto = true;
        limpiar();
        resolver(resultado);
        Modal.cerrar();
      };

      const POSTER_VACIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      const modal = Modal.abrir('Cámara GPS verificada · Entrada', `
        <div class="sello-gps-modal">
          <div class="sello-gps-visor" id="ct-cam-visor">
            <video id="ct-cam-video" playsinline webkit-playsinline autoplay muted poster="${POSTER_VACIO}"></video>
            <img id="ct-cam-captura" class="oculto" alt="Vista previa de foto sellada">
            <div class="sello-gps-controles-top">
              <span class="sello-gps-badge-verificado">✔ Hora y GPS verificados</span>
              <div style="display:flex;gap:6px">
                <button type="button" class="sello-gps-btn-icono" id="ct-cam-plantilla-btn" title="Editar plantilla">⚙ Plantilla</button>
                <button type="button" class="sello-gps-btn-icono" id="ct-cam-girar-btn" title="Cambiar cámara">🔄 Cámara</button>
              </div>
            </div>
            <div class="sello-gps-hud" id="ct-cam-hud">
              <div class="sello-gps-hud-texto">
                <div class="sello-gps-hud-titulo" id="ct-cam-hud-obra">${esc(obraNombre)}</div>
                <div class="sello-gps-hud-subtitulo" id="ct-cam-hud-persona">${esc(trabajadorNombre)}${empresaNombre ? ' · ' + esc(empresaNombre) : ''}</div>
                <div class="sello-gps-hud-nota oculto" id="ct-cam-hud-nota"></div>
                <div class="sello-gps-hud-tiempo" id="ct-cam-hud-tiempo">
                  <span class="sello-gps-hora" id="ct-cam-hora">--:--</span>
                  <span class="sello-gps-ampm" id="ct-cam-ampm"></span>
                  <span class="sello-gps-divisor"></span>
                  <span class="sello-gps-fecha"><strong id="ct-cam-fecha">Cargando…</strong><small id="ct-cam-dia"></small></span>
                </div>
                <div class="sello-gps-hud-dir" id="ct-cam-dir">📍 Detectando dirección exacta por GPS…</div>
                <div class="sello-gps-hud-coords" id="ct-cam-coords">Coordenadas: obteniendo señal satelital…</div>
              </div>
              <div class="sello-gps-hud-mapa" id="ct-cam-mapa-box" aria-hidden="true">
                <span class="sello-gps-pin"></span>
                <span class="sello-gps-osm-hud">© OpenStreetMap</span>
              </div>
            </div>
          </div>

          <div class="sello-gps-panel-plantilla oculto" id="ct-cam-panel-plantilla">
            <strong>Capas del sello de verificación</strong>
            <div class="casillas" style="margin-top:6px">
              <label><input type="checkbox" data-capa="mapa" checked> Mini-mapa GPS</label>
              <label><input type="checkbox" data-capa="tiempo" checked> Hora y fecha oficial</label>
              <label><input type="checkbox" data-capa="direccion" checked> Dirección postal</label>
              <label><input type="checkbox" data-capa="coordenadas" checked> Coordenadas</label>
              <label><input type="checkbox" data-capa="proyecto" checked> Proyecto y trabajador</label>
              <label><input type="checkbox" data-capa="nota" checked> Nota en obra</label>
            </div>
          </div>

          <div class="campo" style="margin-top:10px" id="ct-cam-campo-nota">
            <label for="ct-cam-nota">Nota o frente de trabajo en la foto (opcional)</label>
            <input id="ct-cam-nota" maxlength="140" placeholder="Ej.: Torre Norte · Piso 3 · Inicio de jornada">
          </div>

          <div class="mensaje mensaje-error oculto" id="ct-cam-error" role="alert"></div>
          <div class="acciones oculto" id="ct-cam-acciones-recuperar-camara" style="justify-content:flex-start;margin-top:6px">
            <button type="button" class="btn btn-secundario btn-chico" id="ct-cam-reintentar-camara">🔄 Reintentar cámara en vivo</button>
            <label class="btn btn-contorno btn-chico" for="ct-cam-archivo-camara" style="cursor:pointer;margin:0">📷 Usar cámara del teléfono</label>
            <input id="ct-cam-archivo-camara" type="file" accept="image/*" capture="environment" class="oculto">
          </div>

          <div class="acciones sello-gps-acciones" id="ct-cam-acciones-vivo">
            <button type="button" class="btn btn-enlace btn-chico" id="ct-cam-sin-foto">Marcar sin foto (equipo sin cámara)</button>
            <button type="button" class="btn btn-primario btn-grande" id="ct-cam-disparar">📸 Tomar foto verificada</button>
          </div>

          <div class="acciones oculto" id="ct-cam-acciones-confirmar">
            <button type="button" class="btn btn-secundario" id="ct-cam-repetir">↺ Tomar otra vez</button>
            <button type="button" class="btn btn-primario btn-grande" id="ct-cam-confirmar">✓ Usar foto y marcar entrada</button>
          </div>
        </div>
      `, () => finalizar(undefined));

      const video = modal.querySelector('#ct-cam-video');
      const imgCaptura = modal.querySelector('#ct-cam-captura');
      const hud = modal.querySelector('#ct-cam-hud');
      const inputNota = modal.querySelector('#ct-cam-nota');
      const cajaError = modal.querySelector('#ct-cam-error');

      const actualizarReloj = () => {
        const t = partesTiempo(Date.now() + desfaseServidor, zonaServidor);
        modal.querySelector('#ct-cam-hora').textContent = t.hora;
        modal.querySelector('#ct-cam-ampm').textContent = t.periodo;
        modal.querySelector('#ct-cam-fecha').textContent = t.fechaTxt;
        modal.querySelector('#ct-cam-dia').textContent = t.diaSem;
      };
      actualizarReloj();
      relojHud = setInterval(actualizarReloj, 1000);

      const refrescarCapasHud = () => {
        modal.querySelector('#ct-cam-mapa-box').classList.toggle('oculto', !plantilla.mapa);
        modal.querySelector('#ct-cam-hud-tiempo').classList.toggle('oculto', !plantilla.tiempo);
        modal.querySelector('#ct-cam-dir').classList.toggle('oculto', !plantilla.direccion);
        modal.querySelector('#ct-cam-coords').classList.toggle('oculto', !plantilla.coordenadas);
        modal.querySelector('#ct-cam-hud-obra').classList.toggle('oculto', !plantilla.proyecto);
        modal.querySelector('#ct-cam-hud-persona').classList.toggle('oculto', !plantilla.proyecto);
        const notaVal = inputNota.value.trim();
        const elNota = modal.querySelector('#ct-cam-hud-nota');
        elNota.textContent = notaVal;
        elNota.classList.toggle('oculto', !plantilla.nota || !notaVal);
      };

      inputNota.addEventListener('input', refrescarCapasHud);
      modal.querySelector('#ct-cam-plantilla-btn').addEventListener('click', () => {
        modal.querySelector('#ct-cam-panel-plantilla').classList.toggle('oculto');
      });
      modal.querySelectorAll('[data-capa]').forEach((chk) => {
        chk.addEventListener('change', () => {
          plantilla[chk.dataset.capa] = chk.checked;
          refrescarCapasHud();
        });
      });

      const iniciarCamara = async () => {
        if (flujo) {
          flujo.getTracks().forEach((p) => p.stop());
          flujo = null;
        }
        cajaError.classList.add('oculto');
        const barraRec = modal.querySelector('#ct-cam-acciones-recuperar-camara');
        if (barraRec) barraRec.classList.add('oculto');
        try {
          try {
            flujo = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: modoCamara }, width: { ideal: 1280 }, height: { ideal: 720 } },
              audio: false,
            });
          } catch (primerError) {
            flujo = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          }
          if (resuelto) {
            flujo.getTracks().forEach((p) => p.stop());
            return false;
          }
          video.srcObject = flujo;
          video.classList.toggle('espejo', modoCamara === 'user');
          await video.play();
          modal.querySelector('#ct-cam-disparar').disabled = false;
          return true;
        } catch (e) {
          modal.querySelector('#ct-cam-disparar').disabled = true;
          cajaError.textContent = 'No se pudo iniciar la cámara en vivo. Pulsa «Reintentar cámara», «Usar cámara del teléfono» o «Marcar sin foto».';
          cajaError.classList.remove('oculto');
          if (barraRec) barraRec.classList.remove('oculto');
          return false;
        }
      };

      const iniciarGps = () => {
        ubicacionActual().then(async (pos) => {
          if (resuelto) return;
          ubicacion = pos;
          if (!pos) {
            modal.querySelector('#ct-cam-dir').textContent = '⚠ Ubicación GPS sin permiso (quedará por confirmar)';
            modal.querySelector('#ct-cam-coords').textContent = 'Coordenadas: no disponibles';
            return;
          }
          if (pos.simulada) {
            modal.querySelector('#ct-cam-dir').textContent = '⛔ Ubicación simulada (Fake GPS) detectada';
            modal.querySelector('#ct-cam-coords').textContent = 'Bloqueado por política antifraude';
            modal.querySelector('#ct-cam-disparar').disabled = true;
            modal.querySelector('#ct-cam-sin-foto').disabled = true;
            cajaError.textContent = 'Se detectó una aplicación de GPS falso (ubicación simulada) en tu dispositivo. Desactívala para poder marcar asistencia.';
            cajaError.classList.remove('oculto');
            return;
          }
          modal.querySelector('#ct-cam-coords').textContent = 'Coordenadas: ' + formatearCoord(pos);
          const [dir, tile] = await Promise.all([resolverDireccion(pos), cargarMosaicoMapa(pos)]);
          if (resuelto) return;
          direccion = dir || obraNombre;
          mosaico = tile;
          modal.querySelector('#ct-cam-dir').textContent = '📍 ' + direccion;
          if (tile && tile.img) {
            const box = modal.querySelector('#ct-cam-mapa-box');
            box.style.backgroundImage = `url("${tile.img.src}")`;
            box.style.backgroundSize = 'cover';
          }
        });
      };

      // Secuenciar cámara -> GPS para que Android/iOS nunca colisionen dos diálogos de permiso a la vez
      (async () => {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          await iniciarCamara();
        } else {
          modal.querySelector('#ct-cam-disparar').disabled = true;
          cajaError.textContent = 'Usa «Usar cámara del teléfono» para tomar tu foto verificada o continúa con «Marcar sin foto».';
          cajaError.classList.remove('oculto');
          modal.querySelector('#ct-cam-acciones-recuperar-camara').classList.remove('oculto');
        }
        if (!resuelto) iniciarGps();
      })();

      modal.querySelector('#ct-cam-reintentar-camara').addEventListener('click', () => {
        iniciarCamara();
      });

      modal.querySelector('#ct-cam-archivo-camara').addEventListener('change', async (ev) => {
        const archivo = ev.target.files && ev.target.files[0];
        if (!archivo) return;
        try {
          const bmp = await createImageBitmap(archivo);
          const lienzo = estamparSelloEvidencia(bmp, {
            espejo: false,
            ubicacion,
            direccion: direccion || (ubicacion ? formatearCoord(ubicacion) : 'Ubicación no disponible'),
            mosaico,
            epochMs: Date.now() + desfaseServidor,
            zonaId: zonaServidor,
            obraNombre,
            trabajadorNombre,
            empresaNombre,
            nota: inputNota.value.trim(),
            plantilla,
          });
          const blob = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.84));
          fotoDataUrl = await Adjuntos.aBase64(blob);
          imgCaptura.src = fotoDataUrl;
          imgCaptura.classList.remove('oculto');
          video.classList.add('oculto');
          hud.classList.add('oculto');
          cajaError.classList.add('oculto');
          modal.querySelector('#ct-cam-acciones-recuperar-camara').classList.add('oculto');
          modal.querySelector('#ct-cam-acciones-vivo').classList.add('oculto');
          modal.querySelector('#ct-cam-acciones-confirmar').classList.remove('oculto');
        } catch (err) {
          aviso('No se pudo procesar la foto tomada.', 'error');
        }
        ev.target.value = '';
      });

      modal.querySelector('#ct-cam-girar-btn').addEventListener('click', () => {
        modoCamara = modoCamara === 'user' ? 'environment' : 'user';
        iniciarCamara();
      });

      modal.querySelector('#ct-cam-disparar').addEventListener('click', async () => {
        const lienzo = estamparSelloEvidencia(video, {
          espejo: modoCamara === 'user',
          ubicacion,
          direccion: direccion || (ubicacion ? formatearCoord(ubicacion) : 'Ubicación no disponible'),
          mosaico,
          epochMs: Date.now() + desfaseServidor,
          zonaId: zonaServidor,
          obraNombre,
          trabajadorNombre,
          empresaNombre,
          nota: inputNota.value.trim(),
          plantilla,
        });
        const blob = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.84));
        fotoDataUrl = await Adjuntos.aBase64(blob);
        imgCaptura.src = fotoDataUrl;
        imgCaptura.classList.remove('oculto');
        video.classList.add('oculto');
        hud.classList.add('oculto');
        modal.querySelector('#ct-cam-acciones-vivo').classList.add('oculto');
        modal.querySelector('#ct-cam-acciones-confirmar').classList.remove('oculto');
      });

      modal.querySelector('#ct-cam-repetir').addEventListener('click', () => {
        fotoDataUrl = null;
        imgCaptura.classList.add('oculto');
        video.classList.remove('oculto');
        hud.classList.remove('oculto');
        modal.querySelector('#ct-cam-acciones-confirmar').classList.add('oculto');
        modal.querySelector('#ct-cam-acciones-vivo').classList.remove('oculto');
      });

      modal.querySelector('#ct-cam-confirmar').addEventListener('click', () => {
        finalizar({
          ubicacion,
          foto: fotoDataUrl,
          direccion: direccion || '',
          nota: inputNota.value.trim(),
        });
      });

      modal.querySelector('#ct-cam-sin-foto').addEventListener('click', () => {
        finalizar({
          ubicacion,
          foto: null,
          direccion: direccion || '',
          nota: inputNota.value.trim(),
        });
      });
    });
  }

  function codigoDesdeTexto(texto) {
    const valor = String(texto || '').trim();
    const enEnlace = valor.match(/[?&]codigo=(\d{6})/);
    if (enEnlace) return enEnlace[1];
    const limpio = valor.replace(/\s/g, '');
    return /^\d{6}$/.test(limpio) ? limpio : null;
  }

  const puedeEscanear = () => 'BarcodeDetector' in window && Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  async function escanear(video, alLeer) {
    const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = flujo;
    await video.play();
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    let activo = true;
    const detener = () => {
      activo = false;
      flujo.getTracks().forEach((pista) => pista.stop());
    };
    const buscar = async () => {
      if (!activo) return;
      if (!video.isConnected) {
        detener();
        return;
      }
      try {
        const leidos = await detector.detect(video);
        const codigo = leidos.map((l) => codigoDesdeTexto(l.rawValue)).find(Boolean);
        if (codigo) {
          detener();
          alLeer(codigo);
          return;
        }
      } catch (e) { }
      setTimeout(buscar, 250);
    };
    buscar();
    return detener;
  }

  function pedirCodigo(tipo) {
    return new Promise((resolver) => {
      let detener = null;
      let resuelto = false;
      const terminar = (valor) => {
        if (resuelto) return;
        resuelto = true;
        if (detener) detener();
        resolver(valor);
        Modal.cerrar();
      };
      const modal = Modal.abrir(`Marcar ${tipo}`, `<form novalidate>
        <p>Tu proyecto pide el <strong>código de asistencia</strong>. Escanea el QR que muestra tu supervisor o escribe sus 6 dígitos.</p>
        ${puedeEscanear() ? `<button type="button" class="btn btn-secundario btn-bloque" id="m-escanear">Escanear el QR con la cámara</button>
          <video id="m-video" class="video-qr oculto" playsinline muted></video>` : ''}
        <div class="campo"><label for="m-codigo">Código del proyecto</label>
          <input id="m-codigo" class="codigo-grande" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000"></div>
        <div class="mensaje mensaje-error oculto" role="alert"></div>
        <div class="acciones">
          <button type="button" class="btn btn-secundario" id="m-sin-codigo">Marcar sin código</button>
          <button class="btn btn-primario" type="submit">Continuar</button></div>
        <p class="pequeno suave">Sin el código, tu marca queda por confirmar hasta que tu supervisor la revise.</p></form>`,
      () => terminar(undefined));
      const formulario = modal.querySelector('form');
      formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const codigo = codigoDesdeTexto(modal.querySelector('#m-codigo').value);
        if (!codigo) {
          mostrarErrorFormulario(formulario, 'Escribe los 6 dígitos del código del proyecto.');
          return;
        }
        terminar(codigo);
      });
      modal.querySelector('#m-sin-codigo').addEventListener('click', () => terminar(''));
      const boton = modal.querySelector('#m-escanear');
      if (boton) {
        boton.addEventListener('click', async () => {
          const video = modal.querySelector('#m-video');
          video.classList.remove('oculto');
          boton.disabled = true;
          try {
            detener = await escanear(video, terminar);
          } catch (e) {
            video.classList.add('oculto');
            mostrarErrorFormulario(formulario, 'No se pudo abrir la cámara. Escribe el código que se ve en la pantalla.');
          }
        });
      }
    });
  }

  async function marcar(tipo, control, codigoLeido, usuario) {
    let codigo = codigoLeido || null;
    if (control && control.exigeCodigo && !codigo) {
      codigo = await pedirCodigo(tipo);
      if (codigo === undefined) return null;
    }
    if (tipo === 'entrada') {
      const evidencia = await capturarEvidenciaEntrada(usuario);
      if (!evidencia) return null;
      const ubic = evidencia.ubicacion || (await ubicacionActual());
      if (ubic && ubic.simulada) {
        throw new Error('Ubicación simulada (Fake GPS) detectada. Desactiva el simulador de GPS para registrar asistencia.');
      }
      const datos = {
        codigo: codigo || null,
        ...(ubic ? { latitud: ubic.latitud, longitud: ubic.longitud, precision: ubic.precision } : {}),
        foto: evidencia.foto || null,
        direccion: evidencia.direccion || null,
        nota: evidencia.nota || null,
      };
      return Api.marcarEntrada(datos);
    }
    const ubicacion = await ubicacionActual();
    if (ubicacion && ubicacion.simulada) {
      throw new Error('Ubicación simulada (Fake GPS) detectada. Desactiva el simulador de GPS para registrar tu salida.');
    }
    const datos = { codigo: codigo || null, ...(ubicacion ? { latitud: ubicacion.latitud, longitud: ubicacion.longitud, precision: ubicacion.precision } : {}) };
    return Api.marcarSalida(datos);
  }

  function guardarPendiente(codigo) {
    try { sessionStorage.setItem(CLAVE_PENDIENTE, JSON.stringify({ codigo, hora: Date.now() })); } catch (e) { }
  }

  function tomarPendiente() {
    try {
      const pendiente = JSON.parse(sessionStorage.getItem(CLAVE_PENDIENTE) || 'null');
      sessionStorage.removeItem(CLAVE_PENDIENTE);
      return pendiente && Date.now() - pendiente.hora < VIGENCIA_PENDIENTE ? pendiente.codigo : null;
    } catch (e) {
      return null;
    }
  }

  return { marcar, guardarPendiente, tomarPendiente, codigoDesdeTexto };
})();
