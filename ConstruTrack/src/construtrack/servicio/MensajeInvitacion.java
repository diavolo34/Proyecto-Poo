package construtrack.servicio;

import construtrack.modelo.Invitacion;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;

public class MensajeInvitacion {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final String urlSitio;

    public MensajeInvitacion(String urlSitio) {
        this.urlSitio = normalizarUrlBase(urlSitio);
    }

    static String normalizarUrlBase(String url) {
        String limpia = url == null ? "" : url.trim();
        while (limpia.endsWith("/")) {
            limpia = limpia.substring(0, limpia.length() - 1);
        }
        if (limpia.endsWith("/app.html")) {
            limpia = limpia.substring(0, limpia.length() - "/app.html".length());
        } else if (limpia.endsWith("/index.html")) {
            limpia = limpia.substring(0, limpia.length() - "/index.html".length());
        }
        return limpia;
    }

    public String asunto(Invitacion invitacion) {
        String empresa = invitacion.getCreadaPor().getEmpresa() == null ? "ConstruTrack"
                : invitacion.getCreadaPor().getEmpresa().getNombre();
        return "Tu código de registro para " + empresa + " en ConstruTrack: " + invitacion.getCodigo();
    }

    public String enlace(String correo) {
        return urlSitio + "/app.html#registro?correo=" + URLEncoder.encode(correo, StandardCharsets.UTF_8);
    }

    public String enlace(Invitacion v, String correo) {
        return urlSitio + "/app.html#registro?correo=" + URLEncoder.encode(correo, StandardCharsets.UTF_8)
                + "&codigo=" + URLEncoder.encode(v.getCodigo().toString(), StandardCharsets.UTF_8);
    }

    private String detalle(Invitacion v) {
        return "Rol: " + v.getRol()
                + (v.getSupervisor() == null ? "" : " · Supervisor: " + v.getSupervisor().getNombre())
                + (v.getObra() == null ? "" : " · Proyecto: " + v.getObra().getNombre())
                + " · Vence el " + v.getVence().format(FECHA);
    }

    public String texto(Invitacion v, String correo) {
        String url = enlace(v, correo);
        return "Tu gerente te registró en ConstruTrack.\n\nTu código de registro es: " + v.getCodigo()
                + "\n" + detalle(v) + "\n\n1. Abre este enlace para crear tu cuenta o iniciar sesión y unirte: " + url
                + "\n2. Confirma el código «" + v.getCodigo() + "» en «Únete a una empresa».\n\n"
                + "Si ya tienes una cuenta en ConstruTrack con otra empresa, inicia sesión con tu cuenta actual y canjea este código para sumarte también a esta empresa.\n"
                + "El código sirve una sola vez.\n\n"
                + "ConstruTrack · Creado por AteStackDev · atestackdev@gmail.com";
    }

    public String html(Invitacion v, String correo) {
        String url = escaparHtml(enlace(v, correo));
        String empresa = v.getCreadaPor().getEmpresa() == null ? "ConstruTrack"
                : escaparHtml(v.getCreadaPor().getEmpresa().getNombre());
        return "<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0F172A;background:#F8FAFC;padding:24px;border-radius:12px;border:1px solid #E2E8F0\">"
                + "<h2 style=\"color:#1E4E79;margin-top:0\">Invitación para unirte a " + empresa + "</h2>"
                + "<p>Tu gerente te invitó a trabajar en <strong>" + empresa + "</strong> dentro de ConstruTrack. Este es tu código único de incorporación:</p>"
                + "<p style=\"font-size:26px;font-weight:bold;letter-spacing:2px;background:#E2E8F0;color:#0F172A;padding:14px;"
                + "text-align:center;border-radius:8px;margin:16px 0\">" + v.getCodigo() + "</p>"
                + "<p style=\"color:#475569;font-size:14px\">" + escaparHtml(detalle(v)) + "</p>"
                + "<table role=\"presentation\" cellspacing=\"0\" cellpadding=\"0\" border=\"0\" style=\"margin:20px 0\">"
                + "<tr><td align=\"center\" bgcolor=\"#E07A1F\" style=\"border-radius:8px;background:#E07A1F\">"
                + "<a href=\"" + url + "\" target=\"_blank\" rel=\"noopener noreferrer\" "
                + "style=\"font-family:Arial,sans-serif;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;"
                + "padding:13px 24px;border-radius:8px;display:inline-block;border:1px solid #E07A1F\">"
                + "Abrir ConstruTrack y unirme</a></td></tr></table>"
                + "<p style=\"color:#475569;font-size:13px;line-height:1.5\">"
                + "¿Ya tienes cuenta en ConstruTrack con otra empresa? Inicia sesión normalmente y podrás sumarte a <strong>"
                + empresa + "</strong> con este mismo código sin perder tu empresa actual.</p>"
                + "<p style=\"color:#64748B;font-size:12px;word-break:break-all;background:#EEF2F6;padding:10px 12px;border-radius:6px\">"
                + "<strong>Enlace directo:</strong> <a href=\"" + url + "\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"color:#C5620D\">"
                + url + "</a><br><span style=\"font-size:11px\">Si el correo apareció en Spam, marca «Informar que no es spam» para activar los enlaces en tu teléfono.</span></p>"
                + "<hr style=\"border:0;border-top:1px solid #E2E8F0;margin:18px 0\">"
                + "<p style=\"color:#64748B;font-size:12px;margin:0\">ConstruTrack · Creado por <strong>AteStackDev</strong> · "
                + "<a href=\"mailto:atestackdev@gmail.com\" style=\"color:#1E4E79\">atestackdev@gmail.com</a></p></div>";
    }

    static String escaparHtml(String texto) {
        return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
