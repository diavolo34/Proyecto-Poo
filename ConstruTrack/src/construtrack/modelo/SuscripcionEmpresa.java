package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class SuscripcionEmpresa {
    private PlanComercial plan;
    private EstadoSuscripcion estado;
    private CicloFacturacion ciclo;
    private LocalDate fechaInicio;
    private LocalDate fechaVencimiento;
    private int cuposExtra;
    private boolean pruebaGratisUsada;
    private String codigoReferidoPropio;
    private String referidoPorCodigo;
    private boolean bonoReferidoOtorgado;
    private int mesesBonoReferidos;
    private String aprobadaPor;
    private String notaAdmin;
    private boolean personalizada;
    private final List<SolicitudPagoSuscripcion> pagos = new ArrayList<>();

    public SuscripcionEmpresa(String nombreEmpresa) {
        this.plan = PlanComercial.CONSTRUCTORA_PRO;
        this.estado = EstadoSuscripcion.ACTIVA;
        this.ciclo = CicloFacturacion.MENSUAL;
        this.fechaInicio = null;
        this.fechaVencimiento = null;
        this.cuposExtra = 0;
        this.pruebaGratisUsada = false;
        this.codigoReferidoPropio = generarCodigoReferido(nombreEmpresa);
        this.referidoPorCodigo = "";
        this.bonoReferidoOtorgado = false;
        this.mesesBonoReferidos = 0;
        this.aprobadaPor = "";
        this.notaAdmin = "";
        this.personalizada = false;
    }

    public static String generarCodigoReferido(String nombreEmpresa) {
        String limpio = (nombreEmpresa == null ? "CT" : nombreEmpresa)
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]", "");
        String prefijo = limpio.isEmpty() ? "CT" : limpio.substring(0, Math.min(6, limpio.length()));
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest((nombreEmpresa == null ? "CT" : nombreEmpresa.toLowerCase(Locale.ROOT))
                    .getBytes(StandardCharsets.UTF_8));
            String alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            StringBuilder sufijo = new StringBuilder(4);
            for (int i = 0; i < 4; i++) {
                sufijo.append(alfabeto.charAt((hash[i] & 0xFF) % alfabeto.length()));
            }
            return "REF-" + prefijo + "-" + sufijo;
        } catch (Exception e) {
            return "REF-" + prefijo + "-2026";
        }
    }

    public void iniciarPendienteAprobacion(LocalDate hoy, String codigoReferido) {
        this.plan = PlanComercial.PRUEBA_GUIADA;
        this.estado = EstadoSuscripcion.PENDIENTE_APROBACION;
        this.ciclo = CicloFacturacion.PRUEBA;
        this.fechaInicio = hoy;
        this.fechaVencimiento = null;
        this.cuposExtra = 0;
        if (codigoReferido != null && !codigoReferido.isBlank()) {
            this.referidoPorCodigo = codigoReferido.trim().toUpperCase(Locale.ROOT);
        }
        this.personalizada = true;
    }

    public void marcarExentaAdministrador(LocalDate hoy, String correoAdmin, String motivo) {
        this.plan = PlanComercial.EXENTO_ADMIN;
        this.estado = EstadoSuscripcion.EXENTA;
        this.ciclo = CicloFacturacion.PERMANENTE;
        if (this.fechaInicio == null) {
            this.fechaInicio = hoy;
        }
        this.fechaVencimiento = null;
        this.cuposExtra = 0;
        this.aprobadaPor = correoAdmin == null ? "atestackdev@gmail.com" : correoAdmin.trim();
        this.notaAdmin = motivo == null || motivo.isBlank()
                ? "Empresa propia / administrador AteStackDev · Exenta de cobro"
                : motivo.trim();
        this.personalizada = true;
    }

    public void aprobarMesGratuito(LocalDate hoy, int dias, String correoAdmin, String nota, boolean permitirReintento) {
        if (this.estado == EstadoSuscripcion.EXENTA) {
            throw new OperacionInvalidaException("Esta empresa ya cuenta con licencia propia exenta de cobro.");
        }
        if (this.pruebaGratisUsada && !permitirReintento) {
            throw new OperacionInvalidaException("Esta empresa ya utilizó su mes gratuito único. Actívale un plan comercial.");
        }
        int duracion = dias <= 0 ? 30 : Math.min(dias, 90);
        this.plan = PlanComercial.PRUEBA_GUIADA;
        this.estado = EstadoSuscripcion.PRUEBA_ACTIVA;
        this.ciclo = CicloFacturacion.PRUEBA;
        this.fechaInicio = hoy;
        this.fechaVencimiento = hoy.plusDays(duracion);
        this.pruebaGratisUsada = true;
        this.aprobadaPor = correoAdmin == null ? "" : correoAdmin.trim();
        this.notaAdmin = nota == null ? "" : nota.trim();
        this.personalizada = true;
    }

    public void activarPlanComercial(PlanComercial nuevoPlan, CicloFacturacion nuevoCiclo, int extras,
            LocalDate hoy, Integer diasPersonalizados, String correoAdmin, String nota) {
        if (nuevoPlan == null) {
            throw new DatoInvalidoException("Selecciona un plan válido.");
        }
        if (nuevoPlan == PlanComercial.EXENTO_ADMIN || nuevoCiclo == CicloFacturacion.PERMANENTE) {
            marcarExentaAdministrador(hoy, correoAdmin, nota);
            return;
        }
        if (nuevoPlan == PlanComercial.PRUEBA_GUIADA) {
            aprobarMesGratuito(hoy, diasPersonalizados == null ? 30 : diasPersonalizados, correoAdmin, nota, true);
            return;
        }
        if (nuevoPlan == PlanComercial.BASICO && extras > 0) {
            throw new DatoInvalidoException("El Plan Básico ($4,99/mes) incluye un tope fijo de 5 trabajadores y no admite cupos adicionales.");
        }
        CicloFacturacion cicloEfectivo = (nuevoCiclo == CicloFacturacion.ANUAL) ? CicloFacturacion.ANUAL : CicloFacturacion.MENSUAL;
        int diasSumar = diasPersonalizados != null && diasPersonalizados > 0
                ? diasPersonalizados
                : (cicloEfectivo == CicloFacturacion.ANUAL ? 365 : 30);

        LocalDate base = (this.estado == EstadoSuscripcion.ACTIVA && this.fechaVencimiento != null && !this.fechaVencimiento.isBefore(hoy))
                ? this.fechaVencimiento
                : hoy;

        this.plan = nuevoPlan;
        this.estado = EstadoSuscripcion.ACTIVA;
        this.ciclo = cicloEfectivo;
        if (this.fechaInicio == null || this.estado != EstadoSuscripcion.ACTIVA) {
            this.fechaInicio = hoy;
        }
        this.fechaVencimiento = base.plusDays(diasSumar);
        this.cuposExtra = nuevoPlan.permiteCuposExtra() ? Math.max(0, extras) : 0;
        this.aprobadaPor = correoAdmin == null ? "" : correoAdmin.trim();
        this.notaAdmin = nota == null ? "" : nota.trim();
        this.personalizada = true;
    }

    public void acreditarMesBonoPorReferido(LocalDate hoy) {
        this.mesesBonoReferidos += 1;
        if (this.estado == EstadoSuscripcion.EXENTA) {
            return;
        }
        LocalDate base = (this.fechaVencimiento != null && !this.fechaVencimiento.isBefore(hoy)) ? this.fechaVencimiento : hoy;
        this.fechaVencimiento = base.plusDays(30);
        if (this.estado == EstadoSuscripcion.PENDIENTE_APROBACION || this.estado == EstadoSuscripcion.SUSPENDIDA) {
            this.estado = EstadoSuscripcion.ACTIVA;
        }
        this.personalizada = true;
    }

    public void suspender(String correoAdmin, String motivo) {
        if (this.estado == EstadoSuscripcion.EXENTA) {
            throw new OperacionInvalidaException("Las empresas de administrador exentas de cobro no se suspenden. Cambia primero su plan si deseas modificarla.");
        }
        this.estado = EstadoSuscripcion.SUSPENDIDA;
        this.aprobadaPor = correoAdmin == null ? "" : correoAdmin.trim();
        this.notaAdmin = motivo == null ? "Licencia suspendida temporalmente." : motivo.trim();
        this.personalizada = true;
    }

    public SolicitudPagoSuscripcion registrarSolicitudPago(PlanComercial planSolicitado, CicloFacturacion cicloSolicitado,
            int extras, String metodoPago, String referencia, String archivoId, String notaCliente,
            String codigoReferido, LocalDateTime ahora) {
        if (planSolicitado == null || planSolicitado == PlanComercial.PRUEBA_GUIADA || planSolicitado == PlanComercial.EXENTO_ADMIN) {
            throw new DatoInvalidoException("Elige un plan comercial válido (Básico, Cuadrilla, Constructora Pro o Corporativo).");
        }
        if (planSolicitado == PlanComercial.BASICO && extras > 0) {
            throw new DatoInvalidoException("El Plan Básico ($4,99/mes) incluye un tope fijo de 5 trabajadores. Elige Plan Cuadrilla ($14,99/mes) o superior para ampliar tu equipo.");
        }
        int extrasReales = planSolicitado.permiteCuposExtra() ? Math.max(0, extras) : 0;
        if (metodoPago == null || metodoPago.isBlank()) {
            throw new DatoInvalidoException("Indica el método de pago utilizado.");
        }
        if (referencia == null || referencia.trim().length() < 3) {
            throw new DatoInvalidoException("Escribe el número de referencia o confirmación del pago.");
        }
        CicloFacturacion cicloReal = cicloSolicitado == CicloFacturacion.ANUAL ? CicloFacturacion.ANUAL : CicloFacturacion.MENSUAL;
        int id = pagos.stream().mapToInt(SolicitudPagoSuscripcion::getId).max().orElse(0) + 1;
        double monto = planSolicitado.calcularMonto(cicloReal, extrasReales);
        String refUsado = (codigoReferido != null && !codigoReferido.isBlank())
                ? codigoReferido.trim().toUpperCase(Locale.ROOT)
                : this.referidoPorCodigo;
        if (refUsado != null && !refUsado.isEmpty() && !refUsado.equalsIgnoreCase(this.codigoReferidoPropio)) {
            this.referidoPorCodigo = refUsado;
        }
        SolicitudPagoSuscripcion solicitud = new SolicitudPagoSuscripcion(
                id, planSolicitado, cicloReal, extrasReales, monto, metodoPago, referencia, archivoId, notaCliente, this.referidoPorCodigo, ahora);
        pagos.add(solicitud);
        this.personalizada = true;
        return solicitud;
    }

    public SolicitudPagoSuscripcion buscarPago(int id) {
        for (SolicitudPagoSuscripcion p : pagos) {
            if (p.getId() == id) {
                return p;
            }
        }
        throw new DatoInvalidoException("No existe la solicitud de pago #" + id + ".");
    }

    public void restaurar(PlanComercial plan, EstadoSuscripcion estado, CicloFacturacion ciclo,
            LocalDate fechaInicio, LocalDate fechaVencimiento, int cuposExtra, boolean pruebaGratisUsada,
            String codigoReferidoPropio, String referidoPorCodigo, boolean bonoReferidoOtorgado,
            int mesesBonoReferidos, String aprobadaPor, String notaAdmin) {
        this.plan = plan == null ? PlanComercial.CONSTRUCTORA_PRO : plan;
        this.estado = estado == null ? EstadoSuscripcion.ACTIVA : estado;
        this.ciclo = ciclo == null ? CicloFacturacion.MENSUAL : ciclo;
        this.fechaInicio = fechaInicio;
        this.fechaVencimiento = fechaVencimiento;
        this.cuposExtra = Math.max(0, cuposExtra);
        this.pruebaGratisUsada = pruebaGratisUsada;
        if (codigoReferidoPropio != null && !codigoReferidoPropio.isBlank()) {
            this.codigoReferidoPropio = codigoReferidoPropio.trim();
        }
        this.referidoPorCodigo = referidoPorCodigo == null ? "" : referidoPorCodigo.trim();
        this.bonoReferidoOtorgado = bonoReferidoOtorgado;
        this.mesesBonoReferidos = Math.max(0, mesesBonoReferidos);
        this.aprobadaPor = aprobadaPor == null ? "" : aprobadaPor;
        this.notaAdmin = notaAdmin == null ? "" : notaAdmin;
        this.personalizada = true;
    }

    public void restaurarPago(SolicitudPagoSuscripcion pago) {
        this.pagos.add(pago);
        this.personalizada = true;
    }

    public boolean esExenta() {
        return estado == EstadoSuscripcion.EXENTA || plan == PlanComercial.EXENTO_ADMIN;
    }

    public boolean estaVencida(LocalDate hoy) {
        if (esExenta() || fechaVencimiento == null || hoy == null) {
            return false;
        }
        return (estado == EstadoSuscripcion.PRUEBA_ACTIVA || estado == EstadoSuscripcion.ACTIVA)
                && hoy.isAfter(fechaVencimiento);
    }

    public boolean permiteOperar(LocalDate hoy) {
        if (esExenta()) {
            return true;
        }
        if (estado == EstadoSuscripcion.PENDIENTE_APROBACION || estado == EstadoSuscripcion.SUSPENDIDA) {
            return false;
        }
        return !estaVencida(hoy);
    }

    public void exigirOperativa(LocalDate hoy) {
        if (esExenta()) {
            return;
        }
        if (estado == EstadoSuscripcion.PENDIENTE_APROBACION) {
            throw new OperacionInvalidaException("La licencia de tu empresa está pendiente de aprobación por AteStackDev. "
                    + "Espera la activación de tu mes gratuito o reporta tu plan en «Mi suscripción».");
        }
        if (estado == EstadoSuscripcion.SUSPENDIDA) {
            throw new OperacionInvalidaException("La suscripción de esta empresa se encuentra suspendida. "
                    + "Contacta a AteStackDev o gestiona tu plan en «Mi suscripción».");
        }
        if (estaVencida(hoy)) {
            throw new OperacionInvalidaException("El período de prueba o plan de esta empresa venció el " + fechaVencimiento
                    + ". Renuévalo en «Mi suscripción» para continuar operando.");
        }
    }

    public int cupoMaximoPersonal() {
        if (esExenta() || plan.getCupoPersonalBase() <= 0) {
            return 0;
        }
        return plan.getCupoPersonalBase() + Math.max(0, cuposExtra);
    }

    public int cupoMaximoProyectos() {
        if (esExenta() || plan.getProyectosMaximos() <= 0) {
            return 0;
        }
        return plan.getProyectosMaximos();
    }

    public boolean permiteNovedades() {
        return esExenta() || plan.permiteNovedades();
    }

    public boolean permiteExcelFotos() {
        return esExenta() || plan.permiteExcelFotos();
    }

    public boolean permiteInventario() {
        return esExenta() || plan.permiteInventario();
    }

    public boolean permiteTalento() {
        return esExenta() || plan.permiteTalento();
    }

    public long diasRestantes(LocalDate hoy) {
        if (esExenta() || fechaVencimiento == null || hoy == null) {
            return -1L;
        }
        return Math.max(0L, ChronoUnit.DAYS.between(hoy, fechaVencimiento));
    }

    public long pagosPendientesRevision() {
        return pagos.stream().filter(p -> p.getEstado() == SolicitudPagoSuscripcion.EstadoPago.PENDIENTE).count();
    }

    public PlanComercial getPlan() {
        return plan;
    }

    public EstadoSuscripcion getEstado() {
        return estado;
    }

    public CicloFacturacion getCiclo() {
        return ciclo;
    }

    public LocalDate getFechaInicio() {
        return fechaInicio;
    }

    public LocalDate getFechaVencimiento() {
        return fechaVencimiento;
    }

    public int getCuposExtra() {
        return cuposExtra;
    }

    public boolean isPruebaGratisUsada() {
        return pruebaGratisUsada;
    }

    public String getCodigoReferidoPropio() {
        return codigoReferidoPropio;
    }

    public String getReferidoPorCodigo() {
        return referidoPorCodigo;
    }

    public boolean isBonoReferidoOtorgado() {
        return bonoReferidoOtorgado;
    }

    public void marcarBonoReferidoOtorgado() {
        this.bonoReferidoOtorgado = true;
    }

    public int getMesesBonoReferidos() {
        return mesesBonoReferidos;
    }

    public String getAprobadaPor() {
        return aprobadaPor;
    }

    public String getNotaAdmin() {
        return notaAdmin;
    }

    public boolean isPersonalizada() {
        return personalizada;
    }

    public List<SolicitudPagoSuscripcion> getPagos() {
        return new ArrayList<>(pagos);
    }
}
