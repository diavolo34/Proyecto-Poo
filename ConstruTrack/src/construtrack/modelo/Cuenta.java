package construtrack.modelo;

import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Cuenta {
    private final String correo;
    private final String documento;
    private final LocalDateTime registrada;
    private String claveResumen;
    private boolean verificada = true;
    private String nombre;
    private String apellido;
    private String telefono;
    private String foto;
    private final List<Usuario> usuarios = new ArrayList<>();

    private Cuenta(String correo, String nombre, String apellido, String documento, String telefono,
            LocalDateTime registrada) {
        this.correo = validarCorreo(correo);
        this.documento = Usuario.validarDocumento(documento);
        this.nombre = validarParteNombre(nombre, "nombre");
        this.apellido = validarParteNombre(apellido, "apellido");
        this.telefono = validarTelefono(telefono);
        this.registrada = registrada;
    }

    public Cuenta(String correo, String clave, String nombre, String apellido, String documento, String telefono,
            LocalDateTime registrada) {
        this(correo, nombre, apellido, documento, telefono, registrada);
        Usuario.validarClave(clave);
        this.claveResumen = CifradoClave.resumir(clave);
        this.verificada = false;
    }

    public static Cuenta restaurar(String correo, String claveResumen, String nombre, String apellido, String documento,
            String telefono, LocalDateTime registrada) {
        Cuenta cuenta = new Cuenta(correo, nombre, apellido, documento, telefono, registrada);
        cuenta.restaurarClaveResumen(claveResumen);
        return cuenta;
    }

    public static String validarCorreo(String correo) {
        String limpio = correo == null ? "" : correo.trim().toLowerCase();
        if (!limpio.matches("[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}") || limpio.length() > 80) {
            throw new DatoInvalidoException("Escribe un correo válido, por ejemplo nombre@empresa.com.");
        }
        return limpio;
    }

    public static String validarTelefono(String telefono) {
        String limpio = telefono == null ? "" : telefono.trim();
        String digitos = limpio.replaceAll("[^0-9]", "");
        if (!limpio.matches("[+0-9 ()-]+") || digitos.length() < 7 || digitos.length() > 15) {
            throw new DatoInvalidoException("El teléfono debe tener entre 7 y 15 dígitos, por ejemplo +58 412 1234567.");
        }
        return limpio;
    }

    private static String validarParteNombre(String texto, String campo) {
        String limpio = texto == null ? "" : texto.trim().replaceAll("\\s+", " ");
        if (!limpio.matches("[\\p{L} .'-]{2,40}")) {
            throw new DatoInvalidoException("El " + campo + " debe tener entre 2 y 40 letras.");
        }
        return limpio;
    }

    public boolean verificarClave(String clave) {
        return CifradoClave.verificar(claveResumen, documento, clave);
    }

    public boolean tieneCifradoAntiguo() {
        return CifradoClave.esAntiguo(claveResumen);
    }

    public void cambiarClave(String clave) {
        Usuario.validarClave(clave);
        renovarCifrado(clave);
    }

    public void renovarCifrado(String clave) {
        String nuevoResumen = CifradoClave.resumir(clave);
        sincronizarClave(nuevoResumen);
    }

    void vincular(Usuario usuario) {
        if (usuario == null) {
            return;
        }
        usuarios.removeIf(u -> u == usuario
                || (u.getEmpresa() != null && usuario.getEmpresa() != null
                        && u.getEmpresa().getNombre().equalsIgnoreCase(usuario.getEmpresa().getNombre())));
        usuarios.add(usuario);
    }

    void desvincular(Usuario usuario) {
        usuarios.remove(usuario);
    }

    void desvincular() {
        usuarios.clear();
    }

    void sincronizarClave(String resumen) {
        this.claveResumen = resumen;
        for (Usuario u : usuarios) {
            u.sincronizarClaveDesdeCuenta(resumen);
        }
    }

    public void restaurarClaveResumen(String resumen) {
        if (!CifradoClave.esValido(resumen)) {
            throw new DatoInvalidoException("Resumen de clave inválido.");
        }
        this.claveResumen = resumen;
    }

    public boolean estaVerificada() {
        return verificada;
    }

    public void marcarVerificada() {
        this.verificada = true;
    }

    public void restaurarVerificada(boolean verificada) {
        this.verificada = verificada;
    }

    public void exigirVerificada() {
        if (!verificada) {
            throw new OperacionInvalidaException("Primero confirma tu correo con el código de 6 dígitos que te enviamos.");
        }
    }

    public boolean perteneceAEmpresa() {
        return !usuarios.isEmpty();
    }

    public boolean perteneceAEmpresa(Empresa empresa) {
        return empresa != null && usuarios.stream().anyMatch(u -> u.getEmpresa() == empresa);
    }

    public List<Usuario> getUsuarios() {
        return Collections.unmodifiableList(usuarios);
    }

    public Usuario usuarioEn(String nombreEmpresa) {
        if (nombreEmpresa == null || nombreEmpresa.isBlank()) {
            return null;
        }
        String buscada = nombreEmpresa.trim();
        for (Usuario u : usuarios) {
            if (u.getEmpresa() != null && u.getEmpresa().getNombre().equalsIgnoreCase(buscada)) {
                return u;
            }
        }
        return null;
    }

    public String getNombreCompleto() {
        return nombre + " " + apellido;
    }

    public String getCorreo() {
        return correo;
    }

    public String getDocumento() {
        return documento;
    }

    public String getNombre() {
        return nombre;
    }

    public String getApellido() {
        return apellido;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        this.telefono = validarTelefono(telefono);
    }

    public String getFoto() {
        return foto;
    }

    public void setFoto(String foto) {
        this.foto = FotoPerfil.normalizar(foto);
    }

    public void restaurarFoto(String foto) {
        this.foto = FotoPerfil.restaurarSegura(foto);
    }

    public LocalDateTime getRegistrada() {
        return registrada;
    }

    public String getClaveResumen() {
        return claveResumen;
    }

    public Usuario getUsuario() {
        for (Usuario u : usuarios) {
            if (u.estaActivo()) {
                return u;
            }
        }
        return usuarios.isEmpty() ? null : usuarios.get(0);
    }
}
