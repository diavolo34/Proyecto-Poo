package construtrack.controlador.web;

import construtrack.modelo.CifradoClave;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.servicio.Ingreso;
import construtrack.servicio.ServicioAutenticacion;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class GestorSesiones {
    public static final Duration DURACION = Duration.ofHours(12);
    private static final String CUENTA = "c:";
    private static final String USUARIO = "u:";

    private record Sesion(String id, String empresaActiva, Instant vence) {
    }

    private final Map<String, Sesion> sesiones = new ConcurrentHashMap<>();
    private final ServicioAutenticacion autenticacion;
    private final Clock reloj;

    public GestorSesiones(ServicioAutenticacion autenticacion) {
        this(autenticacion, Clock.systemUTC());
    }

    public GestorSesiones(ServicioAutenticacion autenticacion, Clock reloj) {
        this.autenticacion = autenticacion;
        this.reloj = reloj;
    }

    public String iniciarSesion(Ingreso ingreso) {
        Instant ahora = reloj.instant();
        sesiones.values().removeIf(s -> ahora.isAfter(s.vence()));
        String token = CifradoClave.tokenAleatorio();
        String id = ingreso.cuenta() != null ? CUENTA + ingreso.cuenta().getCorreo() : USUARIO + ingreso.usuario().getCedula();
        String empresa = ingreso.usuario() != null && ingreso.usuario().getEmpresa() != null
                ? ingreso.usuario().getEmpresa().getNombre() : null;
        sesiones.put(CifradoClave.huella(token), new Sesion(id, empresa, ahora.plus(DURACION)));
        return token;
    }

    public void seleccionarEmpresa(String token, String nombreEmpresa) {
        if (token == null || token.isBlank()) {
            return;
        }
        String huella = CifradoClave.huella(token);
        Sesion actual = sesiones.get(huella);
        if (actual != null && !reloj.instant().isAfter(actual.vence())) {
            sesiones.put(huella, new Sesion(actual.id(), nombreEmpresa, actual.vence()));
        }
    }

    public Usuario cambiarEmpresa(String token, String nombreEmpresa) {
        Sesion sesion = sesionDe(token);
        if (sesion == null) {
            throw new SesionRequeridaException();
        }
        if (nombreEmpresa == null || nombreEmpresa.isBlank()) {
            throw new DatoInvalidoException("Selecciona la empresa a la que deseas cambiar.");
        }
        Usuario destino;
        if (sesion.id().startsWith(CUENTA)) {
            Cuenta cuenta = autenticacion.buscarCuenta(sesion.id().substring(CUENTA.length()));
            destino = cuenta == null ? null : cuenta.usuarioEn(nombreEmpresa);
        } else {
            destino = autenticacion.buscarEnEmpresa(nombreEmpresa, sesion.id().substring(USUARIO.length()));
        }
        if (destino == null || destino.getEmpresa() == null) {
            throw new NoEncontradoException("Tu cuenta no pertenece a la empresa «" + nombreEmpresa.trim() + "».");
        }
        if (!destino.estaActivo()) {
            throw new PermisoDenegadoException("Tu acceso a «" + destino.getEmpresa().getNombre() + "» está desactivado.");
        }
        seleccionarEmpresa(token, destino.getEmpresa().getNombre());
        return destino;
    }

    public Usuario obtenerUsuario(String token) {
        Sesion sesion = sesionDe(token);
        if (sesion == null) {
            return null;
        }
        if (sesion.id().startsWith(USUARIO)) {
            String cedula = sesion.id().substring(USUARIO.length());
            if (sesion.empresaActiva() != null) {
                Usuario enEmpresa = autenticacion.buscarEnEmpresa(sesion.empresaActiva(), cedula);
                if (enEmpresa != null && enEmpresa.estaActivo()) {
                    return enEmpresa;
                }
            }
            return autenticacion.buscar(cedula);
        }
        Cuenta cuenta = autenticacion.buscarCuenta(sesion.id().substring(CUENTA.length()));
        if (cuenta == null) {
            return null;
        }
        if (sesion.empresaActiva() != null) {
            Usuario enEmpresa = cuenta.usuarioEn(sesion.empresaActiva());
            if (enEmpresa != null && enEmpresa.estaActivo()) {
                return enEmpresa;
            }
        }
        Usuario alternativo = cuenta.getUsuario();
        if (alternativo != null && alternativo.estaActivo() && alternativo.getEmpresa() != null) {
            seleccionarEmpresa(token, alternativo.getEmpresa().getNombre());
        }
        return alternativo;
    }

    public Cuenta obtenerCuenta(String token) {
        Sesion sesion = sesionDe(token);
        if (sesion == null) {
            return null;
        }
        if (sesion.id().startsWith(CUENTA)) {
            return autenticacion.buscarCuenta(sesion.id().substring(CUENTA.length()));
        }
        Usuario usuario = obtenerUsuario(token);
        return usuario == null ? null : usuario.getCuenta();
    }

    public void cerrarSesion(String token) {
        if (token != null) {
            sesiones.remove(CifradoClave.huella(token));
        }
    }

    public void cerrarSesionesDe(Cuenta cuenta) {
        String porCuenta = CUENTA + cuenta.getCorreo();
        String porUsuario = USUARIO + cuenta.getDocumento();
        sesiones.values().removeIf(s -> s.id().equals(porCuenta) || s.id().equals(porUsuario));
    }

    private Sesion sesionDe(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String huella = CifradoClave.huella(token);
        Sesion sesion = sesiones.get(huella);
        if (sesion == null) {
            return null;
        }
        if (reloj.instant().isAfter(sesion.vence())) {
            sesiones.remove(huella);
            return null;
        }
        return sesion;
    }
}
