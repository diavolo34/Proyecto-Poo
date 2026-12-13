package construtrack.servicio;

import java.nio.charset.StandardCharsets;

public record Exportacion(String contenido, byte[] binario, String mime, String nombreArchivo) {
    public Exportacion(String contenido, String mime, String nombreArchivo) {
        this(contenido, null, mime, nombreArchivo);
    }

    public static Exportacion binaria(byte[] datos, String mime, String nombreArchivo) {
        return new Exportacion("", datos == null ? new byte[0] : datos.clone(), mime, nombreArchivo);
    }

    public boolean esBinaria() {
        return binario != null;
    }

    public byte[] bytes() {
        return binario != null ? binario.clone() : contenido.getBytes(StandardCharsets.UTF_8);
    }
}
