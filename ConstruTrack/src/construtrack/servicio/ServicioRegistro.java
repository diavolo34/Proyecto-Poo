package construtrack.servicio;

import construtrack.modelo.Plataforma;
import construtrack.modelo.CodigoInvitacion;
import construtrack.modelo.Cuenta;
import construtrack.modelo.FotoPerfil;
import construtrack.modelo.Invitacion;
import construtrack.modelo.Gerente;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.DemasiadosIntentosException;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.persistencia.EscritorDatos;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.logging.Logger;

public class ServicioRegistro extends ServicioBase {
    private static final Logger LOG = Logger.getLogger(ServicioRegistro.class.getName());

    private final ServicioVerificacionCorreo verificacion;
    private final ServicioArchivos archivos;
    private final Map<String, String> empresasPorFundar = new ConcurrentHashMap<>();
    private final Map<String, String> referidosPorFundar = new ConcurrentHashMap<>();
    private final LimiteIntentos fallosInvitacion;
    private final LimiteIntentos fallosEliminacion;

    public ServicioRegistro(Plataforma plataforma, EscritorDatos escritor, Clock reloj, ServicioVerificacionCorreo verificacion) {
        this(plataforma, escritor, reloj, verificacion, null);
    }

    public ServicioRegistro(Plataforma plataforma, EscritorDatos escritor, Clock reloj,
            ServicioVerificacionCorreo verificacion, ServicioArchivos archivos) {
        super(plataforma, escritor, reloj);
        this.verificacion = verificacion;
        this.archivos = archivos;
        this.fallosInvitacion = new LimiteIntentos(5, Duration.ofMinutes(15), reloj);
        this.fallosEliminacion = new LimiteIntentos(5, Duration.ofMinutes(15), reloj);
    }

    public Cuenta registrar(Map<String, String> datos) {
        String clave = datos.get("clave");
        if (clave == null || !clave.equals(datos.get("confirmacion"))) {
            throw new DatoInvalidoException("Las dos claves no coinciden. Escríbelas de nuevo.");
        }
        Usuario.validarClaveNueva(clave);
        Usuario.validarCedulaNueva(datos.get("documento"));
        String fotoValidada = FotoPerfil.normalizar(datos.get("foto"));
        boolean esGerente = "gerente".equals(datos.get("tipo"));
        Cuenta registrada = modificar(() -> {
            if (esGerente) {
                plataforma.verificarNombreDisponible(datos.get("empresa"));
            }
            if (plataforma.existeCedula(datos.get("documento"))) {
                throw new OperacionInvalidaException("Ya hay una persona con el documento " + datos.get("documento")
                        + " en ConstruTrack. Inicia sesión.");
            }
            Cuenta cuenta = new Cuenta(datos.get("correo"), clave, datos.get("nombre"), datos.get("apellido"),
                    datos.get("documento"), datos.get("telefono"), LocalDateTime.now(reloj));
            cuenta.restaurarFoto(fotoValidada);
            plataforma.agregarCuenta(cuenta);
            return cuenta;
        });
        if (esGerente) {
            empresasPorFundar.put(registrada.getCorreo(), datos.get("empresa"));
            String ref = datos.get("codigoReferido");
            if (ref != null && !ref.isBlank()) {
                referidosPorFundar.put(registrada.getCorreo(), ref.trim());
            }
        }
        verificacion.enviarCodigo(registrada);
        if (registrada.estaVerificada() && esGerente) {
            String nombreEmpresa = empresasPorFundar.remove(registrada.getCorreo());
            String ref = referidosPorFundar.remove(registrada.getCorreo());
            if (nombreEmpresa != null && !registrada.perteneceAEmpresa()) {
                crearEmpresa(registrada, nombreEmpresa, ref);
            }
        }
        return registrada;
    }

    public Usuario confirmarCorreo(Cuenta cuenta, String codigo) {
        if (cuenta == null) {
            throw new PermisoDenegadoException("Inicia sesión para confirmar tu correo.");
        }
        verificacion.verificar(cuenta, codigo);
        String empresa = empresasPorFundar.remove(cuenta.getCorreo());
        String ref = referidosPorFundar.remove(cuenta.getCorreo());
        if (empresa == null || cuenta.perteneceAEmpresa()) {
            return cuenta.getUsuario();
        }
        try {
            return crearEmpresa(cuenta, empresa, ref);
        } catch (OperacionInvalidaException e) {
            LOG.info(() -> "No se pudo crear la empresa pendiente de " + cuenta.getCorreo() + ": " + e.getMessage());
            return null;
        }
    }

    public void reenviarCodigo(Cuenta cuenta) {
        if (cuenta == null) {
            throw new PermisoDenegadoException("Inicia sesión para confirmar tu correo.");
        }
        verificacion.reenviarCodigoEstricto(cuenta);
    }

    public Gerente crearEmpresa(Cuenta cuenta, String nombre) {
        return crearEmpresa(cuenta, nombre, null);
    }

    public Gerente crearEmpresa(Cuenta cuenta, String nombre, String codigoReferido) {
        if (cuenta == null) {
            throw new PermisoDenegadoException("Inicia sesión para crear tu empresa.");
        }
        return modificar(() -> plataforma.fundarEmpresa(nombre, cuenta, LocalDate.now(reloj), codigoReferido));
    }

    public Usuario unirse(Cuenta cuenta, String textoCodigo) {
        if (cuenta == null) {
            throw new PermisoDenegadoException("Inicia sesión para unirte a una empresa.");
        }
        String llave = cuenta.getCorreo();
        if (fallosInvitacion.bloqueado(llave)) {
            throw new DemasiadosIntentosException(fallosInvitacion.minutosDeEspera(llave));
        }
        final CodigoInvitacion codigo;
        try {
            codigo = CodigoInvitacion.de(textoCodigo);
        } catch (DatoInvalidoException e) {
            fallosInvitacion.registrar(llave);
            throw e;
        }
        Usuario unido = modificar(() -> {
            Invitacion invitacion = plataforma.buscarInvitacion(codigo);
            if (invitacion == null) {
                fallosInvitacion.registrar(llave);
                throw new NoEncontradoException("No encontramos el código de registro " + codigo + ". Revisa el código o pide uno nuevo.");
            }
            if (invitacion.getCreadaPor() != null && invitacion.getCreadaPor().getEmpresa() != null) {
                invitacion.getCreadaPor().getEmpresa().verificarCupoPersonalNuevo();
            }
            return invitacion.canjear(cuenta, LocalDateTime.now(reloj));
        });
        fallosInvitacion.limpiar(llave);
        return unido;
    }

    public Usuario eliminarEmpresa(Usuario actual, String nombreConfirmado, String palabraConfirmacion,
            String clave, String codigoDosPasos) {
        if (!(actual instanceof Gerente gerente) || !gerente.estaActivo() || gerente.getEmpresa() == null) {
            throw new PermisoDenegadoException("Solo un gerente activo puede eliminar su empresa.");
        }
        String nombreReal = gerente.getEmpresa().getNombre();
        String llave = nombreReal.toLowerCase(Locale.ROOT) + "|" + gerente.getCedula();
        if (fallosEliminacion.bloqueado(llave)) {
            throw new DemasiadosIntentosException(fallosEliminacion.minutosDeEspera(llave));
        }
        if (nombreConfirmado == null || !nombreReal.equals(nombreConfirmado.trim())) {
            throw new DatoInvalidoException("Debes escribir exactamente «" + nombreReal + "» para confirmar.");
        }
        if (palabraConfirmacion == null || !"ELIMINAR".equals(palabraConfirmacion.trim().toUpperCase(Locale.ROOT))) {
            throw new DatoInvalidoException("Escribe la palabra ELIMINAR en mayúsculas para autorizar el borrado.");
        }
        boolean claveOk = clave != null && !clave.isEmpty()
                && (gerente.getCuenta() != null ? gerente.getCuenta().verificarClave(clave) : gerente.verificarClave(clave));
        if (!claveOk) {
            fallosEliminacion.registrar(llave);
            throw new DatoInvalidoException("La clave ingresada no es correcta.");
        }
        Cuenta cuenta = gerente.getCuenta();
        List<String> archivosEliminados = modificar(() -> {
            if (gerente.tieneDosPasos()) {
                if (codigoDosPasos == null || codigoDosPasos.isBlank()
                        || !gerente.verificarDosPasos(codigoDosPasos.trim(), reloj.instant())) {
                    fallosEliminacion.registrar(llave);
                    throw new DatoInvalidoException("El código de verificación en dos pasos no es correcto.");
                }
            }
            return plataforma.eliminarEmpresa(gerente.getEmpresa());
        });
        if (archivos != null) {
            archivos.eliminarArchivos(archivosEliminados);
        }
        fallosEliminacion.limpiar(llave);
        return cuenta == null ? null : cuenta.getUsuario();
    }
}
