package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import java.util.Locale;

public enum CicloFacturacion {
    PRUEBA("Prueba 30 días"),
    MENSUAL("Mensual"),
    ANUAL("Anual (2 meses gratis)"),
    PERMANENTE("Permanente · Sin cobro");

    private final String etiqueta;

    CicloFacturacion(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public static CicloFacturacion desdeTexto(String valor) {
        if (valor == null || valor.isBlank()) {
            return MENSUAL;
        }
        try {
            return CicloFacturacion.valueOf(valor.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new DatoInvalidoException("El ciclo de facturación «" + valor + "» no es válido.");
        }
    }
}
