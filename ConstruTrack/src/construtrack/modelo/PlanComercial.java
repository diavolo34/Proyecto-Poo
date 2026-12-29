package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import java.util.Locale;

public enum PlanComercial {
    PRUEBA_GUIADA(
            "Prueba Guiada (1 Mes Gratis)",
            0.0,
            0.0,
            15,
            1,
            0.0,
            "30 días de evaluación completa en 1 obra piloto sujetos a aprobación de AteStackDev."
    ),
    CUADRILLA(
            "Plan Cuadrilla",
            39.0,
            390.0,
            15,
            3,
            2.80,
            "Ideal para contratistas y cuadrillas en campo: hasta 15 personas y 3 proyectos activos."
    ),
    CONSTRUCTORA_PRO(
            "Plan Constructora Pro",
            99.0,
            990.0,
            40,
            0,
            2.40,
            "Proyectos ilimitados, planillas Excel (.xlsx) con fotos GPS, inventario y talento humano."
    ),
    CORPORATIVO(
            "Plan Corporativo",
            219.0,
            2190.0,
            100,
            0,
            1.90,
            "Para constructoras grandes y grupos empresariales: hasta 100 personas y soporte prioritario."
    ),
    EXENTO_ADMIN(
            "Licencia Propia · Exenta de cobro",
            0.0,
            0.0,
            0,
            0,
            0.0,
            "Licencia corporativa permanente sin costo y sin límite de personal ni proyectos."
    );

    private final String nombre;
    private final double precioMensualUsd;
    private final double precioAnualUsd;
    private final int cupoPersonalBase;
    private final int proyectosMaximos;
    private final double precioPersonaExtraUsd;
    private final String resumen;

    PlanComercial(String nombre, double precioMensualUsd, double precioAnualUsd,
            int cupoPersonalBase, int proyectosMaximos, double precioPersonaExtraUsd, String resumen) {
        this.nombre = nombre;
        this.precioMensualUsd = precioMensualUsd;
        this.precioAnualUsd = precioAnualUsd;
        this.cupoPersonalBase = cupoPersonalBase;
        this.proyectosMaximos = proyectosMaximos;
        this.precioPersonaExtraUsd = precioPersonaExtraUsd;
        this.resumen = resumen;
    }

    public String getNombre() {
        return nombre;
    }

    public double getPrecioMensualUsd() {
        return precioMensualUsd;
    }

    public double getPrecioAnualUsd() {
        return precioAnualUsd;
    }

    public int getCupoPersonalBase() {
        return cupoPersonalBase;
    }

    public int getProyectosMaximos() {
        return proyectosMaximos;
    }

    public double getPrecioPersonaExtraUsd() {
        return precioPersonaExtraUsd;
    }

    public String getResumen() {
        return resumen;
    }

    public double calcularMonto(CicloFacturacion ciclo, int cuposExtra) {
        int extras = Math.max(0, cuposExtra);
        if (this == EXENTO_ADMIN || this == PRUEBA_GUIADA || ciclo == CicloFacturacion.PERMANENTE || ciclo == CicloFacturacion.PRUEBA) {
            return 0.0;
        }
        if (ciclo == CicloFacturacion.ANUAL) {
            return Math.round((precioAnualUsd + (extras * precioPersonaExtraUsd * 10.0)) * 100.0) / 100.0;
        }
        return Math.round((precioMensualUsd + (extras * precioPersonaExtraUsd)) * 100.0) / 100.0;
    }

    public static PlanComercial desdeTexto(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new DatoInvalidoException("Selecciona un plan válido.");
        }
        try {
            return PlanComercial.valueOf(valor.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new DatoInvalidoException("El plan «" + valor + "» no es válido.");
        }
    }
}
