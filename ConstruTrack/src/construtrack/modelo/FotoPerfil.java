package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import java.util.Base64;
import java.util.Locale;

public final class FotoPerfil {
    public static final int MAX_BYTES = 350 * 1024;

    private FotoPerfil() {
    }

    public static String normalizar(String entrada) {
        if (entrada == null || entrada.isBlank()) {
            return null;
        }
        String limpia = entrada.trim();
        int coma = limpia.indexOf(',');
        if (coma <= 0 || !limpia.substring(0, coma).toLowerCase(Locale.ROOT).startsWith("data:image/")) {
            throw new DatoInvalidoException("La foto debe enviarse como imagen JPG, PNG o WEBP válida.");
        }
        String cabecera = limpia.substring(0, coma).toLowerCase(Locale.ROOT);
        if (!cabecera.endsWith(";base64")) {
            throw new DatoInvalidoException("La foto de perfil debe estar codificada en Base64.");
        }
        String cargaBase64 = limpia.substring(coma + 1).replaceAll("\\s+", "");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(cargaBase64);
        } catch (IllegalArgumentException e) {
            throw new DatoInvalidoException("La foto de perfil no tiene una codificación Base64 válida.");
        }
        if (bytes.length < 16) {
            throw new DatoInvalidoException("El archivo de la foto está vacío o incompleto.");
        }
        if (bytes.length > MAX_BYTES) {
            throw new DatoInvalidoException("La foto de perfil supera el tamaño máximo permitido (350 KB).");
        }
        String mimeReal = detectarMimeImagenReal(bytes);
        if (mimeReal == null) {
            throw new DatoInvalidoException("El archivo enviado no es una fotografía real (solo se admiten JPG, PNG o WEBP).");
        }
        return "data:" + mimeReal + ";base64," + Base64.getEncoder().encodeToString(bytes);
    }

    public static String restaurarSegura(String guardada) {
        if (guardada == null || guardada.isBlank()) {
            return null;
        }
        String limpia = guardada.trim();
        return limpia.startsWith("data:image/") ? limpia : null;
    }

    private static String detectarMimeImagenReal(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8
                && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "image/png";
        }
        if (b.length >= 12
                && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
