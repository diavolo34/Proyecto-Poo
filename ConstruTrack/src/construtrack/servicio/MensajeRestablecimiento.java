package construtrack.servicio;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class MensajeRestablecimiento {
    private final String urlSitio;

    public MensajeRestablecimiento(String urlSitio) {
        this.urlSitio = urlSitio.endsWith("/") ? urlSitio.substring(0, urlSitio.length() - 1) : urlSitio;
    }

    public String asunto() {
        return "Restablece tu clave de ConstruTrack";
    }

    public String enlace(String token) {
        return urlSitio + "/app.html#restablecer?token=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
    }

    public String texto(String token, Duration vigencia) {
        return "Recibimos una solicitud para restablecer la clave de tu cuenta de ConstruTrack.\n\n"
                + "Abre este enlace para elegir una clave nueva:\n" + enlace(token) + "\n\n"
                + "El enlace vence en " + vigencia.toMinutes() + " minutos y sirve una sola vez.\n"
                + "Si no lo pediste tú, ignora este correo: tu clave no cambia.\n\n"
                + "ConstruTrack · Creado por AteStackDev · atestackdev@gmail.com";
    }

    public String html(String token, Duration vigencia) {
        return "<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0F172A;background:#F8FAFC;padding:24px;border-radius:12px;border:1px solid #E2E8F0\">"
                + "<h2 style=\"color:#1E4E79;margin-top:0\">Restablece tu clave</h2>"
                + "<p>Recibimos una solicitud para restablecer la clave de tu cuenta de ConstruTrack.</p>"
                + "<p><a href=\"" + MensajeInvitacion.escaparHtml(enlace(token)) + "\" style=\"background:#E07A1F;color:#fff;font-weight:bold;"
                + "padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block\">Elegir una clave nueva</a></p>"
                + "<p style=\"color:#64748B\">El enlace vence en " + vigencia.toMinutes() + " minutos y sirve una sola vez.</p>"
                + "<p style=\"color:#64748B;font-size:13px\">Si no lo pediste tú, ignora este correo: tu clave no cambia. "
                + "Nadie de ConstruTrack ni de AteStackDev te pedirá tu clave por correo ni por teléfono.</p>"
                + "<hr style=\"border:0;border-top:1px solid #E2E8F0;margin:18px 0\">"
                + "<p style=\"color:#64748B;font-size:12px;margin:0\">ConstruTrack · Creado por <strong>AteStackDev</strong> · "
                + "<a href=\"mailto:atestackdev@gmail.com\" style=\"color:#1E4E79\">atestackdev@gmail.com</a></p></div>";
    }
}
