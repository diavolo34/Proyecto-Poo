package construtrack.servicio;

import java.time.Duration;

public class MensajeVerificacion {
    public String asunto(String codigo) {
        return codigo + " es tu código para confirmar tu correo en ConstruTrack";
    }

    public String texto(String codigo, Duration vigencia) {
        return "Gracias por registrarte en ConstruTrack.\n\nTu código para confirmar el correo es: " + codigo
                + "\n\nEscríbelo en la aplicación. Vence en " + vigencia.toMinutes() + " minutos.\n"
                + "Si no creaste una cuenta, ignora este correo.\n\n"
                + "ConstruTrack · Creado por AteStackDev · atestackdev@gmail.com";
    }

    public String html(String codigo, Duration vigencia) {
        return "<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0F172A;background:#F8FAFC;padding:24px;border-radius:12px;border:1px solid #E2E8F0\">"
                + "<h2 style=\"color:#1E4E79;margin-top:0\">Confirma tu correo</h2>"
                + "<p>Gracias por registrarte en ConstruTrack. Escribe este código en la aplicación:</p>"
                + "<p style=\"font-size:30px;font-weight:bold;letter-spacing:6px;background:#E2E8F0;color:#0F172A;padding:14px;"
                + "text-align:center;border-radius:8px\">" + MensajeInvitacion.escaparHtml(codigo) + "</p>"
                + "<p style=\"color:#64748B\">Vence en " + vigencia.toMinutes() + " minutos.</p>"
                + "<p style=\"color:#64748B;font-size:13px\">Si no creaste una cuenta, ignora este correo.</p>"
                + "<hr style=\"border:0;border-top:1px solid #E2E8F0;margin:18px 0\">"
                + "<p style=\"color:#64748B;font-size:12px;margin:0\">ConstruTrack · Creado por <strong>AteStackDev</strong> · "
                + "<a href=\"mailto:atestackdev@gmail.com\" style=\"color:#1E4E79\">atestackdev@gmail.com</a></p></div>";
    }
}
