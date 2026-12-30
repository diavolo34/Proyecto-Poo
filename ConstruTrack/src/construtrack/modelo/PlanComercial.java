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
            true,
            true,
            true,
            true,
            30,
            "30 días de evaluación completa en 1 obra piloto sujetos a aprobación de AteStackDev."
    ),
    BASICO(
            "Plan Básico",
            4.99,
            49.99,
            5,
            1,
            0.0,
            false,
            false,
            false,
            false,
            7,
            "Función base esencial para micro-cuadrillas: hasta 5 personas, 1 proyecto y asistencia GPS con foto por 7 días."
    ),
    CUADRILLA(
            "Plan Cuadrilla",
            14.99,
            149.0,
            15,
            3,
            1.20,
            true,
            false,
            false,
            false,
            60,
            "Para contratistas en crecimiento: hasta 15 personas, 3 proyectos, permisos, reposos médicos y reportes CSV/TXT."
    ),
    CONSTRUCTORA_PRO(
            "Constructora Pro",
            24.99,
            249.0,
            45,
            12,
            0.90,
            true,
            true,
            true,
            true,
            365,
            "Control integral: hasta 45 personas, 12 proyectos, planillas Excel (.xlsx) con fotos GPS, inventario y talento humano."
    ),
    CORPORATIVO(
            "Plan Corporativo",
            39.99,
            390.0,
            0,
            0,
            0.0,
            true,
            true,
            true,
            true,
            0,
            "Todo 100 % ilimitado: personal, proyectos y empresas sin límite, todos los módulos activos y soporte prioritario VIP."
    ),
    EXENTO_ADMIN(
            "Licencia Propia · Exenta de cobro",
            0.0,
            0.0,
            0,
            0,
            0.0,
            true,
            true,
            true,
            true,
            0,
            "Licencia corporativa permanente sin costo y sin límite de personal ni proyectos."
    );

    private final String nombre;
    private final double precioMensualUsd;
    private final double precioAnualUsd;
    private final int cupoPersonalBase;
    private final int proyectosMaximos;
    private final double precioPersonaExtraUsd;
    private final boolean permiteNovedades;
    private final boolean permiteExcelFotos;
    private final boolean permiteInventario;
    private final boolean permiteTalento;
    private final int diasRetencionFotos;
    private final String resumen;

    PlanComercial(String nombre, double precioMensualUsd, double precioAnualUsd,
            int cupoPersonalBase, int proyectosMaximos, double precioPersonaExtraUsd,
            boolean permiteNovedades, boolean permiteExcelFotos, boolean permiteInventario,
            boolean permiteTalento, int diasRetencionFotos, String resumen) {
        this.nombre = nombre;
        this.precioMensualUsd = precioMensualUsd;
        this.precioAnualUsd = precioAnualUsd;
        this.cupoPersonalBase = cupoPersonalBase;
        this.proyectosMaximos = proyectosMaximos;
        this.precioPersonaExtraUsd = precioPersonaExtraUsd;
        this.permiteNovedades = permiteNovedades;
        this.permiteExcelFotos = permiteExcelFotos;
        this.permiteInventario = permiteInventario;
        this.permiteTalento = permiteTalento;
        this.diasRetencionFotos = diasRetencionFotos;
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

    public boolean permiteCuposExtra() {
        return precioPersonaExtraUsd > 0.0 && cupoPersonalBase > 0;
    }

    public boolean esIlimitado() {
        return cupoPersonalBase == 0 && proyectosMaximos == 0;
    }

    public boolean permiteNovedades() {
        return permiteNovedades;
    }

    public boolean permiteExcelFotos() {
        return permiteExcelFotos;
    }

    public boolean permiteInventario() {
        return permiteInventario;
    }

    public boolean permiteTalento() {
        return permiteTalento;
    }

    public int getDiasRetencionFotos() {
        return diasRetencionFotos;
    }

    public String getResumen() {
        return resumen;
    }

    public double calcularMonto(CicloFacturacion ciclo, int cuposExtra) {
        int extras = permiteCuposExtra() ? Math.max(0, cuposExtra) : 0;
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
