package construtrack.persistencia;

import construtrack.modelo.ArchivoAdjunto;
import construtrack.modelo.Area;
import construtrack.modelo.CicloFacturacion;
import construtrack.modelo.CodigoInvitacion;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Empleado;
import construtrack.modelo.Empresa;
import construtrack.modelo.EstadoHorasExtra;
import construtrack.modelo.EstadoInvitacion;
import construtrack.modelo.EstadoObra;
import construtrack.modelo.EstadoSuscripcion;
import construtrack.modelo.EstadoVerificacion;
import construtrack.modelo.Firma;
import construtrack.modelo.Gerente;
import construtrack.modelo.Horario;
import construtrack.modelo.Invitacion;
import construtrack.modelo.Obra;
import construtrack.modelo.PlanComercial;
import construtrack.modelo.Plataforma;
import construtrack.modelo.RegistroAsistencia;
import construtrack.modelo.RetrasoObra;
import construtrack.modelo.SolicitudPagoSuscripcion;
import construtrack.modelo.Supervisor;
import construtrack.modelo.SuscripcionEmpresa;
import construtrack.modelo.Usuario;
import construtrack.modelo.inventario.Articulo;
import construtrack.modelo.inventario.Asignacion;
import construtrack.modelo.inventario.CategoriaArticulo;
import construtrack.modelo.inventario.CondicionDevolucion;
import construtrack.modelo.inventario.EstadoArticulo;
import construtrack.modelo.inventario.Inventario;
import construtrack.modelo.novedades.DatosNovedad;
import construtrack.modelo.novedades.EstadoNovedad;
import construtrack.modelo.novedades.FabricaNovedades;
import construtrack.modelo.novedades.Novedad;
import construtrack.modelo.talento.Egreso;
import construtrack.modelo.talento.TipoEgreso;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Time;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

public class RepositorioSql implements RepositorioDatos {
    private final BaseDatosSql bd;
    private final Supplier<Empresa> datosIniciales;
    private final FabricaNovedades fabrica;
    private int contadorIds = 1;

    public RepositorioSql(BaseDatosSql bd, Supplier<Empresa> datosIniciales, FabricaNovedades fabrica) {
        this.bd = bd;
        this.datosIniciales = datosIniciales;
        this.fabrica = fabrica;
    }

    @Override
    public int siguienteIdNovedad() {
        return contadorIds;
    }

    @Override
    public String descripcionAlmacen() {
        return bd.descripcion();
    }

    @Override
    public Plataforma cargar() {
        bd.inicializarEsquema();
        try {
            return bd.ejecutarConReintento("cargar", conn -> {
                if (estaVacia(conn)) {
                    Empresa inicial = datosIniciales.get();
                    Plataforma plataforma = inicial == null ? new Plataforma() : inicial.getPlataforma();
                    actualizarContador(plataforma);
                    guardar(plataforma);
                    return plataforma;
                }

                Plataforma plataforma = new Plataforma();
                Map<Integer, Empresa> empresasPorId = new LinkedHashMap<>();
                try (PreparedStatement ps = conn.prepareStatement("SELECT id, nombre FROM empresas ORDER BY orden, id");
                        ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Empresa emp = plataforma.crearEmpresa(rs.getString("nombre"));
                        emp.getCatalogo().vaciar();
                        empresasPorId.put(rs.getInt("id"), emp);
                    }
                }

                Map<Usuario, String> correosUsuarios = new LinkedHashMap<>();
                for (Map.Entry<Integer, Empresa> entry : empresasPorId.entrySet()) {
                    int empId = entry.getKey();
                    Empresa empresa = entry.getValue();
                    cargarCatalogo(conn, empId, empresa);
                    cargarObras(conn, empId, empresa);
                    cargarUsuariosYRelaciones(conn, empId, empresa, correosUsuarios);
                    cargarAsistencias(conn, empId, empresa);
                    cargarNovedades(conn, empId, empresa);
                    cargarInventario(conn, empId, empresa.getInventario());
                    cargarEgresos(conn, empId, empresa);
                    cargarArchivosMetadatos(conn, empId, empresa);
                    cargarSuscripcion(conn, empId, empresa);
                }

                cargarCuentas(conn, plataforma, correosUsuarios);
                for (Map.Entry<Integer, Empresa> entry : empresasPorId.entrySet()) {
                    cargarInvitaciones(conn, entry.getKey(), entry.getValue());
                }
                plataforma.listarEmpresas().forEach(Empresa::depurarAreas);
                plataforma.sincronizarExencionesAdministradores(LocalDate.now());
                return plataforma;
            });
        } catch (SQLException e) {
            throw new IllegalStateException("Error al cargar datos desde " + bd.descripcion() + ": " + e.getMessage(), e);
        }
    }

    private boolean estaVacia(Connection conn) throws SQLException {
        try (Statement st = conn.createStatement();
                ResultSet rs = st.executeQuery("SELECT (SELECT COUNT(*) FROM empresas) + (SELECT COUNT(*) FROM cuentas)")) {
            return !rs.next() || rs.getLong(1) == 0;
        }
    }

    private void actualizarContador(Plataforma plataforma) {
        for (Empresa empresa : plataforma.listarEmpresas()) {
            for (Usuario u : empresa.listarTodos()) {
                for (Novedad n : u.getHistorial().getNovedades()) {
                    contadorIds = Math.max(contadorIds, n.getId() + 1);
                }
            }
        }
    }

    private void cargarCatalogo(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT puesto FROM catalogo_puestos WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    empresa.getCatalogo().agregarPuesto(rs.getString("puesto"));
                }
            }
        }
    }

    private void cargarObras(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM obras WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Obra obra = new Obra(
                            rs.getString("codigo"),
                            rs.getString("nombre"),
                            rs.getString("ubicacion"),
                            rs.getDate("fecha_inicio").toLocalDate(),
                            rs.getDate("fecha_fin_estimada").toLocalDate());
                    obra.restaurarControl(
                            leerDouble(rs, "latitud"),
                            leerDouble(rs, "longitud"),
                            rs.getInt("radio_metros"),
                            rs.getBoolean("exige_codigo"),
                            rs.getString("secreto_codigo"));
                    obra.restaurarCiclo(
                            EstadoObra.valueOf(rs.getString("estado")),
                            leerFecha(rs, "fecha_inicio_real"),
                            leerFecha(rs, "fecha_conclusion"));
                    cargarRetrasos(conn, empId, obra);
                    empresa.agregarObra(obra);
                }
            }
        }
    }

    private void cargarRetrasos(Connection conn, int empId, Obra obra) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM retrasos_obra WHERE empresa_id = ? AND obra_codigo = ? ORDER BY id")) {
            ps.setInt(1, empId);
            ps.setString(2, obra.getCodigo());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    RetrasoObra r = new RetrasoObra(
                            rs.getInt("id"),
                            rs.getTimestamp("fecha").toLocalDateTime(),
                            leerFirma(rs, "reportado_cedula", "reportado_nombre"),
                            rs.getString("motivo"),
                            rs.getDate("fin_anterior").toLocalDate(),
                            rs.getDate("fin_nuevo").toLocalDate());
                    r.restaurarRevision(
                            leerFirma(rs, "revisado_cedula", "revisado_nombre"),
                            leerMomento(rs, "fecha_revision"));
                    obra.agregarRetraso(r);
                }
            }
        }
    }

    private void cargarUsuariosYRelaciones(Connection conn, int empId, Empresa empresa,
            Map<Usuario, String> correosUsuarios) throws SQLException {
        Map<String, String> obrasAsignadas = new LinkedHashMap<>();
        Map<String, String> supervisoresAsignados = new LinkedHashMap<>();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM usuarios WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Horario horario = Horario.desdeTexto(
                            rs.getString("horario_dias"),
                            aHoraTexto(rs.getTime("hora_entrada")),
                            aHoraTexto(rs.getTime("hora_salida")));
                    Usuario u = Usuario.restaurar(
                            rs.getString("rol"),
                            rs.getString("cedula"),
                            rs.getString("nombre"),
                            rs.getString("clave_resumen"),
                            horario);
                    u.setFechaIngreso(leerFecha(rs, "fecha_ingreso"));
                    String secreto2fa = rs.getString("secreto_dos_pasos");
                    if (secreto2fa != null && !secreto2fa.isBlank()) {
                        String resp = rs.getString("respaldos_dos_pasos");
                        u.restaurarDosPasos(secreto2fa,
                                resp == null || resp.isBlank() ? List.of() : List.of(resp.split(",")));
                    }
                    if (!rs.getBoolean("activo")) {
                        u.restaurarEgreso(leerFecha(rs, "fecha_egreso"));
                    }
                    u.setPuesto(rs.getString("puesto"));
                    u.setArea(rs.getString("area_nombre"));
                    u.restaurarFoto(rs.getString("foto"));
                    empresa.agregarUsuario(u);
                    String cuentaCorreo = rs.getString("cuenta_correo");
                    if (cuentaCorreo != null && !cuentaCorreo.isBlank()) {
                        correosUsuarios.put(u, cuentaCorreo);
                    }

                    String obraCod = rs.getString("obra_codigo");
                    if (obraCod != null) {
                        obrasAsignadas.put(u.getCedula(), obraCod);
                    }
                    String supCed = rs.getString("supervisor_cedula");
                    if (supCed != null) {
                        supervisoresAsignados.put(u.getCedula(), supCed);
                    }
                }
            }
        }

        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT nombre, supervisor_cedula FROM areas WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String supCed = rs.getString("supervisor_cedula");
                    Supervisor sup = supCed != null && empresa.buscarUsuario(supCed) instanceof Supervisor s ? s : null;
                    empresa.restaurarArea(rs.getString("nombre"), sup);
                }
            }
        }

        for (Map.Entry<String, String> entry : obrasAsignadas.entrySet()) {
            Usuario u = empresa.buscarUsuario(entry.getKey());
            Obra o = empresa.buscarObra(entry.getValue());
            if (u != null && o != null) {
                u.setObra(o);
            }
        }
        for (Map.Entry<String, String> entry : supervisoresAsignados.entrySet()) {
            if (empresa.buscarUsuario(entry.getKey()) instanceof Empleado emp
                    && empresa.buscarUsuario(entry.getValue()) instanceof Supervisor sup) {
                emp.setSupervisor(sup);
            }
        }
    }

    private void cargarAsistencias(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sql = "SELECT * FROM registros_asistencia WHERE empresa_id = ? AND usuario_cedula = ? ORDER BY orden, id";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (Usuario u : empresa.listarTodos()) {
                ps.setInt(1, empId);
                ps.setString(2, u.getCedula());
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        RegistroAsistencia reg = new RegistroAsistencia(
                                rs.getDate("fecha").toLocalDate(),
                                rs.getTime("hora_entrada").toLocalTime(),
                                rs.getBoolean("tarde"));
                        Time salida = rs.getTime("hora_salida");
                        if (salida != null) {
                            reg.registrarSalida(salida.toLocalTime());
                        }
                        reg.restaurarEstadoExtra(EstadoHorasExtra.valueOf(rs.getString("estado_extra")));
                        reg.restaurarVerificacion(EstadoVerificacion.valueOf(rs.getString("verificacion")),
                                rs.getString("motivo_verificacion"));
                        reg.registrarUbicacionEntrada(leerDouble(rs, "lat_entrada"), leerDouble(rs, "lon_entrada"),
                                leerDouble(rs, "prec_entrada"));
                        reg.registrarUbicacionSalida(leerDouble(rs, "lat_salida"), leerDouble(rs, "lon_salida"),
                                leerDouble(rs, "prec_salida"));
                        reg.registrarEvidenciaEntrada(rs.getString("foto_entrada_id"),
                                rs.getString("direccion_entrada"), rs.getString("nota_entrada"));
                        u.agregarAsistencia(reg);
                    }
                }
            }
        }
    }

    private void cargarNovedades(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM novedades WHERE empresa_id = ? ORDER BY id")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Usuario afectado = empresa.buscarUsuario(rs.getString("afectado_cedula"));
                    if (afectado == null) {
                        continue;
                    }
                    Firma registra = leerFirma(rs, "registrada_cedula", "registrada_nombre");
                    DatosNovedad datos = new DatosNovedad(
                            rs.getInt("id"),
                            afectado,
                            registra == null ? Firma.DESCONOCIDA : registra,
                            rs.getDate("desde").toLocalDate(),
                            rs.getDate("hasta").toLocalDate(),
                            rs.getString("descripcion"),
                            rs.getTimestamp("fecha_registro").toLocalDateTime(),
                            Campos.extras(rs.getString("extras_texto")));
                    Novedad novedad = fabrica.crear(rs.getString("codigo_tipo"), datos);
                    EstadoNovedad estado = EstadoNovedad.desdeTexto(rs.getString("estado"));
                    if (estado != EstadoNovedad.PENDIENTE) {
                        novedad.restaurarRevision(estado,
                                leerFirma(rs, "revisada_cedula", "revisada_nombre"),
                                rs.getString("nota"),
                                leerMomento(rs, "fecha_revision"));
                    }
                    afectado.getHistorial().agregarNovedad(novedad);
                    contadorIds = Math.max(contadorIds, novedad.getId() + 1);
                }
            }
        }
    }

    private void cargarInventario(Connection conn, int empId, Inventario inventario) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM articulos_inventario WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Articulo art = new Articulo(
                            rs.getString("codigo"),
                            CategoriaArticulo.valueOf(rs.getString("categoria")),
                            rs.getString("nombre"),
                            rs.getString("marca"),
                            rs.getString("serie"),
                            rs.getInt("cantidad"),
                            rs.getString("nota"));
                    inventario.restaurar(art, EstadoArticulo.valueOf(rs.getString("estado")));
                }
            }
        }
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM asignaciones_inventario WHERE empresa_id = ? ORDER BY id")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Asignacion asig = new Asignacion(
                            rs.getInt("id"),
                            inventario.buscar(rs.getString("articulo_codigo")),
                            leerFirma(rs, "persona_cedula", "persona_nombre"),
                            rs.getInt("cantidad"),
                            rs.getTimestamp("fecha").toLocalDateTime(),
                            leerFirma(rs, "entregado_cedula", "entregado_nombre"),
                            rs.getString("obra"),
                            leerFecha(rs, "devolucion_prevista"),
                            rs.getString("nota"));
                    LocalDateTime dev = leerMomento(rs, "fecha_devolucion");
                    if (dev != null) {
                        String cond = rs.getString("condicion");
                        asig.restaurarDevolucion(dev,
                                leerFirma(rs, "recibido_cedula", "recibido_nombre"),
                                cond == null ? null : CondicionDevolucion.valueOf(cond),
                                rs.getString("nota_devolucion"));
                    }
                    inventario.restaurarAsignacion(asig);
                }
            }
        }
    }

    private void cargarEgresos(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM egresos_talento WHERE empresa_id = ? ORDER BY id")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Egreso eg = new Egreso(
                            rs.getInt("id"),
                            rs.getString("cedula"),
                            rs.getString("nombre"),
                            rs.getString("rol"),
                            rs.getString("puesto"),
                            rs.getString("area"),
                            leerFecha(rs, "fecha_ingreso"),
                            TipoEgreso.valueOf(rs.getString("tipo")),
                            rs.getDate("fecha").toLocalDate(),
                            rs.getString("motivo"),
                            leerFirma(rs, "registrado_cedula", "registrado_nombre"),
                            rs.getTimestamp("fecha_registro").toLocalDateTime(),
                            rs.getString("voucher_id"),
                            rs.getString("carta_id"),
                            rs.getBoolean("devolvio_equipos"),
                            rs.getString("nota_equipos"));
                    LocalDateTime elim = leerMomento(rs, "ficha_eliminada");
                    if (elim != null) {
                        eg.restaurarEliminacion(elim, rs.getString("expediente"));
                    }
                    empresa.restaurarEgreso(eg);
                }
            }
        }
    }

    private void cargarArchivosMetadatos(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM archivos_metadatos WHERE empresa_id = ? ORDER BY fecha")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    empresa.agregarArchivo(new ArchivoAdjunto(
                            rs.getString("id"),
                            rs.getString("nombre"),
                            rs.getString("tipo"),
                            rs.getLong("tamano"),
                            rs.getTimestamp("fecha").toLocalDateTime(),
                            leerFirma(rs, "subido_cedula", "subido_nombre"),
                            rs.getString("cedula_persona"),
                            rs.getBoolean("confidencial")));
                }
            }
        }
    }

    private void cargarCuentas(Connection conn, Plataforma plataforma,
            Map<Usuario, String> correosUsuarios) throws SQLException {
        Map<Cuenta, String> cedulasLegado = new LinkedHashMap<>();
        try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM cuentas ORDER BY orden");
                ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Cuenta c = Cuenta.restaurar(
                        rs.getString("correo"),
                        rs.getString("clave_resumen"),
                        rs.getString("nombre"),
                        rs.getString("apellido"),
                        rs.getString("documento"),
                        rs.getString("telefono"),
                        rs.getTimestamp("registrada").toLocalDateTime());
                c.restaurarVerificada(rs.getBoolean("verificada"));
                c.restaurarFoto(rs.getString("foto"));
                plataforma.agregarCuenta(c);
                String uCed = rs.getString("usuario_cedula");
                if (uCed != null && !uCed.isBlank()) {
                    cedulasLegado.put(c, uCed);
                }
            }
        }
        for (Map.Entry<Usuario, String> entry : correosUsuarios.entrySet()) {
            Cuenta c = plataforma.buscarCuenta(entry.getValue());
            if (c != null && c.getDocumento().equals(entry.getKey().getCedula())) {
                entry.getKey().vincularCuenta(c);
            }
        }
        for (Map.Entry<Cuenta, String> entry : cedulasLegado.entrySet()) {
            Cuenta c = entry.getKey();
            if (!c.perteneceAEmpresa()) {
                for (Usuario u : plataforma.buscarUsuariosPorCedula(entry.getValue())) {
                    if (u.getCuenta() == null && c.getDocumento().equals(u.getCedula())) {
                        u.vincularCuenta(c);
                    }
                }
            }
        }
    }

    private void cargarInvitaciones(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT * FROM invitaciones WHERE empresa_id = ? ORDER BY orden")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (!(empresa.buscarUsuario(rs.getString("creada_por_cedula")) instanceof Gerente gerente)) {
                        continue;
                    }
                    String supCed = rs.getString("supervisor_cedula");
                    Supervisor sup = supCed != null && empresa.buscarUsuario(supCed) instanceof Supervisor s ? s : null;
                    String obraCod = rs.getString("obra_codigo");
                    Obra obra = obraCod == null ? null : empresa.buscarObra(obraCod);
                    Invitacion inv = new Invitacion(
                            CodigoInvitacion.de(rs.getString("codigo")),
                            rs.getString("rol"),
                            sup,
                            obra,
                            gerente,
                            rs.getTimestamp("creada").toLocalDateTime(),
                            rs.getTimestamp("vence").toLocalDateTime());
                    String correoUsada = rs.getString("usada_por_correo");
                    inv.restaurar(
                            EstadoInvitacion.valueOf(rs.getString("estado")),
                            correoUsada == null ? null : empresa.buscarCuenta(correoUsada),
                            leerMomento(rs, "usada"));
                    inv.asignarPuesto(rs.getString("puesto"), rs.getString("area"));
                    empresa.agregarInvitacion(inv);
                }
            }
        }
    }

    @Override
    public void guardar(Plataforma plataforma) {
        try {
            bd.ejecutarConReintento("guardar", conn -> {
                boolean autoAnterior = conn.getAutoCommit();
                conn.setAutoCommit(false);
                try {
                    limpiarTablasTransaccionales(conn);
                    int ordenEmpresa = 0;
                    for (Empresa empresa : plataforma.listarEmpresas()) {
                        int empId = insertarEmpresa(conn, empresa.getNombre(), ordenEmpresa++);
                        guardarCatalogo(conn, empId, empresa);
                        guardarObras(conn, empId, empresa);
                        guardarUsuarios(conn, empId, empresa);
                        guardarAreas(conn, empId, empresa);
                        guardarAsistenciasYNovedades(conn, empId, empresa);
                        guardarInventario(conn, empId, empresa.getInventario());
                        guardarEgresos(conn, empId, empresa);
                        guardarArchivosMetadatos(conn, empId, empresa);
                        guardarInvitaciones(conn, empId, empresa);
                        guardarSuscripcion(conn, empId, empresa);
                    }
                    guardarCuentas(conn, plataforma);
                    conn.commit();
                    return null;
                } catch (SQLException | RuntimeException e) {
                    try {
                        conn.rollback();
                    } catch (SQLException ignored) {
                    }
                    throw e;
                } finally {
                    try {
                        conn.setAutoCommit(autoAnterior);
                    } catch (SQLException ignored) {
                    }
                }
            });
        } catch (SQLException e) {
            throw new IllegalStateException("Error al guardar datos en " + bd.descripcion() + ": " + e.getMessage(), e);
        }
    }

    private void limpiarTablasTransaccionales(Connection conn) throws SQLException {
        String[] tablas = {
            "pagos_suscripcion", "suscripciones_empresa",
            "cuentas", "invitaciones", "archivos_metadatos", "egresos_talento",
            "asignaciones_inventario", "articulos_inventario", "novedades",
            "registros_asistencia", "retrasos_obra", "areas", "usuarios",
            "obras", "catalogo_puestos", "empresas"
        };
        try (Statement st = conn.createStatement()) {
            for (String tabla : tablas) {
                st.executeUpdate("DELETE FROM " + tabla);
            }
        }
    }

    private int insertarEmpresa(Connection conn, String nombre, int orden) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO empresas (nombre, orden) VALUES (?, ?)", Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, nombre);
            ps.setInt(2, orden);
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    return rs.getInt(1);
                }
            }
        }
        try (PreparedStatement ps = conn.prepareStatement("SELECT id FROM empresas WHERE nombre = ?")) {
            ps.setString(1, nombre);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    private void guardarCatalogo(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO catalogo_puestos (empresa_id, orden, puesto) VALUES (?, ?, ?)")) {
            int orden = 0;
            for (String puesto : empresa.getCatalogo().getPuestos()) {
                ps.setInt(1, empId);
                ps.setInt(2, orden++);
                ps.setString(3, puesto);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarObras(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sqlObra = "INSERT INTO obras (empresa_id, codigo, nombre, ubicacion, fecha_inicio, fecha_fin_estimada, "
                + "latitud, longitud, radio_metros, exige_codigo, secreto_codigo, estado, fecha_inicio_real, "
                + "fecha_conclusion, orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        String sqlRetraso = "INSERT INTO retrasos_obra (empresa_id, obra_codigo, id, fecha, reportado_cedula, "
                + "reportado_nombre, motivo, fin_anterior, fin_nuevo, revisado_cedula, revisado_nombre, fecha_revision) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement psO = conn.prepareStatement(sqlObra);
                PreparedStatement psR = conn.prepareStatement(sqlRetraso)) {
            int orden = 0;
            for (Obra o : empresa.listarObras()) {
                psO.setInt(1, empId);
                psO.setString(2, o.getCodigo());
                psO.setString(3, o.getNombre());
                psO.setString(4, o.getUbicacion());
                psO.setDate(5, Date.valueOf(o.getFechaInicio()));
                psO.setDate(6, Date.valueOf(o.getFechaFinEstimada()));
                ponerDouble(psO, 7, o.getLatitud());
                ponerDouble(psO, 8, o.getLongitud());
                psO.setInt(9, o.getRadioMetros());
                psO.setBoolean(10, o.exigeCodigo());
                psO.setString(11, o.getSecretoCodigo());
                psO.setString(12, o.getEstado().name());
                ponerFecha(psO, 13, o.getFechaInicioReal());
                ponerFecha(psO, 14, o.getFechaConclusion());
                psO.setInt(15, orden++);
                psO.addBatch();

                for (RetrasoObra r : o.getRetrasos()) {
                    psR.setInt(1, empId);
                    psR.setString(2, o.getCodigo());
                    psR.setInt(3, r.getId());
                    psR.setTimestamp(4, Timestamp.valueOf(r.getFecha()));
                    ponerFirma(psR, 5, r.getReportadoPor());
                    psR.setString(7, r.getMotivo());
                    psR.setDate(8, Date.valueOf(r.getFinAnterior()));
                    psR.setDate(9, Date.valueOf(r.getFinNuevo()));
                    ponerFirma(psR, 10, r.getRevisadoPor());
                    ponerMomento(psR, 12, r.getFechaRevision());
                    psR.addBatch();
                }
            }
            psO.executeBatch();
            psR.executeBatch();
        }
    }

    private void guardarUsuarios(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sql = "INSERT INTO usuarios (cedula, empresa_id, rol, nombre, clave_resumen, horario_dias, "
                + "hora_entrada, hora_salida, fecha_ingreso, secreto_dos_pasos, respaldos_dos_pasos, activo, "
                + "fecha_egreso, puesto, area_nombre, obra_codigo, supervisor_cedula, cuenta_correo, foto, orden) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            int orden = 0;
            for (Usuario u : empresa.listarTodos()) {
                Horario h = u.getHorario();
                ps.setString(1, u.getCedula());
                ps.setInt(2, empId);
                ps.setString(3, u.getRol());
                ps.setString(4, u.getNombre());
                ps.setString(5, u.getClaveResumen());
                ps.setString(6, h.getDias());
                ps.setTime(7, Time.valueOf(h.getHoraEntrada()));
                ps.setTime(8, Time.valueOf(h.getHoraSalida()));
                ponerFecha(ps, 9, u.getFechaIngreso());
                ps.setString(10, u.tieneDosPasos() ? u.getSecretoDosPasos() : null);
                ps.setString(11, u.getRespaldosDosPasos().isEmpty() ? null : String.join(",", u.getRespaldosDosPasos()));
                ps.setBoolean(12, u.estaActivo());
                ponerFecha(ps, 13, u.getFechaEgreso());
                ps.setString(14, u.getPuesto());
                ps.setString(15, u.getArea());
                ps.setString(16, u.getObra() == null ? null : u.getObra().getCodigo());
                ps.setString(17, u instanceof Empleado e && e.getSupervisor() != null ? e.getSupervisor().getCedula() : null);
                ps.setString(18, u.getCuenta() == null ? null : u.getCuenta().getCorreo());
                ps.setString(19, u.getFoto());
                ps.setInt(20, orden++);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarAreas(Connection conn, int empId, Empresa empresa) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO areas (empresa_id, nombre, supervisor_cedula, orden) VALUES (?, ?, ?, ?)")) {
            int orden = 0;
            for (Area a : empresa.listarAreas()) {
                ps.setInt(1, empId);
                ps.setString(2, a.getNombre());
                ps.setString(3, a.getSupervisor() == null ? null : a.getSupervisor().getCedula());
                ps.setInt(4, orden++);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarAsistenciasYNovedades(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sqlAsist = "INSERT INTO registros_asistencia (empresa_id, usuario_cedula, orden, fecha, hora_entrada, hora_salida, "
                + "tarde, estado_extra, verificacion, motivo_verificacion, lat_entrada, lon_entrada, prec_entrada, "
                + "lat_salida, lon_salida, prec_salida, foto_entrada_id, direccion_entrada, nota_entrada) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        String sqlNov = "INSERT INTO novedades (id, empresa_id, codigo_tipo, afectado_cedula, registrada_cedula, "
                + "registrada_nombre, desde, hasta, descripcion, fecha_registro, estado, revisada_cedula, "
                + "revisada_nombre, nota, fecha_revision, extras_texto) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement psA = conn.prepareStatement(sqlAsist);
                PreparedStatement psN = conn.prepareStatement(sqlNov)) {
            for (Usuario u : empresa.listarTodos()) {
                int orden = 0;
                for (RegistroAsistencia a : u.getAsistencias()) {
                    psA.setInt(1, empId);
                    psA.setString(2, u.getCedula());
                    psA.setInt(3, orden++);
                    psA.setDate(4, Date.valueOf(a.getFecha()));
                    psA.setTime(5, Time.valueOf(a.getHoraEntrada()));
                    if (a.getHoraSalida() == null) {
                        psA.setNull(6, Types.TIME);
                    } else {
                        psA.setTime(6, Time.valueOf(a.getHoraSalida()));
                    }
                    psA.setBoolean(7, a.isTarde());
                    psA.setString(8, a.getEstadoExtra().name());
                    psA.setString(9, a.getVerificacion().name());
                    psA.setString(10, a.getMotivoVerificacion());
                    ponerUbicacion(psA, 11, a.getUbicacionEntrada());
                    ponerUbicacion(psA, 14, a.getUbicacionSalida());
                    psA.setString(17, a.getFotoEntrada());
                    psA.setString(18, a.getDireccionEntrada());
                    psA.setString(19, a.getNotaEntrada());
                    psA.addBatch();
                }

                for (Novedad n : u.getHistorial().getNovedades()) {
                    psN.setInt(1, n.getId());
                    psN.setInt(2, empId);
                    psN.setString(3, n.getCodigoTipo());
                    psN.setString(4, n.getAfectado().getCedula());
                    ponerFirma(psN, 5, n.getRegistradaPor());
                    psN.setDate(7, Date.valueOf(n.getDesde()));
                    psN.setDate(8, Date.valueOf(n.getHasta()));
                    psN.setString(9, n.getDescripcion());
                    psN.setTimestamp(10, Timestamp.valueOf(n.getFechaRegistro()));
                    psN.setString(11, n.getEstado().name());
                    ponerFirma(psN, 12, n.getRevisadaPor());
                    psN.setString(14, n.getNota());
                    ponerMomento(psN, 15, n.getFechaRevision());
                    psN.setString(16, Campos.extrasATexto(n.getExtras()));
                    psN.addBatch();
                }
            }
            psA.executeBatch();
            psN.executeBatch();
        }
    }

    private void guardarInventario(Connection conn, int empId, Inventario inventario) throws SQLException {
        String sqlArt = "INSERT INTO articulos_inventario (empresa_id, codigo, categoria, nombre, marca, serie, "
                + "cantidad, estado, nota, orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        String sqlAsig = "INSERT INTO asignaciones_inventario (empresa_id, id, articulo_codigo, persona_cedula, "
                + "persona_nombre, cantidad, fecha, entregado_cedula, entregado_nombre, obra, devolucion_prevista, "
                + "nota, fecha_devolucion, recibido_cedula, recibido_nombre, condicion, nota_devolucion) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement psArt = conn.prepareStatement(sqlArt);
                PreparedStatement psAsig = conn.prepareStatement(sqlAsig)) {
            int orden = 0;
            for (Articulo a : inventario.listar()) {
                psArt.setInt(1, empId);
                psArt.setString(2, a.getCodigo());
                psArt.setString(3, a.getCategoria().name());
                psArt.setString(4, a.getNombre());
                psArt.setString(5, a.getMarca());
                psArt.setString(6, a.getSerie());
                psArt.setInt(7, a.getCantidad());
                psArt.setString(8, a.getEstado().name());
                psArt.setString(9, a.getNota());
                psArt.setInt(10, orden++);
                psArt.addBatch();
            }
            for (Asignacion g : inventario.asignaciones()) {
                psAsig.setInt(1, empId);
                psAsig.setInt(2, g.getId());
                psAsig.setString(3, g.getArticulo().getCodigo());
                ponerFirma(psAsig, 4, g.getPersona());
                psAsig.setInt(6, g.getCantidad());
                psAsig.setTimestamp(7, Timestamp.valueOf(g.getFecha()));
                ponerFirma(psAsig, 8, g.getEntregadoPor());
                psAsig.setString(10, g.getObra());
                ponerFecha(psAsig, 11, g.getDevolucionPrevista());
                psAsig.setString(12, g.getNota());
                ponerMomento(psAsig, 13, g.getFechaDevolucion());
                ponerFirma(psAsig, 14, g.getRecibidoPor());
                psAsig.setString(16, g.getCondicion() == null ? null : g.getCondicion().name());
                psAsig.setString(17, g.getNotaDevolucion());
                psAsig.addBatch();
            }
            psArt.executeBatch();
            psAsig.executeBatch();
        }
    }

    private void guardarEgresos(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sql = "INSERT INTO egresos_talento (empresa_id, id, cedula, nombre, rol, puesto, area, fecha_ingreso, "
                + "tipo, fecha, motivo, registrado_cedula, registrado_nombre, fecha_registro, voucher_id, carta_id, "
                + "devolvio_equipos, nota_equipos, ficha_eliminada, expediente) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (Egreso e : empresa.listarEgresos()) {
                ps.setInt(1, empId);
                ps.setInt(2, e.getId());
                ps.setString(3, e.getCedula());
                ps.setString(4, e.getNombre());
                ps.setString(5, e.getRol());
                ps.setString(6, e.getPuesto());
                ps.setString(7, e.getArea());
                ponerFecha(ps, 8, e.getFechaIngreso());
                ps.setString(9, e.getTipo().name());
                ps.setDate(10, Date.valueOf(e.getFecha()));
                ps.setString(11, e.getMotivo());
                ponerFirma(ps, 12, e.getRegistradoPor());
                ps.setTimestamp(14, Timestamp.valueOf(e.getFechaRegistro()));
                ps.setString(15, e.getVoucher());
                ps.setString(16, e.getCarta());
                ps.setBoolean(17, e.devolvioEquipos());
                ps.setString(18, e.getNotaEquipos());
                ponerMomento(ps, 19, e.getFichaEliminada());
                ps.setString(20, e.getExpediente());
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarArchivosMetadatos(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sql = "INSERT INTO archivos_metadatos (id, empresa_id, nombre, tipo, tamano, fecha, subido_cedula, "
                + "subido_nombre, cedula_persona, confidencial) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (ArchivoAdjunto f : empresa.listarArchivos()) {
                ps.setString(1, f.id());
                ps.setInt(2, empId);
                ps.setString(3, f.nombre());
                ps.setString(4, f.tipo());
                ps.setLong(5, f.tamano());
                ps.setTimestamp(6, Timestamp.valueOf(f.fecha()));
                ponerFirma(ps, 7, f.subidoPor());
                ps.setString(9, f.cedulaPersona());
                ps.setBoolean(10, f.confidencial());
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarInvitaciones(Connection conn, int empId, Empresa empresa) throws SQLException {
        String sql = "INSERT INTO invitaciones (codigo, empresa_id, rol, supervisor_cedula, obra_codigo, "
                + "creada_por_cedula, creada, vence, estado, usada_por_correo, usada, puesto, area, orden) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            int orden = 0;
            for (Invitacion v : empresa.listarInvitaciones()) {
                ps.setString(1, v.getCodigo().toString());
                ps.setInt(2, empId);
                ps.setString(3, v.getRol());
                ps.setString(4, v.getSupervisor() == null ? null : v.getSupervisor().getCedula());
                ps.setString(5, v.getObra() == null ? null : v.getObra().getCodigo());
                ps.setString(6, v.getCreadaPor().getCedula());
                ps.setTimestamp(7, Timestamp.valueOf(v.getCreada()));
                ps.setTimestamp(8, Timestamp.valueOf(v.getVence()));
                ps.setString(9, v.getEstadoGuardado().name());
                ps.setString(10, v.getUsadaPor() == null ? null : v.getUsadaPor().getCorreo());
                ponerMomento(ps, 11, v.getUsada());
                ps.setString(12, v.getPuesto());
                ps.setString(13, v.getArea());
                ps.setInt(14, orden++);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private void guardarCuentas(Connection conn, Plataforma plataforma) throws SQLException {
        String sql = "INSERT INTO cuentas (correo, clave_resumen, nombre, apellido, documento, telefono, "
                + "registrada, usuario_cedula, verificada, foto, orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            int orden = 0;
            for (Cuenta c : plataforma.listarCuentas()) {
                ps.setString(1, c.getCorreo());
                ps.setString(2, c.getClaveResumen());
                ps.setString(3, c.getNombre());
                ps.setString(4, c.getApellido());
                ps.setString(5, c.getDocumento());
                ps.setString(6, c.getTelefono());
                ps.setTimestamp(7, Timestamp.valueOf(c.getRegistrada()));
                ps.setString(8, c.getUsuario() == null ? null : c.getUsuario().getCedula());
                ps.setBoolean(9, c.estaVerificada());
                ps.setString(10, c.getFoto());
                ps.setInt(11, orden++);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private static String aHoraTexto(Time t) {
        LocalTime lt = t.toLocalTime();
        return String.format("%02d:%02d", lt.getHour(), lt.getMinute());
    }

    private static LocalDate leerFecha(ResultSet rs, String col) throws SQLException {
        Date d = rs.getDate(col);
        return d == null ? null : d.toLocalDate();
    }

    private static LocalDateTime leerMomento(ResultSet rs, String col) throws SQLException {
        Timestamp ts = rs.getTimestamp(col);
        return ts == null ? null : ts.toLocalDateTime();
    }

    private static Double leerDouble(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    private static Firma leerFirma(ResultSet rs, String colCedula, String colNombre) throws SQLException {
        String ced = rs.getString(colCedula);
        String nom = rs.getString(colNombre);
        return ced == null || nom == null ? null : new Firma(ced, nom);
    }

    private static void ponerFecha(PreparedStatement ps, int idx, LocalDate f) throws SQLException {
        if (f == null) {
            ps.setNull(idx, Types.DATE);
        } else {
            ps.setDate(idx, Date.valueOf(f));
        }
    }

    private static void ponerMomento(PreparedStatement ps, int idx, LocalDateTime m) throws SQLException {
        if (m == null) {
            ps.setNull(idx, Types.TIMESTAMP);
        } else {
            ps.setTimestamp(idx, Timestamp.valueOf(m));
        }
    }

    private static void ponerDouble(PreparedStatement ps, int idx, Double v) throws SQLException {
        if (v == null) {
            ps.setNull(idx, Types.DOUBLE);
        } else {
            ps.setDouble(idx, v);
        }
    }

    private static void ponerFirma(PreparedStatement ps, int idxCedula, Firma f) throws SQLException {
        if (f == null) {
            ps.setNull(idxCedula, Types.VARCHAR);
            ps.setNull(idxCedula + 1, Types.VARCHAR);
        } else {
            ps.setString(idxCedula, f.cedula());
            ps.setString(idxCedula + 1, f.nombre());
        }
    }

    private static void ponerUbicacion(PreparedStatement ps, int idxBase, RegistroAsistencia.Ubicacion u) throws SQLException {
        if (u == null) {
            ps.setNull(idxBase, Types.DOUBLE);
            ps.setNull(idxBase + 1, Types.DOUBLE);
            ps.setNull(idxBase + 2, Types.DOUBLE);
        } else {
            ps.setDouble(idxBase, u.latitud());
            ps.setDouble(idxBase + 1, u.longitud());
            ponerDouble(ps, idxBase + 2, u.precision());
        }
    }

    private void cargarSuscripcion(Connection conn, int empId, Empresa empresa) throws SQLException {
        SuscripcionEmpresa sub = empresa.getSuscripcion();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT plan, estado, ciclo, fecha_inicio, fecha_vencimiento, cupos_extra, prueba_gratis_usada, "
                        + "codigo_referido_propio, referido_por_codigo, bono_referido_otorgado, meses_bono_referidos, "
                        + "aprobada_por, nota_admin FROM suscripciones_empresa WHERE empresa_id = ?")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    sub.restaurar(
                            PlanComercial.valueOf(rs.getString("plan")),
                            EstadoSuscripcion.valueOf(rs.getString("estado")),
                            CicloFacturacion.valueOf(rs.getString("ciclo")),
                            leerFecha(rs, "fecha_inicio"),
                            leerFecha(rs, "fecha_vencimiento"),
                            rs.getInt("cupos_extra"),
                            rs.getBoolean("prueba_gratis_usada"),
                            rs.getString("codigo_referido_propio"),
                            rs.getString("referido_por_codigo"),
                            rs.getBoolean("bono_referido_otorgado"),
                            rs.getInt("meses_bono_referidos"),
                            rs.getString("aprobada_por"),
                            rs.getString("nota_admin"));
                }
            }
        }
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, plan, ciclo, cupos_extra, monto_usd, metodo_pago, referencia, archivo_comprobante_id, "
                        + "nota_cliente, codigo_referido_usado, fecha_solicitud, estado, revisado_por, nota_revision, "
                        + "fecha_revision FROM pagos_suscripcion WHERE empresa_id = ? ORDER BY id")) {
            ps.setInt(1, empId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    SolicitudPagoSuscripcion pago = new SolicitudPagoSuscripcion(
                            rs.getInt("id"),
                            PlanComercial.valueOf(rs.getString("plan")),
                            CicloFacturacion.valueOf(rs.getString("ciclo")),
                            rs.getInt("cupos_extra"),
                            rs.getDouble("monto_usd"),
                            rs.getString("metodo_pago"),
                            rs.getString("referencia"),
                            rs.getString("archivo_comprobante_id"),
                            rs.getString("nota_cliente"),
                            rs.getString("codigo_referido_usado"),
                            leerMomento(rs, "fecha_solicitud"));
                    pago.restaurarRevision(
                            SolicitudPagoSuscripcion.EstadoPago.valueOf(rs.getString("estado")),
                            rs.getString("revisado_por"),
                            rs.getString("nota_revision"),
                            leerMomento(rs, "fecha_revision"));
                    sub.restaurarPago(pago);
                }
            }
        }
    }

    private void guardarSuscripcion(Connection conn, int empId, Empresa empresa) throws SQLException {
        SuscripcionEmpresa sub = empresa.getSuscripcion();
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO suscripciones_empresa (empresa_id, plan, estado, ciclo, fecha_inicio, fecha_vencimiento, "
                        + "cupos_extra, prueba_gratis_usada, codigo_referido_propio, referido_por_codigo, "
                        + "bono_referido_otorgado, meses_bono_referidos, aprobada_por, nota_admin) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
            ps.setInt(1, empId);
            ps.setString(2, sub.getPlan().name());
            ps.setString(3, sub.getEstado().name());
            ps.setString(4, sub.getCiclo().name());
            ponerFecha(ps, 5, sub.getFechaInicio());
            ponerFecha(ps, 6, sub.getFechaVencimiento());
            ps.setInt(7, sub.getCuposExtra());
            ps.setBoolean(8, sub.isPruebaGratisUsada());
            ps.setString(9, sub.getCodigoReferidoPropio());
            ps.setString(10, sub.getReferidoPorCodigo());
            ps.setBoolean(11, sub.isBonoReferidoOtorgado());
            ps.setInt(12, sub.getMesesBonoReferidos());
            ps.setString(13, sub.getAprobadaPor());
            ps.setString(14, sub.getNotaAdmin());
            ps.executeUpdate();
        }
        if (!sub.getPagos().isEmpty()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO pagos_suscripcion (empresa_id, id, plan, ciclo, cupos_extra, monto_usd, metodo_pago, "
                            + "referencia, archivo_comprobante_id, nota_cliente, codigo_referido_usado, fecha_solicitud, "
                            + "estado, revisado_por, nota_revision, fecha_revision) "
                            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
                for (SolicitudPagoSuscripcion p : sub.getPagos()) {
                    ps.setInt(1, empId);
                    ps.setInt(2, p.getId());
                    ps.setString(3, p.getPlan().name());
                    ps.setString(4, p.getCiclo().name());
                    ps.setInt(5, p.getCuposExtra());
                    ps.setDouble(6, p.getMontoUsd());
                    ps.setString(7, p.getMetodoPago());
                    ps.setString(8, p.getReferencia());
                    ps.setString(9, p.getArchivoComprobanteId());
                    ps.setString(10, p.getNotaCliente());
                    ps.setString(11, p.getCodigoReferidoUsado());
                    ponerMomento(ps, 12, p.getFechaSolicitud());
                    ps.setString(13, p.getEstado().name());
                    ps.setString(14, p.getRevisadoPor());
                    ps.setString(15, p.getNotaRevision());
                    ponerMomento(ps, 16, p.getFechaRevision());
                    ps.addBatch();
                }
                ps.executeBatch();
            }
        }
    }
}
