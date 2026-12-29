package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Plataforma {
    private final List<Empresa> empresas = new ArrayList<>();
    private final Map<String, Cuenta> cuentas = new LinkedHashMap<>();

    public Empresa crearEmpresa(String nombre) {
        return new Empresa(nombre, this);
    }

    void registrar(Empresa empresa) {
        for (Empresa e : empresas) {
            if (e.getNombre().equalsIgnoreCase(empresa.getNombre())) {
                throw new OperacionInvalidaException("Ya existe una empresa llamada «" + empresa.getNombre()
                        + "». Elige otro nombre.");
            }
        }
        empresas.add(empresa);
    }

    public void verificarNombreDisponible(String nombre) {
        String limpio = validarNombreEmpresa(nombre);
        for (Empresa e : empresas) {
            if (e.getNombre().equalsIgnoreCase(limpio)) {
                throw new OperacionInvalidaException("Ya existe una empresa llamada «" + limpio + "». Elige otro nombre.");
            }
        }
    }

    public Gerente fundarEmpresa(String nombre, Cuenta cuenta, LocalDate hoy) {
        return fundarEmpresa(nombre, cuenta, hoy, null);
    }

    public Gerente fundarEmpresa(String nombre, Cuenta cuenta, LocalDate hoy, String codigoReferido) {
        cuenta.exigirVerificada();
        verificarNombreDisponible(nombre);
        Empresa empresa = crearEmpresa(nombre);
        Gerente gerente = (Gerente) Usuario.restaurar(Gerente.ROL, cuenta.getDocumento(), cuenta.getNombreCompleto(),
                cuenta.getClaveResumen(), Horario.desdeTexto("LU,MA,MI,JU,VI", "08:00", "17:00"));
        gerente.setFechaIngreso(hoy);
        gerente.restaurarFoto(cuenta.getFoto());
        empresa.agregarUsuario(gerente);
        gerente.vincularCuenta(cuenta);
        if (AdministradoresPlataforma.esAdmin(cuenta)) {
            empresa.getSuscripcion().marcarExentaAdministrador(hoy, cuenta.getCorreo(),
                    "Empresa propia de administrador ConstruTrack · Exenta de cobro");
        } else {
            empresa.getSuscripcion().iniciarPendienteAprobacion(hoy, codigoReferido);
        }
        return gerente;
    }

    public Empresa buscarEmpresaPorCodigoReferido(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return null;
        }
        String limpio = codigo.trim();
        for (Empresa e : empresas) {
            if (limpio.equalsIgnoreCase(e.getSuscripcion().getCodigoReferidoPropio())) {
                return e;
            }
        }
        return null;
    }

    public void sincronizarExencionesAdministradores(LocalDate hoy) {
        for (Empresa e : empresas) {
            e.asegurarExencionSiAdmin(hoy);
        }
    }

    public List<String> eliminarEmpresa(Empresa empresa) {
        if (empresa == null || !empresas.contains(empresa)) {
            throw new OperacionInvalidaException("La empresa seleccionada no existe.");
        }
        List<String> archivosEliminados = empresa.listarArchivos().stream().map(ArchivoAdjunto::id).toList();
        for (Usuario u : new ArrayList<>(empresa.listarTodos())) {
            u.desvincularCuenta();
            u.setEmpresa(null);
        }
        empresas.remove(empresa);
        return archivosEliminados;
    }

    public static String validarNombreEmpresa(String nombre) {
        String limpio = nombre == null ? "" : nombre.trim().replaceAll("\\s+", " ");
        if (limpio.length() < 3 || limpio.length() > 60) {
            throw new DatoInvalidoException("El nombre de la empresa debe tener entre 3 y 60 caracteres.");
        }
        return limpio;
    }

    public List<Empresa> listarEmpresas() {
        return new ArrayList<>(empresas);
    }

    public Empresa empresaDemo() {
        return empresas.isEmpty() ? null : empresas.get(0);
    }

    public Empresa buscarEmpresa(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return null;
        }
        String buscada = nombre.trim();
        for (Empresa e : empresas) {
            if (e.getNombre().equalsIgnoreCase(buscada)) {
                return e;
            }
        }
        return null;
    }

    public Usuario buscarUsuario(String cedula) {
        Usuario inactivo = null;
        for (Empresa e : empresas) {
            Usuario u = e.buscarUsuarioLocal(cedula);
            if (u != null) {
                if (u.estaActivo()) {
                    return u;
                }
                if (inactivo == null) {
                    inactivo = u;
                }
            }
        }
        return inactivo;
    }

    public List<Usuario> buscarUsuariosPorCedula(String cedula) {
        List<Usuario> encontrados = new ArrayList<>();
        for (Empresa e : empresas) {
            Usuario u = e.buscarUsuarioLocal(cedula);
            if (u != null) {
                encontrados.add(u);
            }
        }
        return encontrados;
    }

    public boolean existeCedula(String cedula) {
        return buscarUsuario(cedula) != null;
    }

    public Usuario autenticar(String cedula, String clave) {
        Usuario usuario = buscarUsuario(cedula);
        return usuario != null && usuario.estaActivo() && usuario.verificarClave(clave) ? usuario : null;
    }

    public void agregarCuenta(Cuenta cuenta) {
        if (cuentas.containsKey(cuenta.getCorreo())) {
            throw new OperacionInvalidaException("Ya existe una cuenta con el correo " + cuenta.getCorreo() + ". Inicia sesión.");
        }
        for (Cuenta c : cuentas.values()) {
            if (c.getDocumento().equals(cuenta.getDocumento())) {
                throw new OperacionInvalidaException("Ya existe una cuenta con el documento " + cuenta.getDocumento() + ".");
            }
        }
        cuentas.put(cuenta.getCorreo(), cuenta);
    }

    public Cuenta buscarCuenta(String correo) {
        return correo == null ? null : cuentas.get(correo.trim().toLowerCase());
    }

    public List<Cuenta> listarCuentas() {
        return new ArrayList<>(cuentas.values());
    }

    public Invitacion buscarInvitacion(CodigoInvitacion codigo) {
        for (Empresa e : empresas) {
            Invitacion v = e.buscarInvitacion(codigo);
            if (v != null) {
                return v;
            }
        }
        return null;
    }

    public boolean existeInvitacion(CodigoInvitacion codigo) {
        return buscarInvitacion(codigo) != null;
    }
}
