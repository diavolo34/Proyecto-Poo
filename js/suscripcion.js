const Suscripcion = (() => {
  function formatoUsd(monto) {
    const n = Number(monto || 0);
    return '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
  }

  function chipEstadoSuscripcion(s) {
    if (!s) return chip('Activa', 'verde');
    if (s.esExenta) return chip('★ Exenta · Sin cobro', 'verde');
    if (s.estaVencida) return chip('Vencida', 'rojo');
    switch (s.estado) {
      case 'PENDIENTE_APROBACION':
        return chip('Pendiente de aprobación', 'amarillo');
      case 'PRUEBA_ACTIVA':
        return chip('Mes gratuito activo', 'azul');
      case 'ACTIVA':
        return chip('Plan activo', 'verde');
      case 'SUSPENDIDA':
        return chip('Suspendida', 'rojo');
      default:
        return chip(s.estadoTexto || s.estado, 'gris');
    }
  }

  function barraProgresoCupo(usado, maximo) {
    if (!maximo || maximo <= 0) {
      return `<div class="sub-cupo-linea"><strong>${usado}</strong> personas activas · <span class="chip chip-verde">Cupo ilimitado</span></div>`;
    }
    const pct = Math.min(100, Math.round((usado / maximo) * 100));
    const color = pct >= 100 ? 'var(--rojo)' : (pct >= 80 ? '#D97706' : 'var(--acento)');
    return `
      <div class="sub-cupo-linea">
        <span><strong>${usado}</strong> de <strong>${maximo}</strong> personas activas utilizadas</span>
        <span class="pequeno suave">${pct}%</span>
      </div>
      <div class="sub-progreso-riel" role="progressbar" aria-valuenow="${usado}" aria-valuemin="0" aria-valuemax="${maximo}">
        <div class="sub-progreso-barra" style="width:${pct}%;background:${color}"></div>
      </div>`;
  }

  async function vistaGerente() {
    const zona = contenido();
    const datos = await Api.miSuscripcion();
    if (!zona.isConnected) return;
    const s = datos.suscripcion;
    if (estado.usuario) {
      estado.usuario.suscripcion = s;
    }
    const planesPagos = (datos.planes || []).filter((p) => p.codigo !== 'PRUEBA_GUIADA');
    const canales = datos.canalesPago || [];
    const enIosNativo = typeof esAppIOS === 'function' && esAppIOS();

    const parametrosRuta = typeof ruta === 'function' ? ruta().parametros : new URLSearchParams();
    let planGuardado = '';
    try { planGuardado = sessionStorage.getItem('construtrack-plan-elegido') || ''; } catch (e) { }
    const planPreseleccionado = (parametrosRuta.get('plan') || planGuardado || '').toUpperCase();
    const codigoInicial = planesPagos.some((p) => p.codigo === planPreseleccionado)
      ? planPreseleccionado
      : 'CONSTRUCTORA_PRO';

    const urlReferido = `${location.origin}${location.pathname}#registro?tipo=gerente&ref=${encodeURIComponent(s.codigoReferido || '')}`;

    zona.innerHTML = encabezado('Administración', 'Mi suscripción y referidos',
      datos.esSuperAdmin ? '<a class="btn btn-primario" href="#admin-licencias">👑 Abrir Panel Maestro</a>' : '') + `

      ${s.esExenta ? `
      <div class="mensaje mensaje-exito" role="status" style="margin-bottom:16px">
        <strong>★ Licencia Propia / Administrador Autorizado (Exenta de cobro):</strong>
        La empresa <strong>«${esc(s.empresa)}»</strong> cuenta con acceso corporativo permanente sin costo, sin fecha de vencimiento y sin límite de trabajadores ni proyectos.
      </div>` : ''}

      ${(!s.esExenta && s.estado === 'PENDIENTE_APROBACION') ? `
      <div class="mensaje mensaje-info" role="status" style="margin-bottom:16px">
        <strong>⏳ Solicitud de 1 mes gratuito en revisión por AteStackDev:</strong>
        Tu empresa <strong>«${esc(s.empresa)}»</strong> ya fue creada. Puedes ir preparando tus áreas y puestos; las marcaciones de asistencia y descargas de reportes se habilitarán apenas <strong>AteStackDev</strong> apruebe tus 30 días gratuitos${enIosNativo ? '.' : ', o puedes activar un plan comercial abajo.'}
      </div>` : ''}

      ${(!s.esExenta && (s.estaVencida || s.estado === 'SUSPENDIDA')) ? `
      <div class="mensaje mensaje-error" role="alert" style="margin-bottom:16px">
        <strong>⚠ Suscripción ${s.estaVencida ? 'vencida' : 'suspendida'}:</strong>
        Todos los datos históricos de tu empresa están resguardados.${enIosNativo ? ' Gestiona la renovación desde el portal web de ConstruTrack.' : ' Selecciona y reporta tu plan abajo para reactivar las operaciones de inmediato.'}
      </div>` : ''}

      <div class="sub-rejilla-resumen">
        <section class="tarjeta sub-tarjeta-principal">
          <div class="sub-cabecera-plan">
            <div>
              <span class="pequeno suave">Plan actual de «${esc(s.empresa)}»</span>
              <h2 style="margin:2px 0 4px">${esc(s.planNombre)}</h2>
            </div>
            ${chipEstadoSuscripcion(s)}
          </div>

          <div class="sub-metricas-plan">
            <div class="sub-metrica-item">
              <span class="pequeno suave">Modalidad</span>
              <strong>${esc(s.cicloTexto)}</strong>
            </div>
            <div class="sub-metrica-item">
              <span class="pequeno suave">Vigencia</span>
              <strong>${s.esExenta ? 'Permanente · Sin cobro' : (s.fechaVencimiento ? ('Hasta ' + fecha(s.fechaVencimiento)) : 'Por activar')}</strong>
            </div>
            <div class="sub-metrica-item">
              <span class="pequeno suave">Tiempo restante</span>
              <strong>${s.esExenta ? 'Ilimitado' : (s.diasRestantes >= 0 && s.fechaVencimiento ? (s.diasRestantes + ' días') : 'En espera')}</strong>
            </div>
            <div class="sub-metrica-item">
              <span class="pequeno suave">Proyectos activos</span>
              <strong>${s.proyectosActivos}${s.cupoMaximoProyectos > 0 ? (' / ' + s.cupoMaximoProyectos) : ' (Ilimitados)'}</strong>
            </div>
          </div>

          <div style="margin-top:14px">
            ${barraProgresoCupo(s.personalActivo, s.cupoMaximoPersonal)}
          </div>
        </section>

        <section class="tarjeta sub-tarjeta-referidos">
          <span class="chip chip-azul">Programa de Referidos B2B</span>
          <h2 style="margin:8px 0 4px">Gana 1 mes gratis por empresa referida</h2>
          <p class="suave pequeno">Comparte el código de tu constructora con colegas ingenieros o contratistas. Cuando la empresa invitada active su primer plan pago, recibes automáticamente <strong>+30 días sin costo</strong>.</p>
          <div class="sub-codigo-box">
            <code id="sub-mi-codigo-ref">${esc(s.codigoReferido)}</code>
            <button type="button" class="btn btn-secundario btn-chico" id="btn-copiar-ref">📋 Copiar código</button>
            <button type="button" class="btn btn-contorno btn-chico" id="btn-copiar-enlace-ref">🔗 Copiar enlace</button>
          </div>
          <div class="pequeno suave" style="margin-top:8px">
            Meses de bono acumulados: <strong>${s.mesesBonoReferidos || 0}</strong>
            ${s.referidoPor ? ` · Registrada con referido: <strong>${esc(s.referidoPor)}</strong>` : ''}
          </div>
        </section>
      </div>

      ${(!s.esExenta && !enIosNativo) ? `
      <section class="tarjeta" style="margin-top:18px" aria-labelledby="t-activar-plan">
        <div class="sub-encabezado-pago">
          <div>
            <h2 id="t-activar-plan">Activar o renovar plan comercial</h2>
            <p class="suave pequeno">Elige tu plan en modalidad mensual o anual (con 2 meses gratis) y adjunta el comprobante para activación rápida por AteStackDev.</p>
          </div>
          <div class="sub-toggle-ciclo" role="group" aria-label="Ciclo de pago">
            <button type="button" class="sub-btn-ciclo activo" data-ciclo-sub="MENSUAL">Pago Mensual</button>
            <button type="button" class="sub-btn-ciclo" data-ciclo-sub="ANUAL">Pago Anual <span class="sub-ahorro-pill">Ahorra 2 meses</span></button>
          </div>
        </div>

        <div class="sub-planes-grid" id="sub-tarjetas-planes">
          ${planesPagos.map((p) => {
            const seleccionado = p.codigo === codigoInicial;
            const lineaCupo = p.ilimitado
              ? '✓ <strong>Personal y proyectos 100 % ilimitados</strong>'
              : `✓ Hasta <strong>${p.cupoPersonalBase} personas</strong>${p.porPersonaMensualUsd > 0 ? ` (${formatoUsd(p.porPersonaMensualUsd)}/pers.)` : ''}`;
            const lineaObras = p.ilimitado
              ? '✓ <strong>Multiempresa</strong> y todos los módulos sin límite'
              : (p.proyectosMaximos > 0 ? `✓ Hasta <strong>${p.proyectosMaximos} ${p.proyectosMaximos === 1 ? 'proyecto activo' : 'proyectos activos'}</strong>` : '✓ <strong>Proyectos y áreas ilimitadas</strong>');
            const lineaModulos = p.codigo === 'BASICO'
              ? '🔒 Sin Permisos, Excel (.xlsx), Inventario ni Talento'
              : (p.codigo === 'CUADRILLA'
                ? '✓ Permisos y reposos · 🔒 Sin Excel (.xlsx) ni Inventario'
                : '✓ Excel (.xlsx) con fotos, Inventario y Talento Humano');
            const lineaExtras = p.ilimitado
              ? '✓ Sin recargos por trabajador adicional'
              : (p.permiteCuposExtra ? `✓ Persona adicional: <strong>+${formatoUsd(p.precioPersonaExtraUsd)}/mes</strong>` : '✓ Tope fijo de 5 personas');
            return `
            <label class="sub-plan-opcion${p.destacado ? ' destacado' : ''}" data-card-plan="${esc(p.codigo)}">
              <input type="radio" name="plan_elegido_ui" value="${esc(p.codigo)}" ${seleccionado ? 'checked' : ''}>
              <div class="sub-plan-top">
                <strong>${esc(p.nombre)}</strong>
                ${p.destacado ? '<span class="chip chip-azul">Recomendado</span>' : (p.ilimitado ? '<span class="chip chip-verde">Ilimitado</span>' : '')}
              </div>
              <div class="sub-plan-precio" data-precio-mes="${p.precioMensualUsd}" data-precio-anual="${p.precioAnualUsd}" data-eq-anual="${p.precioMensualEquivAnualUsd}">
                <span class="sub-monto-principal">${formatoUsd(p.precioMensualUsd)}</span>
                <small class="suave">USD / mes</small>
              </div>
              <div class="pequeno suave sub-plan-subprecio">Anual: ${formatoUsd(p.precioAnualUsd)}/año (${formatoUsd(p.precioMensualEquivAnualUsd)}/mes)</div>
              <ul class="sub-plan-lista pequeno">
                <li>${lineaCupo}</li>
                <li>${lineaObras}</li>
                <li>${lineaModulos}</li>
                <li>${lineaExtras}</li>
              </ul>
            </label>
          `;}).join('')}
        </div>

        <form id="form-reportar-pago" class="sub-form-pago" novalidate>
          <div class="fila">
            <div class="campo">
              <label for="pago-cupos-extra">Trabajadores adicionales sobre el cupo base</label>
              <input id="pago-cupos-extra" name="cuposExtra" type="number" min="0" max="500" value="0" inputmode="numeric">
              <span class="ayuda">Déjalo en 0 si el cupo incluido en el plan es suficiente.</span>
            </div>
            <div class="campo">
              <label for="pago-metodo">Canal de pago utilizado *</label>
              <select id="pago-metodo" name="metodoPago" required>
                ${canales.map((c, idx) => `<option value="${esc(c.nombre)}" data-destino="${esc(c.destino)}" data-inst="${esc(c.instruccion)}" ${idx === 0 ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="sub-instruccion-canal" id="pago-instruccion-box"></div>

          <div class="fila">
            <div class="campo">
              <label for="pago-referencia">Número de referencia o confirmación *</label>
              <input id="pago-referencia" name="referencia" required maxlength="120" placeholder="Ej.: 004928174 / Confirmación Zelle">
            </div>
            <div class="campo">
              <label for="pago-codigo-ref">Código de referido (opcional)</label>
              <input id="pago-codigo-ref" name="codigoReferido" maxlength="40" value="${esc(s.referidoPor || '')}" placeholder="Ej.: REF-OBRAS-9K2M">
            </div>
          </div>

          <div class="fila">
            <div class="campo">
              <label for="pago-archivo">Captura o PDF del comprobante (opcional, máx. 5 MB)</label>
              <input id="pago-archivo" type="file" accept="image/jpeg,image/png,image/webp,application/pdf">
            </div>
            <div class="campo">
              <label for="pago-nota">Nota para administración (opcional)</label>
              <input id="pago-nota" name="nota" maxlength="180" placeholder="Ej.: Pago anual Constructora del Este">
            </div>
          </div>

          <div class="sub-total-resumen">
            <div>
              <span class="pequeno suave">Total estimado a reportar:</span>
              <strong class="sub-total-monto" id="pago-total-calculado">$99 USD</strong>
            </div>
            <button type="submit" class="btn btn-primario btn-grande">📤 Enviar comprobante para activación</button>
          </div>
          <div class="mensaje mensaje-error oculto" role="alert" style="margin-top:10px"></div>
        </form>
      </section>` : ''}

      ${(s.pagos && s.pagos.length) ? `
      <section class="tarjeta" style="margin-top:18px" aria-labelledby="t-hist-pagos">
        <h2 id="t-hist-pagos">Historial de comprobantes enviados</h2>
        <div class="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Fecha</th>
                <th>Plan solicitado</th>
                <th>Monto</th>
                <th>Canal y referencia</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${s.pagos.slice().reverse().map((p) => `
                <tr>
                  <td>#${p.id}</td>
                  <td>${fecha(p.fechaSolicitud)}</td>
                  <td><strong>${esc(p.planNombre)}</strong><br><span class="pequeno suave">${esc(p.cicloTexto)}${p.cuposExtra ? ` (+${p.cuposExtra} extra)` : ''}</span></td>
                  <td><strong>${formatoUsd(p.montoUsd)}</strong></td>
                  <td>${esc(p.metodoPago)}<br><code class="pequeno">${esc(p.referencia)}</code></td>
                  <td>
                    ${chip(p.estadoTexto, p.estado === 'APROBADO' ? 'verde' : (p.estado === 'RECHAZADO' ? 'rojo' : 'amarillo'))}
                    ${p.notaRevision ? `<div class="pequeno suave" style="margin-top:3px">${esc(p.notaRevision)}</div>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>` : ''}
    `;

    const btnCopiar = zona.querySelector('#btn-copiar-ref');
    if (btnCopiar) {
      btnCopiar.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(s.codigoReferido);
          aviso('Código de referido copiado: ' + s.codigoReferido);
        } catch (e) {
          aviso('Tu código es: ' + s.codigoReferido);
        }
      });
    }
    const btnCopiarUrl = zona.querySelector('#btn-copiar-enlace-ref');
    if (btnCopiarUrl) {
      btnCopiarUrl.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(urlReferido);
          aviso('Enlace de invitación con tu referido copiado al portapapeles.');
        } catch (e) {
          aviso(urlReferido);
        }
      });
    }

    const formPago = zona.querySelector('#form-reportar-pago');
    if (formPago) {
      let cicloActual = 'MENSUAL';
      const mapaPlanes = Object.fromEntries(planesPagos.map((p) => [p.codigo, p]));
      const inputExtras = zona.querySelector('#pago-cupos-extra');
      const selectMetodo = zona.querySelector('#pago-metodo');
      const boxInstruccion = zona.querySelector('#pago-instruccion-box');
      const lblTotal = zona.querySelector('#pago-total-calculado');

      const actualizarInstruccion = () => {
        const opt = selectMetodo.selectedOptions[0];
        if (!opt || !boxInstruccion) return;
        boxInstruccion.innerHTML = `<strong>Datos para ${esc(opt.value)}:</strong> ${esc(opt.dataset.destino || '')}<br><span class="pequeno suave">${esc(opt.dataset.inst || '')}</span>`;
      };

      const recalcularPrecios = () => {
        zona.querySelectorAll('[data-ciclo-sub]').forEach((b) => b.classList.toggle('activo', b.dataset.cicloSub === cicloActual));
        zona.querySelectorAll('[data-card-plan]').forEach((card) => {
          const cod = card.dataset.cardPlan;
          const p = mapaPlanes[cod];
          const radio = card.querySelector('input[type=radio]');
          card.classList.toggle('seleccionado', Boolean(radio && radio.checked));
          if (p) {
            const montoEl = card.querySelector('.sub-monto-principal');
            const sufijoEl = card.querySelector('.sub-plan-precio small');
            if (cicloActual === 'ANUAL') {
              montoEl.textContent = formatoUsd(p.precioAnualUsd);
              sufijoEl.textContent = 'USD / año';
            } else {
              montoEl.textContent = formatoUsd(p.precioMensualUsd);
              sufijoEl.textContent = 'USD / mes';
            }
          }
        });
        const elegidoRadio = zona.querySelector('input[name="plan_elegido_ui"]:checked');
        const pElegido = elegidoRadio ? mapaPlanes[elegidoRadio.value] : planesPagos[0];
        if (pElegido && !pElegido.permiteCuposExtra) {
          inputExtras.value = '0';
          inputExtras.disabled = true;
        } else {
          inputExtras.disabled = false;
        }
        const extras = (pElegido && pElegido.permiteCuposExtra) ? Math.max(0, parseInt(inputExtras.value, 10) || 0) : 0;
        if (pElegido && lblTotal) {
          const total = cicloActual === 'ANUAL'
            ? (pElegido.precioAnualUsd + extras * pElegido.precioPersonaExtraUsd * 10)
            : (pElegido.precioMensualUsd + extras * pElegido.precioPersonaExtraUsd);
          lblTotal.textContent = `${formatoUsd(total)} USD (${cicloActual === 'ANUAL' ? 'Anual' : 'Mensual'})`;
        }
      };

      zona.querySelectorAll('[data-ciclo-sub]').forEach((b) => b.addEventListener('click', () => {
        cicloActual = b.dataset.cicloSub;
        recalcularPrecios();
      }));
      zona.querySelectorAll('input[name="plan_elegido_ui"]').forEach((r) => r.addEventListener('change', recalcularPrecios));
      inputExtras.addEventListener('input', recalcularPrecios);
      selectMetodo.addEventListener('change', actualizarInstruccion);
      actualizarInstruccion();
      recalcularPrecios();

      formPago.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const errBox = formPago.querySelector('.mensaje-error');
        errBox.classList.add('oculto');
        const radio = zona.querySelector('input[name="plan_elegido_ui"]:checked');
        const referencia = zona.querySelector('#pago-referencia').value.trim();
        if (!referencia) {
          errBox.textContent = 'Escribe el número de referencia o confirmación del pago.';
          errBox.classList.remove('oculto');
          zona.querySelector('#pago-referencia').focus();
          return;
        }
        const btn = formPago.querySelector('button[type=submit]');
        btn.disabled = true;
        btn.textContent = 'Enviando comprobante…';
        try {
          let comprobanteDatos = '';
          let comprobanteNombre = '';
          const archInput = zona.querySelector('#pago-archivo');
          if (archInput && archInput.files && archInput.files[0]) {
            let archivo = archInput.files[0];
            if (archivo.type.startsWith('image/') && typeof Adjuntos !== 'undefined') {
              try { archivo = await Adjuntos.comprimir(archivo); } catch (e) { }
            }
            if (archivo.size > 5 * 1024 * 1024) {
              throw new Error('El comprobante supera los 5 MB. Toma una captura más ligera.');
            }
            comprobanteDatos = await Adjuntos.aBase64(archivo);
            comprobanteNombre = archivo.name || 'comprobante.jpg';
          }
          const resp = await Api.reportarPagoSuscripcion({
            plan: radio ? radio.value : 'CONSTRUCTORA_PRO',
            ciclo: cicloActual,
            cuposExtra: String(Math.max(0, parseInt(inputExtras.value, 10) || 0)),
            metodoPago: selectMetodo.value,
            referencia,
            codigoReferido: zona.querySelector('#pago-codigo-ref').value.trim(),
            nota: zona.querySelector('#pago-nota').value.trim(),
            comprobanteDatos,
            comprobanteNombre,
          });
          aviso(resp.mensaje);
          vistaGerente();
        } catch (e) {
          errBox.textContent = e.message;
          errBox.classList.remove('oculto');
          btn.disabled = false;
          btn.textContent = '📤 Enviar comprobante para activación';
        }
      });
    }
  }

  async function renderizarPanelMaestroEn(contenedor, recargarFn) {
    const datos = await Api.adminLicencias();
    if (!contenedor.isConnected) return;
    const r = datos.resumen || {};
    const empresas = datos.empresas || [];
    const admins = datos.administradores || [];

    contenedor.innerHTML = `
      <div class="sub-admin-banner">
        <div>
          <span class="chip chip-verde">Administradores Exentos de Cobro</span>
          <h2 style="margin:6px 0 3px;color:#F8FAFC">👑 Panel Maestro de Licencias · AteStackDev</h2>
          <p class="pequeno" style="margin:0;color:#CBD5E1">
            Cuentas con control total y empresas exentas ($0): <strong>${admins.map(esc).join(' · ')}</strong>
          </p>
        </div>
      </div>

      <div class="tarjetas-cifras" style="margin-top:14px">
        <div class="cifra"><span class="etiqueta">Empresas registradas</span><strong class="valor">${r.totalEmpresas || 0}</strong></div>
        <div class="cifra"><span class="etiqueta">Pruebas por aprobar</span><strong class="valor" style="color:var(--acento)">${r.pendientesPrueba || 0}</strong></div>
        <div class="cifra"><span class="etiqueta">Pagos por revisar</span><strong class="valor" style="color:var(--azul)">${r.pagosPorRevisar || 0}</strong></div>
        <div class="cifra"><span class="etiqueta">Planes pagos activos</span><strong class="valor" style="color:var(--verde)">${r.planesPagosActivos || 0}</strong></div>
        <div class="cifra"><span class="etiqueta">Propias / Exentas ($0)</span><strong class="valor">${r.exentasPropias || 0}</strong></div>
        <div class="cifra"><span class="etiqueta">Ingreso mensual est.</span><strong class="valor">${formatoUsd(r.mrrEstimadoUsd || 0)}</strong></div>
      </div>

      <section class="tarjeta" style="margin-top:16px">
        <div class="barra-filtros" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <input id="admin-buscar-emp" placeholder="Buscar empresa, gerente o correo…" style="flex:1;min-width:220px">
          <select id="admin-filtro-estado" style="min-width:190px">
            <option value="">Todos los estados (${empresas.length})</option>
            <option value="PENDIENTE_APROBACION">Pendientes de 1 mes gratis</option>
            <option value="CON_PAGOS">Con comprobantes por revisar</option>
            <option value="PRUEBA_ACTIVA">Mes gratuito activo</option>
            <option value="ACTIVA">Plan comercial activo</option>
            <option value="EXENTA">Propias / Exentas de cobro</option>
            <option value="VENCIDA_SUSP">Vencidas o suspendidas</option>
          </select>
        </div>

        <div id="admin-lista-empresas" class="sub-admin-lista"></div>
      </section>
    `;

    const listaEl = contenedor.querySelector('#admin-lista-empresas');
    const inputBuscar = contenedor.querySelector('#admin-buscar-emp');
    const selFiltro = contenedor.querySelector('#admin-filtro-estado');

    const pintarLista = () => {
      const q = (inputBuscar.value || '').trim().toLowerCase();
      const f = selFiltro.value;
      const filtradas = empresas.filter((e) => {
        if (q) {
          const texto = `${e.empresa} ${e.gerenteNombre} ${e.gerenteCorreo} ${e.codigoReferido}`.toLowerCase();
          if (!texto.includes(q)) return false;
        }
        if (f === 'PENDIENTE_APROBACION') return !e.esExenta && e.estado === 'PENDIENTE_APROBACION';
        if (f === 'CON_PAGOS') return (e.pagosPendientes || 0) > 0;
        if (f === 'PRUEBA_ACTIVA') return !e.esExenta && e.estado === 'PRUEBA_ACTIVA' && !e.estaVencida;
        if (f === 'ACTIVA') return !e.esExenta && e.estado === 'ACTIVA' && !e.estaVencida;
        if (f === 'EXENTA') return Boolean(e.esExenta);
        if (f === 'VENCIDA_SUSP') return !e.esExenta && (e.estaVencida || e.estado === 'SUSPENDIDA');
        return true;
      });

      if (!filtradas.length) {
        listaEl.innerHTML = '<p class="vacio">No hay empresas que coincidan con este filtro.</p>';
        return;
      }

      listaEl.innerHTML = filtradas.map((e) => {
        const pagosPend = (e.pagos || []).filter((p) => p.estado === 'PENDIENTE');
        return `
          <article class="sub-admin-card${e.estado === 'PENDIENTE_APROBACION' ? ' pendiente' : ''}${e.esExenta ? ' exenta' : ''}">
            <div class="sub-admin-card-top">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <h3 style="margin:0">${esc(e.empresa)}</h3>
                  ${chipEstadoSuscripcion(e)}
                  <span class="chip chip-gris">${esc(e.planNombre)}</span>
                </div>
                <div class="pequeno suave" style="margin-top:4px">
                  <strong>Gerente:</strong> ${esc(e.gerenteNombre)}
                  ${e.gerenteCorreo ? ` · <a href="mailto:${esc(e.gerenteCorreo)}">${esc(e.gerenteCorreo)}</a>` : ''}
                  ${e.gerenteTelefono ? ` · ${esc(e.gerenteTelefono)}` : ''}
                </div>
                <div class="pequeno suave" style="margin-top:2px">
                  <strong>Personal:</strong> ${e.personalActivo}${e.cupoMaximoPersonal > 0 ? (' / ' + e.cupoMaximoPersonal) : ' (ilimitado)'}
                  · <strong>Proyectos:</strong> ${e.proyectosActivos}${e.cupoMaximoProyectos > 0 ? (' / ' + e.cupoMaximoProyectos) : ' (ilimitados)'}
                  · <strong>Vigencia:</strong> ${e.esExenta ? 'Permanente ($0)' : (e.fechaVencimiento ? `${fecha(e.fechaVencimiento)} (${e.diasRestantes} d)` : 'Sin activar')}
                  · <strong>Código ref.:</strong> <code>${esc(e.codigoReferido)}</code>
                </div>
              </div>

              <div class="sub-admin-acciones">
                ${(!e.esExenta && (e.estado === 'PENDIENTE_APROBACION' || !e.pruebaGratisUsada)) ? `
                  <button type="button" class="btn btn-primario btn-chico" data-aprobar-prueba="${esc(e.empresa)}">
                    ✓ Aprobar 1 mes gratis
                  </button>` : ''}
                <button type="button" class="btn btn-secundario btn-chico" data-cambiar-plan="${esc(e.empresa)}">
                  ⚙ Plan / Exonerar
                </button>
                ${(!e.esExenta && e.estado !== 'SUSPENDIDA') ? `
                  <button type="button" class="btn btn-contorno btn-chico" data-suspender-emp="${esc(e.empresa)}">
                    ⏸ Suspender
                  </button>` : ''}
              </div>
            </div>

            ${pagosPend.length ? `
              <div class="sub-admin-pagos-pendientes">
                ${pagosPend.map((p) => `
                  <div class="sub-admin-pago-fila">
                    <div>
                      <strong>💳 Comprobante #${p.id} por revisar:</strong>
                      ${esc(p.planNombre)} (${esc(p.cicloTexto)}${p.cuposExtra ? ` +${p.cuposExtra} extra` : ''}) ·
                      <strong>${formatoUsd(p.montoUsd)} USD</strong> vía ${esc(p.metodoPago)} · Ref.: <code>${esc(p.referencia)}</code>
                      ${p.codigoReferidoUsado ? ` · Referido: <code>${esc(p.codigoReferidoUsado)}</code>` : ''}
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      ${p.archivo ? `<button type="button" class="btn btn-contorno btn-chico" data-ver-comprobante="${esc(p.archivo)}" data-emp-comprobante="${esc(e.empresa)}">👁 Ver comprobante</button>` : ''}
                      <button type="button" class="btn btn-primario btn-chico" data-aprobar-pago="${p.id}" data-emp-pago="${esc(e.empresa)}">✓ Aprobar y activar</button>
                      <button type="button" class="btn btn-peligro btn-chico" data-rechazar-pago="${p.id}" data-emp-pago="${esc(e.empresa)}">✕ Rechazar</button>
                    </div>
                  </div>
                `).join('')}
              </div>` : ''}
          </article>
        `;
      }).join('');

      listaEl.querySelectorAll('[data-aprobar-prueba]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const emp = btn.dataset.aprobarPrueba;
          btn.disabled = true;
          try {
            const resp = await Api.adminAprobarPrueba({ empresa: emp, dias: '30', nota: 'Mes gratuito aprobado por administración' });
            aviso(resp.mensaje);
            recargarFn();
          } catch (err) {
            btn.disabled = false;
            aviso(err.message, 'error');
          }
        });
      });

      listaEl.querySelectorAll('[data-suspender-emp]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const emp = btn.dataset.suspenderEmp;
          if (!(await confirmar('Suspender licencia', `¿Pausar temporalmente el acceso operativo de <strong>${esc(emp)}</strong>? Sus datos se conservarán intactos.`, 'Suspender', true))) {
            return;
          }
          try {
            const resp = await Api.adminSuspenderEmpresa({ empresa: emp, nota: 'Suspendida desde el Panel Maestro' });
            aviso(resp.mensaje);
            recargarFn();
          } catch (err) {
            aviso(err.message, 'error');
          }
        });
      });

      listaEl.querySelectorAll('[data-cambiar-plan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const infoEmp = empresas.find((x) => x.empresa === btn.dataset.cambiarPlan);
          if (infoEmp) abrirModalCambiarPlanAdmin(infoEmp, recargarFn);
        });
      });

      listaEl.querySelectorAll('[data-ver-comprobante]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const arch = await Api.adminComprobante(btn.dataset.empComprobante, btn.dataset.verComprobante);
            const url = URL.createObjectURL(arch.datos);
            if (arch.tipo.startsWith('image/')) {
              Modal.abrir('Comprobante · ' + btn.dataset.empComprobante, `
                <div class="vista-documento"><img src="${url}" alt="Comprobante de pago"></div>
                <div class="acciones"><button type="button" class="btn btn-primario" data-cerrar>Cerrar</button></div>
              `, () => URL.revokeObjectURL(url));
            } else {
              await Adjuntos.descargarBlob(arch.datos, arch.nombre, arch.tipo);
              URL.revokeObjectURL(url);
            }
          } catch (err) {
            aviso(err.message, 'error');
          }
        });
      });

      listaEl.querySelectorAll('[data-aprobar-pago]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            const resp = await Api.adminRevisarPago({
              empresa: btn.dataset.empPago,
              pagoId: btn.dataset.aprobarPago,
              accion: 'APROBAR',
              nota: 'Pago verificado y plan activado por AteStackDev',
            });
            aviso(resp.mensaje);
            recargarFn();
          } catch (err) {
            btn.disabled = false;
            aviso(err.message, 'error');
          }
        });
      });

      listaEl.querySelectorAll('[data-rechazar-pago]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmar('Rechazar comprobante', '¿Marcar este comprobante como rechazado?', 'Rechazar comprobante', true))) {
            return;
          }
          try {
            const resp = await Api.adminRevisarPago({
              empresa: btn.dataset.empPago,
              pagoId: btn.dataset.rechazarPago,
              accion: 'RECHAZAR',
              nota: 'No fue posible confirmar la referencia bancaria enviada.',
            });
            aviso(resp.mensaje);
            recargarFn();
          } catch (err) {
            aviso(err.message, 'error');
          }
        });
      });
    };

    inputBuscar.addEventListener('input', pintarLista);
    selFiltro.addEventListener('change', pintarLista);
    pintarLista();
  }

  function abrirModalCambiarPlanAdmin(emp, alGuardar) {
    const modal = Modal.abrir('Gestionar licencia · ' + emp.empresa, `
      <form id="form-admin-plan" novalidate>
        <p class="suave pequeno">Asigna un plan comercial, amplía el cupo de trabajadores o exonera de cobro a <strong>${esc(emp.empresa)}</strong>.</p>
        <div class="campo">
          <label for="adm-plan">Plan a asignar *</label>
          <select id="adm-plan" name="plan">
            <option value="BASICO" ${emp.plan === 'BASICO' ? 'selected' : ''}>1. Plan Básico ($4,99/mes · hasta 5 pers. · 1 obra)</option>
            <option value="CUADRILLA" ${emp.plan === 'CUADRILLA' ? 'selected' : ''}>2. Plan Cuadrilla ($14,99/mes · hasta 15 pers. · 3 obras)</option>
            <option value="CONSTRUCTORA_PRO" ${emp.plan === 'CONSTRUCTORA_PRO' ? 'selected' : ''}>3. Constructora Pro ($24,99/mes · hasta 45 pers. · 12 obras)</option>
            <option value="CORPORATIVO" ${emp.plan === 'CORPORATIVO' ? 'selected' : ''}>4. Plan Corporativo ($39,99/mes · Todo 100 % ilimitado)</option>
            <option value="PRUEBA_GUIADA" ${emp.plan === 'PRUEBA_GUIADA' ? 'selected' : ''}>0. Prueba Guiada (1 mes gratis · hasta 15 pers.)</option>
            <option value="EXENTO_ADMIN" ${emp.esExenta ? 'selected' : ''}>★ Exenta de cobro · Empresa propia ($0 ilimitada)</option>
          </select>
        </div>
        <div class="fila">
          <div class="campo">
            <label for="adm-ciclo">Modalidad / Ciclo</label>
            <select id="adm-ciclo" name="ciclo">
              <option value="MENSUAL" ${emp.ciclo === 'MENSUAL' ? 'selected' : ''}>Mensual (30 días)</option>
              <option value="ANUAL" ${emp.ciclo === 'ANUAL' ? 'selected' : ''}>Anual (365 días)</option>
              <option value="PERMANENTE" ${emp.esExenta ? 'selected' : ''}>Permanente (Sin cobro)</option>
            </select>
          </div>
          <div class="campo">
            <label for="adm-extras">Cupos extra de personal</label>
            <input id="adm-extras" name="cuposExtra" type="number" min="0" max="1000" value="${emp.cuposExtra || 0}">
          </div>
        </div>
        <div class="campo">
          <label for="adm-nota">Nota administrativa (opcional)</label>
          <input id="adm-nota" name="nota" value="${esc(emp.notaAdmin || '')}" placeholder="Ej.: Licencia anual aprobada / Empresa exenta">
        </div>
        <div class="mensaje mensaje-error oculto" role="alert"></div>
        <div class="acciones">
          <button type="button" class="btn btn-contorno" data-cerrar>Cancelar</button>
          <button type="submit" class="btn btn-primario">Guardar licencia</button>
        </div>
      </form>
    `);
    const form = modal.querySelector('#form-admin-plan');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const resp = await Api.adminCambiarPlan({
          empresa: emp.empresa,
          plan: modal.querySelector('#adm-plan').value,
          ciclo: modal.querySelector('#adm-ciclo').value,
          cuposExtra: modal.querySelector('#adm-extras').value || '0',
          nota: modal.querySelector('#adm-nota').value.trim(),
        });
        Modal.cerrar();
        aviso(resp.mensaje);
        if (estado.usuario && estado.usuario.empresa === emp.empresa) {
          estado.usuario.suscripcion = resp.empresa;
        }
        if (alGuardar) alGuardar();
      } catch (err) {
        const errEl = form.querySelector('.mensaje-error');
        errEl.textContent = err.message;
        errEl.classList.remove('oculto');
        btn.disabled = false;
      }
    });
  }

  async function vistaPanelMaestro() {
    const zona = contenido();
    zona.innerHTML = encabezado('Administración Global', 'Panel Maestro de Licencias') + '<div id="zona-panel-maestro"><p class="vacio"><span class="girando"></span> Cargando empresas…</p></div>';
    const subZona = zona.querySelector('#zona-panel-maestro');
    await renderizarPanelMaestroEn(subZona, () => vistaPanelMaestro());
  }

  async function abrirModalPanelMaestro() {
    const modal = Modal.abrir('👑 Panel Maestro de Licencias · AteStackDev', '<div id="modal-panel-maestro" style="min-height:240px"><p class="vacio"><span class="girando"></span> Cargando…</p></div>');
    const caja = modal.querySelector('.modal-caja');
    if (caja) caja.style.maxWidth = '920px';
    const cont = modal.querySelector('#modal-panel-maestro');
    const recargar = () => renderizarPanelMaestroEn(cont, recargar);
    try {
      await recargar();
    } catch (e) {
      cont.innerHTML = `<div class="mensaje mensaje-error">${esc(e.message)}</div>`;
    }
  }

  function bannerEstadoEnApp(u) {
    if (!u || !u.suscripcion || Api.esDemo()) return '';
    const s = u.suscripcion;
    if (s.esExenta || s.permiteOperar) return '';
    const esGer = u.rol === 'Gerente';
    const motivo = s.estado === 'PENDIENTE_APROBACION'
      ? 'Tu empresa tiene una solicitud de 1 mes gratuito pendiente de aprobación por AteStackDev. Las marcaciones de asistencia se activarán al aprobarse.'
      : (s.estaVencida
        ? 'La suscripción de esta empresa ha vencido. Renueva el plan para reactivar las marcaciones y reportes.'
        : 'La suscripción de esta empresa está pausada temporalmente.');
    return `<div class="sub-aviso-global" role="status">
      <span>⏳ <strong>${esc(s.estadoTexto)}:</strong> ${esc(motivo)}</span>
      ${esGer ? '<a class="btn btn-primario btn-chico" href="#mi-suscripcion">Gestionar suscripción</a>' : ''}
    </div>`;
  }

  function moduloPermitido(u, vistaId) {
    if (!u || !u.suscripcion || Api.esDemo() || u.suscripcion.esExenta) return true;
    const s = u.suscripcion;
    if (vistaId === 'permisos' || vistaId === 'reportes-proyecto') return s.permiteNovedades !== false;
    if (vistaId === 'inventario') return s.permiteInventario !== false;
    if (vistaId === 'talento') return s.permiteTalento !== false;
    return true;
  }

  function vistaBloqueadaPorPlan(tituloVista, descripcion, planRequeridoCodigo, planRequeridoTexto) {
    const esGer = estado.usuario && estado.usuario.rol === 'Gerente';
    const enIosNativo = typeof esAppIOS === 'function' && esAppIOS();
    const planActual = (estado.usuario && estado.usuario.suscripcion && estado.usuario.suscripcion.planNombre) || 'Plan Básico';
    return encabezado('', tituloVista) + `
      <section class="tarjeta sub-tarjeta-bloqueo" aria-labelledby="t-mod-bloqueado">
        <div class="sub-bloqueo-icono" aria-hidden="true">🔒</div>
        <span class="chip chip-amarillo">Función no incluida en ${esc(planActual)}</span>
        <h2 id="t-mod-bloqueado" style="margin:10px 0 6px">Desbloquea «${esc(tituloVista)}» mejorando tu plan</h2>
        <p class="suave" style="max-width:540px;margin:0 auto 16px">${esc(descripcion)}</p>
        <div class="sub-bloqueo-caja-plan">
          Disponible a partir de <strong>${esc(planRequeridoTexto)}</strong>
        </div>
        <div class="acciones" style="justify-content:center;margin-top:16px">
          ${esGer
            ? (enIosNativo
              ? '<a class="btn btn-primario" href="#mi-suscripcion">Ver estado de mi suscripción</a>'
              : `<a class="btn btn-primario btn-grande" href="#mi-suscripcion?plan=${encodeURIComponent(planRequeridoCodigo)}">🚀 Mejorar a ${esc(planRequeridoTexto)}</a>`)
            : '<span class="pequeno suave">Solicita al Gerente de tu empresa actualizar la suscripción en «Mi suscripción».</span>'}
          <a class="btn btn-contorno" href="#asistencia">Volver a Asistencia</a>
        </div>
      </section>`;
  }

  return {
    vistaGerente,
    vistaPanelMaestro,
    abrirModalPanelMaestro,
    bannerEstadoEnApp,
    chipEstadoSuscripcion,
    moduloPermitido,
    vistaBloqueadaPorPlan,
  };
})();
