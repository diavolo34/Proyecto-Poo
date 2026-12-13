package construtrack.controlador.web;

import construtrack.modelo.RegistroAsistencia;
import construtrack.modelo.Usuario;
import construtrack.servicio.ServicioAsistencia;
import java.util.Base64;
import java.util.Map;

public class ControladorAsistencia implements ControladorWeb {
    private final ServicioAsistencia asistencia;

    public ControladorAsistencia(ServicioAsistencia asistencia) {
        this.asistencia = asistencia;
    }

    @Override
    public void registrarRutas(Enrutador enrutador) {
        enrutador.post("/api/asistencia/entrada", this::entrada)
                .post("/api/obra/checkin", this::entrada)
                .post("/api/asistencia/salida", this::salida);
    }

    private Respuesta entrada(Peticion p) {
        Usuario usuario = p.usuario();
        Map<String, String> cuerpo = p.cuerpo(Peticion.TAMANO_MAXIMO_ARCHIVOS);
        byte[] foto = decodificarFoto(cuerpo.get("foto"));
        RegistroAsistencia registro = asistencia.marcarEntrada(usuario, cuerpo.get("codigo"),
                numero(cuerpo, "latitud"), numero(cuerpo, "longitud"), numero(cuerpo, "precision"),
                foto, cuerpo.get("direccion"), cuerpo.get("nota"));
        String mensaje = "Entrada registrada a las " + registro.getHoraEntrada()
                + (registro.isTarde() ? " (llegada tarde)." : ".") + verificacion(registro);
        return Respuesta.json(JsonMapper.mensaje(mensaje, JsonMapper.usuario(usuario, true)));
    }

    private Respuesta salida(Peticion p) {
        Usuario usuario = p.usuario();
        Map<String, String> cuerpo = p.cuerpo();
        RegistroAsistencia registro = asistencia.marcarSalida(usuario, cuerpo.get("codigo"),
                numero(cuerpo, "latitud"), numero(cuerpo, "longitud"), numero(cuerpo, "precision"));
        return Respuesta.json(JsonMapper.mensaje("Salida registrada a las " + registro.getHoraSalida() + "."
                + verificacion(registro), JsonMapper.usuario(usuario, true)));
    }

    private static byte[] decodificarFoto(String base64) {
        if (base64 == null || base64.isBlank() || "null".equals(base64)) {
            return null;
        }
        try {
            int coma = base64.indexOf(',');
            String limpio = coma >= 0 ? base64.substring(coma + 1) : base64;
            return Base64.getDecoder().decode(limpio.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("La foto de asistencia llegó dañada. Intenta tomarla de nuevo.");
        }
    }

    private static String verificacion(RegistroAsistencia registro) {
        return switch (registro.getVerificacion()) {
            case VERIFICADA -> " Verificada en el proyecto.";
            case POR_CONFIRMAR -> " Quedó por confirmar (" + registro.getMotivoVerificacion() + "): tu supervisor la revisará.";
            default -> "";
        };
    }

    private static Double numero(Map<String, String> cuerpo, String campo) {
        String valor = cuerpo.get(campo);
        if (valor == null || valor.isBlank() || "null".equals(valor)) {
            return null;
        }
        try {
            return Double.valueOf(valor);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("La ubicación enviada no es válida.");
        }
    }
}
