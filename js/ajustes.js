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
      'mi-suscripcion': 'My subscription',
      'admin-licencias': 'Master panel',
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
      'mi-suscripcion': 'Minha assinatura',
      'admin-licencias': 'Painel Mestre',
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
      cerrar: 'Cerrar',
      avisoCambioIdioma: (nombre) => `Confirmas cambiar el idioma de toda la aplicación a ${nombre}.`,
      idiomaPendiente: 'Se aplicará al guardar',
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
      cerrar: 'Cancel',
      avisoCambioIdioma: (nombre) => `Confirm changing the language of the entire application to ${nombre}.`,
      idiomaPendiente: 'Applies on save',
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
      cerrar: 'Fechar',
      avisoCambioIdioma: (nombre) => `Confirma alterar o idioma de todo o aplicativo para ${nombre}.`,
      idiomaPendiente: 'Aplicado ao salvar',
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
    idiomaConfirmado: false,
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

  function idiomaActivo() {
    return guardados.idiomaConfirmado === true && TEXTOS[guardados.idioma] ? guardados.idioma : 'es';
  }

  function cargarParaUsuario(u) {
    const nuevaClave = claveStorage(u);
    claveActual = nuevaClave;
    let leido = {};
    try {
      const crudo = localStorage.getItem(claveActual);
      if (crudo) leido = JSON.parse(crudo) || {};
    } catch (e) { }
    const confirmado = leido.idiomaConfirmado === true;
    guardados = { ...POR_DEFECTO, ...leido };
    if (!ACENTOS[guardados.acento]) guardados.acento = 'naranja';
    if (!ESCALAS[guardados.escalaTexto]) guardados.escalaTexto = 'normal';
    if (!BORDES[guardados.estiloBordes]) guardados.estiloBordes = 'suave';
    if (!confirmado || !TEXTOS[guardados.idioma]) {
      const teniaIdiomaSinConfirmar = Boolean(leido.idioma && leido.idioma !== 'es');
      guardados.idioma = 'es';
      guardados.idiomaConfirmado = false;
      if (teniaIdiomaSinConfirmar) {
        try { localStorage.setItem(claveActual, JSON.stringify(guardados)); } catch (e) { }
      }
    } else {
      guardados.idiomaConfirmado = true;
    }
    borrador = { ...guardados };
    aplicarAlDom(guardados);
  }

  function aplicarAlDom(prefs) {
    const root = document.documentElement;
    const acento = ACENTOS[prefs.acento] || ACENTOS.naranja;
    const escala = ESCALAS[prefs.escalaTexto] || ESCALAS.normal;
    const borde = BORDES[prefs.estiloBordes] || BORDES.suave;
    const langConfirmado = idiomaActivo();

    root.classList.toggle('tema-oscuro', Boolean(prefs.oscuro));
    root.style.setProperty('--acento', acento.hex);
    root.style.setProperty('--naranja', acento.hex);
    root.style.setProperty('--acento-oscuro', acento.oscuro);
    root.style.setProperty('--acento-suave', prefs.oscuro ? acento.suaveOscuro : acento.suave);
    root.style.setProperty('--radio', borde.radio);
    if (document.body && !document.body.classList.contains('lp')) {
      document.body.style.fontSize = `${escala.px}px`;
    }
    aplicarIdiomaMenu(langConfirmado);
    if (typeof Idioma !== 'undefined' && Idioma && typeof Idioma.aplicar === 'function') {
      Idioma.aplicar(langConfirmado);
    }
  }

  function aplicarIdiomaMenu(idioma) {
    const mapa = I18N_MENU[idioma] || {};
    document.querySelectorAll('.lateral a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      if (!a.dataset.textoOriginal) {
        const iconoEl = a.querySelector('.lateral-icono, span[aria-hidden="true"]');
        const candadoEl = a.querySelector('.lateral-candado');
        const textoEl = a.querySelector('.lateral-texto');
        a.dataset.iconoOriginal = iconoEl ? iconoEl.outerHTML : '';
        a.dataset.candadoOriginal = candadoEl ? candadoEl.outerHTML : '';
        a.dataset.textoOriginal = textoEl ? textoEl.textContent.trim() : a.textContent.replace(iconoEl ? iconoEl.textContent : '', '').trim();
      }
      const traducido = mapa[id] || a.dataset.textoOriginal;
      a.innerHTML = `${a.dataset.iconoOriginal}<span class="lateral-texto" data-i18n-menu="1">${esc(traducido)}</span>${a.dataset.candadoOriginal || ''}`;
    });
    document.querySelectorAll('.lateral .titulo-lateral').forEach((el) => {
      el.dataset.i18nMenu = '1';
      if (!el.dataset.textoOriginal) el.dataset.textoOriginal = el.textContent.trim();
      el.textContent = mapa['_' + el.dataset.textoOriginal] || el.dataset.textoOriginal;
    });
    const btnSalir = document.getElementById('cerrar-sesion');
    if (btnSalir) {
      btnSalir.dataset.i18nMenu = '1';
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
    const langUI = idiomaActivo();
    const t = TEXTOS[langUI] || TEXTOS.es;
    const diffs = [];
    const etiquetaBool = (v) => (v ? t.activado : t.desactivado);
    if (borrador.oscuro !== guardados.oscuro) {
      diffs.push({ campo: t.modoOscuro, antes: guardados.oscuro ? t.oscuro : t.claro, despues: borrador.oscuro ? t.oscuro : t.claro });
    }
    if (borrador.acento !== guardados.acento) {
      diffs.push({
        campo: t.colorTema,
        antes: ACENTOS[guardados.acento].nombre[langUI] || ACENTOS[guardados.acento].nombre.es,
        despues: ACENTOS[borrador.acento].nombre[langUI] || ACENTOS[borrador.acento].nombre.es,
      });
    }
    if (borrador.escalaTexto !== guardados.escalaTexto) {
      diffs.push({
        campo: t.tamanoTexto,
        antes: ESCALAS[guardados.escalaTexto].etiqueta[langUI] || ESCALAS[guardados.escalaTexto].etiqueta.es,
        despues: ESCALAS[borrador.escalaTexto].etiqueta[langUI] || ESCALAS[borrador.escalaTexto].etiqueta.es,
      });
    }
    if (borrador.estiloBordes !== guardados.estiloBordes) {
      diffs.push({
        campo: t.estiloUi,
        antes: BORDES[guardados.estiloBordes].etiqueta[langUI] || BORDES[guardados.estiloBordes].etiqueta.es,
        despues: BORDES[borrador.estiloBordes].etiqueta[langUI] || BORDES[borrador.estiloBordes].etiqueta.es,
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
    if (borrador.idioma !== guardados.idioma || guardados.idiomaConfirmado === true) {
      borrador.idiomaConfirmado = true;
    }
    guardados = { ...borrador };
    try {
      if (claveActual) localStorage.setItem(claveActual, JSON.stringify(guardados));
    } catch (e) { }
    aplicarAlDom(guardados);
    if (typeof Idioma !== 'undefined' && Idioma && typeof Idioma.aplicar === 'function') {
      Idioma.aplicar(idiomaActivo());
    }
    feedbackTactilYSonoro(true);
  }

  function descartarBorrador() {
    borrador = { ...guardados };
    aplicarAlDom(guardados);
    feedbackTactilYSonoro(false);
  }

  function abrirHojaRevision(alGuardar) {
    const langUI = idiomaActivo();
    const t = TEXTOS[langUI] || TEXTOS.es;
    const diffs = calcularDiferencias();
    if (!diffs.length) return;
    const cambiaIdioma = borrador.idioma !== guardados.idioma;
    const nuevoIdiomaObj = cambiaIdioma ? IDIOMAS.find((i) => i.id === borrador.idioma) : null;
    const avisoIdiomaHtml = cambiaIdioma
      ? `<div class="mensaje mensaje-info" role="status" data-no-i18n="1" style="margin:10px 0 12px">
          🌐 <strong>${esc(t.avisoCambioIdioma(nuevoIdiomaObj ? nuevoIdiomaObj.nativo : borrador.idioma))}</strong>
        </div>`
      : '';
    const modal = Modal.abrir(t.revisarTitulo, `
      <p class="suave" data-no-i18n="1" style="margin-top:-6px">${esc(t.revisarSub(diffs.length))}</p>
      ${avisoIdiomaHtml}
      <div class="ajustes-diff-lista" data-no-i18n="1">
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
      <div class="acciones" data-no-i18n="1" style="margin-top:18px">
        <button type="button" class="btn btn-contorno" data-cerrar>${esc(t.cerrar)}</button>
        <button type="button" class="btn btn-primario" id="confirmar-guardar-ajustes" style="flex:1">${esc(t.guardarCambios)}</button>
      </div>`, null, { hoja: true });
    modal.querySelector('#confirmar-guardar-ajustes').addEventListener('click', () => {
      guardarBorrador();
      Modal.cerrar();
      const tNuevo = TEXTOS[idiomaActivo()] || TEXTOS.es;
      aviso(tNuevo.guardado);
      if (alGuardar) alGuardar();
    });
  }

  async function vista(mantenerBorrador = false) {
    const zona = contenido();
    const u = estado.usuario;
    if (!zona || !u) return;
    if (!mantenerBorrador || claveStorage(u) !== claveActual) {
      cargarParaUsuario(u);
    }
    const langUI = idiomaActivo();
    const t = TEXTOS[langUI] || TEXTOS.es;
    const acentoActual = ACENTOS[borrador.acento] || ACENTOS.naranja;
    const escalaActual = ESCALAS[borrador.escalaTexto] || ESCALAS.normal;
    const bordeActual = BORDES[borrador.estiloBordes] || BORDES.suave;
    const diffs = calcularDiferencias();
    const bioDisponible = typeof Biometria !== 'undefined' ? await Biometria.disponible() : false;
    const bioConfigurada = typeof Biometria !== 'undefined' && Biometria.estaConfigurada();
    if (!zona.isConnected) return;

    const switchHtml = (id, activo, label) => `
      <button type="button" role="switch" aria-checked="${activo}" aria-label="${esc(label)}"
        class="ajuste-switch${activo ? ' activo' : ''}" id="${id}">
        <span class="ajuste-switch-pulgar"></span>
      </button>`;

    zona.innerHTML = encabezado('', t.titulo) + `
      <p class="suave" style="margin-top:-8px">${esc(t.subtitulo)}</p>

      <section class="tarjeta perfil-empresa-hero" aria-label="Ficha del usuario en la empresa">
        <div class="perfil-empresa-avatar-columna">
          ${avatarHtml(u, 'perfil-empresa-avatar', true)}
          <div class="perfil-foto-acciones">
            <button type="button" class="btn btn-enlace btn-chico" id="btn-cambiar-foto-perfil">📷 ${u.foto ? 'Cambiar foto' : 'Agregar foto'}</button>
          </div>
        </div>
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
              <span class="pequeno suave">${esc(acentoActual.nombre[langUI])} · ${esc(escalaActual.etiqueta[langUI])} · ${esc(bordeActual.etiqueta[langUI])}</span>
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
                <strong class="suave pequeno">${esc(acentoActual.nombre[langUI])}</strong>
              </div>
              <div class="ajuste-colores" role="radiogroup" aria-label="${esc(t.colorTema)}">
                ${Object.values(ACENTOS).map((c) => `
                  <button type="button" class="ajuste-color-muestra${borrador.acento === c.id ? ' activa' : ''}"
                    data-acento="${c.id}" style="--color-muestra:${c.hex}"
                    aria-label="${esc(c.nombre[langUI])}" aria-pressed="${borrador.acento === c.id}">
                    ${borrador.acento === c.id ? '✓' : ''}
                  </button>`).join('')}
              </div>
            </div>

            <div class="ajuste-bloque">
              <div class="ajuste-subcabecera">
                <span>${esc(t.tamanoTexto)}</span>
                <strong class="suave pequeno">${esc(escalaActual.etiqueta[langUI])}</strong>
              </div>
              <div class="ajuste-segmentos ajuste-segmentos-4">
                ${Object.values(ESCALAS).map((e, idx) => `
                  <button type="button" class="ajuste-segmento${borrador.escalaTexto === e.id ? ' activo' : ''}" data-escala="${e.id}">
                    <span style="font-size:${13 + idx * 2}px;font-weight:800">Aa</span>
                    <small>${esc(e.etiqueta[langUI])}</small>
                  </button>`).join('')}
              </div>
            </div>

            <div class="ajuste-bloque" style="margin-bottom:0">
              <div class="ajuste-subcabecera">
                <span>${esc(t.estiloUi)}</span>
                <strong class="suave pequeno">${esc(bordeActual.etiqueta[langUI])}</strong>
              </div>
              <div class="ajuste-segmentos ajuste-segmentos-3">
                ${Object.values(BORDES).map((b) => `
                  <button type="button" class="ajuste-segmento${borrador.estiloBordes === b.id ? ' activo' : ''}" data-borde="${b.id}">
                    <span class="ajuste-forma-demo" style="border-radius:${b.radio}"></span>
                    <small>${esc(b.etiqueta[langUI])}</small>
                  </button>`).join('')}
              </div>
            </div>
          </section>
        </div>

        <div style="display:grid;gap:16px">
          <section class="tarjeta" aria-labelledby="t-idioma">
            <h2 id="t-idioma">${esc(t.idioma)}</h2>
            <div class="ajuste-idiomas" data-no-i18n="1">
              ${IDIOMAS.map((lang) => {
                const activo = borrador.idioma === lang.id;
                const esBorradorNuevo = activo && borrador.idioma !== guardados.idioma;
                return `<button type="button" class="ajuste-idioma-opcion${activo ? ' activo' : ''}" data-idioma="${lang.id}">
                  <span class="ajuste-idioma-codigo">${lang.codigo}</span>
                  <span class="ajuste-idioma-info">
                    <strong>${esc(lang.nativo)}</strong>
                    <small class="suave">${esc(esBorradorNuevo ? `${lang.subtitulo} · ${t.idiomaPendiente}` : lang.subtitulo)}</small>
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
            ${(!Api.esDemo() && (bioDisponible || bioConfigurada)) ? `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>👆 Inicio de sesión con huella</strong>
                <p class="suave pequeno">${bioConfigurada ? 'Huella activa en este dispositivo para entrar en un toque.' : 'Activa tu huella dactilar para iniciar sesión sin escribir tu clave.'}</p>
              </div>
              <button type="button" class="btn ${bioConfigurada ? 'btn-contorno' : 'btn-secundario'} btn-chico" id="btn-ajustes-huella">${bioConfigurada ? 'Desactivar' : 'Activar huella'}</button>
            </div>` : ''}
            <div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>🎓 Tutorial interactivo</strong>
                <p class="suave pequeno">Repasa en un minuto cómo sacar provecho a las funciones de tu rol.</p>
              </div>
              <button type="button" class="btn btn-contorno btn-chico" id="btn-ajustes-tutorial">Ver guía</button>
            </div>
            <div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>⚖️ Términos, privacidad y licencias</strong>
                <p class="suave pequeno">Consulta el uso de GPS puntual, evidencia fotográfica, biometría local y derechos de autor de AteStackDev.</p>
              </div>
              <button type="button" class="btn btn-contorno btn-chico" id="btn-ajustes-legal">Ver aviso legal</button>
            </div>
            ${(typeof esAppIOS === 'function' && esAppIOS()) ? `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>🍏 ConstruTrack iOS · Sistema v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.8')}</strong>
                <p class="suave pequeno">Base iOS instalada: v${esc(typeof window.ConstruTrackIOS.versionApp === 'function' ? window.ConstruTrackIOS.versionApp() : '3.0.8')} · Face ID / Touch ID y actualizaciones automáticas activas.</p>
              </div>
              <button type="button" class="btn btn-secundario btn-chico" id="btn-buscar-ota">🔄 Buscar actualización</button>
            </div>` : (window.ConstruTrackAndroid ? `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>📱 ConstruTrack Android · Sistema v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.8')}</strong>
                <p class="suave pequeno">Base APK instalada: v${esc(typeof window.ConstruTrackAndroid.versionApp === 'function' ? window.ConstruTrackAndroid.versionApp() : '3.0.8')} · Las mejoras visuales y funciones se actualizan solas por internet.</p>
              </div>
              <button type="button" class="btn btn-secundario btn-chico" id="btn-buscar-ota">🔄 Buscar actualización</button>
            </div>` : `<div class="ajuste-fila-control" style="padding-top:10px;margin-top:10px;border-top:1px solid var(--borde)">
              <div class="ajuste-texto">
                <strong>📱 Aplicación móvil (iPhone y Android) · Sistema v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.8')}</strong>
                <p class="suave pequeno">Instala ConstruTrack en tu iPhone/iPad o descarga el APK oficial para Android (v${esc((typeof CONFIG !== 'undefined' && CONFIG.version) || '3.0.8')}).</p>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-contorno btn-chico" id="btn-buscar-ota">🔄 Actualizar web</button>
                <button type="button" class="btn btn-secundario btn-chico" data-instalar-ios>🍏 iPhone / iOS</button>
                <a href="descargas/ConstruTrack.apk" data-descargar-apk download="ConstruTrack.apk" class="btn btn-secundario btn-chico">Descargar APK</a>
              </div>
            </div>`)}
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
      vista(true);
    };

    zona.querySelector('#sw-oscuro').addEventListener('click', (ev) => {
      alternarOscuroConCirculo(!borrador.oscuro, ev, () => vista(true));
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
      vista(true);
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
        const msg = (TEXTOS[idiomaActivo()] || TEXTOS.es).descartado;
        descartarBorrador();
        aviso(msg);
        vista(true);
      });
    }

    const btnRevisar = zona.querySelector('#btn-revisar-ajustes');
    if (btnRevisar) {
      btnRevisar.addEventListener('click', () => abrirHojaRevision(() => {
        document.title = (TEXTOS[idiomaActivo()] || TEXTOS.es).titulo + ' · ConstruTrack';
        vista(true);
      }));
    }

    const btnTutAjustes = zona.querySelector('#btn-ajustes-tutorial');
    if (btnTutAjustes && typeof Tutorial !== 'undefined') {
      btnTutAjustes.addEventListener('click', () => Tutorial.abrirGuiaPanel(u));
    }

    const btnHuellaAjustes = zona.querySelector('#btn-ajustes-huella');
    if (btnHuellaAjustes && typeof Biometria !== 'undefined') {
      btnHuellaAjustes.addEventListener('click', () => {
        if (Biometria.estaConfigurada()) {
          Biometria.desactivar();
          aviso('Inicio de sesión con huella desactivado en este dispositivo.');
          vista(true);
        } else {
          Biometria.abrirModalActivarManual(u, () => vista(true));
        }
      });
    }

    const btnFotoPerfil = zona.querySelector('#btn-cambiar-foto-perfil');
    if (btnFotoPerfil && typeof SelectorFotoPerfil !== 'undefined') {
      btnFotoPerfil.addEventListener('click', () => {
        const modalFoto = Modal.abrir('Mi fotografía en ConstruTrack', `
          <form id="form-actualizar-mi-foto" novalidate>
            <p class="suave pequeno">Esta fotografía te identifica en tu perfil y en el registro de personal de las empresas a las que perteneces.</p>
            ${SelectorFotoPerfil.html('mi-foto', u.foto || '', 'Fotografía de perfil', 'Toma una foto con la cámara o sube una imagen cuadrada.')}
            <div class="mensaje mensaje-error oculto" role="alert"></div>
            <div class="acciones">
              <button type="button" class="btn btn-contorno" data-cerrar>Cancelar</button>
              <button type="submit" class="btn btn-primario">Guardar fotografía</button>
            </div>
          </form>
        `);
        const formFoto = modalFoto.querySelector('#form-actualizar-mi-foto');
        const controlFoto = SelectorFotoPerfil.montar(formFoto, 'mi-foto');
        formFoto.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const btnG = formFoto.querySelector('button[type=submit]');
          btnG.disabled = true;
          btnG.textContent = 'Guardando…';
          try {
            const resp = await Api.actualizarFotoPerfil(controlFoto.obtener());
            if (resp.usuario) estado.usuario = resp.usuario;
            else if (estado.usuario) estado.usuario.foto = resp.foto || null;
            if (resp.cuenta) estado.cuenta = resp.cuenta;
            Modal.cerrar();
            aviso(resp.mensaje || 'Fotografía actualizada.');
            enrutar();
          } catch (e) {
            btnG.disabled = false;
            btnG.textContent = 'Guardar fotografía';
            const err = formFoto.querySelector('.mensaje-error');
            err.textContent = e.message;
            err.classList.remove('oculto');
          }
        });
      });
    }

    const btnLegalAjustes = zona.querySelector('#btn-ajustes-legal');
    if (btnLegalAjustes && typeof Legal !== 'undefined') {
      btnLegalAjustes.addEventListener('click', () => Legal.abrir('privacidad'));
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
    idiomaActivo,
    vista,
    ejecutarTransicionVista,
    alternarOscuroConCirculo,
  };
})();
