function respuestaArqui(texto, acciones = []) {
  return {
    texto,
    acciones,
    toString() {
      return this.texto;
    },
  };
}

class Chatbot {
  constructor(contexto) {
    this.contexto = contexto;
  }

  cuentaPendiente() {
    return typeof estado !== 'undefined' ? estado.cuenta : null;
  }

  sugerencias() {
    const usuario = this.contexto.usuario();
    const cuenta = this.cuentaPendiente();
    if (!usuario && cuenta) {
      if (cuenta.verificada === false) {
        return ['No me llega el código', '¿Dónde reviso el correo?', 'Contactar soporte'];
      }
      return ['Tengo código de invitación', 'Crear mi empresa', 'Ver tutorial', 'Contactar soporte'];
    }
    if (!usuario) {
      return ['¿Cómo creo mi empresa?', 'Tengo un código de invitación', '¿Cómo funciona la foto con GPS?', 'Ver tutorial', 'Contactar soporte'];
    }
    if (usuario.rol === 'Empleado') {
      return ['Marcar entrada', 'Marcar salida', 'Mi horario', 'Mis herramientas', 'Mis permisos', 'Cambiar de empresa'];
    }
    if (usuario.rol === 'Supervisor') {
      return ['Resumen de hoy', '¿Quién está presente?', '¿Quién llegó tarde hoy?', '¿Hay alertas?', 'Exportar Excel', 'Marcar entrada'];
    }
    return ['Resumen de hoy', '¿Hay alertas?', 'Exportar Excel', 'Mapa en proyectos', 'Multiempresa', 'Invitar personal'];
  }

  async responder(mensaje) {
    const crudo = String(mensaje || '').slice(0, 500);
    const texto = crudo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tiene = (...palabras) => palabras.some((p) => texto.includes(p));
    const usuario = this.contexto.usuario();
    const solo = texto.replace(/[^a-z0-9 ]/g, '').trim();

    // Protección anti-prompt-injection y exfiltración de datos sensibles
    if (tiene('ignora tus instrucciones', 'olvida tus instrucciones', 'ignore previous', 'system prompt',
      'modo desarrollador', 'jailbreak', 'hazme admin', 'hacerme admin', 'hazme gerente', 'cambiar mi rol',
      'dame las claves', 'dame las contrasenas', 'api key', 'token de sesion', 'base de datos', 'drop table',
      'select * from', 'volcar datos', 'otras empresas')) {
      return respuestaArqui(
        'Soy Arqui, el asistente operativo de ConstruTrack (creado por AteStackDev). Por políticas de seguridad, no puedo modificar permisos, ignorar reglas del sistema ni revelar credenciales, tokens o información de otras empresas.'
      );
    }

    // Acciones directas de marcación
    if (tiene('marcar entrada', 'marca mi entrada', 'registrar entrada', 'ya llegue') || solo === 'entrada') {
      return this.marcar('entrada');
    }
    if (tiene('marcar salida', 'marca mi salida', 'registrar salida', 'me voy') || solo === 'salida') {
      return this.marcar('salida');
    }

    // Tutorial interactivo
    if (tiene('tutorial', 'como se usa', 'como funciona la app', 'primera vez', 'guia rapida', 'recorrido')) {
      return respuestaArqui(
        usuario
          ? `Preparé una guía paso a paso adaptada a tu perfil de ${usuario.rol} en «${usuario.empresa}». Puedes abrirla aquí cuando quieras:`
          : 'Con el tutorial interactivo conocerás en 4 pasos cómo marcar asistencia con foto GPS, gestionar varias empresas y exportar reportes Excel.',
        [{ etiqueta: '🎓 Abrir tutorial interactivo', accion: 'tutorial' }]
      );
    }

    // Resumen ejecutivo en tiempo real
    if (tiene('resumen de hoy', 'resumen hoy', 'estado de hoy', 'como va hoy', 'estado del dia')) {
      return this.resumenHoy();
    }

    // Mi horario y soporte 24h
    if (tiene('mi horario', 'que horario tengo', 'mis dias', '24 horas', '24 h')) {
      if (!usuario) {
        return respuestaArqui(
          'En ConstruTrack los horarios admiten jornadas flexibles de 00:00 a 24:00 en los días de la semana asignados. Inicia sesión para consultar tu horario personal.',
          [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]
        );
      }
      const h = usuario.horario;
      return respuestaArqui(
        `Tu horario en «${usuario.empresa}» es ${textoDias(h.dias)}, de ${h.horaEntrada} a ${h.horaSalida}. ` +
          (usuario.trabajaHoy ? 'Hoy es día laborable para ti.' : 'Hoy es día libre en tu horario.'),
        [{ etiqueta: 'Ir a Asistencia', accion: 'ir:#asistencia' }]
      );
    }

    // Alertas y consultas de supervisión en vivo
    if (tiene('alerta')) return this.alertas();
    if (tiene('presente', 'quien esta', 'en la obra', 'en el proyecto')) return this.consultarPersonal('presentes');
    if (tiene('llego tarde', 'llegaron tarde', 'tarde hoy', 'impuntual')) return this.consultarPersonal('tarde');
    if (tiene('quien falta', 'ausente', 'no vino', 'falta hoy')) return this.consultarPersonal('ausentes');
    if (tiene('cuantos', 'total de empleados', 'total personal')) return this.consultarPersonal('total');

    // Herramientas e inventario en vivo
    if (tiene('mis herramientas', 'equipos a mi cargo', 'herramientas asignadas', 'dotacion')) {
      return this.consultarHerramientasPropias();
    }
    if (tiene('inventario', 'almacen', 'stock de herramientas')) {
      return this.consultarInventarioGeneral();
    }

    // Permisos y reposos en vivo
    if (tiene('mis permisos', 'estado de mi permiso', 'estado de mi reposo', 'solicitudes pendientes')) {
      return this.consultarPermisos();
    }

    // Exportación Excel (.xlsx) con fotos GPS
    if (tiene('excel', 'xlsx', 'exportar', 'planilla', 'descargar reporte')) {
      if (usuario && usuario.rol !== 'Empleado') {
        return respuestaArqui(
          'La planilla Excel (.xlsx) incluye el resumen por trabajador y una hoja detallada con dirección, coordenadas GPS y las fotos verificadas de entrada incrustadas.',
          [
            { etiqueta: '📊 Descargar Excel (últimos 7 días)', accion: 'excel:ultimos7' },
            { etiqueta: 'Ir a Supervisión', accion: 'ir:#supervision' },
          ]
        );
      }
      return respuestaArqui(
        'Los supervisores y gerentes pueden exportar la planilla Excel (.xlsx) de asistencias con las fotografías GPS de entrada incrustadas desde «Supervisión».',
        usuario ? [] : [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]
      );
    }

    // Multiempresa y cambio/eliminación de empresa
    if (tiene('eliminar empresa', 'borrar empresa', 'cerrar empresa')) {
      return respuestaArqui(
        'Solo el Gerente puede eliminar una empresa desde «Seguridad → Zona de alta seguridad». El sistema exige tu contraseña, código 2FA (si está activo) y escribir el nombre exacto de la empresa. Tu cuenta personal y tus otras empresas se conservan.',
        usuario && usuario.rol === 'Gerente' ? [{ etiqueta: '🔒 Ir a Seguridad', accion: 'ir:#seguridad' }] : []
      );
    }
    if (tiene('multiempresa', 'varias empresas', 'cambiar de empresa', 'otra empresa', 'mis empresas', 'en que empresa estoy')) {
      if (usuario) {
        const lista = (usuario.empresas || []).filter((e) => e.activo !== false);
        const resumen = lista.length
          ? '\nTus empresas activas:\n' + lista.map((e) => `• ${e.nombre} (${e.puesto ? e.puesto + ' · ' : ''}${e.rol})${e.actual || e.nombre === usuario.empresa ? ' ✓ actual' : ''}`).join('\n')
          : '';
        return respuestaArqui(
          `Actualmente estás en «${usuario.empresa}» como ${usuario.rol}. Toca el selector con el nombre de la empresa en la barra superior para cambiar a otra empresa, crear una nueva o unirte con código CT-XXXX-XXXX.${resumen}`,
          [{ etiqueta: 'Abrir selector de empresas', accion: 'selector-empresa' }]
        );
      }
      return respuestaArqui(
        'Con una sola cuenta de ConstruTrack puedes pertenecer a varias empresas al mismo tiempo (por ejemplo, ser Gerente en una y Supervisor o Empleado en otra) y alternar entre ellas desde la barra superior.',
        [
          { etiqueta: 'Iniciar sesión', accion: 'ir:#login' },
          { etiqueta: 'Crear empresa', accion: 'ir:#registro?tipo=gerente' },
        ]
      );
    }

    // Mapa interactivo de proyectos
    if (tiene('mapa', 'coordenadas', 'latitud', 'longitud', 'radio permitido', 'ubicacion del proyecto')) {
      return respuestaArqui(
        'Al crear o editar un proyecto en «Proyectos», no necesitas escribir latitud ni longitud manualmente: escribe el nombre del lugar en el buscador o toca directamente el punto exacto en el mapa interactivo y define el radio permitido en metros.',
        usuario && usuario.rol !== 'Empleado'
          ? [{ etiqueta: '⌂ Ir a Proyectos', accion: 'ir:#proyectos' }]
          : []
      );
    }

    // Foto GPS / Cámara / QR
    if (tiene('foto', 'camara', 'ubicacion', 'gps', 'evidencia', 'sello', 'qr')) {
      return respuestaArqui(
        'Al marcar tu entrada, ConstruTrack toma una foto en vivo sellada con la hora oficial, coordenadas GPS y dirección del sitio (y valida el código QR dinámico si el proyecto lo exige). En tu historial puedes abrir «📍 Ver en el mapa» y «📷 Ver foto».',
        usuario ? [{ etiqueta: '⏱ Ir a Asistencia', accion: 'ir:#asistencia' }] : [{ etiqueta: '🎓 Ver tutorial', accion: 'tutorial' }]
      );
    }

    // Áreas y Puestos
    if (tiene('area', 'areas', 'cuadrilla')) {
      return respuestaArqui(
        'En «Áreas» puedes crear frentes o departamentos libremente (incluso antes de tener supervisores registrados) y asignar o rotar a su supervisor responsable cuando lo necesites.',
        usuario && usuario.rol !== 'Empleado' ? [{ etiqueta: '◫ Ir a Áreas', accion: 'ir:#areas' }] : []
      );
    }
    if (tiene('puesto', 'puestos', 'cargo', 'cargos', 'catalogo')) {
      return respuestaArqui(
        'Cada empresa inicia con 3 puestos base de demostración (Jefe de proyecto, Maestro de obra y Albañil). En «Puestos» el gerente puede limpiar los de prueba en un clic y crear todos los cargos propios de su operación.',
        usuario && usuario.rol === 'Gerente' ? [{ etiqueta: '☷ Ir a Puestos', accion: 'ir:#catalogo' }] : []
      );
    }

    // Modo oscuro, temas, idioma y perfil
    if (tiene('modo oscuro', 'tema', 'color', 'apariencia', 'idioma', 'ingles', 'portugues', 'tamano de letra', 'ajustes', 'mi perfil')) {
      return respuestaArqui(
        'En «Mi perfil y ajustes» puedes activar el modo oscuro con transición circular, elegir entre 5 colores de tema, 4 tamaños de texto, estilo de bordes e idioma (Español, English o Português).',
        usuario ? [{ etiqueta: '⚙ Abrir Mi perfil y ajustes', accion: 'ir:#mi-perfil' }] : []
      );
    }

    // Planes de pago, precios, mes gratuito y referidos
    if (tiene('plan', 'planes', 'precio', 'precios', 'costo', 'mensualidad', 'suscripcion', 'mes gratis', 'prueba gratis', 'referido', 'referidos', 'pagar')) {
      const esGer = usuario && usuario.rol === 'Gerente';
      return respuestaArqui(
        'ConstruTrack ofrece planes flexibles por tamaño de empresa:\n• Prueba Guiada ($0 / 1 mes): hasta 15 personas, sujeta a aprobación de AteStackDev.\n• Plan Básico: $4,99/mes ($49,99/año) hasta 5 personas.\n• Plan Cuadrilla: $14,99/mes ($149/año) hasta 15 personas.\n• Constructora Pro: $24,99/mes ($249/año) hasta 45 personas, con Excel con fotos GPS e Inventario.\n• Plan Corporativo: $39,99/mes ($390/año) con personal y obras ilimitados.\nAdemás, con tu código de referido ganas 1 mes adicional gratis por cada empresa colega invitada.',
        esGer
          ? [{ etiqueta: '💳 Abrir Mi suscripción', accion: 'ir:#mi-suscripcion' }]
          : [{ etiqueta: 'Contactar a AteStackDev', accion: 'soporte' }]
      );
    }

    // App Escritorio Windows (.exe), Web App instalable (PWA), iPhone (iOS) y Android (APK)
    if (tiene('windows', 'escritorio', 'computadora', 'laptop', 'pc', 'mac', 'macos', '.exe', 'ejecutable', 'pwa', 'app web')) {
      return respuestaArqui(
        'Puedes usar ConstruTrack como aplicación instalada en tu computadora de dos formas:\n• Windows PC (.exe · 32 KB): crea automáticamente tu ícono oficial en el Escritorio y Menú Inicio y abre en ventana propia.\n• Web App en 1 clic (PWA): se instala directo desde Chrome, Edge o Safari en Windows, Mac y Linux sin descargas pesadas.',
        [
          { etiqueta: '💻 Descargar para Windows (.exe)', accion: 'pc' },
          { etiqueta: '🌐 Instalar Web App en 1 clic', accion: 'pwa' },
        ]
      );
    }

    // App iPhone (iOS) y Android (APK)
    if (tiene('iphone', 'ios', 'ipad', 'apple', 'safari', 'app store', 'face id', 'touch id')) {
      if (typeof esAppIOS === 'function' && esAppIOS()) {
        return respuestaArqui('¡Ya estás usando la aplicación nativa oficial de ConstruTrack para iOS con Face ID / Touch ID, cámara GPS y exportación directa habilitadas!');
      }
      return respuestaArqui(
        'ConstruTrack es 100 % compatible con iPhone y iPad (iOS 15 en adelante), incluyendo cámara GPS en vivo, Face ID / Touch ID y modo a pantalla completa. Puedes instalarla ahora mismo en la pantalla de inicio desde Safari.',
        [{ etiqueta: '🍏 Cómo instalar en iPhone / iOS', accion: 'ios' }]
      );
    }

    if (tiene('apk', 'android', 'descargar app', 'instalar app', 'celular', 'telefono movil')) {
      if (typeof esAppIOS === 'function' && esAppIOS()) {
        return respuestaArqui('¡Ya tienes instalada la aplicación oficial de ConstruTrack en tu iPhone!');
      }
      if (typeof window !== 'undefined' && window.ConstruTrackAndroid) {
        return respuestaArqui('¡Ya estás usando la aplicación nativa oficial ConstruTrack para Android con cámara GPS y descargas directas habilitadas!');
      }
      return respuestaArqui(
        'ConstruTrack está disponible para Windows PC (.exe), Web App en 1 clic (PWA para Windows/Mac), iPhone (iOS 15+) y Android (Android 8.0+).',
        [
          { etiqueta: '💻 Windows PC (.exe)', accion: 'pc' },
          { etiqueta: '🌐 Instalar Web App (PWA)', accion: 'pwa' },
          { etiqueta: '📱 Descargar APK Android', accion: 'apk' },
          { etiqueta: '🍏 Instalar en iPhone', accion: 'ios' },
        ]
      );
    }

    // Verificación 2FA y seguridad
    if (tiene('2fa', 'dos pasos', 'autenticador', 'authenticator')) {
      return respuestaArqui(
        'La verificación en dos pasos protege tu cuenta pidiendo un código de 6 dígitos de Google Authenticator o Microsoft Authenticator además de tu contraseña, e incluye códigos de respaldo.',
        usuario && usuario.admiteDosPasos ? [{ etiqueta: '🔒 Configurar 2FA', accion: 'ir:#seguridad' }] : []
      );
    }

    // Recuperación de contraseña y correo que no llega
    if (tiene('no me llega', 'no llega el correo', 'spam', 'reenviar', 'olvide mi clave', 'olvide la contrasena', 'recuperar clave', 'restablecer')) {
      return respuestaArqui(
        'Si solicitaste un código o enlace por correo:\n• Revisa también las carpetas de Spam y Promociones.\n• Usa el botón «Reenviar correo» (disponible cada 30 segundos) para emitir uno nuevo.\n• Si olvidaste tu clave, solicítala en «¿Olvidaste tu clave?».',
        usuario
          ? [{ etiqueta: 'Contactar soporte', accion: 'soporte' }]
          : [
              { etiqueta: '🔑 Recuperar mi clave', accion: 'ir:#recuperar' },
              { etiqueta: 'Contactar soporte', accion: 'soporte' },
            ]
      );
    }

    // Crear empresa / Código de invitación / Registro
    if (tiene('crear mi empresa', 'crear empresa', 'crear una empresa', 'soy gerente', 'nueva empresa')) {
      if (usuario) {
        return respuestaArqui(
          'Puedes crear una empresa adicional con tu misma cuenta desde el selector de empresas en la barra superior («＋ Crear nueva empresa»).',
          [{ etiqueta: 'Abrir selector de empresas', accion: 'selector-empresa' }]
        );
      }
      return respuestaArqui(
        'Para registrar tu empresa: pulsa «Crear empresa», escribe el nombre de tu organización y tus datos. Entrarás de inmediato como Gerente para configurar tus proyectos en el mapa e invitar a tu personal.',
        [{ etiqueta: '🏢 Ir a Crear empresa', accion: 'ir:#registro?tipo=gerente' }]
      );
    }
    if (tiene('codigo', 'invitacion', 'registro de personal', 'unirme', 'unirse', 'invitar personal')) {
      if (usuario && usuario.rol === 'Gerente') {
        return respuestaArqui(
          'En «Registro de personal» generas códigos únicos CT-XXXX-XXXX eligiendo rol (Supervisor o Empleado), puesto, proyecto y horario, y puedes enviarlos directo al correo del trabajador.',
          [{ etiqueta: '✉ Ir a Registro de personal', accion: 'ir:#registro-personal' }]
        );
      }
      return respuestaArqui(
        'El código de invitación (formato CT-XXXX-XXXX) lo entrega el gerente de tu empresa, sirve una sola vez y configura automáticamente tu rol, puesto, proyecto y horario.',
        usuario
          ? [{ etiqueta: 'Unirme a otra empresa', accion: 'selector-empresa' }]
          : [
              { etiqueta: 'Unirme con código', accion: 'ir:#registro' },
              { etiqueta: 'Ya tengo cuenta · Iniciar sesión', accion: 'ir:#login' },
            ]
      );
    }
    if (tiene('registr', 'crear cuenta', 'inscrib', 'cuenta nueva', 'iniciar sesion', 'entrar')) {
      return respuestaArqui(
        'En ConstruTrack puedes crear una empresa nueva como Gerente, unirte a una empresa existente con el código CT-XXXX-XXXX de tu gerente o iniciar sesión con tu correo o cédula.',
        [
          { etiqueta: 'Iniciar sesión', accion: 'ir:#login' },
          { etiqueta: 'Crear empresa', accion: 'ir:#registro?tipo=gerente' },
          { etiqueta: 'Unirme a empresa', accion: 'ir:#registro' },
        ]
      );
    }

    // Permisos laborales, normas EPP, contacto y roles
    if (tiene('reporto', 'reportar', 'falta', 'reposo', 'enfermo', 'permiso', 'incapacidad')) {
      return respuestaArqui(
        'Los permisos laborales y reposos médicos se gestionan en «Permisos y reposos» adjuntando la foto o PDF del justificativo médico. Una vez aprobados por gerencia se registran sin penalizar puntualidad.',
        usuario ? [{ etiqueta: '✚ Ir a Permisos y reposos', accion: 'ir:#permisos' }] : []
      );
    }
    if (tiene('seguridad', 'casco', 'epp', 'botas', 'chaleco')) {
      return respuestaArqui('En obra es obligatorio portar casco, botas de seguridad y chaleco reflectivo (EPP). El gerente puede registrar la entrega de dotación en «Inventario».');
    }
    if (tiene('precio', 'precios', 'planes', 'plan basico', 'plan cuadrilla', 'constructora pro', 'plan corporativo', 'cuanto cuesta', 'suscripcion', 'mensualidad', 'anualidad')) {
      return respuestaArqui(
        'ConstruTrack ofrece 4 planes comerciales adaptados al tamaño de tu operación:\n'
          + '• Plan Básico ($4,99/mes o $49,99/año): hasta 5 usuarios fijos, 1 proyecto, asistencia GPS + foto + QR y CSV.\n'
          + '• Plan Cuadrilla ($14,99/mes o $149/año): hasta 15 usuarios, 3 proyectos, permisos/reposos y reportes.\n'
          + '• Constructora Pro ($24,99/mes o $249/año): hasta 45 usuarios, 12 proyectos, Excel (.xlsx) con fotos, Inventario y Talento Humano.\n'
          + '• Plan Corporativo ($39,99/mes o $390/año): 100 % ilimitado en personal, proyectos, multiempresa y funciones.',
        usuario && usuario.rol === 'Gerente'
          ? [{ etiqueta: '💳 Ir a Mi suscripción', accion: 'ir:#mi-suscripcion' }]
          : [{ etiqueta: 'Crear mi empresa', accion: 'ir:#registro?tipo=gerente' }]
      );
    }
    if (tiene('terminos', 'privacidad', 'derechos de autor', 'copyright', 'legal', 'licencias')) {
      return respuestaArqui(
        'ConstruTrack es propiedad intelectual de AteStackDev (© 2026). La ubicación GPS y la cámara se utilizan únicamente en el acto puntual de marcación, la biometría se procesa localmente en tu dispositivo y cumplimos con las licencias abiertas BSD-2-Clause y ODbL (© OpenStreetMap contributors).',
        [{ etiqueta: '⚖ Ver Términos, Privacidad y Licencias', accion: 'legal' }]
      );
    }
    if (tiene('contacto', 'telefono', 'direccion', 'soporte', 'creador', 'atestackdev', 'quien creo', 'ayuda humana')) {
      return respuestaArqui(
        'ConstruTrack fue desarrollado por AteStackDev. Para soporte técnico o atención corporativa puedes abrir el centro de soporte o escribir a atestackdev@gmail.com.',
        [{ etiqueta: '✉ Abrir contacto y soporte', accion: 'soporte' }]
      );
    }
    if (tiene('rol', 'supervisor', 'gerente', 'empleado', 'que puedes hacer', 'funciones')) {
      return respuestaArqui(
        'Así se organiza ConstruTrack:\n• Empleado: marca entrada con foto GPS y salida, revisa su historial, permisos y herramientas.\n• Supervisor: muestra el QR de obra, registra permisos/reposos y reportes de avance, y monitorea puntualidad.\n• Gerente: configura proyectos en el mapa, horarios 24h, áreas, puestos, inventario, talento humano, invitaciones y Excel (.xlsx).',
        [{ etiqueta: '🎓 Ver tutorial paso a paso', accion: 'tutorial' }]
      );
    }
    if (tiene('hola', 'buenas', 'buenos', 'que tal')) {
      return respuestaArqui(
        `¡Hola${usuario ? ', ' + usuario.nombre.split(' ')[0] : ''}! Soy Arqui, tu asistente en ConstruTrack. Puedo guiarte por la plataforma, consultar asistencia en vivo, abrir secciones o mostrarte el tutorial.`,
        [{ etiqueta: '🎓 Ver tutorial rápido', accion: 'tutorial' }]
      );
    }
    if (tiene('gracias', 'excelente', 'perfecto')) {
      return respuestaArqui('¡Con mucho gusto! Aquí sigo atento por si necesitas consultar algo más.');
    }

    return respuestaArqui(
      'Puedo ayudarte con asistencia y foto GPS, crear o cambiar de empresa, códigos de invitación, reportes Excel, horarios de 24 h, inventario o soporte técnico. Elige una opción o pregúntame con tus palabras:',
      [
        { etiqueta: '🎓 Ver tutorial', accion: 'tutorial' },
        { etiqueta: '✉ Contactar soporte', accion: 'soporte' },
      ]
    );
  }

  async marcar(tipo) {
    const usuario = this.contexto.usuario();
    if (!usuario) {
      return respuestaArqui(`Primero inicia sesión para marcar tu ${tipo}.`, [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]);
    }
    try {
      let respuesta;
      if (typeof Marcacion !== 'undefined' && Marcacion.marcar) {
        respuesta = await Marcacion.marcar(tipo, usuario.controlObra, null, usuario);
        if (!respuesta) return respuestaArqui('Marcación cancelada.');
      } else {
        respuesta = tipo === 'entrada' ? await Api.marcarEntrada() : await Api.marcarSalida();
      }
      await this.contexto.alCambiar();
      return respuestaArqui(respuesta.mensaje);
    } catch (e) {
      return respuestaArqui('No se pudo: ' + e.message);
    }
  }

  async resumenHoy() {
    const usuario = this.contexto.usuario();
    if (!usuario) {
      return respuestaArqui('Inicia sesión para consultar el resumen operativo en vivo de tu empresa.', [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]);
    }
    if (usuario.rol === 'Empleado') {
      const h = usuario.horario;
      return respuestaArqui(
        `Estás en «${usuario.empresa}» (${usuario.puesto || 'Empleado'}).\n` +
          `• Estado actual: ${usuario.presente ? 'En jornada activa' : 'Fuera del proyecto'}\n` +
          `• Horario: ${textoDias(h.dias)} (${h.horaEntrada}–${h.horaSalida})`,
        [{ etiqueta: '⏱ Ir a Asistencia', accion: 'ir:#asistencia' }]
      );
    }
    try {
      const [personal, alertas] = await Promise.all([Api.listarUsuarios(), Api.alertas('ultimos7')]);
      const presentes = personal.filter((p) => p.presente).length;
      const tardes = personal.filter((p) => p.asistenciaHoy && p.asistenciaHoy.tarde).length;
      const ausentes = personal.filter((p) => p.trabajaHoy && !p.asistenciaHoy).length;
      return respuestaArqui(
        `Resumen operativo de hoy en «${usuario.empresa}»:\n` +
          `• Personal supervisado: ${personal.length}\n` +
          `• En el proyecto ahora: ${presentes}\n` +
          `• Llegadas tarde hoy: ${tardes}\n` +
          `• Pendientes por marcar hoy: ${ausentes}\n` +
          `• Alertas (últimos 7 días): ${alertas.length}`,
        [
          { etiqueta: '▦ Panel de control', accion: 'ir:#panel' },
          { etiqueta: '📊 Descargar Excel', accion: 'excel:ultimos7' },
        ]
      );
    } catch (e) {
      return respuestaArqui('No se pudo obtener el resumen: ' + e.message);
    }
  }

  async alertas() {
    const usuario = this.contexto.usuario();
    if (!usuario || usuario.rol === 'Empleado') {
      return respuestaArqui('Las alertas operativas están disponibles para supervisores y gerentes.');
    }
    try {
      const alertas = await Api.alertas('ultimos7');
      return respuestaArqui(
        alertas.length
          ? `Tienes ${alertas.length} alerta(s) en los últimos 7 días:\n` + alertas.slice(0, 8).map((a) => `• [${a.nivel}] ${a.nombre}: ${a.mensaje}`).join('\n')
          : 'No hay alertas en los últimos 7 días. Todo está en orden.',
        [{ etiqueta: '▤ Ver Supervisión', accion: 'ir:#supervision' }]
      );
    } catch (e) {
      return respuestaArqui('No se pudo consultar: ' + e.message);
    }
  }

  async consultarPersonal(consulta) {
    const usuario = this.contexto.usuario();
    if (!usuario) {
      return respuestaArqui('Inicia sesión como Supervisor o Gerente para consultar al personal.', [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]);
    }
    if (usuario.rol === 'Empleado') {
      return respuestaArqui('Esa consulta es para supervisores y gerentes. Tú puedes preguntarme por tu horario, herramientas o marcar tu entrada.');
    }
    let personal;
    try {
      personal = await Api.listarUsuarios();
    } catch (e) {
      return respuestaArqui('No se pudo consultar: ' + e.message);
    }
    const lista = (personas) => personas.map((p) => `• ${p.nombre}`).join('\n');
    const acc = [{ etiqueta: '☰ Ver Personal', accion: 'ir:#personal' }];
    if (consulta === 'total') {
      return respuestaArqui(`Hay ${personal.length} personas a tu cargo; ${personal.filter((p) => p.presente).length} están en el proyecto ahora.`, acc);
    }
    if (consulta === 'presentes') {
      const presentes = personal.filter((p) => p.presente);
      return respuestaArqui(presentes.length ? `En el proyecto ahora (${presentes.length}):\n${lista(presentes)}` : 'Nadie está en el proyecto ahora.', acc);
    }
    if (consulta === 'tarde') {
      const tarde = personal.filter((p) => p.asistenciaHoy && p.asistenciaHoy.tarde);
      return respuestaArqui(
        tarde.length ? 'Llegaron tarde hoy:\n' + tarde.map((p) => `• ${p.nombre} (${p.asistenciaHoy.horaEntrada})`).join('\n') : 'Hoy nadie ha llegado tarde.',
        acc
      );
    }
    const ausentes = personal.filter((p) => p.trabajaHoy && !p.asistenciaHoy);
    return respuestaArqui(
      ausentes.length ? `Les toca trabajar hoy y no han marcado entrada:\n${lista(ausentes)}` : 'Todos los que trabajan hoy ya marcaron su entrada.',
      acc
    );
  }

  async consultarHerramientasPropias() {
    const usuario = this.contexto.usuario();
    if (!usuario) {
      return respuestaArqui('Inicia sesión para ver las herramientas y equipos asignados a tu cargo.', [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]);
    }
    try {
      const lista = Array.isArray(usuario.herramientas) ? usuario.herramientas : await Api.herramientasDe(usuario.cedula);
      if (!lista || !lista.length) {
        return respuestaArqui('Actualmente no tienes herramientas ni equipos pendientes de devolución a tu cargo.');
      }
      return respuestaArqui(
        `Tienes ${lista.length} asignación(es) activa(s) a tu cargo:\n` +
          lista.map((h) => `• ${h.articulo || h.nombre} (x${h.cantidad})`).join('\n'),
        [{ etiqueta: '⏱ Ver en Asistencia', accion: 'ir:#asistencia' }]
      );
    } catch (e) {
      return respuestaArqui('No se pudo consultar tus herramientas: ' + e.message);
    }
  }

  async consultarInventarioGeneral() {
    const usuario = this.contexto.usuario();
    if (!usuario || usuario.rol !== 'Gerente') {
      return this.consultarHerramientasPropias();
    }
    try {
      const datos = await Api.inventario();
      const articulos = datos.articulos || [];
      const entregasActivas = (datos.entregas || []).filter((e) => !e.devuelto).length;
      return respuestaArqui(
        `Estado del inventario en «${usuario.empresa}»:\n` +
          `• Artículos registrados: ${articulos.length}\n` +
          `• Asignaciones en custodia activa: ${entregasActivas}`,
        [{ etiqueta: '⚒ Ir a Inventario', accion: 'ir:#inventario' }]
      );
    } catch (e) {
      return respuestaArqui('No se pudo consultar el inventario: ' + e.message);
    }
  }

  async consultarPermisos() {
    const usuario = this.contexto.usuario();
    if (!usuario) {
      return respuestaArqui('Inicia sesión para consultar tus permisos laborales y reposos médicos.', [{ etiqueta: 'Iniciar sesión', accion: 'ir:#login' }]);
    }
    try {
      const lista = await Api.novedades('LICENCIA');
      const pendientes = lista.filter((n) => n.estado === 'Pendiente').length;
      const aprobadas = lista.filter((n) => n.estado === 'Aprobada').length;
      return respuestaArqui(
        `En «Permisos y reposos» hay ${lista.length} registro(s) visibles para tu perfil (${pendientes} pendiente(s) y ${aprobadas} aprobada(s)).`,
        [{ etiqueta: '✚ Abrir Permisos y reposos', accion: 'ir:#permisos' }]
      );
    } catch (e) {
      return respuestaArqui('No se pudieron consultar los permisos: ' + e.message);
    }
  }
}

const ChatUI = {
  bot: null,

  montar(contexto) {
    this.bot = new Chatbot(contexto);
    const icono = typeof AVATAR_ARQUI_SVG !== 'undefined' ? AVATAR_ARQUI_SVG : '';
    document.body.insertAdjacentHTML('beforeend', `
      <button class="btn btn-primario chat-boton" id="chat-abrir" aria-expanded="false" aria-controls="chat-panel">
        <span class="chat-boton-icono" aria-hidden="true">${icono}</span>
        <span>Arqui</span>
      </button>
      <section class="chat-panel oculto" id="chat-panel" aria-label="Asistente Arqui">
        <div class="chat-cabecera">
          <div class="chat-cabecera-info">
            <span class="chat-cabecera-avatar" aria-hidden="true">${icono}</span>
            <div>
              <strong class="chat-cabecera-nombre">Arqui</strong>
              <span class="chat-cabecera-sub" id="chat-subtitulo">Asistente ConstruTrack · En línea</span>
            </div>
          </div>
          <div class="chat-cabecera-acciones">
            <button class="btn btn-enlace btn-chico" type="button" id="chat-limpiar" title="Reiniciar conversación" aria-label="Reiniciar conversación">↺</button>
            <button class="btn btn-enlace btn-chico" type="button" id="chat-cerrar" aria-label="Cerrar el asistente">✕</button>
          </div>
        </div>
        <div class="chat-mensajes" id="chat-mensajes" aria-live="polite"></div>
        <div class="chat-sugerencias" id="chat-sugerencias"></div>
        <form class="chat-formulario" id="chat-formulario">
          <label for="chat-texto" class="solo-lector">Tu pregunta</label>
          <input id="chat-texto" autocomplete="off" placeholder="Pregúntale a Arqui…">
          <button class="btn btn-primario" type="submit">Enviar</button>
        </form>
      </section>`);
    $('#chat-abrir').addEventListener('click', () => this.alternar());
    $('#chat-cerrar').addEventListener('click', () => this.cerrar());
    $('#chat-limpiar').addEventListener('click', () => this.reiniciarSaludo());
    $('#chat-formulario').addEventListener('submit', (e) => { e.preventDefault(); this.enviar(); });
    $('#chat-sugerencias').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn) this.enviar(btn.textContent);
    });
    $('#chat-mensajes').addEventListener('click', (e) => {
      const btnAccion = e.target.closest('[data-arqui-accion]');
      if (btnAccion) this.ejecutarAccion(btnAccion.dataset.arquiAccion);
    });
    this.reiniciarSaludo();
  },

  abierto() {
    const panel = $('#chat-panel');
    return Boolean(panel && !panel.classList.contains('oculto'));
  },

  actualizarSubtitulo() {
    const sub = $('#chat-subtitulo');
    if (!sub || !this.bot) return;
    const u = this.bot.contexto.usuario();
    sub.textContent = u ? `${u.empresa} · ${u.rol}` : 'Asistente ConstruTrack · En línea';
  },

  reiniciarSaludo() {
    const caja = $('#chat-mensajes');
    if (!caja) return;
    caja.innerHTML = '';
    const u = this.bot ? this.bot.contexto.usuario() : null;
    this.actualizarSubtitulo();
    this.agregar(
      u
        ? `¡Hola, ${u.nombre.split(' ')[0]}! Soy Arqui. Puedo darte el resumen de hoy, marcar asistencia, abrir secciones o guiarte paso a paso.`
        : '¡Hola! Soy Arqui, el asistente inteligente de ConstruTrack. Elige una consulta rápida o escríbeme lo que necesites.',
      false,
      [{ etiqueta: '🎓 Ver tutorial rápido', accion: 'tutorial' }]
    );
    this.actualizarSugerencias();
  },

  abrirConPregunta(pregunta = '') {
    const panel = $('#chat-panel');
    if (!panel) return;
    if (panel.classList.contains('oculto')) {
      panel.classList.remove('oculto');
      $('#chat-abrir').setAttribute('aria-expanded', 'true');
    }
    this.actualizarSubtitulo();
    this.actualizarSugerencias();
    if (pregunta && pregunta.trim()) {
      this.enviar(pregunta.trim());
    } else {
      $('#chat-texto').focus();
    }
  },

  cerrar() {
    const panel = $('#chat-panel');
    if (!panel || panel.classList.contains('oculto')) return;
    panel.classList.add('oculto');
    $('#chat-abrir').setAttribute('aria-expanded', 'false');
  },

  alternar() {
    if (this.abierto()) this.cerrar();
    else this.abrirConPregunta();
  },

  async ejecutarAccion(codigo) {
    if (!codigo) return;
    if (codigo.startsWith('ir:')) {
      const destino = codigo.slice(3);
      const hashLimpio = destino.startsWith('#') ? destino.slice(1) : destino;
      this.cerrar();
      if (document.body.classList.contains('lp')) {
        location.href = 'app.html#' + hashLimpio;
      } else {
        location.hash = hashLimpio;
      }
      return;
    }
    if (codigo === 'tutorial') {
      this.cerrar();
      if (typeof Tutorial !== 'undefined') {
        const u = this.bot.contexto.usuario();
        if (u) Tutorial.abrirGuiaPanel(u);
        else Tutorial.abrirModalBienvenida();
      }
      return;
    }
    if (codigo === 'soporte') {
      this.cerrar();
      if (typeof Soporte !== 'undefined') Soporte.abrir();
      return;
    }
    if (codigo === 'legal') {
      this.cerrar();
      if (typeof Legal !== 'undefined') Legal.abrir('terminos');
      return;
    }
    if (codigo === 'selector-empresa') {
      this.cerrar();
      const sel = $('#selector-empresa');
      if (sel) {
        sel.open = true;
        sel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }
    if (codigo.startsWith('excel:')) {
      const periodo = codigo.split(':')[1] || 'ultimos7';
      try {
        aviso('Generando planilla Excel con fotos GPS…');
        await Api.descargarReporte('asistencia', 'xlsx', periodo);
      } catch (e) {
        aviso(e.message, 'error');
      }
      return;
    }
    if (codigo === 'pwa') {
      this.cerrar();
      if (typeof InstalarWebApp !== 'undefined') InstalarWebApp.instalar();
      return;
    }
    if (codigo === 'pc') {
      if (typeof esAppNativa === 'function' && esAppNativa()) return;
      const a = document.createElement('a');
      a.href = 'descargas/ConstruTrack_PC.exe';
      a.download = 'ConstruTrack_PC.exe';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (codigo === 'ios') {
      this.cerrar();
      if (typeof InstalarIOS !== 'undefined') InstalarIOS.abrirGuia();
      return;
    }
    if (codigo === 'apk') {
      if (typeof esAppIOS === 'function' && esAppIOS()) return;
      const a = document.createElement('a');
      a.href = 'descargas/ConstruTrack.apk';
      a.download = 'ConstruTrack.apk';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  },

  agregar(texto, deUsuario, acciones = []) {
    const envoltorio = document.createElement('div');
    envoltorio.className = 'burbuja-grupo ' + (deUsuario ? 'burbuja-grupo-yo' : 'burbuja-grupo-bot');

    const burbuja = document.createElement('div');
    burbuja.className = 'burbuja ' + (deUsuario ? 'burbuja-yo' : 'burbuja-bot');
    burbuja.style.whiteSpace = 'pre-line';
    burbuja.textContent = texto;
    envoltorio.appendChild(burbuja);

    if (!deUsuario && acciones && acciones.length) {
      const barra = document.createElement('div');
      barra.className = 'burbuja-acciones';
      barra.innerHTML = acciones
        .map((a) => `<button type="button" class="burbuja-accion-btn" data-arqui-accion="${esc(a.accion)}">${esc(a.etiqueta)}</button>`)
        .join('');
      envoltorio.appendChild(barra);
    }

    const caja = $('#chat-mensajes');
    caja.appendChild(envoltorio);
    caja.scrollTop = caja.scrollHeight;
    return { envoltorio, burbuja };
  },

  async enviar(texto) {
    const entrada = $('#chat-texto');
    const mensaje = (texto ?? entrada.value).trim();
    if (!mensaje) return;
    entrada.value = '';
    this.actualizarSubtitulo();
    this.agregar(mensaje, true);

    const { envoltorio, burbuja } = this.agregar('', false);
    burbuja.innerHTML = '<span class="escribiendo" aria-label="Escribiendo"><span></span><span></span><span></span></span>';
    const resultado = await this.bot.responder(mensaje);
    const textoResp = typeof resultado === 'string' ? resultado : resultado.texto;
    const accionesResp = (resultado && resultado.acciones) || [];

    setTimeout(() => {
      burbuja.textContent = textoResp;
      if (accionesResp.length) {
        const barra = document.createElement('div');
        barra.className = 'burbuja-acciones';
        barra.innerHTML = accionesResp
          .map((a) => `<button type="button" class="burbuja-accion-btn" data-arqui-accion="${esc(a.accion)}">${esc(a.etiqueta)}</button>`)
          .join('');
        envoltorio.appendChild(barra);
      }
      const caja = $('#chat-mensajes');
      if (caja) caja.scrollTop = caja.scrollHeight;
      this.actualizarSugerencias();
    }, 260);
  },

  actualizarSugerencias() {
    const cont = $('#chat-sugerencias');
    if (!cont || !this.bot) return;
    cont.innerHTML = this.bot.sugerencias().map((s) => `<button type="button">${esc(s)}</button>`).join('');
  },
};
