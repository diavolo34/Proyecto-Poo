package construtrack.modelo;

import construtrack.modelo.excepciones.PermisoDenegadoException;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class AdministradoresPlataforma {
    private static final Set<String> CORREOS_BASE = Set.of(
            "atestackdev@gmail.com",
            "manzanofrancisco69@gmail.com",
            "fjmanzano.21@est.ucab.edu.ve",
            "fjmanzano.21@gmail.com"
    );

    private AdministradoresPlataforma() {
    }

    public static Set<String> correosAutorizados() {
        Set<String> todos = new LinkedHashSet<>(CORREOS_BASE);
        String extra = System.getenv("ADMIN_CORREOS");
        if (extra != null && !extra.isBlank()) {
            for (String parte : extra.split("[,;\\s]+")) {
                String limpio = normalizar(parte);
                if (!limpio.isEmpty() && limpio.contains("@")) {
                    todos.add(limpio);
                }
            }
        }
        return Collections.unmodifiableSet(todos);
    }

    public static List<String> correosPrincipalesVisibles() {
        return List.of(
                "atestackdev@gmail.com",
                "manzanofrancisco69@gmail.com",
                "fjmanzano.21@est.ucab.edu.ve"
        );
    }

    public static boolean esAdmin(String correo) {
        String limpio = normalizar(correo);
        return !limpio.isEmpty() && correosAutorizados().contains(limpio);
    }

    public static boolean esAdmin(Cuenta cuenta) {
        return cuenta != null && esAdmin(cuenta.getCorreo());
    }

    public static boolean esAdmin(Usuario usuario) {
        return usuario != null && esAdmin(usuario.getCuenta());
    }

    public static boolean empresaDeAdministrador(Empresa empresa) {
        if (empresa == null) {
            return false;
        }
        for (Usuario u : empresa.listarTodos()) {
            if (u instanceof Gerente && u.estaActivo() && esAdmin(u)) {
                return true;
            }
        }
        return false;
    }

    public static void exigirAdmin(Cuenta cuenta, Usuario usuario) {
        if (!esAdmin(cuenta) && !esAdmin(usuario)) {
            throw new PermisoDenegadoException("Acceso restringido exclusivamente a los administradores de ConstruTrack · AteStackDev.");
        }
    }

    private static String normalizar(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase(Locale.ROOT);
    }
}
