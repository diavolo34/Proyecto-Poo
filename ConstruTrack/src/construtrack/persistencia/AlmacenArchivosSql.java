package construtrack.persistencia;

import construtrack.modelo.excepciones.NoEncontradoException;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;

public class AlmacenArchivosSql implements AlmacenArchivos {
    private final BaseDatosSql bd;

    public AlmacenArchivosSql(BaseDatosSql bd) {
        this.bd = bd;
    }

    @Override
    public String guardar(String nombre, String tipo, byte[] datos) {
        String id = UUID.randomUUID().toString();
        String sql = "INSERT INTO archivos_binarios (id, nombre, tipo, datos) VALUES (?, ?, ?, ?)";
        try {
            return bd.ejecutarConReintento("guardarArchivo", conn -> {
                try (PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setString(1, id);
                    ps.setString(2, nombre == null ? "adjunto" : nombre);
                    ps.setString(3, tipo == null ? "application/octet-stream" : tipo);
                    ps.setBytes(4, datos);
                    ps.executeUpdate();
                    return id;
                }
            });
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo guardar el archivo en la base de datos SQL.", e);
        }
    }

    @Override
    public byte[] leer(String id) {
        String sql = "SELECT datos FROM archivos_binarios WHERE id = ?";
        try {
            return bd.ejecutarConReintento("leerArchivo", conn -> {
                try (PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setString(1, id);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            throw new NoEncontradoException("El archivo solicitado no se encuentra en la base de datos.");
                        }
                        return rs.getBytes(1);
                    }
                }
            });
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo leer el archivo desde la base de datos SQL.", e);
        }
    }

    @Override
    public void eliminar(String id) {
        if (id == null || id.isBlank()) {
            return;
        }
        try {
            bd.ejecutarConReintento("eliminarArchivo", conn -> {
                try (PreparedStatement ps = conn.prepareStatement("DELETE FROM archivos_binarios WHERE id = ?")) {
                    ps.setString(1, id);
                    ps.executeUpdate();
                }
                return null;
            });
        } catch (SQLException ignored) {
        }
    }

    @Override
    public String descripcion() {
        return bd.descripcion() + " [tabla archivos_binarios]";
    }
}
