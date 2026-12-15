package construtrack.servicio;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class MensajeRestablecimiento {
    private final String urlSitio;

    public MensajeRestablecimiento(String urlSitio) {
        this.urlSitio = MensajeInvitacion.normalizarUrlBase(urlSitio);
    }

    public String asunto() {
        return "Restablece tu clave de ConstruTrack";
    }

    public String enlace(String token) {
        return urlSitio + "/app.html#restablecer?token=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
    }

    public String enlaceBoton(String token) {
        String codificado = URLEncoder.encode(token, StandardCharsets.UTF_8);
        return urlSitio + "/app.html?restablecer=" + codificado + "#restablecer?token=" + codificado;
    }

    public String texto(String token, Duration vigencia) {
        return "Recibimos una solicitud para restablecer la clave de tu cuenta de ConstruTrack.\n\n"
                + "Abre este enlace para elegir una clave nueva:\n" + enlace(token) + "\n\n"
                + "El enlace vence en " + vigencia.toMinutes() + " minutos y sirve una sola vez.\n"
                + "Si no lo pediste tú, ignora este correo: tu clave no cambia.\n\n"
                + "ConstruTrack · Creado por AteStackDev · atestackdev@gmail.com";
    }

    public String html(String token, Duration vigencia) {
        String urlDirecta = MensajeInvitacion.escaparHtml(enlace(token));
        String urlBoton = MensajeInvitacion.escaparHtml(enlaceBoton(token));
        return "<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0F172A;background:#F8FAFC;padding:24px;border-radius:12px;border:1px solid #E2E8F0\">"
                + "<h2 style=\"color:#1E4E79;margin-top:0\">Restablece tu clave</h2>"
                + "<p>Recibimos una solicitud para restablecer la clave de tu cuenta de ConstruTrack.</p>"
                + "<table role=\"presentation\" cellspacing=\"0\" cellpadding=\"0\" border=\"0\" style=\"margin:20px 0\">"
                + "<tr><td align=\"center\" bgcolor=\"#E07A1F\" style=\"border-radius:8px;background:#E07A1F\">"
                + "<a href=\"" + urlBoton + "\" target=\"_blank\" rel=\"noopener noreferrer\" "
                + "style=\"font-family:Arial,sans-serif;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;"
                + "padding:13px 24px;border-radius:8px;display:inline-block;border:1px solid #E07A1F\">"
                + "Elegir una clave nueva</a></td></tr></table>"
                + "<p style=\"color:#64748B\">El enlace vence en " + vigencia.toMinutes() + " minutos y sirve una sola vez.</p>"
                + "<p style=\"color:#64748B;font-size:12px;word-break:break-all;background:#EEF2F6;padding:10px 12px;border-radius:6px\">"
                + "<strong>Enlace directo:</strong> <a href=\"" + urlDirecta + "\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"color:#C5620D\">"
                + urlDirecta + "</a></p>"
                + "<p style=\"color:#64748B;font-size:13px\">Si no lo pediste tú, ignora este correo: tu clave no cambia. "
                + "Nadie de ConstruTrack ni de AteStackDev te pedirá tu clave por correo ni por teléfono.</p>"
                + "<hr style=\"border:0;border-top:1px solid #E2E8F0;margin:18px 0\">"
                + "<p style=\"color:#64748B;font-size:12px;margin:0\">ConstruTrack · Creado por <strong>AteStackDev</strong> · "
                + "<a href=\"mailto:atestackdev@gmail.com\" style=\"color:#1E4E79\">atestackdev@gmail.com</a></p></div>";
    }
}
