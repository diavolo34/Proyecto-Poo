package construtrack.modelo;

public enum EstadoSuscripcion {
    PENDIENTE_APROBACION("Pendiente de aprobación"),
    PRUEBA_ACTIVA("Mes gratuito activo"),
    ACTIVA("Plan activo"),
    EXENTA("Exenta de cobro · Propia"),
    SUSPENDIDA("Suspendida");

    private final String etiqueta;

    EstadoSuscripcion(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getEtiqueta() {
        return etiqueta;
    }
}
