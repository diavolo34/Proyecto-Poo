package construtrack.persistencia;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Locale;
import java.util.Properties;
import java.util.logging.Logger;

public class BaseDatosSql {
    private static final Logger LOG = Logger.getLogger(BaseDatosSql.class.getName());
    private static final int MAX_REINTENTOS = 3;

    @FunctionalInterface
    public interface OperacionSql<T> {
        T ejecutar(Connection conn) throws SQLException;
    }

    private final String jdbcUrl;
    private final Properties propiedades;
    private final String etiquetaSegura;

    public BaseDatosSql(String urlConfigurada, String usuario, String clave) {
        if (urlConfigurada == null || urlConfigurada.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL no puede estar vacía.");
        }
        String limpia = urlConfigurada.trim();
        Properties props = new Properties();
        if (usuario != null && !usuario.isBlank()) {
            props.setProperty("user", usuario.trim());
        }
        if (clave != null && !clave.isBlank()) {
            props.setProperty("password", clave);
        }

        if (limpia.startsWith("postgres://") || limpia.startsWith("postgresql://")) {
            URI uri = URI.create(limpia);
            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isEmpty()) {
                String[] partes = userInfo.split(":", 2);
                if (!props.containsKey("user")) {
                    props.setProperty("user", URLDecoder.decode(partes[0], StandardCharsets.UTF_8));
                }
                if (partes.length > 1 && !props.containsKey("password")) {
                    props.setProperty("password", URLDecoder.decode(partes[1], StandardCharsets.UTF_8));
                }
            }
            String host = uri.getHost() == null ? "localhost" : uri.getHost();
            int puerto = uri.getPort() > 0 ? uri.getPort() : 5432;
            String ruta = uri.getPath() == null || uri.getPath().isEmpty() ? "/construtrack" : uri.getPath();
            String query = normalizarQueryPostgres(uri.getRawQuery(), host);
            if (!contieneParametro(query, "connectTimeout")) {
                props.setProperty("connectTimeout", "15");
            }
            if (!contieneParametro(query, "socketTimeout")) {
                props.setProperty("socketTimeout", "30");
            }
            if (!contieneParametro(query, "tcpKeepAlive")) {
                props.setProperty("tcpKeepAlive", "true");
            }
            this.jdbcUrl = "jdbc:postgresql://" + host + ":" + puerto + ruta
                    + (query.isEmpty() ? "" : "?" + query);
            this.etiquetaSegura = "PostgreSQL (" + host + ":" + puerto + ruta + ")";
        } else {
            this.jdbcUrl = limpia;
            this.etiquetaSegura = resumirUrlSegura(limpia);
        }
        this.propiedades = props;
        cargarDriverSiDisponible();
    }

    private static void cargarDriverSiDisponible() {
        try {
            Class.forName("org.postgresql.Driver");
        } catch (ClassNotFoundException ignored) {
            // Permite usar otros drivers JDBC compatibles en pruebas (ej. SQLite / H2) o reportar al conectar
        }
    }

    private static boolean contieneParametro(String query, String nombre) {
        if (query == null || query.isBlank()) {
            return false;
        }
        for (String par : query.split("&")) {
            String clave = par.split("=", 2)[0].trim();
            if (nombre.equalsIgnoreCase(clave)) {
                return true;
            }
        }
        return false;
    }

    private static String normalizarQueryPostgres(String rawQuery, String host) {
        StringBuilder limpio = new StringBuilder();
        boolean tieneSsl = false;
        if (rawQuery != null && !rawQuery.isBlank()) {
            for (String par : rawQuery.split("&")) {
                if (par.isBlank()) {
                    continue;
                }
                String clave = par.split("=", 2)[0].trim();
                // channel_binding=require de Neon puede fallar en Java 21 TLS 1.3 con PgBouncer; sslmode=require mantiene TLS cifrado
                if ("channel_binding".equalsIgnoreCase(clave)) {
                    continue;
                }
                if ("sslmode".equalsIgnoreCase(clave)) {
                    tieneSsl = true;
                }
                if (limpio.length() > 0) {
                    limpio.append('&');
                }
                limpio.append(par);
            }
        }
        boolean esLocal = "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host) || "db".equalsIgnoreCase(host);
        if (!tieneSsl && !esLocal && rawQuery == null) {
            // Mantener comportamiento explícito: si la URL remota no trajo query, no forzar a menos que sea neon/supabase
            if (host.endsWith(".neon.tech") || host.endsWith(".supabase.co")) {
                return "sslmode=require";
            }
        }
        return limpio.toString();
    }

    private static String resumirUrlSegura(String jdbc) {
        String sinPrefijo = jdbc.startsWith("jdbc:") ? jdbc.substring(5) : jdbc;
        int q = sinPrefijo.indexOf('?');
        if (q >= 0) {
            sinPrefijo = sinPrefijo.substring(0, q);
        }
        int arroba = sinPrefijo.indexOf('@');
        if (arroba >= 0) {
            int barras = sinPrefijo.indexOf("//");
            sinPrefijo = (barras >= 0 ? sinPrefijo.substring(0, barras + 2) : "") + sinPrefijo.substring(arroba + 1);
        }
        return "SQL JDBC (" + sinPrefijo + ")";
    }

    public Connection abrirConexion() throws SQLException {
        return propiedades.isEmpty()
                ? DriverManager.getConnection(jdbcUrl)
                : DriverManager.getConnection(jdbcUrl, propiedades);
    }

    public <T> T ejecutarConReintento(String operacion, OperacionSql<T> accion) throws SQLException {
        SQLException ultimoError = null;
        for (int intento = 1; intento <= MAX_REINTENTOS; intento++) {
            try (Connection conn = abrirConexion()) {
                return accion.ejecutar(conn);
            } catch (SQLException e) {
                ultimoError = e;
                if (intento == MAX_REINTENTOS || !esErrorTransitorio(e)) {
                    throw e;
                }
                long esperaMs = intento == 1 ? 600L : 1500L;
                LOG.warning("Fallo transitorio SQL en " + operacion + " (intento " + intento + "/" + MAX_REINTENTOS
                        + ", SQLState=" + e.getSQLState() + "): " + e.getMessage() + ". Reintentando en " + esperaMs + " ms...");
                try {
                    Thread.sleep(esperaMs);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
        throw ultimoError;
    }

    public static boolean esErrorTransitorio(SQLException e) {
        Throwable actual = e;
        while (actual != null) {
            if (actual instanceof SQLException sqlEx) {
                String state = sqlEx.getSQLState();
                if (state != null && (state.startsWith("08") || state.startsWith("57P")
                        || "40001".equals(state) || "40P01".equals(state) || "53300".equals(state))) {
                    return true;
                }
            }
            String msg = actual.getMessage();
            if (msg != null) {
                String low = msg.toLowerCase(Locale.ROOT);
                if (low.contains("connection") || low.contains("reset") || low.contains("eof")
                        || low.contains("closed") || low.contains("timeout") || low.contains("timed out")
                        || low.contains("broken pipe") || low.contains("terminating") || low.contains("socket")
                        || low.contains("i/o error")) {
                    return true;
                }
            }
            actual = actual.getCause();
        }
        return false;
    }

    public void inicializarEsquema() {
        String sql = leerRecursoEsquema();
        try {
            ejecutarConReintento("inicializarEsquema", conn -> {
                migrarEsquemaExistenteSiAplica(conn);
                try (Statement st = conn.createStatement()) {
                    for (String sentencia : sql.split(";")) {
                        String limpia = limpiarComentarios(sentencia);
                        if (!limpia.isEmpty()) {
                            st.execute(limpia);
                        }
                    }
                }
                return null;
            });
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo inicializar el esquema SQL en " + etiquetaSegura + ": " + e.getMessage(), e);
        }
    }

    private void migrarEsquemaExistenteSiAplica(Connection conn) throws SQLException {
        // Si la tabla usuarios aún no existe, el script schema.sql creará directamente el esquema v2 multiempresa.
        boolean existeUsuarios = false;
        try (var rs = conn.getMetaData().getTables(null, "public", "usuarios", null)) {
            existeUsuarios = rs.next();
        }
        if (!existeUsuarios) {
            return;
        }
        int columnasPkUsuarios = 0;
        try (var ps = conn.prepareStatement(
                "SELECT COUNT(*) FROM information_schema.table_constraints tc "
                        + "JOIN information_schema.key_column_usage kcu "
                        + "ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema "
                        + "WHERE tc.table_schema = 'public' AND tc.table_name = 'usuarios' AND tc.constraint_type = 'PRIMARY KEY'");
                var rs = ps.executeQuery()) {
            if (rs.next()) {
                columnasPkUsuarios = rs.getInt(1);
            }
        }
        if (columnasPkUsuarios >= 2) {
            return;
        }
        boolean autoAnterior = conn.getAutoCommit();
        conn.setAutoCommit(false);
        try (Statement st = conn.createStatement()) {
            st.execute("ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cuenta_correo VARCHAR(200)");
            st.execute("UPDATE usuarios u SET cuenta_correo = c.correo FROM cuentas c "
                    + "WHERE c.documento = u.cedula AND u.cuenta_correo IS NULL");
            st.execute("ALTER TABLE registros_asistencia ADD COLUMN IF NOT EXISTS empresa_id INTEGER");
            st.execute("UPDATE registros_asistencia r SET empresa_id = u.empresa_id FROM usuarios u "
                    + "WHERE u.cedula = r.usuario_cedula AND r.empresa_id IS NULL");
            st.execute("DELETE FROM registros_asistencia WHERE empresa_id IS NULL");
            st.execute("ALTER TABLE registros_asistencia ALTER COLUMN empresa_id SET NOT NULL");
            st.execute("ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_pkey CASCADE");
            st.execute("ALTER TABLE usuarios ADD PRIMARY KEY (empresa_id, cedula)");
            st.execute("ALTER TABLE areas ADD CONSTRAINT fk_areas_supervisor "
                    + "FOREIGN KEY (empresa_id, supervisor_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE SET NULL");
            st.execute("ALTER TABLE registros_asistencia ADD CONSTRAINT fk_asistencia_usuario "
                    + "FOREIGN KEY (empresa_id, usuario_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE");
            st.execute("ALTER TABLE novedades ADD CONSTRAINT fk_novedades_afectado "
                    + "FOREIGN KEY (empresa_id, afectado_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE");
            st.execute("ALTER TABLE invitaciones ADD CONSTRAINT fk_invitaciones_supervisor "
                    + "FOREIGN KEY (empresa_id, supervisor_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE SET NULL");
            st.execute("ALTER TABLE invitaciones ADD CONSTRAINT fk_invitaciones_creador "
                    + "FOREIGN KEY (empresa_id, creada_por_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE");
            conn.commit();
        } catch (SQLException e) {
            conn.rollback();
            throw e;
        } finally {
            conn.setAutoCommit(autoAnterior);
        }
    }

    private static String limpiarComentarios(String bloque) {
        StringBuilder sb = new StringBuilder();
        for (String linea : bloque.split("\\R")) {
            String t = linea.trim();
            if (!t.isEmpty() && !t.startsWith("--")) {
                sb.append(linea).append('\n');
            }
        }
        return sb.toString().trim();
    }

    private static String leerRecursoEsquema() {
        try (InputStream in = BaseDatosSql.class.getResourceAsStream("schema.sql")) {
            if (in == null) {
                throw new IllegalStateException("No se encontró schema.sql en construtrack.persistencia.");
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Error leyendo schema.sql", e);
        }
    }

    public String descripcion() {
        return etiquetaSegura;
    }

    public String getJdbcUrl() {
        return jdbcUrl;
    }
}
