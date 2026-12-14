package construtrack.servicio;

import static construtrack.Datos.HOY;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import construtrack.CorreoFalso;
import construtrack.Datos;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Empresa;
import construtrack.modelo.EstadoHorasExtra;
import construtrack.modelo.Gerente;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.modelo.novedades.Categoria;
import construtrack.modelo.novedades.EstadoNovedad;
import construtrack.persistencia.RepositorioMemoria;
import construtrack.persistencia.RepositorioTexto;
import construtrack.modelo.novedades.FabricaNovedades;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class MultiempresaTest {
    private final Datos d = new Datos();
    private final CorreoFalso correo = new CorreoFalso();
    private final Servicios servicios = new Servicios(d.empresa.getPlataforma(), new RepositorioMemoria(d.empresa),
            Datos.RELOJ, 1, correo);

    @TempDir
    Path carpeta;

    private Map<String, String> datos(String correo, String documento, String tipo, String empresa) {
        Map<String, String> m = new HashMap<>(Map.of("correo", correo, "clave", "clave123", "confirmacion", "clave123",
                "nombre", "Marta", "apellido", "Rivas", "documento", documento, "telefono", "04121234567"));
        if (tipo != null) {
            m.put("tipo", tipo);
        }
        if (empresa != null) {
            m.put("empresa", empresa);
        }
        return m;
    }

    private Cuenta registrarYConfirmar(Map<String, String> datos) {
        Cuenta cuenta = servicios.registro().registrar(datos);
        servicios.registro().confirmarCorreo(cuenta, correo.ultimoCodigo());
        return cuenta;
    }

    private Gerente registrarJefaNorte() {
        Cuenta cuenta = servicios.registro().registrar(datos("marta@correo.com", "15111222", "gerente", "Constructora Norte"));
        assertFalse(cuenta.perteneceAEmpresa(), "La empresa espera a que confirme el correo");
        Usuario jefa = servicios.registro().confirmarCorreo(cuenta, correo.ultimoCodigo());
        assertTrue(cuenta.perteneceAEmpresa(), "Al confirmar el correo, el gerente queda dentro de su empresa");
        assertSame(cuenta.getUsuario(), jefa);
        return (Gerente) jefa;
    }

    @Test
    @DisplayName("Un gerente se registra con su empresa: entra sin código y es Gerente de una empresa nueva")
    void gerenteCreaSuEmpresa() {
        Gerente marta = registrarJefaNorte();
        assertEquals("Constructora Norte", marta.getEmpresa().getNombre());
        assertEquals(2, d.empresa.getPlataforma().listarEmpresas().size());
        assertEquals(HOY, marta.getFechaIngreso());
        assertFalse(servicios.autenticacion().ingresar("marta@correo.com", "clave123").pendienteDeUnirse());
        assertSame(marta, servicios.autenticacion().ingresar("15111222", "clave123").usuario());
    }

    @Test
    @DisplayName("Las empresas están aisladas: el gerente de una no ve ni toca nada de la otra")
    void aislamiento() {
        Gerente marta = registrarJefaNorte();
        assertEquals(1, servicios.personal().listarVisibles(marta).size(), "Solo se ve a sí misma");
        assertEquals(5, servicios.personal().listarVisibles(d.gerente).size(), "Carlos no ve a Marta");
        assertThrows(NoEncontradoException.class, () -> servicios.personal().ver(marta, "30000001"),
                "Una cédula de otra empresa «no existe»");

        var reposo = servicios.novedades().registrar(d.ana, Categoria.LICENCIA, "PERMISO_LABORAL", "30000001", HOY, null,
                "Trámite", Map.of());
        assertTrue(servicios.novedades().listar(marta, null).isEmpty());
        assertThrows(RuntimeException.class, () -> servicios.novedades().revisar(marta, reposo.getId(),
                EstadoNovedad.APROBADA, "ok, aprobado"), "No puede aprobar permisos de otra empresa");
        assertFalse(marta.puedeRevisar(reposo));
        assertFalse(marta.puedeAprobarHorasDe(d.jose));
        assertThrows(PermisoDenegadoException.class, () -> marta.revisarHorasExtra(d.jose, HOY, EstadoHorasExtra.APROBADAS));
        assertThrows(NoEncontradoException.class, () -> servicios.obras().asignar(marta, "30000001", ""));
        var tabla = servicios.supervision().estadisticas(marta, "mes").resumenes();
        assertEquals(1, tabla.size(), "En la tabla solo aparece ella");
        assertEquals(marta.getCedula(), tabla.get(0).cedula());
        assertTrue(servicios.invitaciones().listar(marta).isEmpty());
    }

    @Test
    @DisplayName("Con un código de la empresa Norte, la persona queda en Norte (no en la otra)")
    void unirseALaEmpresaDelCodigo() {
        Gerente marta = registrarJefaNorte();
        var inv = servicios.invitaciones().crear(marta, "Empleado", "", "", 7, "");
        Cuenta pablo = registrarYConfirmar(datos("pablo@correo.com", "28555111", null, null));
        Usuario ficha = servicios.registro().unirse(pablo, inv.getCodigo().toString());
        assertEquals("Constructora Norte", ficha.getEmpresa().getNombre());
        assertEquals(2, servicios.personal().listarVisibles(marta).size());
        assertEquals(5, servicios.personal().listarVisibles(d.gerente).size());
    }

    @Test
    @DisplayName("La cédula es única en todo el sistema y el nombre de empresa no se repite")
    void unicidad() {
        registrarJefaNorte();
        assertThrows(OperacionInvalidaException.class, () -> servicios.registro().registrar(
                datos("otra@correo.com", "30000001", null, null)), "La cédula de José ya existe en otra empresa");
        assertThrows(OperacionInvalidaException.class, () -> servicios.registro().registrar(
                datos("x@correo.com", "17000111", "gerente", "constructora norte")), "Nombre repetido");
        assertThrows(RuntimeException.class, () -> servicios.registro().registrar(
                datos("y@correo.com", "17000222", "gerente", "AB")), "Nombre muy corto");
        assertEquals(null, d.empresa.getPlataforma().buscarCuenta("x@correo.com"),
                "Si la empresa no se puede crear, tampoco queda la cuenta");
    }

    @Test
    @DisplayName("Una cuenta ya registrada puede crear su empresa después y pertenecer a varias empresas con distintos roles")
    void crearEmpresaDespuesYMultiempresaPorUsuario() {
        Cuenta cuenta = registrarYConfirmar(datos("luisa@correo.com", "19222333", null, null));
        assertFalse(cuenta.perteneceAEmpresa());
        Gerente luisaGerente = servicios.registro().crearEmpresa(cuenta, "Obras Luisa");
        assertNotNull(luisaGerente.getEmpresa());
        assertEquals(1, cuenta.getUsuarios().size());

        // La misma cuenta Luisa puede trabajar como Empleada o Supervisora en otra empresa (ej. Constructora Norte)
        Gerente marta = registrarJefaNorte();
        var invNorte = servicios.invitaciones().crear(marta, "Supervisor", "", "", 7, "luisa@correo.com");
        Usuario luisaEnNorte = servicios.registro().unirse(cuenta, invNorte.getCodigo().toString());
        assertEquals("Supervisor", luisaEnNorte.getRol());
        assertEquals("Constructora Norte", luisaEnNorte.getEmpresa().getNombre());
        assertEquals(2, cuenta.getUsuarios().size());
        assertSame(luisaGerente, cuenta.usuarioEn("Obras Luisa"));
        assertSame(luisaEnNorte, cuenta.usuarioEn("Constructora Norte"));

        // No puede unirse dos veces a la misma empresa
        var invRepetida = servicios.invitaciones().crear(marta, "Empleado", "", "", 7, "");
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.registro().unirse(cuenta, invRepetida.getCodigo().toString()));

        // Guardar y cargar conserva las múltiples membresías de la misma cuenta
        FabricaNovedades fabrica = FabricaNovedades.conTiposPorDefecto();
        Path archivo = carpeta.resolve("multiempresa-usuario.txt");
        new RepositorioTexto(archivo, () -> d.empresa, fabrica).guardar(d.empresa.getPlataforma());
        var cargada = new RepositorioTexto(archivo, () -> null, fabrica).cargar();
        Cuenta luisaCargada = cargada.buscarCuenta("luisa@correo.com");
        assertEquals(2, luisaCargada.getUsuarios().size());
        assertEquals("Gerente", luisaCargada.usuarioEn("Obras Luisa").getRol());
        assertEquals("Supervisor", luisaCargada.usuarioEn("Constructora Norte").getRol());
    }

    @Test
    @DisplayName("Eliminar empresa exige validaciones estrictas de seguridad y conserva las demás empresas del usuario")
    void eliminarEmpresaConPasosDeSeguridad() {
        Cuenta cuenta = registrarYConfirmar(datos("dueno@correo.com", "18444555", null, null));
        Gerente g1 = servicios.registro().crearEmpresa(cuenta, "Constructora Alfa");
        Gerente g2 = servicios.registro().crearEmpresa(cuenta, "Constructora Beta");
        assertEquals(2, cuenta.getUsuarios().size());

        // Un empleado o supervisor no puede eliminar la empresa
        var inv = servicios.invitaciones().crear(g1, "Supervisor", "", "", 7, "");
        Cuenta supCuenta = registrarYConfirmar(datos("sup@correo.com", "21333444", null, null));
        Usuario sup = servicios.registro().unirse(supCuenta, inv.getCodigo().toString());
        assertThrows(PermisoDenegadoException.class,
                () -> servicios.registro().eliminarEmpresa(sup, "Constructora Alfa", "ELIMINAR", "clave123", ""));

        // Falla si el nombre no coincide, falta la palabra ELIMINAR o la clave es incorrecta
        assertThrows(construtrack.modelo.excepciones.DatoInvalidoException.class,
                () -> servicios.registro().eliminarEmpresa(g1, "Constructora Equivocada", "ELIMINAR", "clave123", ""));
        assertThrows(construtrack.modelo.excepciones.DatoInvalidoException.class,
                () -> servicios.registro().eliminarEmpresa(g1, "Constructora Alfa", "BORRAR", "clave123", ""));
        assertThrows(construtrack.modelo.excepciones.DatoInvalidoException.class,
                () -> servicios.registro().eliminarEmpresa(g1, "Constructora Alfa", "ELIMINAR", "claveErronea9", ""));

        // Eliminación válida borra solo Constructora Alfa y conserva Constructora Beta y la cuenta
        Usuario restante = servicios.registro().eliminarEmpresa(g1, "Constructora Alfa", "ELIMINAR", "clave123", "");
        assertSame(g2, restante);
        assertEquals(1, cuenta.getUsuarios().size());
        assertEquals(null, d.empresa.getPlataforma().buscarEmpresa("Constructora Alfa"));
        assertNotNull(d.empresa.getPlataforma().buscarEmpresa("Constructora Beta"));

        // El enlace de invitación incluye correo y código HTTPS
        MensajeInvitacion msg = new MensajeInvitacion("https://construtrackfm.netlify.app/");
        var invBeta = servicios.invitaciones().crear(g2, "Empleado", "", "", 7, "");
        String html = msg.html(invBeta, "nuevo@correo.com");
        assertTrue(html.contains("https://construtrackfm.netlify.app/app.html#registro?correo=nuevo%40correo.com&amp;codigo="
                + invBeta.getCodigo()));
    }

    @Test
    @DisplayName("Guardar y cargar conserva varias empresas con sus personas y cuentas")
    void persistenciaVariasEmpresas() {
        Gerente marta = registrarJefaNorte();
        servicios.obras().crear(marta, Map.of("nombre", "Galpón Norte", "ubicacion", "Maracay",
                "inicio", HOY.toString(), "fin", HOY.plusMonths(3).toString()));
        FabricaNovedades fabrica = FabricaNovedades.conTiposPorDefecto();
        Path archivo = carpeta.resolve("plataforma.txt");
        new RepositorioTexto(archivo, () -> d.empresa, fabrica).guardar(d.empresa.getPlataforma());
        var cargada = new RepositorioTexto(archivo, () -> null, fabrica).cargar();
        assertEquals(2, cargada.listarEmpresas().size());
        Empresa norte = cargada.listarEmpresas().get(1);
        assertEquals("Constructora Norte", norte.getNombre());
        assertEquals(1, norte.listarObras().size());
        assertSame(norte, cargada.autenticar("15111222", "clave123").getEmpresa());
        assertSame(norte, cargada.buscarCuenta("marta@correo.com").getUsuario().getEmpresa());
    }

    @Test
    @DisplayName("Las cifras de la portada suman todas las empresas sin exponer sus datos")
    void cifrasPublicasAgregadas() {
        Gerente marta = registrarJefaNorte();
        servicios.obras().crear(marta, Map.of("nombre", "Galpón Norte", "ubicacion", "Maracay",
                "inicio", HOY.toString(), "fin", HOY.plusMonths(3).toString()));
        var cifras = servicios.personal().cifrasPublicas();
        assertEquals(2, cifras.empresas());
        assertEquals(6, cifras.personas());
        assertEquals(1, cifras.obras());
    }
}
