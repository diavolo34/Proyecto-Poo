package construtrack.controlador.web;

public class Respuesta {
    private final int codigo;
    private final String tipo;
    private final String cuerpo;
    private final String nombreArchivo;
    private final byte[] binario;
    private final boolean forzarDescarga;

    private Respuesta(int codigo, String tipo, String cuerpo, String nombreArchivo) {
        this(codigo, tipo, cuerpo, nombreArchivo, null, false);
    }

    private Respuesta(int codigo, String tipo, String cuerpo, String nombreArchivo, byte[] binario, boolean forzarDescarga) {
        this.codigo = codigo;
        this.tipo = tipo;
        this.cuerpo = cuerpo;
        this.nombreArchivo = nombreArchivo;
        this.binario = binario;
        this.forzarDescarga = forzarDescarga;
    }

    public static Respuesta archivo(byte[] datos, String tipo, String nombreArchivo) {
        boolean esPdf = tipo != null && tipo.toLowerCase(java.util.Locale.ROOT).contains("pdf");
        return new Respuesta(200, tipo, "", nombreArchivo, datos.clone(), esPdf);
    }

    public static Respuesta descargaBinaria(byte[] datos, String tipo, String nombreArchivo) {
        return new Respuesta(200, tipo, "", nombreArchivo, datos.clone(), true);
    }

    public boolean esDescargaForzada() {
        return forzarDescarga || binario == null;
    }

    public byte[] getBytes() {
        return binario != null ? binario.clone() : cuerpo.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    public boolean esArchivo() {
        return binario != null;
    }

    public static Respuesta json(String json) {
        return new Respuesta(200, "application/json; charset=utf-8", json, null);
    }

    public static Respuesta creado(String json) {
        return new Respuesta(201, "application/json; charset=utf-8", json, null);
    }

    public static Respuesta error(int codigo, String mensaje) {
        return new Respuesta(codigo, "application/json; charset=utf-8", JsonMapper.error(mensaje), null);
    }

    public static Respuesta descarga(String contenido, String tipo, String nombreArchivo) {
        return new Respuesta(200, tipo + "; charset=utf-8", contenido, nombreArchivo);
    }

    public int getCodigo() {
        return codigo;
    }

    public String getTipo() {
        return tipo;
    }

    public String getCuerpo() {
        return cuerpo;
    }

    public String getNombreArchivo() {
        return nombreArchivo;
    }
}
