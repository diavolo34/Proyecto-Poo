const AVATAR_ARQUI_SVG = `<svg class="arqui-svg" viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="20" r="20" fill="#163B5C"/>
  <path d="M9 20c0-6.2 4.9-11 11-11s11 4.8 11 11H9z" fill="#E07A1F"/>
  <rect x="18.2" y="7.5" width="3.6" height="8" rx="1.8" fill="#FDBA74"/>
  <rect x="7" y="19" width="26" height="3" rx="1.5" fill="#C56713"/>
  <rect x="11" y="23" width="18" height="10" rx="5" fill="#F8FAFC"/>
  <circle cx="16.2" cy="27.8" r="1.7" fill="#0F172A"/>
  <circle cx="23.8" cy="27.8" r="1.7" fill="#0F172A"/>
  <path d="M17.2 30.6c1.6 1.1 4 1.1 5.6 0" stroke="#E07A1F" stroke-width="1.6" stroke-linecap="round" fill="none"/>
</svg>`;

const ILUSTRACIONES_TUTORIAL = [
  `<svg viewBox="0 0 280 132" aria-hidden="true">
    <rect width="280" height="132" rx="14" fill="#0F172A"/>
    <circle cx="242" cy="26" r="44" fill="#1E4E79" opacity="0.45"/>
    <circle cx="38" cy="112" r="52" fill="#E07A1F" opacity="0.18"/>
    <rect x="34" y="26" width="212" height="80" rx="12" fill="#162238" stroke="#293B56"/>
    <rect x="50" y="42" width="42" height="42" rx="10" fill="#1E4E79"/>
    <path d="M61 73V60l10-6.5L81 60v13h-6.5v-7.5h-7V73z" fill="#FFF"/>
    <rect x="77" y="51" width="3.5" height="8.5" fill="#E07A1F"/>
    <rect x="106" y="45" width="96" height="10" rx="5" fill="#F8FAFC"/>
    <rect x="106" y="62" width="122" height="7" rx="3.5" fill="#94A3B8" opacity="0.7"/>
    <rect x="106" y="76" width="74" height="16" rx="8" fill="#E07A1F"/>
  </svg>`,
  `<svg viewBox="0 0 280 132" aria-hidden="true">
    <rect width="280" height="132" rx="14" fill="#0F172A"/>
    <rect x="28" y="20" width="126" height="92" rx="12" fill="#162238" stroke="#293B56"/>
    <circle cx="91" cy="60" r="21" fill="#1E4E79"/>
    <circle cx="91" cy="60" r="11" fill="#E07A1F"/>
    <circle cx="91" cy="60" r="4.5" fill="#FFF"/>
    <rect x="42" y="90" width="98" height="10" rx="5" fill="#E07A1F" opacity="0.88"/>
    <rect x="166" y="20" width="86" height="92" rx="12" fill="#162238" stroke="#293B56"/>
    <circle cx="209" cy="58" r="24" fill="#E07A1F" opacity="0.2" stroke="#E07A1F" stroke-dasharray="4 3"/>
    <path d="M209 42c-6.6 0-12 5.2-12 11.6 0 8.5 12 20.4 12 20.4s12-11.9 12-20.4C221 47.2 215.6 42 209 42z" fill="#E07A1F"/>
    <circle cx="209" cy="53.5" r="4" fill="#FFF"/>
    <rect x="180" y="89" width="58" height="8" rx="4" fill="#94A3B8" opacity="0.7"/>
  </svg>`,
  `<svg viewBox="0 0 280 132" aria-hidden="true">
    <rect width="280" height="132" rx="14" fill="#0F172A"/>
    <rect x="34" y="20" width="212" height="42" rx="11" fill="#162238" stroke="#E07A1F" stroke-opacity="0.6"/>
    <circle cx="57" cy="41" r="13" fill="#E07A1F"/>
    <text x="57" y="45" text-anchor="middle" fill="#FFF" font-size="10" font-weight="800" font-family="sans-serif">CT</text>
    <rect x="78" y="33" width="98" height="8" rx="4" fill="#F8FAFC"/>
    <rect x="78" y="45" width="62" height="6" rx="3" fill="#94A3B8"/>
    <circle cx="224" cy="41" r="10" fill="#166534"/>
    <path d="M220 41l3 3 5-6" stroke="#FFF" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="34" y="70" width="212" height="42" rx="11" fill="#162238" stroke="#293B56"/>
    <circle cx="57" cy="91" r="13" fill="#1E4E79"/>
    <text x="57" y="95" text-anchor="middle" fill="#FFF" font-size="10" font-weight="800" font-family="sans-serif">OB</text>
    <rect x="78" y="83" width="84" height="8" rx="4" fill="#CBD5E1"/>
    <rect x="78" y="95" width="54" height="6" rx="3" fill="#64748B"/>
    <rect x="192" y="83" width="42" height="16" rx="8" fill="#1E4E79"/>
  </svg>`,
  `<svg viewBox="0 0 280 132" aria-hidden="true">
    <rect width="280" height="132" rx="14" fill="#0F172A"/>
    <rect x="30" y="24" width="114" height="84" rx="12" fill="#162238" stroke="#293B56"/>
    <rect x="44" y="38" width="40" height="16" rx="4" fill="#166534"/>
    <text x="64" y="49" text-anchor="middle" fill="#FFF" font-size="9" font-weight="800" font-family="sans-serif">XLSX</text>
    <rect x="44" y="62" width="84" height="7" rx="3.5" fill="#CBD5E1"/>
    <rect x="44" y="75" width="66" height="7" rx="3.5" fill="#64748B"/>
    <rect x="44" y="88" width="52" height="7" rx="3.5" fill="#E07A1F"/>
    <rect x="156" y="24" width="94" height="84" rx="12" fill="#162238" stroke="#E07A1F" stroke-opacity="0.55"/>
    <circle cx="203" cy="54" r="18" fill="#1E4E79"/>
    <path d="M191 53c0-6.6 5.4-12 12-12s12 5.4 12 12h-24z" fill="#E07A1F"/>
    <rect x="194" y="56" width="18" height="9" rx="4.5" fill="#F8FAFC"/>
    <rect x="172" y="82" width="62" height="14" rx="7" fill="#E07A1F"/>
  </svg>`,
];

const PASOS_BIENVENIDA = [
  {
    etiqueta: 'Bienvenido a ConstruTrack',
    titulo: 'Control de proyectos y equipos en una interfaz limpia',
    resumen: 'Coordina la asistencia en campo, permisos, áreas, inventario y talento humano desde tu teléfono o computadora.',
    puntos: ['Diseño ágil sin pasos innecesarios', 'Sincronización inmediata en la nube', 'Desarrollado por AteStackDev'],
  },
  {
    etiqueta: 'Asistencia comprobable',
    titulo: 'Marca entrada con foto verificada, GPS y dirección exacta',
    resumen: 'La cámara integrada sella la hora oficial, las coordenadas y el lugar del proyecto dentro del radio permitido en el mapa.',
    puntos: ['Ubicación en mapa interactivo', 'Código QR dinámico en obra', 'Evidencia visible en el historial'],
  },
  {
    etiqueta: 'Una cuenta · Varias empresas',
    titulo: 'Cambia de empresa en un toque y configura horarios de 24 h',
    resumen: 'Con un mismo correo puedes crear tu empresa como gerente o unirte a otras con código CT-XXXX-XXXX.',
    puntos: ['Selector rápido en la barra superior', 'Horarios flexibles de 00:00 a 24:00', 'Áreas y puestos listos para usar'],
  },
  {
    etiqueta: 'Reportes y asistencia inteligente',
    titulo: 'Exporta planillas Excel y apóyate siempre en Arqui',
    resumen: 'Descarga reportes .xlsx con las fotos de entrada incrustadas y consulta a Arqui para resolver cualquier duda al instante.',
    puntos: ['Excel nativo con fotos GPS', 'Modo oscuro y temas a tu medida', 'Arqui disponible antes y después de entrar'],
  },
];

const Tutorial = {
  CLAVE_BIENVENIDA: 'construtrack-bienvenida-v3',

  vioBienvenida() {
    try {
      return localStorage.getItem(this.CLAVE_BIENVENIDA) === '1';
    } catch (e) {
      return true;
    }
  },

  marcarBienvenidaVista() {
    try {
      localStorage.setItem(this.CLAVE_BIENVENIDA, '1');
    } catch (e) { }
  },

  abrirModalBienvenida() {
    let indice = 0;
    const modal = Modal.abrir('Cómo funciona ConstruTrack', '<div id="tutorial-modal-cuerpo"></div>');
    const contenedor = modal.querySelector('#tutorial-modal-cuerpo');

    const pintar = () => {
      const paso = PASOS_BIENVENIDA[indice];
      const esUltimo = indice === PASOS_BIENVENIDA.length - 1;
      contenedor.innerHTML = `
        <div class="tutorial-tarjeta-interna">
          <div class="tutorial-ilustracion">${ILUSTRACIONES_TUTORIAL[indice]}</div>
          <div class="tutorial-meta">
            <span class="chip chip-azul">${esc(paso.etiqueta)}</span>
            <span class="pequeno suave">Paso ${indice + 1} de ${PASOS_BIENVENIDA.length}</span>
          </div>
          <h3 class="tutorial-titulo">${esc(paso.titulo)}</h3>
          <p class="suave" style="margin-bottom:12px">${esc(paso.resumen)}</p>
          <ul class="tutorial-lista-puntos">
            ${paso.puntos.map((p) => `<li><span>✓</span> ${esc(p)}</li>`).join('')}
          </ul>
          <div class="tutorial-controles">
            <div class="tutorial-indicadores" role="tablist" aria-label="Pasos del tutorial">
              ${PASOS_BIENVENIDA.map((_, i) => `<button type="button" class="tutorial-dot${i === indice ? ' activo' : ''}" data-ir-paso="${i}" aria-label="Paso ${i + 1}"></button>`).join('')}
            </div>
            <div class="tutorial-botones">
              ${indice > 0 ? '<button type="button" class="btn btn-contorno btn-chico" id="tut-ant">Anterior</button>' : ''}
              <button type="button" class="btn btn-primario btn-chico" id="tut-sig">${esUltimo ? 'Entendido' : 'Siguiente →'}</button>
            </div>
          </div>
        </div>`;

      contenedor.querySelectorAll('[data-ir-paso]').forEach((b) => b.addEventListener('click', () => {
        indice = Number(b.dataset.irPaso);
        pintar();
      }));
      const btnAnt = contenedor.querySelector('#tut-ant');
      if (btnAnt) btnAnt.addEventListener('click', () => { indice -= 1; pintar(); });
      contenedor.querySelector('#tut-sig').addEventListener('click', () => {
        if (esUltimo) {
          this.marcarBienvenidaVista();
          Modal.cerrar();
        } else {
          indice += 1;
          pintar();
        }
      });
    };

    pintar();
  },

  pasosPorRol(rol) {
    if (rol === 'Gerente') {
      return [
        {
          icono: '🏢',
          titulo: '1. Configura tus proyectos en el mapa',
          texto: 'En «Proyectos» busca la ubicación por nombre o haz clic en el mapa interactivo, define el radio permitido y activa el código QR si lo deseas.',
          irA: 'proyectos',
          botonIr: 'Ir a Proyectos',
        },
        {
          icono: '✉',
          titulo: '2. Invita a supervisores y empleados',
          texto: 'En «Registro de personal» genera códigos únicos CT-XXXX-XXXX con horarios de hasta 24 horas y envíalos directamente al correo de tu equipo.',
          irA: 'registro-personal',
          botonIr: 'Ir a Registro de personal',
        },
        {
          icono: '📷',
          titulo: '3. Audita fotos GPS y exporta Excel (.xlsx)',
          texto: 'En «Supervisión» y «Personal» revisa las ubicaciones en el mapa, las fotos verificadas de entrada y descarga la planilla Excel con imágenes incrustadas.',
          irA: 'supervision',
          botonIr: 'Ir a Supervisión',
        },
        {
          icono: '🔄',
          titulo: '4. Multiempresa, ajustes y Arqui',
          texto: 'Usa el selector superior para cambiar o crear otra empresa, personaliza el modo oscuro en tu perfil y pídele reportes rápidos a Arqui abajo a la derecha.',
          irA: 'mi-perfil',
          botonIr: 'Abrir Mi perfil y ajustes',
        },
      ];
    }
    if (rol === 'Supervisor') {
      return [
        {
          icono: '📷',
          titulo: '1. Marca tu entrada y muestra el QR de obra',
          texto: 'En «Asistencia» registra tu jornada con foto GPS verificada, y en «Proyectos» proyecta el código QR dinámico que cambia cada 30 segundos.',
          irA: 'asistencia',
          botonIr: 'Ir a Asistencia',
        },
        {
          icono: '✚',
          titulo: '2. Registra permisos, reposos y avances',
          texto: 'En «Permisos y reposos» y «Reportes de proyecto» carga soportes médicos o avances diarios para aprobación de la gerencia.',
          irA: 'permisos',
          botonIr: 'Ir a Permisos y reposos',
        },
        {
          icono: '▤',
          titulo: '3. Supervisa puntualidad y áreas',
          texto: 'En «Supervisión» y «Áreas» consulta quién está en obra, organiza a tu cuadrilla y descarga reportes de asistencia en Excel.',
          irA: 'supervision',
          botonIr: 'Ir a Supervisión',
        },
        {
          icono: '⚙',
          titulo: '4. Cambia de empresa y consulta a Arqui',
          texto: 'Desde la barra superior puedes alternar entre varias empresas, ajustar el tema oscuro en tu perfil o preguntarle a Arqui quién llegó tarde hoy.',
          irA: 'mi-perfil',
          botonIr: 'Abrir Mi perfil y ajustes',
        },
      ];
    }
    return [
      {
        icono: '📷',
        titulo: '1. Marca tu entrada con foto GPS verificada',
        texto: 'En «Asistencia» pulsa «Marcar entrada»: la cámara tomará tu foto con la hora oficial y la ubicación del sitio. Al terminar tu turno, pulsa «Marcar salida».',
        irA: 'asistencia',
        botonIr: 'Ver Asistencia',
      },
      {
        icono: '📍',
        titulo: '2. Revisa tu historial, mapa y herramientas',
        texto: 'En tu historial puedes abrir «📍 Ver en el mapa» y «📷 Ver foto» de cada entrada, además de consultar tus días laborables y herramientas asignadas.',
        irA: 'asistencia',
        botonIr: 'Ver mi historial',
      },
      {
        icono: '🔄',
        titulo: '3. Trabaja en varias empresas con tu cuenta',
        texto: 'Toca el nombre de la empresa arriba para cambiar a otra empresa, unirte con un nuevo código CT-XXXX-XXXX o crear tu propia empresa.',
        irA: 'permisos',
        botonIr: 'Ver Permisos y reposos',
      },
      {
        icono: '⚙',
        titulo: '4. Personaliza la app y apóyate en Arqui',
        texto: 'Toca tu nombre arriba a la derecha para activar modo oscuro, colores o idioma, y usa el botón «Arqui» para consultar tu horario o marcar entrada.',
        irA: 'mi-perfil',
        botonIr: 'Abrir Mi perfil y ajustes',
      },
    ];
  },

  claveTourUsuario(u) {
    if (!u) return '';
    return `construtrack-tour-v3:${u.correo || u.cedula || 'anon'}:${u.rol || 'Empleado'}`;
  },

  verificarPrimeraVezEnPanel(u) {
    if (!u) return;
    try {
      const clave = this.claveTourUsuario(u);
      if (localStorage.getItem(clave) === '1') return;
      localStorage.setItem(clave, '1');
      setTimeout(() => {
        if (!Modal.abierto() && estado.usuario) {
          this.abrirGuiaPanel(u);
        }
      }, 420);
    } catch (e) { }
  },

  abrirGuiaPanel(u = estado.usuario) {
    if (!u) {
      this.abrirModalBienvenida();
      return;
    }
    const pasos = this.pasosPorRol(u.rol);
    let idx = 0;
    const modal = Modal.abrir(`Guía rápida · Perfil ${u.rol}`, '<div id="guia-rol-cuerpo"></div>');
    const cuerpo = modal.querySelector('#guia-rol-cuerpo');

    const pintar = () => {
      const p = pasos[idx];
      const ultimo = idx === pasos.length - 1;
      cuerpo.innerHTML = `
        <div class="guia-rol-contenedor">
          <div class="guia-rol-cabecera">
            <span class="guia-rol-icono" aria-hidden="true">${p.icono}</span>
            <div>
              <div class="pequeno suave">Recorrido para ${esc(u.nombre.split(' ')[0])} · Paso ${idx + 1} de ${pasos.length}</div>
              <h3 style="margin:2px 0 0">${esc(p.titulo)}</h3>
            </div>
          </div>
          <p class="suave" style="margin:12px 0 16px;font-size:14.5px">${esc(p.texto)}</p>
          <div class="tutorial-controles">
            <div class="tutorial-indicadores">
              ${pasos.map((_, i) => `<button type="button" class="tutorial-dot${i === idx ? ' activo' : ''}" data-paso-rol="${i}" aria-label="Paso ${i + 1}"></button>`).join('')}
            </div>
            <div class="tutorial-botones">
              ${p.irA ? `<button type="button" class="btn btn-contorno btn-chico" id="guia-ir-seccion">${esc(p.botonIr)}</button>` : ''}
              ${idx > 0 ? '<button type="button" class="btn btn-enlace btn-chico" id="guia-ant">Anterior</button>' : ''}
              <button type="button" class="btn btn-primario btn-chico" id="guia-sig">${ultimo ? '¡Listo, empezar!' : 'Siguiente →'}</button>
            </div>
          </div>
        </div>`;

      cuerpo.querySelectorAll('[data-paso-rol]').forEach((b) => b.addEventListener('click', () => {
        idx = Number(b.dataset.pasoRol);
        pintar();
      }));
      const btnAnt = cuerpo.querySelector('#guia-ant');
      if (btnAnt) btnAnt.addEventListener('click', () => { idx -= 1; pintar(); });
      const btnIr = cuerpo.querySelector('#guia-ir-seccion');
      if (btnIr) {
        btnIr.addEventListener('click', () => {
          Modal.cerrar();
          location.hash = p.irA;
        });
      }
      cuerpo.querySelector('#guia-sig').addEventListener('click', () => {
        if (ultimo) Modal.cerrar();
        else { idx += 1; pintar(); }
      });
    };

    pintar();
  },
};

const Soporte = {
  CORREO: 'atestackdev@gmail.com',

  abrir() {
    const u = typeof estado !== 'undefined' ? estado.usuario : null;
    const asunto = encodeURIComponent(u
      ? `Soporte ConstruTrack · ${u.empresa} (${u.nombre})`
      : 'Soporte ConstruTrack · Consulta de acceso');
    const cuerpo = encodeURIComponent(u
      ? `Hola equipo de AteStackDev,\n\nEmpresa: ${u.empresa}\nUsuario: ${u.nombre} (${u.rol})\nDetalle de mi consulta:\n`
      : 'Hola equipo de AteStackDev,\n\nNecesito ayuda con ConstruTrack:\n');

    const modal = Modal.abrir('Contacto y soporte · AteStackDev', `
      <div class="soporte-contenedor">
        <div class="soporte-tarjeta-principal">
          <div class="soporte-icono-marca">${LOGO}</div>
          <div class="soporte-datos">
            <strong>Mesa de ayuda oficial · AteStackDev</strong>
            <span class="pequeno suave">Atención técnica, activación de empresas y soporte operativo.</span>
            <div class="soporte-correo-linea">
              <code class="codigo">${esc(this.CORREO)}</code>
              <button type="button" class="btn btn-enlace btn-chico" id="btn-copiar-soporte">Copiar correo</button>
            </div>
          </div>
        </div>

        <div class="soporte-acciones-rapidas">
          <a class="btn btn-primario" href="mailto:${this.CORREO}?subject=${asunto}&body=${cuerpo}">✉ Escribir correo a soporte</a>
          <button type="button" class="btn btn-secundario" id="btn-soporte-arqui">💬 Consultar a Arqui ahora</button>
        </div>

        <div class="soporte-faq">
          <div class="pequeno" style="font-weight:700;margin-bottom:6px">Respuestas rápidas frecuentes</div>
          <details class="soporte-item">
            <summary>No me llega el código de confirmación o enlace de clave</summary>
            <p class="pequeno suave">Revisa la carpeta de <strong>Spam o Promociones</strong>. En la pantalla de verificación o recuperación puedes pulsar <strong>«Reenviar correo»</strong> cada 30 segundos para emitir un código nuevo.</p>
          </details>
          <details class="soporte-item">
            <summary>¿Cómo creo una empresa o me uno con código CT-XXXX-XXXX?</summary>
            <p class="pequeno suave">Si eres gerente, pulsa <strong>«Crear empresa»</strong> en la pantalla inicial. Si eres supervisor o empleado, pide a tu gerente tu código único <code>CT-XXXX-XXXX</code> y úsalo al registrarte o desde el selector superior de empresas.</p>
          </details>
          <details class="soporte-item">
            <summary>La cámara o el GPS no se activan al marcar entrada</summary>
            <p class="pequeno suave">Verifica que hayas concedido los permisos de <strong>Cámara</strong> y <strong>Ubicación precisa</strong> a ConstruTrack (en Android: Ajustes → Aplicaciones → ConstruTrack → Permisos; en navegador: icono del candado junto a la dirección web).</p>
          </details>
        </div>

        <div class="acciones">
          <button type="button" class="btn btn-contorno" id="btn-soporte-tutorial">Ver tutorial de la app</button>
          <button type="button" class="btn btn-primario" data-cerrar>Cerrar</button>
        </div>
      </div>`);

    const btnCopiar = modal.querySelector('#btn-copiar-soporte');
    if (btnCopiar) {
      btnCopiar.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(this.CORREO);
          aviso('Correo copiado: ' + this.CORREO);
        } catch (e) {
          aviso('Correo de soporte: ' + this.CORREO);
        }
      });
    }

    const btnArqui = modal.querySelector('#btn-soporte-arqui');
    if (btnArqui) {
      btnArqui.addEventListener('click', () => {
        Modal.cerrar();
        if (typeof ChatUI !== 'undefined') ChatUI.abrirConPregunta();
      });
    }

    const btnTut = modal.querySelector('#btn-soporte-tutorial');
    if (btnTut) {
      btnTut.addEventListener('click', () => {
        Modal.cerrar();
        if (u) Tutorial.abrirGuiaPanel(u);
        else Tutorial.abrirModalBienvenida();
      });
    }
  },
};
