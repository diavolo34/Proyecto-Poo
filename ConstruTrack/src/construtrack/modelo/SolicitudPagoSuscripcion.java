package construtrack.modelo;

import java.time.LocalDateTime;

public final class SolicitudPagoSuscripcion {
    public enum EstadoPago {
        PENDIENTE("En revisión"),
        APROBADO("Aprobado"),
        RECHAZADO("Rechazado");

        private final String etiqueta;

        EstadoPago(String etiqueta) {
            this.etiqueta = etiqueta;
        }

        public String getEtiqueta() {
            return etiqueta;
        }
    }

    private final int id;
    private final PlanComercial plan;
    private final CicloFacturacion ciclo;
    private final int cuposExtra;
    private final double montoUsd;
    private final String metodoPago;
    private final String referencia;
    private final String archivoComprobanteId;
    private final String notaCliente;
    private final String codigoReferidoUsado;
    private final LocalDateTime fechaSolicitud;
    private EstadoPago estado;
    private String revisadoPor;
    private String notaRevision;
    private LocalDateTime fechaRevision;

    public SolicitudPagoSuscripcion(int id, PlanComercial plan, CicloFacturacion ciclo, int cuposExtra,
            double montoUsd, String metodoPago, String referencia, String archivoComprobanteId,
            String notaCliente, String codigoReferidoUsado, LocalDateTime fechaSolicitud) {
        this.id = id;
        this.plan = plan;
        this.ciclo = ciclo;
        this.cuposExtra = Math.max(0, cuposExtra);
        this.montoUsd = Math.max(0.0, montoUsd);
        this.metodoPago = metodoPago == null ? "" : metodoPago.trim();
        this.referencia = referencia == null ? "" : referencia.trim();
        this.archivoComprobanteId = archivoComprobanteId == null || archivoComprobanteId.isBlank() ? null : archivoComprobanteId.trim();
        this.notaCliente = notaCliente == null ? "" : notaCliente.trim();
        this.codigoReferidoUsado = codigoReferidoUsado == null ? "" : codigoReferidoUsado.trim().toUpperCase();
        this.fechaSolicitud = fechaSolicitud;
        this.estado = EstadoPago.PENDIENTE;
        this.revisadoPor = "";
        this.notaRevision = "";
    }

    public void resolver(EstadoPago nuevoEstado, String adminCorreo, String nota, LocalDateTime momento) {
        this.estado = nuevoEstado;
        this.revisadoPor = adminCorreo == null ? "" : adminCorreo.trim();
        this.notaRevision = nota == null ? "" : nota.trim();
        this.fechaRevision = momento;
    }

    public void restaurarRevision(EstadoPago estadoGuardado, String adminCorreo, String nota, LocalDateTime momento) {
        this.estado = estadoGuardado == null ? EstadoPago.PENDIENTE : estadoGuardado;
        this.revisadoPor = adminCorreo == null ? "" : adminCorreo;
        this.notaRevision = nota == null ? "" : nota;
        this.fechaRevision = momento;
    }

    public int getId() {
        return id;
    }

    public PlanComercial getPlan() {
        return plan;
    }

    public CicloFacturacion getCiclo() {
        return ciclo;
    }

    public int getCuposExtra() {
        return cuposExtra;
    }

    public double getMontoUsd() {
        return montoUsd;
    }

    public String getMetodoPago() {
        return metodoPago;
    }

    public String getReferencia() {
        return referencia;
    }

    public String getArchivoComprobanteId() {
        return archivoComprobanteId;
    }

    public String getNotaCliente() {
        return notaCliente;
    }

    public String getCodigoReferidoUsado() {
        return codigoReferidoUsado;
    }

    public LocalDateTime getFechaSolicitud() {
        return fechaSolicitud;
    }

    public EstadoPago getEstado() {
        return estado;
    }

    public String getRevisadoPor() {
        return revisadoPor;
    }

    public String getNotaRevision() {
        return notaRevision;
    }

    public LocalDateTime getFechaRevision() {
        return fechaRevision;
    }
}
