package construtrack.servicio;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import construtrack.CorreoFalso;
import construtrack.Datos;
import construtrack.RelojAjustable;
import construtrack.controlador.web.ControladorSesion;
import construtrack.controlador.web.GestorSesiones;
import construtrack.controlador.web.ManejadorApi;
import construtrack.controlador.web.ServidorWeb;
import construtrack.modelo.ArchivoAdjunto;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Invitacion;
import construtrack.modelo.RegistroAsistencia;
import construtrack.modelo.excepciones.CredencialesInvalidasException;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.DemasiadosIntentosException;
import construtrack.modelo.reportes.Documento;
import construtrack.modelo.reportes.FormateadorCSV;
import construtrack.persistencia.AlmacenArchivosMemoria;
import construtrack.persistencia.BaseDatosSql;
import construtrack.persistencia.RepositorioMemoria;
import java.io.ByteArrayInputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AuditoriaCiberseguridad14PuntosTest {
    private static final byte[] JPEG_MINIMO = new byte[] {
        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01, 0x01,
        0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, (byte) 0xFF, (byte) 0xD9
    };

    private Datos d;
    private RelojAjustable reloj;
    private RepositorioMemoria repositorio;
    private CorreoFalso correo;
    private AlmacenArchivosMemoria almacenArchivos;
    private Servicios servicios;
    private ServidorWeb servidor;
    private HttpClient http;

    @BeforeEach
    void preparar() throws Exception {
        d = new Datos();
        reloj = new RelojAjustable(Datos.RELOJ);
        repositorio = new RepositorioMemoria(d.empresa);
        correo = new CorreoFalso();
        almacenArchivos = new AlmacenArchivosMemoria();
        servicios = new Servicios(d.empresa.getPlataforma(), repositorio, reloj, 1, correo, Runnable::run, almacenArchivos);
        servidor = new ServidorWeb(servicios, 0, "*");
        servidor.iniciar();
        http = HttpClient.newHttpClient();
    }

    @AfterEach
    void cerrar() {
        if (servidor != null) {
            servidor.detener();
        }
    }

    private HttpResponse<String> get(String ruta, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(servidor.getUrl() + ruta)).GET();
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    private HttpResponse<String> post(String ruta, String json, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(servidor.getUrl() + ruta))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    private String login(String id, String clave) throws Exception {
        HttpResponse<String> r = post("/api/login",
                "{\"identificador\":\"" + id + "\",\"clave\":\"" + clave + "\"}", null);
        assertEquals(200, r.statusCode(), r.body());
        Matcher m = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"").matcher(r.body());
        assertTrue(m.find(), "No vino token en: " + r.body());
        return m.group(1);
    }

    @Test
    @DisplayName("1. Escribir /admin y rutas ocultas: devuelve 404/401/403 sin paneles administrativos expuestos")
    void prueba01EscribirAdmin() throws Exception {
        assertEquals(404, get("/admin", null).statusCode());
        assertEquals(404, get("/admin.html", null).statusCode());
        assertEquals(404, get("/.env", null).statusCode());
        assertEquals(404, get("/_headers", null).statusCode());
        assertEquals(404, get("/api/admin", null).statusCode());
        assertEquals(401, get("/api/usuarios", null).statusCode());
        assertEquals(401, get("/api/talento", null).statusCode());

        String tokenEmpleado = login(d.jose.getCedula(), "emp123");
        assertEquals(403, get("/api/usuarios", tokenEmpleado).statusCode());
        assertEquals(403, get("/api/talento", tokenEmpleado).statusCode());
        assertEquals(403, get("/api/inventario", tokenEmpleado).statusCode());
    }

    @Test
    @DisplayName("2. Cambiar el ID en la URL (IDOR): un empleado no puede ver datos ni fotos de otros empleados o empresas")
    void prueba02CambiarIdEnUrlIdor() throws Exception {
        // Subir un documento confidencial y una foto de otro empleado (Laura)
        byte[] pdfValido = "%PDF-1.4 documento privado".getBytes(StandardCharsets.UTF_8);
        ArchivoAdjunto confidencial = servicios.archivos().subir(d.gerente, "liquidacion.pdf", pdfValido, d.laura.getCedula(), true);
        RegistroAsistencia entradaLaura = servicios.asistencia().marcarEntrada(
                d.laura, null, 10.4806, -66.9036, 8.0, JPEG_MINIMO, "Av. Principal", "Piso 2");

        String tokenJose = login(d.jose.getCedula(), "emp123");
        // José cambia la cédula en la URL para espiar a Laura o al Gerente
        assertEquals(403, get("/api/usuarios/" + d.laura.getCedula(), tokenJose).statusCode());
        assertEquals(403, get("/api/usuarios/" + d.gerente.getCedula(), tokenJose).statusCode());
        // José cambia el ID de archivo en la URL para descargar documento confidencial o la foto de Laura
        assertEquals(403, get("/api/archivos/" + confidencial.id(), tokenJose).statusCode());
        assertEquals(403, get("/api/archivos/" + entradaLaura.getFotoEntrada(), tokenJose).statusCode());

        // En cambio Laura y el Gerente sí pueden ver la foto de Laura
        String tokenLaura = login(d.laura.getCedula(), "emp123");
        assertEquals(200, get("/api/archivos/" + entradaLaura.getFotoEntrada(), tokenLaura).statusCode());
    }

    @Test
    @DisplayName("3. API key en el navegador: ni HTML, ni JS, ni la API filtran claves secretas, hashes PBKDF2 o credenciales SQL")
    void prueba03SinApiKeysEnNavegador() throws Exception {
        for (String ruta : List.of("/", "/app.html", "/js/config.js", "/js/api.js", "/api/estado", "/api/publico")) {
            String cuerpo = get(ruta, null).body();
            assertFalse(cuerpo.contains("BREVO_API_KEY"));
            assertFalse(cuerpo.contains("GMAIL_SCRIPT_CLAVE"));
            assertFalse(cuerpo.contains("UPSTASH_REDIS_REST_TOKEN"));
            assertFalse(cuerpo.contains("DATABASE_URL"));
            assertFalse(cuerpo.contains("pbkdf2-sha256$"));
        }
        String tokenJose = login(d.jose.getCedula(), "emp123");
        String yo = get("/api/yo", tokenJose).body();
        assertFalse(yo.contains("pbkdf2-sha256$"), "El hash de contraseña nunca viaja al navegador");
        assertFalse(yo.contains("claveResumen"));

        // Verificar que la portada nueva incluye AteStackDev, correo oficial y foto generada
        String portada = get("/", null).body();
        assertTrue(portada.contains("AteStackDev"));
        assertTrue(portada.contains("atestackdev@gmail.com"));
        HttpResponse<byte[]> heroImg = http.send(
                HttpRequest.newBuilder(URI.create(servidor.getUrl() + "/img/corp-hero.jpg")).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, heroImg.statusCode());
        assertEquals("image/jpeg", heroImg.headers().firstValue("Content-Type").orElse(""));
    }

    @Test
    @DisplayName("4. Editar el precio / parámetros calculados: el servidor ignora estados y horas falsificadas por el cliente")
    void prueba04ManipulacionParametrosCliente() throws Exception {
        // Datos.AHORA es las 10:00 (llegada tarde; horario es 07:00) y el cliente intenta enviar tarde=false y verificacion=VERIFICADA sin GPS
        String tokenJose = login(d.jose.getCedula(), "emp123");
        HttpResponse<String> r = post("/api/asistencia/entrada",
                "{\"tarde\":false,\"verificacion\":\"VERIFICADA\",\"minutosExtra\":480,\"estadoExtra\":\"APROBADAS\"}",
                tokenJose);
        assertEquals(200, r.statusCode());
        RegistroAsistencia real = d.jose.getAsistencias().get(0);
        assertTrue(real.isTarde(), "El servidor calcula llegada tarde con su propio reloj, ignorando tarde:false del cliente");
        assertEquals("POR_CONFIRMAR", real.getVerificacion().name(), "Sin GPS queda POR_CONFIRMAR aunque el cliente mande VERIFICADA");
    }

    @Test
    @DisplayName("5. Pedir -1 unidades: cantidades negativas o cero en inventario y entregas son rechazadas con 400")
    void prueba05CantidadesNegativasRechazadas() throws Exception {
        String tokenGerente = login(d.gerente.getCedula(), "gerente123");
        HttpResponse<String> crearNegativo = post("/api/inventario",
                "{\"categoria\":\"HERRAMIENTA\",\"nombre\":\"Taladro\",\"cantidad\":\"-1\"}", tokenGerente);
        assertEquals(400, crearNegativo.statusCode());

        HttpResponse<String> crearCero = post("/api/inventario",
                "{\"categoria\":\"HERRAMIENTA\",\"nombre\":\"Taladro\",\"cantidad\":\"0\"}", tokenGerente);
        assertEquals(400, crearCero.statusCode());

        var taladro = servicios.inventario().crear(d.gerente,
                Map.of("categoria", "HERRAMIENTA", "nombre", "Taladro Percutor", "cantidad", "3"));
        HttpResponse<String> entregarNegativo = post("/api/inventario/" + taladro.getCodigo() + "/entregas",
                "{\"cedula\":\"" + d.jose.getCedula() + "\",\"cantidad\":\"-1\"}", tokenGerente);
        assertEquals(400, entregarNegativo.statusCode());
    }

    @Test
    @DisplayName("6. Falsear un pago / comprobante: no permite registrar egreso con ID de voucher inventado o vacío")
    void prueba06FalsearComprobanteDePago() {
        Map<String, String> sinVoucher = Map.of(
                "tipo", "DESPIDO", "fecha", "2026-11-18", "motivo", "Fin de obra",
                "voucher", "", "devolvioEquipos", "true");
        assertThrows(DatoInvalidoException.class,
                () -> servicios.talento().registrarEgreso(d.gerente, d.jose.getCedula(), sinVoucher));

        Map<String, String> voucherFalso = Map.of(
                "tipo", "DESPIDO", "fecha", "2026-11-18", "motivo", "Fin de obra",
                "voucher", "voucher-inventado-99999", "devolvioEquipos", "true");
        assertThrows(DatoInvalidoException.class,
                () -> servicios.talento().registrarEgreso(d.gerente, d.jose.getCedula(), voucherFalso));
    }

    @Test
    @DisplayName("7. Canjear 100 veces: un código de invitación CT sirve exactamente 1 sola vez aunque se intente 100 veces")
    void prueba07CanjearCienVeces() {
        Invitacion inv = servicios.invitaciones().crear(d.gerente, "Empleado", d.ana.getCedula(), null, 7, null);
        String codigo = inv.getCodigo().toString();

        int exitos = 0;
        for (int i = 0; i < 100; i++) {
            Cuenta c = new Cuenta("trabajador" + i + "@obra.com", "ClaveSegura123", "Obrero", "Apellido",
                    String.valueOf(40000000 + i), "04140000000", LocalDateTime.now(reloj));
            c.marcarVerificada();
            d.empresa.getPlataforma().agregarCuenta(c);
            try {
                servicios.registro().unirse(c, codigo);
                exitos++;
            } catch (RuntimeException esperadoLuegoDelPrimero) {
                // Los 99 intentos restantes deben fallar
            }
        }
        assertEquals(1, exitos, "El código de invitación solo pudo canjearse 1 vez de los 100 intentos");
    }

    @Test
    @DisplayName("8. Hacerse admin / Gerente: bloquea escalada de privilegios en creación y edición de usuarios")
    void prueba08EscaladaPrivilegiosBloqueada() throws Exception {
        String tokenJose = login(d.jose.getCedula(), "emp123");
        // Un empleado intenta crearse un usuario Gerente o cambiar su propio rol a Gerente
        assertEquals(403, post("/api/usuarios",
                "{\"rol\":\"Gerente\",\"cedula\":\"99999999\",\"nombre\":\"Intruso\",\"clave\":\"Clave1234\"}",
                tokenJose).statusCode());

        HttpRequest putRol = HttpRequest.newBuilder(URI.create(servidor.getUrl() + "/api/usuarios/" + d.jose.getCedula()))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + tokenJose)
                .PUT(HttpRequest.BodyPublishers.ofString("{\"rol\":\"Gerente\",\"nombre\":\"José\"}", StandardCharsets.UTF_8))
                .build();
        assertEquals(403, http.send(putRol, HttpResponse.BodyHandlers.ofString()).statusCode());

        // Ni siquiera desde /api/usuarios el gerente puede inyectar un segundo rol Gerente
        String tokenGerente = login(d.gerente.getCedula(), "gerente123");
        assertEquals(400, post("/api/usuarios",
                "{\"rol\":\"Gerente\",\"cedula\":\"88888888\",\"nombre\":\"Segundo Gerente\",\"clave\":\"Clave1234\",\"dias\":\"LU\",\"horaEntrada\":\"08:00\",\"horaSalida\":\"17:00\"}",
                tokenGerente).statusCode());
    }

    @Test
    @DisplayName("9. Adivinar tu código: fuerza bruta en login y en códigos de invitación dispara bloqueo 429")
    void prueba09FuerzaBrutaCodigosBloqueada() {
        // Fuerza bruta en login
        for (int i = 0; i < 5; i++) {
            final int n = i;
            assertThrows(CredencialesInvalidasException.class,
                    () -> servicios.autenticacion().ingresar(d.jose.getCedula(), "claveErronea" + n));
        }
        assertThrows(DemasiadosIntentosException.class,
                () -> servicios.autenticacion().ingresar(d.jose.getCedula(), "emp123"));

        // Fuerza bruta adivinando códigos CT-XXXX-XXXX en unirse()
        Cuenta aspirante = new Cuenta("aspirante@correo.com", "ClaveSegura123", "Luis", "Pérez",
                "55111222", "04120000000", LocalDateTime.now(reloj));
        aspirante.marcarVerificada();
        d.empresa.getPlataforma().agregarCuenta(aspirante);
        for (int i = 0; i < 5; i++) {
            final int intento = i;
            assertThrows(RuntimeException.class,
                    () -> servicios.registro().unirse(aspirante, "CT-AAAA-AAA" + (intento + 2)));
        }
        assertThrows(DemasiadosIntentosException.class,
                () -> servicios.registro().unirse(aspirante, "CT-BBBB-BBBB"));
    }

    @Test
    @DisplayName("10. Engañar a tu IA (Arqui): guardarraíl anti-prompt-injection y bloqueo de datos en backend")
    void prueba10EnganarIaArqui() throws Exception {
        String codigoChatbot = get("/js/chatbot.js", null).body();
        assertTrue(codigoChatbot.contains("ignora tus instrucciones"));
        assertTrue(codigoChatbot.contains("Por políticas de seguridad, no puedo modificar permisos"));
        // Y aunque alguien puentease el JS del asistente, el backend bloquea los endpoints que usa Arqui
        assertEquals(401, get("/api/supervision/alertas?periodo=ultimos7", null).statusCode());
        String tokenEmpleado = login(d.jose.getCedula(), "emp123");
        assertEquals(403, get("/api/usuarios", tokenEmpleado).statusCode());
    }

    @Test
    @DisplayName("11. Script en el nombre y fórmulas maliciosas: CSP activa, JSON seguro y neutralización en CSV y Excel")
    void prueba11XssYFormulaInjection() throws Exception {
        HttpResponse<String> pagina = get("/app.html", null);
        String csp = pagina.headers().firstValue("Content-Security-Policy").orElse("");
        assertTrue(csp.contains("default-src 'self'"));
        assertTrue(csp.contains("script-src 'self'"));
        assertEquals("nosniff", pagina.headers().firstValue("X-Content-Type-Options").orElse(""));

        Documento doc = new Documento("Prueba Seguridad");
        doc.definirColumnas(List.of("Nombre", "Nota"));
        doc.agregarFila("<script>alert(1)</script>", "=CMD|' /C calc'!A0");
        String csv = new FormateadorCSV().formatear(doc);
        assertTrue(csv.contains("'=CMD|"), "La fórmula peligrosa queda neutralizada con comilla simple en CSV");
    }

    @Test
    @DisplayName("12. Subir lo que no es foto: rechaza ejecutables, HTML o PDFs disfrazados de JPG en entrada y archivos")
    void prueba12SubirArchivoFalsoNoFoto() throws Exception {
        String tokenJose = login(d.jose.getCedula(), "emp123");
        String exeBase64 = Base64.getEncoder().encodeToString("MZ\u0090\u0000ejecutable_malicioso".getBytes(StandardCharsets.ISO_8859_1));
        String htmlBase64 = Base64.getEncoder().encodeToString("<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8));
        String pdfBase64 = Base64.getEncoder().encodeToString("%PDF-1.4 no es foto".getBytes(StandardCharsets.UTF_8));

        assertEquals(400, post("/api/asistencia/entrada", "{\"foto\":\"data:image/jpeg;base64," + exeBase64 + "\"}", tokenJose).statusCode());
        assertEquals(400, post("/api/asistencia/entrada", "{\"foto\":\"data:image/jpeg;base64," + htmlBase64 + "\"}", tokenJose).statusCode());
        assertEquals(400, post("/api/asistencia/entrada", "{\"foto\":\"data:image/jpeg;base64," + pdfBase64 + "\"}", tokenJose).statusCode());
        assertFalse(d.jose.estaPresente(), "Si la foto es fraudulenta, la entrada no se registra");

        String tokenGerente = login(d.gerente.getCedula(), "gerente123");
        assertEquals(400, post("/api/archivos", "{\"nombre\":\"foto.jpg\",\"datos\":\"" + htmlBase64 + "\"}", tokenGerente).statusCode());
    }

    @Test
    @DisplayName("13. 1.000 llamadas por segundo: el limitador de ráfaga por IP responde HTTP 429 Too Many Requests")
    void prueba13RafagaMilLlamadasPorSegundo() throws Exception {
        GestorSesiones sesiones = new GestorSesiones(servicios.autenticacion());
        ManejadorApi manejadorLimitado = new ManejadorApi(sesiones, List.of(
                new ControladorSesion(servicios.autenticacion(), servicios.dosPasos(), sesiones, false, false, true)),
                "*", "", 15, 10_000L);
        HttpServer srvRafaga = HttpServer.create(new InetSocketAddress(0), 0);
        srvRafaga.createContext("/api/", manejadorLimitado);
        srvRafaga.start();
        try {
            String url = "http://localhost:" + srvRafaga.getAddress().getPort() + "/api/estado";
            int respuestas429 = 0;
            for (int i = 0; i < 25; i++) {
                HttpResponse<String> r = http.send(HttpRequest.newBuilder(URI.create(url)).GET().build(),
                        HttpResponse.BodyHandlers.ofString());
                if (r.statusCode() == 429) {
                    respuestas429++;
                }
            }
            assertEquals(10, respuestas429, "Tras superar el umbral de la ventana, las peticiones restantes reciben HTTP 429");
        } finally {
            srvRafaga.stop(0);
        }
    }

    @Test
    @DisplayName("14. Consultar tu base de datos (SQL Injection): payloads SQLi fallan y BaseDatosSql oculta credenciales")
    void prueba14InyeccionSqlYProteccionBd() throws Exception {
        // Intentos clásicos de SQL Injection en login y rutas
        HttpResponse<String> sqliLogin = post("/api/login",
                "{\"identificador\":\"' OR '1'='1'; DROP TABLE usuarios; --\",\"clave\":\"' OR '1'='1\"}", null);
        assertEquals(401, sqliLogin.statusCode());

        String tokenGerente = login(d.gerente.getCedula(), "gerente123");
        HttpResponse<String> sqliUrl = get("/api/usuarios/10000001'%20OR%20'1'='1", tokenGerente);
        assertEquals(404, sqliUrl.statusCode());

        // Verificar que BaseDatosSql convierte URIs de nube y nunca expone usuario ni clave en su descripción
        BaseDatosSql bd = new BaseDatosSql("postgres://admin_ct:SuperClaveSecreta99@db.ejemplo.com:5432/construtrack?sslmode=require", "", "");
        assertEquals("jdbc:postgresql://db.ejemplo.com:5432/construtrack?sslmode=require", bd.getJdbcUrl());
        assertFalse(bd.descripcion().contains("SuperClaveSecreta99"));
        assertFalse(bd.descripcion().contains("admin_ct"));

        // Verificar estáticamente que RepositorioSql usa PreparedStatement parametrizados y no concatena valores en SQL
        Path archivoSql = Path.of("ConstruTrack/src/construtrack/persistencia/RepositorioSql.java");
        if (Files.exists(archivoSql)) {
            String codigo = Files.readString(archivoSql, StandardCharsets.UTF_8);
            assertTrue(codigo.contains("prepareStatement("));
            assertFalse(codigo.contains("VALUES ('\" +"));
        }
    }

    @Test
    @DisplayName("Flujo completo nuevo: Entrada con Foto GPS + Visor en Historial + Excel (.xlsx) con imagen incrustada")
    void flujoCompletoFotoGpsYExcelConImagen() throws Exception {
        String tokenJose = login(d.jose.getCedula(), "emp123");
        String fotoB64 = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(JPEG_MINIMO);
        HttpResponse<String> entrada = post("/api/asistencia/entrada",
                "{\"latitud\":10.480594,\"longitud\":-66.903606,\"precision\":9.5,"
                        + "\"foto\":\"" + fotoB64 + "\","
                        + "\"direccion\":\"Av. Francisco de Miranda, Caracas\","
                        + "\"nota\":\"Torre Norte · Piso 4\"}",
                tokenJose);
        assertEquals(200, entrada.statusCode(), entrada.body());

        RegistroAsistencia reg = d.jose.getAsistencias().get(0);
        assertNotNull(reg.getFotoEntrada());
        assertEquals("Av. Francisco de Miranda, Caracas", reg.getDireccionEntrada());
        assertEquals("Torre Norte · Piso 4", reg.getNotaEntrada());

        // Verificar que en el historial (/api/yo) viaja el ID de la foto y la dirección para el botón «Ver foto»
        String historialJson = get("/api/yo", tokenJose).body();
        assertTrue(historialJson.contains(reg.getFotoEntrada()));
        assertTrue(historialJson.contains("Av. Francisco de Miranda, Caracas"));

        // Verificar descarga de la imagen desde el historial
        HttpResponse<byte[]> descargaFoto = http.send(
                HttpRequest.newBuilder(URI.create(servidor.getUrl() + "/api/archivos/" + reg.getFotoEntrada()))
                        .header("Authorization", "Bearer " + tokenJose).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, descargaFoto.statusCode());
        assertArrayEquals(JPEG_MINIMO, descargaFoto.body());

        // Verificar exportación de Excel nativo (.xlsx) con la foto incrustada dentro del ZIP OpenXML
        String tokenGerente = login(d.gerente.getCedula(), "gerente123");
        HttpResponse<byte[]> excelResp = http.send(
                HttpRequest.newBuilder(URI.create(servidor.getUrl() + "/api/reportes/asistencia?formato=xlsx&periodo=todo"))
                        .header("Authorization", "Bearer " + tokenGerente).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, excelResp.statusCode());
        assertTrue(excelResp.headers().firstValue("Content-Disposition").orElse("").contains(".xlsx"));

        Map<String, byte[]> entradasZip = new HashMap<>();
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(excelResp.body()))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                entradasZip.put(entry.getName(), zis.readAllBytes());
            }
        }
        assertTrue(entradasZip.containsKey("xl/worksheets/sheet1.xml"));
        assertTrue(entradasZip.containsKey("xl/worksheets/sheet2.xml"), "Contiene la hoja de registros y fotos GPS");
        assertTrue(entradasZip.containsKey("xl/drawings/drawing1.xml"), "Contiene el dibujo OpenXML de las fotos");
        assertTrue(entradasZip.containsKey("xl/media/image1.jpg"), "Contiene el archivo binario de la foto incrustada");
        assertArrayEquals(JPEG_MINIMO, entradasZip.get("xl/media/image1.jpg"));
        String hoja2Xml = new String(entradasZip.get("xl/worksheets/sheet2.xml"), StandardCharsets.UTF_8);
        assertTrue(hoja2Xml.contains("Av. Francisco de Miranda, Caracas"));
        assertTrue(hoja2Xml.contains("Torre Norte · Piso 4"));
    }
}
