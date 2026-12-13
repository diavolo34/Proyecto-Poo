package construtrack.servicio;

import construtrack.modelo.Invitacion;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;

public class MensajeInvitacion {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final String urlSitio;

    public MensajeInvitacion(String urlSitio) {
        this.urlSitio = urlSitio.endsWith("/") ? urlSitio.substring(0, urlSitio.length() - 1) : urlSitio;
    }

    public String asunto(Invitacion invitacion) {
        String empresa = invitacion.getCreadaPor().getEmpresa() == null ? "ConstruTrack"
                : invitacion.getCreadaPor().getEmpresa().getNombre();
        return "Tu código de registro para " + empresa + " en ConstruTrack: " + invitacion.getCodigo();
    }

    public String enlace(String correo) {
        return urlSitio + "/app.html#registro?correo=" + URLEncoder.encode(correo, StandardCharsets.UTF_8);
    }

    private String detalle(Invitacion v) {
        return "Rol: " + v.getRol()
                + (v.getSupervisor() == null ? "" : " · Supervisor: " + v.getSupervisor().getNombre())
                + (v.getObra() == null ? "" : " · Proyecto: " + v.getObra().getNombre())
                + " · Vence el " + v.getVence().format(FECHA);
    }

    public String texto(Invitacion v, String correo) {
        return "Tu gerente te registró en ConstruTrack.\n\nTu código de registro es: " + v.getCodigo()
                + "\n" + detalle(v) + "\n\n1. Crea tu cuenta con este correo: " + enlace(correo)
                + "\n2. Escribe el código en «Únete a tu empresa».\n\nEl código sirve una sola vez.\n\n"
                + "ConstruTrack · Creado por AteStackDev · atestackdev@gmail.com";
    }

    public String html(Invitacion v, String correo) {
        return "<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0F172A;background:#F8FAFC;padding:24px;border-radius:12px;border:1px solid #E2E8F0\">"
                + "<h2 style=\"color:#1E4E79;margin-top:0\">Tu código de registro en ConstruTrack</h2>"
                + "<p>Tu gerente te registró en la plataforma de gestión de personal y asistencia. Este es tu código de registro:</p>"
                + "<p style=\"font-size:26px;font-weight:bold;letter-spacing:2px;background:#E2E8F0;color:#0F172A;padding:14px;"
                + "text-align:center;border-radius:8px\">" + v.getCodigo() + "</p>"
                + "<p style=\"color:#64748B\">" + escaparHtml(detalle(v)) + "</p>"
                + "<p><a href=\"" + escaparHtml(enlace(correo)) + "\" style=\"background:#E07A1F;color:#fff;font-weight:bold;"
                + "padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block\">Crear mi cuenta y unirme</a></p>"
                + "<p style=\"color:#64748B;font-size:13px\">Crea tu cuenta con este correo y luego escribe el código en "
                + "«Únete a tu empresa». El código sirve una sola vez.</p>"
                + "<hr style=\"border:0;border-top:1px solid #E2E8F0;margin:18px 0\">"
                + "<p style=\"color:#64748B;font-size:12px;margin:0\">ConstruTrack · Creado por <strong>AteStackDev</strong> · "
                + "<a href=\"mailto:atestackdev@gmail.com\" style=\"color:#1E4E79\">atestackdev@gmail.com</a></p></div>";
    }

    static String escaparHtml(String texto) {
        return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
