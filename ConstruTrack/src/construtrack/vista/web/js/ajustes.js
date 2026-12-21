const Ajustes = (() => {
  const ACENTOS = {
    naranja: { id: 'naranja', nombre: { es: 'Naranja ConstruTrack', en: 'ConstruTrack Orange', pt: 'Laranja ConstruTrack' }, hex: '#E07A1F', oscuro: '#C56713', suave: '#FDF1E6', suaveOscuro: 'rgba(224, 122, 31, .20)' },
    azul: { id: 'azul', nombre: { es: 'Azul Corporativo', en: 'Corporate Blue', pt: 'Azul Corporativo' }, hex: '#2563EB', oscuro: '#1D4ED8', suave: '#EFF6FF', suaveOscuro: 'rgba(37, 99, 235, .22)' },
    esmeralda: { id: 'esmeralda', nombre: { es: 'Esmeralda Obra', en: 'Site Emerald', pt: 'Esmeralda Obra' }, hex: '#10B981', oscuro: '#059669', suave: '#ECFDF5', suaveOscuro: 'rgba(16, 185, 129, .20)' },
    violeta: { id: 'violeta', nombre: { es: 'Violeta Ejecutivo', en: 'Executive Violet', pt: 'Violeta Executivo' }, hex: '#7C5CFF', oscuro: '#6344E6', suave: '#F3F0FF', suaveOscuro: 'rgba(124, 92, 255, .22)' },
    rosa: { id: 'rosa', nombre: { es: 'Rosa Intenso', en: 'Vibrant Rose', pt: 'Rosa Intenso' }, hex: '#FF4D8D', oscuro: '#E03573', suave: '#FFF0F6', suaveOscuro: 'rgba(255, 77, 141, .20)' },
  };

  const ESCALAS = {
    compacto: { id: 'compacto', px: 14, etiqueta: { es: 'Compacto', en: 'Compact', pt: 'Compacto' } },
    normal: { id: 'normal', px: 15, etiqueta: { es: 'Normal', en: 'Default', pt: 'Padrão' } },
    grande: { id: 'grande', px: 16.2, etiqueta: { es: 'Grande', en: 'Large', pt: 'Grande' } },
    'muy-grande': { id: 'muy-grande', px: 17.25, etiqueta: { es: 'Muy grande', en: 'X-Large', pt: 'Muito grande' } },
  };

  const BORDES = {
    redondo: { id: 'redondo', radio: '18px', etiqueta: { es: 'Redondeado', en: 'Rounded', pt: 'Arredondado' } },
    suave: { id: 'suave', radio: '10px', etiqueta: { es: 'Suave', en: 'Soft', pt: 'Suave' } },
    nitido: { id: 'nitido', radio: '4px', etiqueta: { es: 'Nítido', en: 'Crisp', pt: 'Nítido' } },
  };

  const IDIOMAS = [
    { id: 'es', codigo: 'ES', nativo: 'Español', subtitulo: 'Español · Predeterminado' },
    { id: 'en', codigo: 'EN', nativo: 'English', subtitulo: 'English · International' },
    { id: 'pt', codigo: 'PT', nativo: 'Português', subtitulo: 'Português · Brasil / Portugal' },
  ];

  const I18N_MENU = {
    es: {},
    en: {
      asistencia: 'Attendance',
      permisos: 'Leave & medical',
      'reportes-proyecto': 'Project reports',
      panel: 'Dashboard',
      supervision: 'Supervision',
      proyectos: 'Projects',
      personal: 'Staff',
      areas: 'Areas',
      talento: 'Human talent',
      inventario: 'Inventory',
      catalogo: 'Positions',
      'registro-personal': 'Staff onboarding',
      seguridad: 'Security',
      'mi-perfil': 'My profile & settings',
      _salir: 'Sign out',
      '_Personal y proyectos': 'Staff & projects',
      _Administración: 'Administration',
    },
    pt: {
      asistencia: 'Presença',
      permisos: 'Licenças e atestados',
      'reportes-proyecto': 'Relatórios de obra',
      panel: 'Painel de controle',
      supervision: 'Supervisão',
      proyectos: 'Projetos',
      personal: 'Equipe',
      areas: 'Áreas',
      talento: 'Talento humano',
      inventario: 'Inventário',
      catalogo: 'Cargos',
      'registro-personal': 'Cadastro de equipe',
      seguridad: 'Segurança',
      'mi-perfil': 'Meu perfil e ajustes',
      _salir: 'Sair',
      '_Personal y proyectos': 'Equipe e projetos',
      _Administración: 'Administração',
    },
  };

  const TEXTOS = {
    es: {
      titulo: 'Mi perfil y ajustes',
      subtitulo: 'Personaliza tu experiencia dentro de esta empresa.',
      modoOscuro: 'Modo oscuro',
      modoOscuroSub: 'Toca para cambiar el ambiente con transición circular',
      claro: 'Claro',
      oscuro: 'Oscuro',
      personalizacion: 'Personalización',
      apariencia: 'Apariencia',
      vistaPreviaTitulo: 'Resumen de tu jornada',
      vistaPreviaSub: 'Así se ven tus tarjetas, botones y tipografía en tiempo real.',
      vistaPreviaBtn: 'Ver panel',
      colorTema: 'Color del tema',
      tamanoTexto: 'Tamaño de texto',
      estiloUi: 'Estilo de bordes',
      idioma: 'Idioma de navegación',
      alertas: 'Alertas y dispositivo',
      notifPush: 'Notificaciones en este dispositivo',
      notifPushSub: 'Avisos del navegador cuando estás trabajando',
      notifOp: 'Avisos operativos',
      notifOpSub: 'Permisos, retrasos y marcas por confirmar',
      notifRec: 'Recordatorios de jornada',
      notifRecSub: 'Avisos al iniciar y cerrar tu horario',
      sonido: 'Sonido suave',
      sonidoSub: 'Tono breve al guardar o confirmar acciones',
      vibracion: 'Vibración háptica',
      vibracionSub: 'Respuesta táctil suave en teléfonos compatibles',
      privacidadSeg: 'Privacidad y seguridad en la empresa',
      privacidad: 'Visibilidad de mis datos de contacto',
      privEquipo: 'Visible para compañeros de mi empresa',
      privSup: 'Solo supervisores y gerencia',
      seguridad2fa: 'Verificación en dos pasos y seguridad',
      irSeguridad: 'Configurar seguridad →',
      cambiosPendientes: (n) => `${n} ${n === 1 ? 'cambio sin guardar' : 'cambios sin guardar'}`,
      descartar: 'Descartar',
      revisar: 'Revisar',
      revisarTitulo: 'Revisar cambios',
      revisarSub: (n) => `${n} ${n === 1 ? 'cambio listo para aplicar' : 'cambios listos para aplicar'}`,
      guardarCambios: 'Guardar cambios',
      guardado: 'Preferencias guardadas en tu perfil.',
      descartado: 'Se restauraron tus preferencias anteriores.',
      activado: 'Activado',
      desactivado: 'Desactivado',
    },
    en: {
      titulo: 'My profile & settings',
      subtitulo: 'Make ConstruTrack feel like yours in this company.',
      modoOscuro: 'Dark mode',
      modoOscuroSub: 'Tap to switch the mood with circular reveal',
      claro: 'Light',
      oscuro: 'Dark',
      personalizacion: 'Personalization',
      apariencia: 'Appearance',
      vistaPreviaTitulo: 'Weekly shift summary',
      vistaPreviaSub: 'Live preview of your cards, buttons and typography.',
      vistaPreviaBtn: 'Open',
      colorTema: 'Theme color',
      tamanoTexto: 'Text size',
      estiloUi: 'UI corner style',
      idioma: 'Navigation language',
      alertas: 'Alerts & device',
      notifPush: 'Push notifications',
      notifPushSub: 'Browser alerts on this device',
      notifOp: 'Operational alerts',
      notifOpSub: 'Leaves, delays and attendance reviews',
      notifRec: 'Shift reminders',
      notifRecSub: 'Reminders at shift start and end',
      sonido: 'Soft sound',
      sonidoSub: 'Gentle tone on confirmations',
      vibracion: 'Haptic vibration',
      vibracionSub: 'Subtle vibration on supported phones',
      privacidadSeg: 'Company privacy & security',
      privacidad: 'Contact info visibility',
      privEquipo: 'Visible to teammates',
      privSup: 'Supervisors & management only',
      seguridad2fa: 'Two-factor authentication & security',
      irSeguridad: 'Open security →',
      cambiosPendientes: (n) => `${n} ${n === 1 ? 'unsaved change' : 'unsaved changes'}`,
      descartar: 'Discard',
      revisar: 'Review',
      revisarTitulo: 'Review changes',
      revisarSub: (n) => `${n} ${n === 1 ? 'change ready to apply' : 'changes ready to apply'}`,
      guardarCambios: 'Save changes',
      guardado: 'Preferences saved to your profile.',
      descartado: 'Reverted to your saved preferences.',
      activado: 'Enabled',
      desactivado: 'Disabled',
    },
    pt: {
      titulo: 'Meu perfil e ajustes',
      subtitulo: 'Personalize sua experiência nesta empresa.',
      modoOscuro: 'Modo escuro',
      modoOscuroSub: 'Toque para mudar o ambiente com revelação circular',
      claro: 'Claro',
      oscuro: 'Escuro',
      personalizacion: 'Personalização',
      apariencia: 'Aparência',
      vistaPreviaTitulo: 'Resumo da sua jornada',
      vistaPreviaSub: 'Prévia ao vivo dos seus cartões, botões e texto.',
      vistaPreviaBtn: 'Abrir',
      colorTema: 'Cor do tema',
      tamanoTexto: 'Tamanho do texto',
      estiloUi: 'Estilo de bordas',
      idioma: 'Idioma de navegação',
      alertas: 'Alertas e dispositivo',
      notifPush: 'Notificações neste dispositivo',
      notifPushSub: 'Alertas do navegador durante o expediente',
      notifOp: 'Avisos operacionais',
      notifOpSub: 'Licenças, atrasos e marcações pendentes',
      notifRec: 'Lembretes de turno',
      notifRecSub: 'Avisos de entrada e saída',
      sonido: 'Som suave',
      sonidoSub: 'Toque leve ao confirmar ações',
      vibracion: 'Vibração tátil',
      vibracionSub: 'Resposta suave em celulares compatíveis',
      privacidadSeg: 'Privacidade e segurança na empresa',
      privacidad: 'Visibilidade dos meus contatos',
      privEquipo: 'Visível para colegas da empresa',
      privSup: 'Apenas supervisores e gerência',
      seguridad2fa: 'Verificação em duas etapas e segurança',
      irSeguridad: 'Abrir segurança →',
      cambiosPendientes: (n) => `${n} ${n === 1 ? 'alteração pendente' : 'alterações pendentes'}`,
      descartar: 'Descartar',
      revisar: 'Revisar',
      revisarTitulo: 'Revisar alterações',
      revisarSub: (n) => `${n} ${n === 1 ? 'alteração pronta para aplicar' : 'alterações prontas para aplicar'}`,
      guardarCambios: 'Salvar alterações',
      guardado: 'Preferências salvas no seu perfil.',
      descartado: 'Preferências anteriores restauradas.',
      activado: 'Ativado',
      desactivado: 'Desativado',
    },
  };

  const POR_DEFECTO = {
    oscuro: false,
    acento: 'naranja',
    escalaTexto: 'normal',
    estiloBordes: 'suave',
    idioma: 'es',
    notifPush: false,
    notifOperativas: true,
    notifRecordatorios: true,
    sonido: true,
    vibracion: true,
    privacidad: 'empresa',
  };

  let claveActual = null;
  let guardados = { ...POR_DEFECTO };
  let borrador = { ...POR_DEFECTO };
  let enRevelacionCircular = false;

  function claveStorage(u) {
    if (!u) return 'construtrack-ajustes:anonimo';
    return `construtrack-ajustes:${u.correo || u.cedula || 'usuario'}:${u.empresa || 'global'}`;
  }

  function cargarParaUsuario(u) {
    const nuevaClave = claveStorage(u);
    if (nuevaClave === claveActual) {
      aplicarAlDom(borrador);
      return;
    }
    claveActual = nuevaClave;
    let leido = {};
    try {
      const crudo = localStorage.getItem(claveActual);
      if (crudo) leido = JSON.parse(crudo) || {};
    } catch (e) { }
    guardados = { ...POR_DEFECTO, ...leido };
    if (!ACENTOS[guardados.acento]) guardados.acento = 'naranja';
    if (!ESCALAS[guardados.escalaTexto]) guardados.escalaTexto = 'normal';
    if (!BORDES[guardados.estiloBordes]) guardados.estiloBordes = 'suave';
    if (!TEXTOS[guardados.idioma]) guardados.idioma = 'es';
    borrador = { ...guardados };
    aplicarAlDom(borrador);
  }

  function aplicarAlDom(prefs) {
    const root = document.documentElement;
    const acento = ACENTOS[prefs.acento] || ACENTOS.naranja;
    const escala = ESCALAS[prefs.escalaTexto] || ESCALAS.normal;
    const borde = BORDES[prefs.estiloBordes] || BORDES.suave;

    root.classList.toggle('tema-oscuro', Boolean(prefs.oscuro));
    root.style.setProperty('--acento', acento.hex);
    root.style.setProperty('--naranja', acento.hex);
    root.style.setProperty('--acento-oscuro', acento.oscuro);
    root.style.setProperty('--acento-suave', prefs.oscuro ? acento.suaveOscuro : acento.suave);
    root.style.setProperty('--radio', borde.radio);
    if (document.body && !document.body.classList.contains('lp')) {
      document.body.style.fontSize = `${escala.px}px`;
    }
    aplicarIdiomaMenu(prefs.idioma);
  }

  function aplicarIdiomaMenu(idioma) {
    const mapa = I18N_MENU[idioma] || {};
    document.querySelectorAll('.lateral a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      if (!a.dataset.textoOriginal) {
        const iconoEl = a.querySelector('span[aria-hidden="true"]');
        a.dataset.iconoOriginal = iconoEl ? iconoEl.outerHTML : '';
        a.dataset.textoOriginal = a.textContent.replace(iconoEl ? iconoEl.textContent : '', '').trim();
      }
      const traducido = mapa[id] || a.dataset.textoOriginal;
      a.innerHTML = `${a.dataset.iconoOriginal}<span class="lateral-texto">${esc(traducido)}</span>`;
    });
    document.querySelectorAll('.lateral .titulo-lateral').forEach((el) => {
      if (!el.dataset.textoOriginal) el.dataset.textoOriginal = el.textContent.trim();
      el.textContent = mapa['_' + el.dataset.textoOriginal] || el.dataset.textoOriginal;
    });
    const btnSalir = document.getElementById('cerrar-sesion');
    if (btnSalir) {
      if (!btnSalir.dataset.textoOriginal) btnSalir.dataset.textoOriginal = btnSalir.textContent.trim();
      btnSalir.textContent = mapa._salir || btnSalir.dataset.textoOriginal;
    }
  }

  function feedbackTactilYSonoro(confirmacion = false) {
    if (borrador.vibracion && navigator.vibrate) {
      try { navigator.vibrate(confirmacion ? [15, 30, 20] : 12); } catch (e) { }
    }
    if (confirmacion && borrador.sonido && (window.AudioContext || window.webkitAudioContext)) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.09);
        gain.gain.setValueAtTime(0.045, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
        setTimeout(() => ctx.close().catch(() => {}), 220);
      } catch (e) { }
    }
  }

  function alternarOscuroConCirculo(nuevoValor, eventoOrigen, alTerminar) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce || !eventoOrigen) {
      borrador.oscuro = nuevoValor;
      aplicarAlDom(borrador);
      feedbackTactilYSonoro(false);
      if (alTerminar) alTerminar();
      return;
    }
    const rect = eventoOrigen.currentTarget
      ? eventoOrigen.currentTarget.getBoundingClientRect()
      : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const x = typeof eventoOrigen.clientX === 'number' && eventoOrigen.clientX > 0
      ? eventoOrigen.clientX
      : rect.left + rect.width / 2;
    const y = typeof eventoOrigen.clientY === 'number' && eventoOrigen.clientY > 0
      ? eventoOrigen.clientY
      : rect.top + rect.height / 2;
    const radioMax = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    enRevelacionCircular = true;
    document.documentElement.classList.add('vt-circulo');
    const vt = document.startViewTransition(() => {
      borrador.oscuro = nuevoValor;
      aplicarAlDom(borrador);
      if (alTerminar) alTerminar();
    });
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radioMax}px at ${x}px ${y}px)`] },
        { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
    vt.finished.finally(() => {
      enRevelacionCircular = false;
      document.documentElement.classList.remove('vt-circulo');
      feedbackTactilYSonoro(false);
    });
  }

  function calcularDiferencias() {
    const t = TEXTOS[borrador.idioma] || TEXTOS.es;
    const diffs = [];
    const etiquetaBool = (v) => (v ? t.activado : t.desactivado);
    if (borrador.oscuro !== guardados.oscuro) {
      diffs.push({ campo: t.modoOscuro, antes: guardados.oscuro ? t.oscuro : t.claro, despues: borrador.oscuro ? t.oscuro : t.claro });
    }
    if (borrador.acento !== guardados.acento) {
      diffs.push({
        campo: t.colorTema,
        antes: ACENTOS[guardados.acento].nombre[borrador.idioma] || ACENTOS[guardados.acento].nombre.es,
        despues: ACENTOS[borrador.acento].nombre[borrador.idioma] || ACENTOS[borrador.acento].nombre.es,
      });
    }
    if (borrador.escalaTexto !== guardados.escalaTexto) {
      diffs.push({
        campo: t.tamanoTexto,
        antes: ESCALAS[guardados.escalaTexto].etiqueta[borrador.idioma],
        despues: ESCALAS[borrador.escalaTexto].etiqueta[borrador.idioma],
      });
    }
    if (borrador.estiloBordes !== guardados.estiloBordes) {
      diffs.push({
        campo: t.estiloUi,
        antes: BORDES[guardados.estiloBordes].etiqueta[borrador.idioma],
        despues: BORDES[borrador.estiloBordes].etiqueta[borrador.idioma],
      });
    }
    if (borrador.idioma !== guardados.idioma) {
      const ant = IDIOMAS.find((i) => i.id === guardados.idioma);
      const nue = IDIOMAS.find((i) => i.id === borrador.idioma);
      diffs.push({ campo: t.idioma, antes: ant ? ant.nativo : guardados.idioma, despues: nue ? nue.nativo : borrador.idioma });
    }
    if (borrador.notifPush !== guardados.notifPush) {
      diffs.push({ campo: t.notifPush, antes: etiquetaBool(guardados.notifPush), despues: etiquetaBool(borrador.notifPush) });
    }
    if (borrador.notifOperativas !== guardados.notifOperativas) {
      diffs.push({ campo: t.notifOp, antes: etiquetaBool(guardados.notifOperativas), despues: etiquetaBool(borrador.notifOperativas) });
    }
    if (borrador.notifRecordatorios !== guardados.notifRecordatorios) {
      diffs.push({ campo: t.notifRec, antes: etiquetaBool(guardados.notifRecordatorios), despues: etiquetaBool(borrador.notifRecordatorios) });
    }
    if (borrador.sonido !== guardados.sonido) {
      diffs.push({ campo: t.sonido, antes: etiquetaBool(guardados.sonido), despues: etiquetaBool(borrador.sonido) });
    }
    if (borrador.vibracion !== guardados.vibracion) {
      diffs.push({ campo: t.vibracion, antes: etiquetaBool(guardados.vibracion), despues: etiquetaBool(borrador.vibracion) });
    }
    if (borrador.privacidad !== guardados.privacidad) {
      const etPriv = (v) => (v === 'empresa' ? t.privEquipo : t.privSup);
      diffs.push({ campo: t.privacidad, antes: etPriv(guardados.privacidad), despues: etPriv(borrador.privacidad) });
    }
    return diffs;
  }

  function guardarBorrador() {
    guardados = { ...borrador };
    try {
      if (claveActual) localStorage.setItem(claveActual, JSON.stringify(guardados));
    } catch (e) { }
    feedbackTactilYSonoro(true);
  }

  function descartarBorrador() {
    borrador = { ...guardados };
    aplicarAlDom(borrador);
    feedbackTactilYSonoro(false);
  }

  function abrirHojaRevision(alGuardar) {
    const t = TEXTOS[borrador.idioma] || TEXTOS.es;
    const diffs = calcularDiferencias();
    if (!diffs.length) return;
    const modal = Modal.abrir(t.revisarTitulo, `
      <p class="suave" style="margin-top:-6px">${esc(t.revisarSub(diffs.length))}</p>
      <div class="ajustes-diff-lista">
        ${diffs.map((d) => `
          <div class="ajustes-diff-fila">
            <span class="ajustes-diff-campo">${esc(d.campo)}</span>
            <span class="ajustes-diff-valores">
              <span class="ajustes-diff-antes">${esc(d.antes)}</span>
              <span aria-hidden="true">→</span>
              <strong class="ajustes-diff-despues">${esc(d.despues)}</strong>
            </span>
          </div>`).join('')}
      </div>
      <div class="acciones" style="margin-top:18px">
        <button type="button" class="btn btn-contorno" data-cerrar>${esc(t.descartar === 'Discard' ? 'Cancel' : 'Cerrar')}</button>
        <button type="button" class="btn btn-primario" id="confirmar-guardar-ajustes" style="flex:1">${esc(t.guardarCambios)}</button>
      </div>`, null, { hoja: true });
    modal.querySelector('#confirmar-guardar-ajustes').addEventListener('click', () => {
      guardarBorrador();
      Modal.cerrar();
      aviso(t.guardado);
      if (alGuardar) alGuardar();
    });
  }

  async function vista() {
    const zona = contenido();
    const u = estado.usuario;
    if (!zona || !u) return;
    cargarParaUsuario(u);
    const t = TEXTOS[borrador.idioma] || TEXTOS.es;
    const acentoActual = ACENTOS[borrador.acento] || ACENTOS.naranja;
    const escalaActual = ESCALAS[borrador.escalaTexto] || ESCALAS.normal;
    const bordeActual = BORDES[borrador.estiloBordes] || BORDES.suave;
    const diffs = calcularDiferencias();

    const switchHtml = (id, activo, label) => `
      <button type="button" role="switch" aria-checked="${activo}" aria-label="${esc(label)}"
        class="ajuste-switch${activo ? ' activo' : ''}" id="${id}">
        <span class="ajuste-switch-pulgar"></span>
      </button>`;

    zona.innerHTML = encabezado('', t.titulo) + `
      <p class="suave" style="margin-top:-8px">${esc(t.subtitulo)}</p>

      <section class="tarjeta perfil-empresa-hero" aria-label="Ficha del usuario en la empresa">
        <div class="perfil-empresa-avatar">${esc(iniciales(u.nombre))}</div>
        <div class="perfil-empresa-datos">
          <div class="perfil-empresa-linea1">
            <h2>${esc(u.nombre)}</h2>
            ${chipRol(u.rol)}
            ${u.presente ? chip('En el proyecto', 'verde') : chip('Fuera', 'gris')}
          </div>
          <p class="suave pequeno" style="margin:2px 0 0">
            <strong>${esc(u.empresa || 'ConstruTrack')}</strong>
            ${u.puesto ? ' · ' + esc(u.puesto) : ''}
            ${u.area ? ' · Área: ' + esc(u.area) : ''}
            ${u.obra ? ' · Proyecto: ' + esc(u.obra) : ''}
          </p>
          <p class="suave pequeno" style="margin:2px 0 0">
            Cédula: ${esc(u.cedula)}${u.correo ? ' · ' + esc(u.correo) : ''}${u.telefono ? ' · ' + esc(u.telefono) : ''}
          </p>
        </div>
      </section>

      <div class="rejilla-2" style="margin-top:16px;align-items:start">
        <div style="display:grid;gap:16px">
          <section class="tarjeta ajuste-tarjeta-destacada" id="tarjeta-modo-oscuro">
            <div class="ajuste-fila-control">
              <div class="ajuste-icono-caja">${borrador.oscuro ? '🌙' : '☀️'}</div>
              <div class="ajuste-texto">
                <h3>${esc(t.modoOscuro)}</h3>
                <p class="suave pequeno">${esc(t.modoOscuroSub)}</p>
              </div>
              ${switchHtml('sw-oscuro', borrador.oscuro, t.modoOscuro)}
            </div>
          </section>

          <section class="tarjeta" aria-labelledby="t-apariencia">
            <div class="ajuste-cabecera-seccion">
              <h2 id="t-apariencia">${esc(t.apariencia)}</h2>
              <span class="pequeno suave">${esc(acentoActual.nombre[borrador.idioma])} · ${esc(escalaActual.etiqueta[borrador.idioma])} · ${esc(bordeActual.etiqueta[borrador.idioma])}</span>
            </div>

            <div class="ajuste-preview-card">
              <div class="ajuste-preview-icono">✦</div>
              <div class="ajuste-preview-cuerpo">
                <strong>${esc(t.vistaPreviaTitulo)}</strong>
                <span class="pequeno suave">${esc(t.vistaPreviaSub)}</span>
              </div>
              <a href="#asistencia" class="btn btn-primario btn-chico">${esc(t.vistaPreviaBtn)}</a>
            </div>

            <div class="ajuste-bloque">
              <div class="ajuste-subcabecera">
                <span>${esc(t.colorTema)}</span>
                <strong class="suave pequeno">${esc(acentoActual.nombre[borrador.idioma])}</strong>
              </div>
              <div class="ajuste-colores" role="radiogroup" aria-label="${esc(t.colorTema)}">
                ${Object.values(ACENTOS).map((c) => `
                  <button type="button" class="ajuste-color-muestra${borrador.acento === c.id ? ' activa' : ''}"
                    data-acento="${c.id}" style="--color-muestra:${c.hex}"
                    aria-label="${esc(c.nombre[borrador.idioma])}" aria-pressed="${borrador.acento === c.id}">
                    ${borrador.acento === c.id ? '✓' : ''}
                  </button>`).join('')}
              </div>
            </div>

            <div class="ajuste-bloque">
              <div class="ajuste-subcabecera">
                <span>${esc(t.tamanoTexto)}</span>
                <strong class="suave pequeno">${esc(escalaActual.etiqueta[borrador.idioma])}</strong>
              </div>
              <div class="ajuste-segmentos ajuste-segmentos-4">
                ${Object.values(ESCALAS).map((e, idx) => `
                  <button type="button" class="ajuste-segmento${borrador.escalaTexto === e.id ? ' activo' : ''}" data-escala="${e.id}">
                    <span style="font-size:${13 + idx * 2}px;font-weight:800">Aa</span>
                    <small>${esc(e.etiqueta[borrador.idioma])}</small>
                  </button>`).join('')}
              </div>
            </div>

            <div class="ajuste-bloque" style="margin-bottom:0">
              <div class="ajuste-subcabecera">
                <span>${esc(t.estiloUi)}</span>
                <strong class="suave pequeno">${esc(bordeActual.etiqueta[borrador.idioma])}</strong>
              </div>
              <div class="ajuste-segmentos ajuste-segmentos-3">
                ${Object.values(BORDES).map((b) => `
                  <button type="button" class="ajuste-segmento${borrador.estiloBordes === b.id ? ' activo' : ''}" data-borde="${b.id}">
                    <span class="ajuste-forma-demo" style="border-radius:${b.radio}"></span>
                    <small>${esc(b.etiqueta[borrador.idioma])}</small>
                  </button>`).join('')}
              </div>
            </div>
          </section>
        </div>

        <div style="display:grid;gap:16px">
          <section class="tarjeta" aria-labelledby="t-idioma">
            <h2 id="t-idioma">${esc(t.idioma)}</h2>
            <div class="ajuste-idiomas">
              ${IDIOMAS.map((lang) => {
                const activo = borrador.idioma === lang.id;
                return `<button type="button" class="ajuste-idioma-opcion${activo ? ' activo' : ''}" data-idioma="${lang.id}">
                  <span class="ajuste-idioma-codigo">${lang.codigo}</span>
                  <span class="ajuste-idioma-info">
                    <strong>${esc(lang.nativo)}</strong>
                    <small class="suave">${esc(lang.subtitulo)}</small>
                  </span>
                  ${activo ? '<span class="selector-empresa-marca">✓</span>' : ''}
                </button>`;
              }).join('')}
            </div>
          </section>

          <section class="tarjeta" aria-labelledby="t-alertas">
            <h2 id="t-alertas">${esc(t.alertas)}</h2>
            <div class="ajuste-lista-switches">
              <div class="ajuste-fila-control">
                <div class="ajuste-texto"><strong>${esc(t.notifPush)}</strong><p class="suave pequeno">${esc(t.notifPushSub)}</p></div>
                ${switchHtml('sw-push', borrador.notifPush, t.notifPush)}
              </div>
              <div class="ajuste-fila-control">
                <div class="ajuste-texto"><strong>${esc(t.notifOp)}</strong><p class="suave pequeno">${esc(t.notifOpSub)}</p></div>
                ${switchHtml('sw-op', borrador.notifOperativas, t.notifOp)}
              </div>
              <div class="ajuste-fila-control">
                <div class="ajuste-texto"><strong>${esc(t.notifRec)}</strong><p class="suave pequeno">${esc(t.notifRecSub)}</p></div>
                ${switchHtml('sw-rec', borrador.notifRecordatorios, t.notifRec)}
              </div>
              <div class="ajuste-fila-control">
                <div class="ajuste-texto"><strong>${esc(t.sonido)}</strong><p class="suave pequeno">${esc(t.sonidoSub)}</p></div>
                ${switchHtml('sw-sonido', borrador.sonido, t.sonido)}
              </div>
              <div class="ajuste-fila-control">
                <div class="ajuste-texto"><strong>${esc(t.vibracion)}</strong><p class="suave pequeno">${esc(t.vibracionSub)}</p></div>
                ${switchHtml('sw-vibracion', borrador.vibracion, t.vibracion)}
              </div>
            </div>
          </section>

          <section class="tarjeta" aria-labelledby="t-privacidad">
            <h2 id="t-privacidad">${esc(t.privacidadSeg)}</h2>
            <div class="campo" style="margin-bottom:12px">
              <label for="sel-privacidad">${esc(t.privacidad)}</label>
              <select id="sel-privacidad">
                <option value="empresa" ${borrador.privacidad === 'empresa' ? 'selected' : ''}>${esc(t.privEquipo)}</option>
                <option value="supervisores" ${borrador.privacidad === 'supervisores' ? 'selected' : ''}>${esc(t.privSup)}</option>
              </select>
            </div>
            ${u.admiteDosPasos ? `<div class="ajuste-fila-control" style="padding-top:8px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>${esc(t.seguridad2fa)}</strong>
                <p class="suave pequeno">${u.dosPasos ? '2FA activa en esta cuenta' : 'Protección básica · recomendamos activar 2FA'}</p>
              </div>
              <a href="#seguridad" class="btn btn-contorno btn-chico">${esc(t.irSeguridad)}</a>
            </div>` : ''}
            <div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>🎓 Tutorial interactivo</strong>
                <p class="suave pequeno">Repasa en un minuto cómo sacar provecho a las funciones de tu rol.</p>
              </div>
              <button type="button" class="btn btn-contorno btn-chico" id="btn-ajustes-tutorial">Ver guía</button>
            </div>
            ${window.ConstruTrackAndroid ? `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>📱 ConstruTrack Android · Sistema v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.3')}</strong>
                <p class="suave pequeno">Base APK instalada: v${esc(typeof window.ConstruTrackAndroid.versionApp === 'function' ? window.ConstruTrackAndroid.versionApp() : '3.0')} · Las mejoras visuales y funciones se actualizan solas por internet.</p>
              </div>
              <button type="button" class="btn btn-secundario btn-chico" id="btn-buscar-ota">🔄 Buscar actualización</button>
            </div>` : `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>📱 App Android y versión · Sistema v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.3')}</strong>
                <p class="suave pequeno">Instala el APK oficial (v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.3')}) con actualización automática en línea.</p>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-contorno btn-chico" id="btn-buscar-ota">🔄 Actualizar web</button>
                <a href="descargas/ConstruTrack.apk" download="ConstruTrack.apk" class="btn btn-secundario btn-chico">Descargar APK</a>
              </div>
            </div>`}
          </section>
        </div>
      </div>

      ${diffs.length ? `
      <div class="ajustes-barra-pendientes" role="region" aria-label="Cambios pendientes">
        <span class="ajustes-pendientes-texto"><span class="ajustes-punto"></span> ${esc(t.cambiosPendientes(diffs.length))}</span>
        <div class="ajustes-pendientes-acciones">
          <button type="button" class="btn btn-contorno btn-chico" id="btn-descartar-ajustes">${esc(t.descartar)}</button>
          <button type="button" class="btn btn-primario btn-chico" id="btn-revisar-ajustes">${esc(t.revisar)}</button>
        </div>
      </div>` : '<div style="height:12px"></div>'}
    `;

    const redibujar = () => {
      aplicarAlDom(borrador);
      vista();
    };

    zona.querySelector('#sw-oscuro').addEventListener('click', (ev) => {
      alternarOscuroConCirculo(!borrador.oscuro, ev, () => vista());
    });

    zona.querySelectorAll('[data-acento]').forEach((b) => b.addEventListener('click', () => {
      borrador.acento = b.dataset.acento;
      feedbackTactilYSonoro(false);
      redibujar();
    }));

    zona.querySelectorAll('[data-escala]').forEach((b) => b.addEventListener('click', () => {
      borrador.escalaTexto = b.dataset.escala;
      feedbackTactilYSonoro(false);
      redibujar();
    }));

    zona.querySelectorAll('[data-borde]').forEach((b) => b.addEventListener('click', () => {
      borrador.estiloBordes = b.dataset.borde;
      feedbackTactilYSonoro(false);
      redibujar();
    }));

    zona.querySelectorAll('[data-idioma]').forEach((b) => b.addEventListener('click', () => {
      borrador.idioma = b.dataset.idioma;
      feedbackTactilYSonoro(false);
      redibujar();
    }));

    const vincularSwitch = (id, clave, alActivar) => {
      const el = zona.querySelector('#' + id);
      if (!el) return;
      el.addEventListener('click', async () => {
        const siguiente = !borrador[clave];
        if (siguiente && alActivar) await alActivar();
        borrador[clave] = siguiente;
        feedbackTactilYSonoro(false);
        redibujar();
      });
    };

    vincularSwitch('sw-push', 'notifPush', async () => {
      if ('Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (e) { }
      }
    });
    vincularSwitch('sw-op', 'notifOperativas');
    vincularSwitch('sw-rec', 'notifRecordatorios');
    vincularSwitch('sw-sonido', 'sonido');
    vincularSwitch('sw-vibracion', 'vibracion');

    zona.querySelector('#sel-privacidad').addEventListener('change', (ev) => {
      borrador.privacidad = ev.target.value;
      feedbackTactilYSonoro(false);
      redibujar();
    });

    const btnDescartar = zona.querySelector('#btn-descartar-ajustes');
    if (btnDescartar) {
      btnDescartar.addEventListener('click', () => {
        const msg = (TEXTOS[guardados.idioma] || TEXTOS.es).descartado;
        descartarBorrador();
        aviso(msg);
        vista();
      });
    }

    const btnRevisar = zona.querySelector('#btn-revisar-ajustes');
    if (btnRevisar) {
      btnRevisar.addEventListener('click', () => abrirHojaRevision(() => vista()));
    }

    const btnTutAjustes = zona.querySelector('#btn-ajustes-tutorial');
    if (btnTutAjustes && typeof Tutorial !== 'undefined') {
      btnTutAjustes.addEventListener('click', () => Tutorial.abrirGuiaPanel(u));
    }

    const btnOta = zona.querySelector('#btn-buscar-ota');
    if (btnOta && typeof window.verificarActualizacionOta === 'function') {
      btnOta.addEventListener('click', async () => {
        btnOta.disabled = true;
        await window.verificarActualizacionOta(false);
        if (btnOta.isConnected) btnOta.disabled = false;
      });
    }
  }

  function ejecutarTransicionVista(accion) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce || enRevelacionCircular) {
      accion();
      return;
    }
    try {
      document.startViewTransition(() => accion());
    } catch (e) {
      accion();
    }
  }

  return {
    cargarParaUsuario,
    vista,
    ejecutarTransicionVista,
    alternarOscuroConCirculo,
  };
})();
