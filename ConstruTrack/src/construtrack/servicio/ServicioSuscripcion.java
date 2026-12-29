package construtrack.servicio;

import construtrack.modelo.AdministradoresPlataforma;
import construtrack.modelo.ArchivoAdjunto;
import construtrack.modelo.CicloFacturacion;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Empresa;
import construtrack.modelo.EstadoSuscripcion;
import construtrack.modelo.Gerente;
import construtrack.modelo.PlanComercial;
import construtrack.modelo.Plataforma;
import construtrack.modelo.SolicitudPagoSuscripcion;
import construtrack.modelo.SuscripcionEmpresa;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.persistencia.EscritorDatos;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class ServicioSuscripcion extends ServicioBase {
    private final ServicioArchivos archivos;

    public ServicioSuscripcion(Plataforma plataforma, EscritorDatos escritor, Clock reloj, ServicioArchivos archivos) {
        super(plataforma, escritor, reloj);
        this.archivos = archivos;
    }

    public LocalDate hoy() {
        return LocalDate.now(reloj);
    }

    public Empresa verMiSuscripcion(Usuario actual) {
        if (actual == null || actual.getEmpresa() == null) {
            throw new PermisoDenegadoException("Inicia sesión en una empresa para consultar su suscripción.");
        }
        LocalDate hoy = LocalDate.now(reloj);
        Empresa emp = empresaDe(actual);
        if (!emp.getSuscripcion().esExenta() && AdministradoresPlataforma.empresaDeAdministrador(emp)) {
            modificar(() -> {
                emp.asegurarExencionSiAdmin(hoy);
                return null;
            });
        }
        return leer(() -> emp);
    }

    public SolicitudPagoSuscripcion reportarPago(Usuario actual, Map<String, String> datos) {
        if (!(actual instanceof Gerente gerente) || !gerente.estaActivo()) {
            throw new PermisoDenegadoException("Solo el gerente de la empresa puede reportar pagos o cambios de plan.");
        }
        Empresa empresa = empresaDe(gerente);
        if (empresa.getSuscripcion().esExenta()) {
            throw new OperacionInvalidaException("Tu empresa cuenta con licencia propia de administrador exenta de cobro.");
        }

        PlanComercial plan = PlanComercial.desdeTexto(datos.get("plan"));
        CicloFacturacion ciclo = CicloFacturacion.desdeTexto(datos.get("ciclo"));
        int extras = enteroOpcional(datos.get("cuposExtra"), 0);
        String metodo = datos.get("metodoPago");
        String referencia = datos.get("referencia");
        String nota = datos.get("nota");
        String codigoRef = datos.get("codigoReferido");

        String archivoId = datos.get("archivo");
        String comprobanteDatos = datos.get("comprobanteDatos");
        if ((archivoId == null || archivoId.isBlank()) && comprobanteDatos != null && !comprobanteDatos.isBlank() && archivos != null) {
            String nombreArchivo = datos.get("comprobanteNombre");
            if (nombreArchivo == null || nombreArchivo.isBlank()) {
                nombreArchivo = "comprobante_pago.jpg";
            }
            byte[] bytes;
            try {
                int coma = comprobanteDatos.indexOf(',');
                String limpioB64 = coma >= 0 ? comprobanteDatos.substring(coma + 1) : comprobanteDatos;
                bytes = java.util.Base64.getDecoder().decode(limpioB64);
            } catch (IllegalArgumentException e) {
                throw new DatoInvalidoException("El comprobante adjunto no tiene un formato válido.");
            }
            ArchivoAdjunto subido = archivos.subir(gerente, nombreArchivo, bytes, gerente.getCedula(), true);
            archivoId = subido.id();
        }

        final String idComprobanteFinal = archivoId;
        return modificar(() -> empresa.getSuscripcion().registrarSolicitudPago(
                plan, ciclo, extras, metodo, referencia, idComprobanteFinal, nota, codigoRef, LocalDateTime.now(reloj)));
    }

    public List<Empresa> listarTodasParaAdmin(Cuenta cuenta, Usuario usuario) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        LocalDate hoy = LocalDate.now(reloj);
        boolean requiereSync = leer(() -> plataforma.listarEmpresas().stream()
                .anyMatch(e -> !e.getSuscripcion().esExenta() && AdministradoresPlataforma.empresaDeAdministrador(e)));
        if (requiereSync) {
            modificar(() -> {
                plataforma.sincronizarExencionesAdministradores(hoy);
                return null;
            });
        }
        return leer(plataforma::listarEmpresas);
    }

    public Empresa aprobarPruebaGratuita(Cuenta cuenta, Usuario usuario, String nombreEmpresa, String diasTxt, String nota) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        String correoAdmin = correoDeAdmin(cuenta, usuario);
        int dias = enteroOpcional(diasTxt, 30);
        boolean forzar = "true".equalsIgnoreCase(nota) || dias > 30;
        return modificar(() -> {
            Empresa empresa = buscarEmpresaExistente(nombreEmpresa);
            empresa.getSuscripcion().aprobarMesGratuito(LocalDate.now(reloj), dias, correoAdmin, nota, forzar);
            return empresa;
        });
    }

    public Empresa cambiarPlanComoAdmin(Cuenta cuenta, Usuario usuario, Map<String, String> datos) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        String correoAdmin = correoDeAdmin(cuenta, usuario);
        String nombreEmpresa = datos.get("empresa");
        PlanComercial plan = PlanComercial.desdeTexto(datos.get("plan"));
        CicloFacturacion ciclo = CicloFacturacion.desdeTexto(datos.get("ciclo"));
        int cuposExtra = enteroOpcional(datos.get("cuposExtra"), 0);
        String diasTxt = datos.get("dias");
        Integer diasPersonalizados = (diasTxt == null || diasTxt.isBlank()) ? null : enteroOpcional(diasTxt, 30);
        String nota = datos.get("nota");

        return modificar(() -> {
            Empresa empresa = buscarEmpresaExistente(nombreEmpresa);
            empresa.getSuscripcion().activarPlanComercial(
                    plan, ciclo, cuposExtra, LocalDate.now(reloj), diasPersonalizados, correoAdmin, nota);
            return empresa;
        });
    }

    public Empresa suspenderComoAdmin(Cuenta cuenta, Usuario usuario, String nombreEmpresa, String nota) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        String correoAdmin = correoDeAdmin(cuenta, usuario);
        return modificar(() -> {
            Empresa empresa = buscarEmpresaExistente(nombreEmpresa);
            empresa.getSuscripcion().suspender(correoAdmin, nota);
            return empresa;
        });
    }

    public Empresa revisarPagoComoAdmin(Cuenta cuenta, Usuario usuario, String nombreEmpresa, int pagoId,
            boolean aprobar, String nota) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        String correoAdmin = correoDeAdmin(cuenta, usuario);
        LocalDate hoy = LocalDate.now(reloj);
        LocalDateTime ahora = LocalDateTime.now(reloj);

        return modificar(() -> {
            Empresa empresa = buscarEmpresaExistente(nombreEmpresa);
            SuscripcionEmpresa sub = empresa.getSuscripcion();
            SolicitudPagoSuscripcion pago = sub.buscarPago(pagoId);
            if (pago.getEstado() != SolicitudPagoSuscripcion.EstadoPago.PENDIENTE) {
                throw new OperacionInvalidaException("Esta solicitud de pago ya fue procesada anteriormente.");
            }
            if (aprobar) {
                pago.resolver(SolicitudPagoSuscripcion.EstadoPago.APROBADO, correoAdmin, nota, ahora);
                sub.activarPlanComercial(pago.getPlan(), pago.getCiclo(), pago.getCuposExtra(), hoy, null,
                        correoAdmin, nota == null || nota.isBlank() ? ("Pago #" + pagoId + " aprobado") : nota);

                if (!sub.isBonoReferidoOtorgado() && !pago.getCodigoReferidoUsado().isBlank()) {
                    Empresa referidora = plataforma.buscarEmpresaPorCodigoReferido(pago.getCodigoReferidoUsado());
                    if (referidora != null && referidora != empresa) {
                        referidora.getSuscripcion().acreditarMesBonoPorReferido(hoy);
                        sub.marcarBonoReferidoOtorgado();
                    }
                }
            } else {
                pago.resolver(SolicitudPagoSuscripcion.EstadoPago.RECHAZADO, correoAdmin,
                        nota == null || nota.isBlank() ? "Comprobante rechazado por administración" : nota, ahora);
            }
            return empresa;
        });
    }

    public ServicioArchivos.Descarga verComprobanteComoAdmin(Cuenta cuenta, Usuario usuario,
            String nombreEmpresa, String archivoId) {
        AdministradoresPlataforma.exigirAdmin(cuenta, usuario);
        if (archivos == null) {
            throw new NoEncontradoException("El almacén de archivos no está disponible.");
        }
        Empresa empresa = leer(() -> buscarEmpresaExistente(nombreEmpresa));
        Gerente gerente = empresa.gerentePrincipal();
        if (gerente == null) {
            throw new NoEncontradoException("La empresa seleccionada no tiene gerente activo.");
        }
        return archivos.descargar(gerente, archivoId);
    }

    private Empresa buscarEmpresaExistente(String nombre) {
        Empresa empresa = plataforma.buscarEmpresa(nombre);
        if (empresa == null) {
            throw new NoEncontradoException("No existe la empresa «" + (nombre == null ? "" : nombre) + "».");
        }
        return empresa;
    }

    private static String correoDeAdmin(Cuenta cuenta, Usuario usuario) {
        if (cuenta != null && AdministradoresPlataforma.esAdmin(cuenta)) {
            return cuenta.getCorreo();
        }
        if (usuario != null && usuario.getCuenta() != null && AdministradoresPlataforma.esAdmin(usuario)) {
            return usuario.getCuenta().getCorreo();
        }
        return "atestackdev@gmail.com";
    }

    private static int enteroOpcional(String txt, int defecto) {
        if (txt == null || txt.isBlank()) {
            return defecto;
        }
        try {
            return Integer.parseInt(txt.trim());
        } catch (NumberFormatException e) {
            throw new DatoInvalidoException("Valor numérico inválido: " + txt);
        }
    }
}
