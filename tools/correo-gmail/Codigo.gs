/**
 * ConstruTrack · Servicio oficial de envío de correos de AteStackDev (atestackdev@gmail.com).
 *
 * IMPORTANTE — Cómo desvincular tu correo personal anterior y activar atestackdev@gmail.com:
 *   1. En tu cuenta de Google PERSONAL anterior: abre https://script.google.com, entra al proyecto viejo de ConstruTrack,
 *      ve a «Implementar → Gestionar implementaciones → Archivar» (o elimina ese proyecto). Con eso tu correo personal
 *      queda 100 % desvinculado.
 *   2. Inicia sesión en https://script.google.com con la cuenta oficial: atestackdev@gmail.com
 *   3. Crea un «Nuevo proyecto», pega todo este código, cambia CLAVE por una frase larga y secreta, y pulsa «Implementar →
 *      Nueva implementación → Aplicación web»:
 *        - Ejecutar como: Yo (atestackdev@gmail.com)
 *        - Quién tiene acceso: Cualquier usuario
 *   4. Copia la URL que termina en /exec y configúrala en tus variables de entorno (Render o Docker):
 *        GMAIL_SCRIPT_URL   = la URL /exec nueva de atestackdev@gmail.com
 *        GMAIL_SCRIPT_CLAVE = la CLAVE secreta que definiste abajo
 *
 * Nota: Ya NO se solicitan permisos de Google Drive porque todos los documentos y fotos GPS verificadas ahora se almacenan
 * directamente en la base de datos propia PostgreSQL de ConstruTrack.
 */
const CLAVE = 'CAMBIA-ESTA-FRASE-POR-UNA-LARGA-Y-SECRETA-ATESTACKDEV';
const NOMBRE_REMITENTE = 'ConstruTrack · AteStackDev';
const CORREO_CONTACTO = 'atestackdev@gmail.com';

function doPost(e) {
  try {
    const datos = JSON.parse(e.postData.contents);
    if (!datos.clave || String(datos.clave).trim() !== CLAVE.trim()) {
      return responder({ ok: false, error: 'Clave incorrecta (verifica que GMAIL_SCRIPT_CLAVE coincida exactamente con CLAVE en Codigo.gs)' });
    }
    const accion = datos.accion || 'correo';
    if (accion === 'correo') return enviarCorreo(datos);
    return responder({ ok: false, error: 'Acción no habilitada (los adjuntos ahora viven en PostgreSQL): ' + accion });
  } catch (error) {
    return responder({ ok: false, error: String((error && error.message) || error) });
  }
}

function enviarCorreo(datos) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.para || '')) {
    return responder({ ok: false, error: 'Correo de destino no válido' });
  }
  MailApp.sendEmail({
    to: datos.para,
    subject: String(datos.asunto || 'Notificación de ConstruTrack').slice(0, 200),
    htmlBody: String(datos.html || ''),
    body: String(datos.texto || ''),
    name: NOMBRE_REMITENTE,
    replyTo: CORREO_CONTACTO,
  });
  return responder({ ok: true, restantes: MailApp.getRemainingDailyQuota() });
}

/** Ejecútala una vez desde el editor con atestackdev@gmail.com para autorizar únicamente el envío de correos. */
function autorizar() {
  MailApp.getRemainingDailyQuota();
}

/** Prueba rápida desde el editor: Ejecutar → probar (envía un correo de prueba a atestackdev@gmail.com). */
function probar() {
  MailApp.sendEmail({
    to: Session.getActiveUser().getEmail(),
    subject: 'Prueba oficial de ConstruTrack · AteStackDev',
    body: 'Envío verificado desde la cuenta corporativa AteStackDev.',
    name: NOMBRE_REMITENTE,
  });
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
