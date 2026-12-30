package construtrack.controlador.web;

import construtrack.modelo.AdministradoresPlataforma;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Empresa;
import construtrack.modelo.EstadoSuscripcion;
import construtrack.modelo.Gerente;
import construtrack.modelo.PlanComercial;
import construtrack.modelo.SolicitudPagoSuscripcion;
import construtrack.modelo.SuscripcionEmpresa;
import construtrack.modelo.Usuario;
import construtrack.servicio.ServicioArchivos;
import construtrack.servicio.ServicioSuscripcion;
import construtrack.util.Json;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

public class ControladorSuscripcion implements ControladorWeb {
    private static final int TAMANO_MAXIMO_COMPROBANTE = 8 * 1024 * 1024;
    private final ServicioSuscripcion suscripcion;

    public ControladorSuscripcion(ServicioSuscripcion suscripcion) {
        this.suscripcion = suscripcion;
    }

    @Override
    public void registrarRutas(Enrutador enrutador) {
        enrutador.get("/api/planes", this::catalogoPublico)
                .get("/api/suscripcion", this::verMiSuscripcion)
                .post("/api/suscripcion/pagos", this::reportarPago)
                .get("/api/admin/licencias", this::panelMaestro)
                .post("/api/admin/licencias/aprobar-prueba", this::aprobarPrueba)
                .post("/api/admin/licencias/cambiar-plan", this::cambiarPlan)
                .post("/api/admin/licencias/suspender", this::suspender)
                .post("/api/admin/licencias/revisar-pago", this::revisarPago)
                .get("/api/admin/licencias/comprobante/{archivoId}", this::verComprobante);
    }

    private Respuesta catalogoPublico(Peticion p) {
        return Respuesta.json(new JsonObjeto()
                .crudo("planes", jsonCatalogoPlanes())
                .crudo("canalesPago", jsonCanalesPago())
                .texto("contactoComercial", "atestackdev@gmail.com")
                .toString());
    }

    private Respuesta verMiSuscripcion(Peticion p) {
        Usuario actual = p.usuario();
        Empresa empresa = suscripcion.verMiSuscripcion(actual);
        LocalDate hoy = suscripcion.hoy();
        return Respuesta.json(new JsonObjeto()
                .crudo("suscripcion", jsonEmpresaDetallado(empresa, hoy))
                .crudo("planes", jsonCatalogoPlanes())
                .crudo("canalesPago", jsonCanalesPago())
                .logico("esSuperAdmin", AdministradoresPlataforma.esAdmin(actual))
                .toString());
    }

    private Respuesta reportarPago(Peticion p) {
        Usuario actual = p.usuario();
        Map<String, String> datos = p.cuerpo(TAMANO_MAXIMO_COMPROBANTE);
        SolicitudPagoSuscripcion creada = suscripcion.reportarPago(actual, datos);
        Empresa empresa = suscripcion.verMiSuscripcion(actual);
        return Respuesta.creado(new JsonObjeto()
                .texto("mensaje", "Comprobante enviado correctamente (#" + creada.getId()
                        + "). AteStackDev verificará tu pago y activará tu plan.")
                .crudo("pago", jsonPago(creada))
                .crudo("suscripcion", jsonEmpresaDetallado(empresa, suscripcion.hoy()))
                .toString());
    }

    private Respuesta panelMaestro(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        List<Empresa> empresas = suscripcion.listarTodasParaAdmin(cuenta, usuario);
        LocalDate hoy = suscripcion.hoy();

        int pendientesPrueba = 0;
        int pruebasActivas = 0;
        int planesPagosActivos = 0;
        int exentasPropias = 0;
        int pagosPorRevisar = 0;
        double mrrEstimadoUsd = 0.0;

        for (Empresa e : empresas) {
            SuscripcionEmpresa s = e.getSuscripcion();
            pagosPorRevisar += (int) s.pagosPendientesRevision();
            if (s.esExenta()) {
                exentasPropias++;
            } else if (s.getEstado() == EstadoSuscripcion.PENDIENTE_APROBACION) {
                pendientesPrueba++;
            } else if (s.getEstado() == EstadoSuscripcion.PRUEBA_ACTIVA && !s.estaVencida(hoy)) {
                pruebasActivas++;
            } else if (s.getEstado() == EstadoSuscripcion.ACTIVA && !s.estaVencida(hoy)) {
                planesPagosActivos++;
                double mensualEquiv = s.getCiclo() == construtrack.modelo.CicloFacturacion.ANUAL
                        ? (s.getPlan().calcularMonto(s.getCiclo(), s.getCuposExtra()) / 12.0)
                        : s.getPlan().calcularMonto(s.getCiclo(), s.getCuposExtra());
                mrrEstimadoUsd += mensualEquiv;
            }
        }

        JsonObjeto resumen = new JsonObjeto()
                .numero("totalEmpresas", empresas.size())
                .numero("pendientesPrueba", pendientesPrueba)
                .numero("pruebasActivas", pruebasActivas)
                .numero("planesPagosActivos", planesPagosActivos)
                .numero("exentasPropias", exentasPropias)
                .numero("pagosPorRevisar", pagosPorRevisar)
                .numero("mrrEstimadoUsd", Math.round(mrrEstimadoUsd * 100.0) / 100.0);

        return Respuesta.json(new JsonObjeto()
                .crudo("resumen", resumen.toString())
                .crudo("administradores", Json.lista(AdministradoresPlataforma.correosPrincipalesVisibles(), Json::texto))
                .crudo("planes", jsonCatalogoPlanes())
                .crudo("empresas", Json.lista(empresas, e -> jsonEmpresaDetallado(e, hoy)))
                .toString());
    }

    private Respuesta aprobarPrueba(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        Map<String, String> c = p.cuerpo();
        Empresa actualizada = suscripcion.aprobarPruebaGratuita(
                cuenta, usuario, c.get("empresa"), c.get("dias"), c.get("nota"));
        return Respuesta.json(new JsonObjeto()
                .texto("mensaje", "Mes gratuito activado para «" + actualizada.getNombre() + "» hasta el "
                        + actualizada.getSuscripcion().getFechaVencimiento() + ".")
                .crudo("empresa", jsonEmpresaDetallado(actualizada, suscripcion.hoy()))
                .toString());
    }

    private Respuesta cambiarPlan(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        Empresa actualizada = suscripcion.cambiarPlanComoAdmin(cuenta, usuario, p.cuerpo());
        return Respuesta.json(new JsonObjeto()
                .texto("mensaje", "Licencia de «" + actualizada.getNombre() + "» actualizada a "
                        + actualizada.getSuscripcion().getPlan().getNombre() + ".")
                .crudo("empresa", jsonEmpresaDetallado(actualizada, suscripcion.hoy()))
                .toString());
    }

    private Respuesta suspender(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        Map<String, String> c = p.cuerpo();
        Empresa actualizada = suscripcion.suspenderComoAdmin(cuenta, usuario, c.get("empresa"), c.get("nota"));
        return Respuesta.json(new JsonObjeto()
                .texto("mensaje", "La suscripción de «" + actualizada.getNombre() + "» fue suspendida.")
                .crudo("empresa", jsonEmpresaDetallado(actualizada, suscripcion.hoy()))
                .toString());
    }

    private Respuesta revisarPago(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        Map<String, String> c = p.cuerpo();
        int pagoId = Integer.parseInt(c.getOrDefault("pagoId", "0").trim());
        boolean aprobar = "APROBAR".equalsIgnoreCase(c.getOrDefault("accion", "").trim());
        Empresa actualizada = suscripcion.revisarPagoComoAdmin(
                cuenta, usuario, c.get("empresa"), pagoId, aprobar, c.get("nota"));
        return Respuesta.json(new JsonObjeto()
                .texto("mensaje", aprobar
                        ? ("Pago aprobado y plan activado para «" + actualizada.getNombre() + "».")
                        : ("Comprobante rechazado para «" + actualizada.getNombre() + "»."))
                .crudo("empresa", jsonEmpresaDetallado(actualizada, suscripcion.hoy()))
                .toString());
    }

    private Respuesta verComprobante(Peticion p) {
        Cuenta cuenta = p.cuentaOpcional();
        Usuario usuario = p.usuarioOpcional();
        if (cuenta == null && usuario == null) {
            throw new SesionRequeridaException();
        }
        String empresa = p.consulta("empresa", "");
        ServicioArchivos.Descarga d = suscripcion.verComprobanteComoAdmin(
                cuenta, usuario, empresa, p.parametro("archivoId"));
        return Respuesta.archivo(d.datos(), d.tipo(), d.nombre());
    }

    public static String jsonResumenSuscripcion(Empresa empresa, LocalDate hoy) {
        if (empresa == null) {
            return "null";
        }
        empresa.asegurarExencionSiAdmin(hoy);
        SuscripcionEmpresa s = empresa.getSuscripcion();
        return new JsonObjeto()
                .texto("plan", s.getPlan().name())
                .texto("planNombre", s.getPlan().getNombre())
                .texto("estado", s.getEstado().name())
                .texto("estadoTexto", s.estaVencida(hoy) ? "Vencida" : s.getEstado().getEtiqueta())
                .texto("ciclo", s.getCiclo().name())
                .texto("cicloTexto", s.getCiclo().getEtiqueta())
                .logico("esExenta", s.esExenta())
                .logico("estaVencida", s.estaVencida(hoy))
                .logico("permiteOperar", s.permiteOperar(hoy))
                .texto("fechaVencimiento", s.getFechaVencimiento())
                .numero("diasRestantes", s.diasRestantes(hoy))
                .numero("personalActivo", empresa.listarUsuarios().size())
                .numero("cupoMaximoPersonal", s.cupoMaximoPersonal())
                .numero("proyectosActivos", empresa.listarObras().size())
                .numero("cupoMaximoProyectos", s.cupoMaximoProyectos())
                .logico("permiteNovedades", s.permiteNovedades())
                .logico("permiteExcelFotos", s.permiteExcelFotos())
                .logico("permiteInventario", s.permiteInventario())
                .logico("permiteTalento", s.permiteTalento())
                .texto("codigoReferido", s.getCodigoReferidoPropio())
                .numero("pagosPendientes", s.pagosPendientesRevision())
                .toString();
    }

    private static String jsonEmpresaDetallado(Empresa empresa, LocalDate hoy) {
        empresa.asegurarExencionSiAdmin(hoy);
        SuscripcionEmpresa s = empresa.getSuscripcion();
        Gerente g = empresa.gerentePrincipal();
        String gerenteNombre = g == null ? "—" : g.getNombre();
        String gerenteCorreo = (g != null && g.getCuenta() != null) ? g.getCuenta().getCorreo() : "";
        String gerenteTelefono = (g != null && g.getCuenta() != null) ? g.getCuenta().getTelefono() : "";

        return new JsonObjeto()
                .texto("empresa", empresa.getNombre())
                .texto("gerenteNombre", gerenteNombre)
                .texto("gerenteCorreo", gerenteCorreo)
                .texto("gerenteTelefono", gerenteTelefono)
                .texto("plan", s.getPlan().name())
                .texto("planNombre", s.getPlan().getNombre())
                .texto("estado", s.getEstado().name())
                .texto("estadoTexto", s.estaVencida(hoy) ? "Vencida" : s.getEstado().getEtiqueta())
                .texto("ciclo", s.getCiclo().name())
                .texto("cicloTexto", s.getCiclo().getEtiqueta())
                .logico("esExenta", s.esExenta())
                .logico("estaVencida", s.estaVencida(hoy))
                .logico("permiteOperar", s.permiteOperar(hoy))
                .logico("pruebaGratisUsada", s.isPruebaGratisUsada())
                .texto("fechaInicio", s.getFechaInicio())
                .texto("fechaVencimiento", s.getFechaVencimiento())
                .numero("diasRestantes", s.diasRestantes(hoy))
                .numero("cuposExtra", s.getCuposExtra())
                .numero("personalActivo", empresa.listarUsuarios().size())
                .numero("cupoMaximoPersonal", s.cupoMaximoPersonal())
                .numero("proyectosActivos", empresa.listarObras().size())
                .numero("cupoMaximoProyectos", s.cupoMaximoProyectos())
                .logico("permiteNovedades", s.permiteNovedades())
                .logico("permiteExcelFotos", s.permiteExcelFotos())
                .logico("permiteInventario", s.permiteInventario())
                .logico("permiteTalento", s.permiteTalento())
                .texto("codigoReferido", s.getCodigoReferidoPropio())
                .texto("referidoPor", s.getReferidoPorCodigo())
                .numero("mesesBonoReferidos", s.getMesesBonoReferidos())
                .texto("aprobadaPor", s.getAprobadaPor())
                .texto("notaAdmin", s.getNotaAdmin())
                .numero("pagosPendientes", s.pagosPendientesRevision())
                .crudo("pagos", Json.lista(s.getPagos(), ControladorSuscripcion::jsonPago))
                .toString();
    }

    private static String jsonPago(SolicitudPagoSuscripcion p) {
        return new JsonObjeto()
                .numero("id", p.getId())
                .texto("plan", p.getPlan().name())
                .texto("planNombre", p.getPlan().getNombre())
                .texto("ciclo", p.getCiclo().name())
                .texto("cicloTexto", p.getCiclo().getEtiqueta())
                .numero("cuposExtra", p.getCuposExtra())
                .numero("montoUsd", p.getMontoUsd())
                .texto("metodoPago", p.getMetodoPago())
                .texto("referencia", p.getReferencia())
                .texto("archivo", p.getArchivoComprobanteId())
                .texto("notaCliente", p.getNotaCliente())
                .texto("codigoReferidoUsado", p.getCodigoReferidoUsado())
                .texto("fechaSolicitud", p.getFechaSolicitud())
                .texto("estado", p.getEstado().name())
                .texto("estadoTexto", p.getEstado().getEtiqueta())
                .texto("revisadoPor", p.getRevisadoPor())
                .texto("notaRevision", p.getNotaRevision())
                .texto("fechaRevision", p.getFechaRevision())
                .toString();
    }

    private static String jsonCatalogoPlanes() {
        List<PlanComercial> visibles = Arrays.asList(
                PlanComercial.PRUEBA_GUIADA,
                PlanComercial.BASICO,
                PlanComercial.CUADRILLA,
                PlanComercial.CONSTRUCTORA_PRO,
                PlanComercial.CORPORATIVO
        );
        return Json.lista(visibles, plan -> {
            int cupo = plan.getCupoPersonalBase();
            double porPersonaMes = (plan.getPrecioMensualUsd() <= 0 || cupo <= 0) ? 0.0
                    : Math.round((plan.getPrecioMensualUsd() / cupo) * 100.0) / 100.0;
            double porPersonaAnual = (plan.getPrecioAnualUsd() <= 0 || cupo <= 0) ? 0.0
                    : Math.round(((plan.getPrecioAnualUsd() / 12.0) / cupo) * 100.0) / 100.0;
            return new JsonObjeto()
                    .texto("codigo", plan.name())
                    .texto("nombre", plan.getNombre())
                    .numero("precioMensualUsd", plan.getPrecioMensualUsd())
                    .numero("precioAnualUsd", plan.getPrecioAnualUsd())
                    .numero("precioMensualEquivAnualUsd", Math.round((plan.getPrecioAnualUsd() / 12.0) * 100.0) / 100.0)
                    .numero("cupoPersonalBase", plan.getCupoPersonalBase())
                    .numero("proyectosMaximos", plan.getProyectosMaximos())
                    .numero("porPersonaMensualUsd", porPersonaMes)
                    .numero("porPersonaAnualUsd", porPersonaAnual)
                    .numero("precioPersonaExtraUsd", plan.getPrecioPersonaExtraUsd())
                    .logico("permiteCuposExtra", plan.permiteCuposExtra())
                    .logico("ilimitado", plan.esIlimitado())
                    .logico("permiteNovedades", plan.permiteNovedades())
                    .logico("permiteExcelFotos", plan.permiteExcelFotos())
                    .logico("permiteInventario", plan.permiteInventario())
                    .logico("permiteTalento", plan.permiteTalento())
                    .numero("diasRetencionFotos", plan.getDiasRetencionFotos())
                    .logico("destacado", plan == PlanComercial.CONSTRUCTORA_PRO)
                    .texto("resumen", plan.getResumen())
                    .toString();
        });
    }

    private static String jsonCanalesPago() {
        return "["
                + canal("Transferencia / Pago Móvil",
                        entorno("PAGO_BANCARIO", "Solicita los datos bancarios actualizados o confirma con AteStackDev (atestackdev@gmail.com)"),
                        "Adjunta captura o PDF con número de referencia bancaria.") + ","
                + canal("Zelle (USD)",
                        entorno("PAGO_ZELLE", "atestackdev@gmail.com · Titular: AteStackDev"),
                        "Indica correo emisor y código de confirmación Zelle.") + ","
                + canal("Binance Pay / USDT",
                        entorno("PAGO_BINANCE", "Correo Binance Pay: atestackdev@gmail.com"),
                        "Indica el Order ID de Binance Pay y adjunta el comprobante.") + ","
                + canal("PayPal / Internacional",
                        entorno("PAGO_PAYPAL", "atestackdev@gmail.com"),
                        "Indica el ID de transacción PayPal y adjunta captura.")
                + "]";
    }

    private static String canal(String nombre, String destino, String instruccion) {
        return new JsonObjeto()
                .texto("nombre", nombre)
                .texto("destino", destino)
                .texto("instruccion", instruccion)
                .toString();
    }

    private static String entorno(String clave, String defecto) {
        String val = System.getenv(clave);
        return (val == null || val.isBlank()) ? defecto : val.trim();
    }
}
