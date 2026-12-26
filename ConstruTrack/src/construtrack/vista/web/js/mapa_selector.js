const MapaSelector = (() => {
  const TILE_SIZE = 256;
  const MIN_ZOOM = 3;
  const MAX_ZOOM = 19;
  const DEFAULT_LAT = 10.4806;
  const DEFAULT_LON = -66.9036;
  const DEFAULT_ZOOM = 13;

  function clampLat(lat) {
    return Math.max(-85.05112878, Math.min(85.05112878, lat));
  }

  function wrapLon(lon) {
    return ((((lon + 180) % 360) + 360) % 360) - 180;
  }

  function latLonAMundo(lat, lon, zoom) {
    const escala = TILE_SIZE * Math.pow(2, zoom);
    const x = ((lon + 180) / 360) * escala;
    const rad = (clampLat(lat) * Math.PI) / 180;
    const sinLat = Math.sin(rad);
    const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * escala;
    return { x, y };
  }

  function mundoALatLon(x, y, zoom) {
    const escala = TILE_SIZE * Math.pow(2, zoom);
    const lon = wrapLon((x / escala) * 360 - 180);
    const n = Math.PI - (2 * Math.PI * y) / escala;
    const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat: clampLat(lat), lon };
  }

  function metrosPorPixel(lat, zoom) {
    return (156543.03392 * Math.cos((clampLat(lat) * Math.PI) / 180)) / Math.pow(2, zoom);
  }

  function resumenDireccion(item) {
    if (!item) return '';
    const a = item.address || {};
    const partes = [
      item.name || a.building || a.amenity || a.road || a.neighbourhood || a.suburb,
      a.road && item.name && item.name !== a.road ? a.road : '',
      a.city || a.town || a.village || a.municipality || a.state,
    ].filter(Boolean);
    const unico = [...new Set(partes)];
    if (unico.length) return unico.join(', ').slice(0, 120);
    return String(item.display_name || '').split(',').slice(0, 3).join(',').trim().slice(0, 120);
  }

  async function buscarLugar(consulta) {
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=es&q='
      + encodeURIComponent(consulta);
    const resp = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!resp.ok) throw new Error('No se pudo consultar el buscador de ubicaciones.');
    return resp.json();
  }

  async function direccionInversa(lat, lon) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&accept-language=es&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
      const resp = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!resp.ok) return '';
      const data = await resp.json();
      return resumenDireccion(data);
    } catch {
      return '';
    }
  }

  function montar({ contenedor, inputLat, inputLon, inputRadio, inputUbicacion, inputBusqueda, btnBuscar, listaSugerencias,
    estadoTexto, btnLimpiar, btnMiUbicacion, alError }) {
    const tieneInicial = inputLat.value !== '' && inputLon.value !== ''
      && Number.isFinite(Number(inputLat.value)) && Number.isFinite(Number(inputLon.value));
    let pin = tieneInicial ? { lat: Number(inputLat.value), lon: Number(inputLon.value) } : null;
    let centro = pin ? { lat: pin.lat, lon: pin.lon } : { lat: DEFAULT_LAT, lon: DEFAULT_LON };
    let zoom = pin ? 16 : DEFAULT_ZOOM;
    let ubicacionAuto = false;
    let reqInversa = 0;

    contenedor.innerHTML = `
      <div class="mapa-visor" tabindex="0" role="application" aria-label="Mapa interactivo para elegir la ubicación del proyecto">
        <div class="mapa-tiles"></div>
        <div class="mapa-capa-pin">
          <div class="mapa-radio oculto"></div>
          <div class="mapa-pin oculto" aria-hidden="true"><span></span></div>
        </div>
        <div class="mapa-controles">
          <button type="button" class="mapa-ctrl" data-zoom="1" aria-label="Acercar mapa">+</button>
          <button type="button" class="mapa-ctrl" data-zoom="-1" aria-label="Alejar mapa">−</button>
        </div>
        <div class="mapa-atribucion"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></div>
      </div>`;

    const visor = contenedor.querySelector('.mapa-visor');
    const capaTiles = contenedor.querySelector('.mapa-tiles');
    const elRadio = contenedor.querySelector('.mapa-radio');
    const elPin = contenedor.querySelector('.mapa-pin');
    const cacheTiles = new Map();

    function actualizarEstadoTexto(etiqueta) {
      if (!pin) {
        estadoTexto.textContent = 'Sin ubicación fija. Busca un sitio o haz clic en el mapa para marcar el proyecto.';
        btnLimpiar.classList.add('oculto');
        return;
      }
      const coords = `${pin.lat.toFixed(5)}, ${pin.lon.toFixed(5)}`;
      estadoTexto.textContent = etiqueta ? `📍 ${etiqueta} (${coords})` : `📍 Punto seleccionado (${coords})`;
      btnLimpiar.classList.remove('oculto');
    }

    function dibujar() {
      const ancho = visor.clientWidth || 440;
      const alto = visor.clientHeight || 240;
      const cMundo = latLonAMundo(centro.lat, centro.lon, zoom);
      const origenX = cMundo.x - ancho / 2;
      const origenY = cMundo.y - alto / 2;

      const minTx = Math.floor(origenX / TILE_SIZE);
      const maxTx = Math.floor((origenX + ancho) / TILE_SIZE);
      const minTy = Math.floor(origenY / TILE_SIZE);
      const maxTy = Math.floor((origenY + alto) / TILE_SIZE);
      const maxIdx = Math.pow(2, zoom);
      const visibles = new Set();

      for (let ty = minTy; ty <= maxTy; ty++) {
        if (ty < 0 || ty >= maxIdx) continue;
        for (let tx = minTx; tx <= maxTx; tx++) {
          const wrapTx = ((tx % maxIdx) + maxIdx) % maxIdx;
          const clave = `${zoom}/${wrapTx}/${ty}/${tx}`;
          visibles.add(clave);
          let img = cacheTiles.get(clave);
          if (!img) {
            img = document.createElement('img');
            img.alt = '';
            img.draggable = false;
            img.decoding = 'async';
            img.src = `https://tile.openstreetmap.org/${zoom}/${wrapTx}/${ty}.png`;
            img.className = 'mapa-tile';
            cacheTiles.set(clave, img);
            capaTiles.appendChild(img);
          }
          img.style.transform = `translate(${Math.round(tx * TILE_SIZE - origenX)}px, ${Math.round(ty * TILE_SIZE - origenY)}px)`;
        }
      }
      for (const [clave, img] of cacheTiles.entries()) {
        if (!visibles.has(clave)) {
          img.remove();
          cacheTiles.delete(clave);
        }
      }

      if (pin) {
        const pMundo = latLonAMundo(pin.lat, pin.lon, zoom);
        const px = pMundo.x - origenX;
        const py = pMundo.y - origenY;
        elPin.classList.remove('oculto');
        elPin.style.transform = `translate(${px}px, ${py}px)`;
        const metros = Math.max(20, Math.min(2000, Number(inputRadio.value) || 150));
        const rPx = Math.max(10, metros / metrosPorPixel(pin.lat, zoom));
        elRadio.classList.remove('oculto');
        elRadio.style.width = `${rPx * 2}px`;
        elRadio.style.height = `${rPx * 2}px`;
        elRadio.style.transform = `translate(${px - rPx}px, ${py - rPx}px)`;
      } else {
        elPin.classList.add('oculto');
        elRadio.classList.add('oculto');
      }
    }

    function fijarPunto(lat, lon, etiqueta, centrar = false, nuevoZoom = null) {
      pin = { lat: clampLat(lat), lon: wrapLon(lon) };
      inputLat.value = pin.lat.toFixed(6);
      inputLon.value = pin.lon.toFixed(6);
      if (centrar) centro = { lat: pin.lat, lon: pin.lon };
      if (nuevoZoom !== null) zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nuevoZoom));
      actualizarEstadoTexto(etiqueta || '');
      if (etiqueta && inputUbicacion && (!inputUbicacion.value.trim() || ubicacionAuto)) {
        inputUbicacion.value = etiqueta;
        ubicacionAuto = true;
      }
      dibujar();
    }

    function fijarDesdeClic(clientX, clientY) {
      const rect = visor.getBoundingClientRect();
      const dx = clientX - rect.left - rect.width / 2;
      const dy = clientY - rect.top - rect.height / 2;
      const cMundo = latLonAMundo(centro.lat, centro.lon, zoom);
      const { lat, lon } = mundoALatLon(cMundo.x + dx, cMundo.y + dy, zoom);
      fijarPunto(lat, lon, 'Consultando dirección…', false);
      const id = ++reqInversa;
      direccionInversa(lat, lon).then((dir) => {
        if (id !== reqInversa || !pin) return;
        actualizarEstadoTexto(dir);
        if (dir && inputUbicacion && (!inputUbicacion.value.trim() || ubicacionAuto)) {
          inputUbicacion.value = dir;
          ubicacionAuto = true;
        }
      });
    }

    let arrastre = null;
    visor.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('.mapa-controles')) return;
      visor.setPointerCapture(ev.pointerId);
      arrastre = {
        id: ev.pointerId,
        inicioX: ev.clientX,
        inicioY: ev.clientY,
        ultimoX: ev.clientX,
        ultimoY: ev.clientY,
        movido: false,
      };
      visor.classList.add('arrastrando');
    });

    visor.addEventListener('pointermove', (ev) => {
      if (!arrastre || ev.pointerId !== arrastre.id) return;
      const dx = ev.clientX - arrastre.ultimoX;
      const dy = ev.clientY - arrastre.ultimoY;
      if (Math.hypot(ev.clientX - arrastre.inicioX, ev.clientY - arrastre.inicioY) > 5) {
        arrastre.movido = true;
      }
      if (!arrastre.movido) return;
      arrastre.ultimoX = ev.clientX;
      arrastre.ultimoY = ev.clientY;
      const cMundo = latLonAMundo(centro.lat, centro.lon, zoom);
      centro = mundoALatLon(cMundo.x - dx, cMundo.y - dy, zoom);
      dibujar();
    });

    const soltar = (ev) => {
      if (!arrastre || ev.pointerId !== arrastre.id) return;
      const fueClic = !arrastre.movido;
      const x = ev.clientX;
      const y = ev.clientY;
      arrastre = null;
      visor.classList.remove('arrastrando');
      if (fueClic) fijarDesdeClic(x, y);
    };
    visor.addEventListener('pointerup', soltar);
    visor.addEventListener('pointercancel', () => {
      arrastre = null;
      visor.classList.remove('arrastrando');
    });

    visor.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 1 : -1;
      const siguiente = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
      if (siguiente !== zoom) {
        zoom = siguiente;
        dibujar();
      }
    }, { passive: false });

    contenedor.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const siguiente = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + Number(btn.dataset.zoom)));
        if (siguiente !== zoom) {
          zoom = siguiente;
          dibujar();
        }
      });
    });

    if (inputUbicacion) {
      inputUbicacion.addEventListener('input', () => { ubicacionAuto = false; });
    }
    inputRadio.addEventListener('input', dibujar);

    btnLimpiar.addEventListener('click', () => {
      pin = null;
      inputLat.value = '';
      inputLon.value = '';
      actualizarEstadoTexto('');
      dibujar();
    });

    async function ejecutarBusqueda() {
      const q = inputBusqueda.value.trim();
      if (q.length < 3) {
        alError('Escribe al menos 3 letras del lugar o dirección que deseas buscar.');
        return;
      }
      btnBuscar.disabled = true;
      listaSugerencias.innerHTML = '<div class="mapa-sugerencia-estado">Buscando lugares…</div>';
      listaSugerencias.classList.remove('oculto');
      try {
        const resultados = await buscarLugar(q);
        if (!resultados.length) {
          listaSugerencias.innerHTML = '<div class="mapa-sugerencia-estado">No encontramos coincidencias. Prueba con ciudad o avenida, o haz clic directo en el mapa.</div>';
          return;
        }
        listaSugerencias.innerHTML = resultados.map((r, i) => `
          <button type="button" class="mapa-sugerencia" data-idx="${i}">
            <strong>${esc(resumenDireccion(r) || r.display_name)}</strong>
            <span>${esc(r.display_name)}</span>
          </button>`).join('');
        listaSugerencias.querySelectorAll('[data-idx]').forEach((b) => {
          b.addEventListener('click', () => {
            const elegido = resultados[Number(b.dataset.idx)];
            const etiqueta = resumenDireccion(elegido) || elegido.display_name;
            fijarPunto(Number(elegido.lat), Number(elegido.lon), etiqueta, true, 16);
            inputBusqueda.value = etiqueta;
            listaSugerencias.classList.add('oculto');
          });
        });
      } catch (e) {
        listaSugerencias.classList.add('oculto');
        alError(e.message || 'No se pudo buscar la ubicación. Puedes hacer clic directamente en el mapa.');
      } finally {
        btnBuscar.disabled = false;
      }
    }

    btnBuscar.addEventListener('click', ejecutarBusqueda);
    inputBusqueda.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        ejecutarBusqueda();
      }
    });

    btnMiUbicacion.addEventListener('click', () => {
      if (!navigator.geolocation) {
        alError('Este navegador no puede leer tu ubicación actual.');
        return;
      }
      btnMiUbicacion.disabled = true;
      navigator.geolocation.getCurrentPosition((pos) => {
        btnMiUbicacion.disabled = false;
        const { latitude, longitude } = pos.coords;
        fijarPunto(latitude, longitude, 'Consultando dirección…', true, 17);
        const id = ++reqInversa;
        direccionInversa(latitude, longitude).then((dir) => {
          if (id !== reqInversa || !pin) return;
          actualizarEstadoTexto(dir);
          if (dir && inputUbicacion && (!inputUbicacion.value.trim() || ubicacionAuto)) {
            inputUbicacion.value = dir;
            ubicacionAuto = true;
          }
        });
      }, () => {
        btnMiUbicacion.disabled = false;
        alError('No se pudo leer tu ubicación. Revisa el permiso del navegador.');
      }, { enableHighAccuracy: true, timeout: 12000 });
    });

    actualizarEstadoTexto(inputUbicacion ? inputUbicacion.value.trim() : '');
    requestAnimationFrame(dibujar);
    const onResize = () => {
      if (!visor.isConnected) {
        window.removeEventListener('resize', onResize);
        return;
      }
      dibujar();
    };
    window.addEventListener('resize', onResize);
  }

  return { montar };
})();
