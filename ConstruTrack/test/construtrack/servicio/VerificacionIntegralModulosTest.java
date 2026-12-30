package construtrack.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import construtrack.CorreoFalso;
import construtrack.Datos;
import construtrack.RelojAjustable;
import construtrack.controlador.web.ServidorWeb;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Plataforma;
import construtrack.modelo.Usuario;
import construtrack.modelo.novedades.FabricaNovedades;
import construtrack.persistencia.AlmacenArchivosMemoria;
import construtrack.persistencia.RepositorioMemoria;
import construtrack.persistencia.RepositorioTexto;
import construtrack.util.Totp;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class VerificacionIntegralModulosTest {
    private static final byte[] JPEG_VALIDO = new byte[] {
        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01, 0x01,
        0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, (byte) 0xFF, (byte) 0xD9
    };
    private static final byte[] PNG_VALIDO = new byte[] {
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D, 'I', 'H', 'D', 'R', 0x00, 0x00, 0x00, 0x01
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

    private HttpResponse<String> put(String ruta, String json, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(servidor.getUrl() + ruta))
                .header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    private static String campo(String json, String clave) {
        Matcher m = Pattern.compile("\"" + Pattern.quote(clave) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        return m.find() ? m.group(1) : null;
    }

    @Test
    @DisplayName("Registro de usuario con foto, ficha fotográfica de empresa, rechazo de foto falsa y persistencia")
    void registroConFotoYFichaDeEmpresa(@TempDir Path carpeta) throws Exception {
        String fotoJpg = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(JPEG_VALIDO);
        String fotoPng = "data:image/png;base64," + Base64.getEncoder().encodeToString(PNG_VALIDO);
        String fotoFalsa = "data:image/jpeg;base64,"
                + Base64.getEncoder().encodeToString("<script>alert(1)</script>no-es-imagen".getBytes(StandardCharsets.UTF_8));

        // 1. Rechaza registro con foto falsa (HTML/script disfrazado de JPG)
        HttpResponse<String> regFalso = post("/api/registro",
                "{\"tipo\":\"gerente\",\"empresa\":\"Constructora Falsa\",\"correo\":\"falso@obra.com\","
                        + "\"nombre\":\"Pedro\",\"apellido\":\"Falso\",\"documento\":\"41234567\","
                        + "\"telefono\":\"+58 412 1112233\",\"clave\":\"Clave1234\",\"confirmacion\":\"Clave1234\","
                        + "\"foto\":\"" + fotoFalsa + "\"}", null);
        assertEquals(400, regFalso.statusCode(), regFalso.body());

        // 2. Registro real de Gerente con fotografía de perfil y creación de empresa tras confirmar correo
        HttpResponse<String> regGerente = post("/api/registro",
                "{\"tipo\":\"gerente\",\"empresa\":\"Constructora Horizonte\",\"correo\":\"gerente@horizonte.com\","
                        + "\"nombre\":\"Elena\",\"apellido\":\"Rojas\",\"documento\":\"42345678\","
                        + "\"telefono\":\"+58 414 2223344\",\"clave\":\"Clave1234\",\"confirmacion\":\"Clave1234\","
                        + "\"foto\":\"" + fotoJpg + "\"}", null);
        assertEquals(201, regGerente.statusCode(), regGerente.body());
        String tokenElena = campo(regGerente.body(), "token");
        assertNotNull(tokenElena);
        assertTrue(regGerente.body().contains(fotoJpg), "La cuenta recién creada conserva la foto");

        if (!correo.codigos.isEmpty()) {
            HttpResponse<String> verif = post("/api/verificacion",
                    "{\"codigo\":\"" + correo.ultimoCodigo() + "\"}", tokenElena);
            assertEquals(200, verif.statusCode(), verif.body());
            assertTrue(verif.body().contains("Constructora Horizonte"));
            assertTrue(verif.body().contains(fotoJpg), "El gerente fundador hereda su foto en la empresa");
        } else {
            assertTrue(regGerente.body().contains("Constructora Horizonte"));
        }

        // 3. En Personal: el gerente registra directamente a un supervisor con foto y horario de 24h (08:00 a 24:00)
        HttpResponse<String> crearSup = post("/api/usuarios",
                "{\"rol\":\"Supervisor\",\"cedula\":\"43456789\",\"nombre\":\"Marco Silva\","
                        + "\"clave\":\"Super1234\",\"dias\":\"LU,MA,MI,JU,VI\",\"horaEntrada\":\"08:00\",\"horaSalida\":\"24:00\","
                        + "\"puesto\":\"Jefe de proyecto\",\"foto\":\"" + fotoPng + "\"}", tokenElena);
        assertEquals(201, crearSup.statusCode(), crearSup.body());
        assertTrue(crearSup.body().contains(fotoPng));

        // 4. Lista de personal de la empresa devuelve las fotos de ambos
        HttpResponse<String> listaPersonal = get("/api/usuarios", tokenElena);
        assertEquals(200, listaPersonal.statusCode());
        assertTrue(listaPersonal.body().contains(fotoJpg));
        assertTrue(listaPersonal.body().contains(fotoPng));

        // 5. Actualización de foto propia desde Mi Perfil (PUT /api/perfil/foto)
        HttpResponse<String> cambioFoto = put("/api/perfil/foto", "{\"foto\":\"" + fotoPng + "\"}", tokenElena);
        assertEquals(200, cambioFoto.statusCode(), cambioFoto.body());
        assertTrue(cambioFoto.body().contains(fotoPng));

        // 6. Persistencia completa en RepositorioTexto conserva las fotos de Cuenta y Usuario
        Path archivoDatos = carpeta.resolve("datos_foto.txt");
        FabricaNovedades fabrica = FabricaNovedades.conTiposPorDefecto();
        new RepositorioTexto(archivoDatos, () -> d.empresa, fabrica).guardar(d.empresa.getPlataforma());
        Plataforma recargada = new RepositorioTexto(archivoDatos, () -> {
            throw new AssertionError("No debe regenerar datos iniciales");
        }, fabrica).cargar().empresaDemo().getPlataforma();

        Cuenta cuentaRecargada = recargada.buscarCuenta("gerente@horizonte.com");
        assertNotNull(cuentaRecargada);
        assertEquals(fotoPng, cuentaRecargada.getFoto());
        Usuario marcoRecargado = recargada.buscarEmpresa("Constructora Horizonte").buscarUsuario("43456789");
        assertNotNull(marcoRecargado);
        assertEquals(fotoPng, marcoRecargado.getFotoEfectiva());

        // Limpiar foto de perfil funciona
        HttpResponse<String> quitarFoto = put("/api/perfil/foto", "{\"foto\":\"\"}", tokenElena);
        assertEquals(200, quitarFoto.statusCode());
        assertNull(d.empresa.getPlataforma().buscarCuenta("gerente@horizonte.com").getFoto());
    }

    @Test
    @DisplayName("Recorrido integral por todos los módulos de ConstruTrack v3.1.0 sin fallos")
    void verificacionIntegralDeTodosLosModulos() throws Exception {
        // Recursos estáticos v3.1.0, biometría y ausencia de handlers inline prohibidos por CSP
        HttpResponse<String> appHtml = get("/app.html", null);
        assertEquals(200, appHtml.statusCode());
        assertTrue(appHtml.body().contains("js/biometria.js?v=3.1.0"));
        assertTrue(appHtml.body().contains("js/suscripcion.js?v=3.1.0"));
        HttpResponse<String> bioJs = get("/js/biometria.js", null);
        assertEquals(200, bioJs.statusCode());
        assertTrue(bioJs.body().contains("ofrecerPrimeraVez"));
        HttpResponse<String> verJson = get("/version.json", null);
        assertEquals(200, verJson.statusCode());
        assertTrue(verJson.body().contains("\"3.1.0\""));
        assertTrue(verJson.body().contains("ConstruTrack_PC.exe"));

        Path dirJs = Path.of("ConstruTrack/src/construtrack/vista/web/js");
        if (Files.isDirectory(dirJs)) {
            try (var archivos = Files.list(dirJs)) {
                archivos.filter(p -> p.toString().endsWith(".js")).forEach(p -> {
                    try {
                        String contenido = Files.readString(p, StandardCharsets.UTF_8);
                        assertFalse(contenido.contains("onclick="), "CSP prohíbe onclick inline en " + p.getFileName());
                    } catch (Exception ex) {
                        throw new RuntimeException(ex);
                    }
                });
            }
        }

        // Login Gerente
        HttpResponse<String> loginGer = post("/api/login",
                "{\"identificador\":\"" + d.gerente.getCedula() + "\",\"clave\":\"gerente123\"}", null);
        assertEquals(200, loginGer.statusCode());
        String tokenGerente = campo(loginGer.body(), "token");

        // Módulo Catálogo de puestos
        assertEquals(201, post("/api/catalogo/puestos", "{\"nombre\":\"Topógrafo\"}", tokenGerente).statusCode());
        assertTrue(get("/api/catalogo", tokenGerente).body().contains("Topógrafo"));
        assertEquals(200, post("/api/catalogo/puestos/quitar", "{\"nombre\":\"Topógrafo\"}", tokenGerente).statusCode());

        // Módulo Áreas (crear sin supervisor, asignar supervisor, incluir y sacar empleado)
        HttpResponse<String> crearArea = post("/api/areas", "{\"nombre\":\"Estructuras\",\"supervisor\":\"\"}", tokenGerente);
        assertEquals(201, crearArea.statusCode(), crearArea.body());
        assertEquals(200, post("/api/areas/supervisor",
                "{\"area\":\"Estructuras\",\"supervisor\":\"" + d.ana.getCedula() + "\"}", tokenGerente).statusCode());
        assertEquals(200, post("/api/areas/incluir",
                "{\"cedula\":\"" + d.jose.getCedula() + "\",\"area\":\"Estructuras\"}", tokenGerente).statusCode());
        assertEquals(200, post("/api/areas/sacar",
                "{\"cedula\":\"" + d.jose.getCedula() + "\"}", tokenGerente).statusCode());
        assertEquals(200, post("/api/areas/incluir",
                "{\"cedula\":\"" + d.jose.getCedula() + "\",\"area\":\"Estructuras\"}", tokenGerente).statusCode());

        // Módulo Proyectos (geocerca + QR + inicio + retraso + revisión)
        HttpResponse<String> nuevaObra = post("/api/obras",
                "{\"nombre\":\"Torre Empresarial\",\"ubicacion\":\"Caracas\",\"inicio\":\"2026-11-01\",\"fin\":\"2026-12-30\","
                        + "\"latitud\":\"10.4806\",\"longitud\":\"-66.9036\",\"radio\":\"200\",\"exigeCodigo\":\"true\"}",
                tokenGerente);
        assertEquals(201, nuevaObra.statusCode(), nuevaObra.body());
        String codObra = campo(nuevaObra.body(), "codigo");
        assertNotNull(codObra);
        assertEquals(200, post("/api/obras/" + codObra + "/inicio", "{}", tokenGerente).statusCode());
        assertEquals(200, put("/api/usuarios/" + d.jose.getCedula() + "/obra",
                "{\"obra\":\"" + codObra + "\"}", tokenGerente).statusCode());

        HttpResponse<String> qrResp = get("/api/obras/" + codObra + "/codigo-asistencia", tokenGerente);
        assertEquals(200, qrResp.statusCode());
        String codigoQr = campo(qrResp.body(), "codigo");
        assertNotNull(codigoQr);

        // Login Supervisor para reportar retraso y registrar permiso/reporte de proyecto
        String tokenSup = campo(post("/api/login",
                "{\"identificador\":\"" + d.ana.getCedula() + "\",\"clave\":\"super123\"}", null).body(), "token");
        HttpResponse<String> retraso = post("/api/obras/" + codObra + "/retrasos",
                "{\"motivo\":\"Lluvias continuas\",\"nuevaFecha\":\"2027-01-15\"}", tokenSup);
        assertEquals(201, retraso.statusCode(), retraso.body());
        assertEquals(200, put("/api/obras/" + codObra + "/retrasos/1/revision", "{}", tokenGerente).statusCode());

        // Módulo Asistencia (entrada con foto GPS + QR válido + salida)
        String tokenEmp = campo(post("/api/login",
                "{\"identificador\":\"" + d.jose.getCedula() + "\",\"clave\":\"emp123\"}", null).body(), "token");
        String fotoEntrada = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(JPEG_VALIDO);
        HttpResponse<String> entrada = post("/api/asistencia/entrada",
                "{\"codigo\":\"" + codigoQr + "\",\"latitud\":10.4806,\"longitud\":-66.9036,\"precision\":6.0,"
                        + "\"foto\":\"" + fotoEntrada + "\",\"direccion\":\"Caracas\",\"nota\":\"Frente 1\"}",
                tokenEmp);
        assertEquals(200, entrada.statusCode(), entrada.body());
        assertEquals(200, post("/api/asistencia/salida",
                "{\"codigo\":\"" + codigoQr + "\",\"latitud\":10.4806,\"longitud\":-66.9036,\"precision\":6.0}",
                tokenEmp).statusCode());

        // Módulo Permisos y Reposos + Panel Kanban
        String pdfB64 = Base64.getEncoder().encodeToString("%PDF-1.4 constancia medica".getBytes(StandardCharsets.UTF_8));
        HttpResponse<String> arch = post("/api/archivos",
                "{\"nombre\":\"reposo.pdf\",\"datos\":\"data:application/pdf;base64," + pdfB64 + "\",\"persona\":\""
                        + d.jose.getCedula() + "\"}", tokenSup);
        assertEquals(201, arch.statusCode(), arch.body());
        String idArch = campo(arch.body(), "id");

        HttpResponse<String> novReposo = post("/api/novedades",
                "{\"categoria\":\"LICENCIA\",\"codigoTipo\":\"REPOSO_MEDICO\",\"cedula\":\"" + d.jose.getCedula() + "\","
                        + "\"desde\":\"2026-11-20\",\"hasta\":\"2026-11-21\",\"descripcion\":\"Reposo médico\","
                        + "\"centro\":\"Clínica Metropolitana\",\"medico\":\"Dr. Rivas\",\"matricula\":\"MPPS 45821\","
                        + "\"tipoConsulta\":\"INTERNA\",\"archivo\":\"" + idArch + "\"}",
                tokenSup);
        assertEquals(201, novReposo.statusCode(), novReposo.body());

        HttpResponse<String> tablero = get("/api/novedades?vista=tablero", tokenGerente);
        assertEquals(200, tablero.statusCode());
        assertTrue(tablero.body().contains("Reposo médico"));

        // Módulo Supervisión y Reportes (.xlsx, .csv, .txt)
        assertEquals(200, get("/api/estadisticas?periodo=ultimos7", tokenGerente).statusCode());
        assertEquals(200, get("/api/supervision/alertas?periodo=ultimos7", tokenGerente).statusCode());
        assertEquals(200, get("/api/asistencia/ubicaciones?fecha=", tokenGerente).statusCode());
        assertEquals(200, get("/api/reportes/asistencia?formato=xlsx&periodo=todo", tokenGerente).statusCode());
        assertEquals(200, get("/api/reportes/puntualidad?formato=csv&periodo=ultimos7", tokenGerente).statusCode());
        assertEquals(200, get("/api/reportes/permisos?formato=txt&periodo=todo", tokenGerente).statusCode());

        // Módulo Inventario (crear, entregar, consultar a cargo, devolver)
        HttpResponse<String> art = post("/api/inventario",
                "{\"categoria\":\"HERRAMIENTA\",\"nombre\":\"Nivel Láser\",\"marca\":\"Bosch\",\"cantidad\":\"2\"}",
                tokenGerente);
        assertEquals(201, art.statusCode(), art.body());
        String codArt = campo(art.body(), "codigo");
        HttpResponse<String> entrega = post("/api/inventario/" + codArt + "/entregas",
                "{\"cedula\":\"" + d.jose.getCedula() + "\",\"cantidad\":\"1\",\"nota\":\"Con estuche\"}",
                tokenGerente);
        assertEquals(201, entrega.statusCode(), entrega.body());
        assertTrue(get("/api/inventario/a-cargo/" + d.jose.getCedula(), tokenEmp).body().contains("Nivel Láser"));
        assertEquals(200, put("/api/inventario/entregas/1/devolucion",
                "{\"condicion\":\"BUENA\",\"nota\":\"Completo\"}", tokenGerente).statusCode());

        // Módulo Invitaciones
        HttpResponse<String> inv = post("/api/invitaciones",
                "{\"rol\":\"Empleado\",\"puesto\":\"Albañil\",\"dias\":\"7\"}", tokenGerente);
        assertEquals(201, inv.statusCode(), inv.body());

        // Módulo Talento Humano (egreso con voucher + expediente)
        HttpResponse<String> voucher = post("/api/archivos",
                "{\"nombre\":\"liquidacion.pdf\",\"datos\":\"data:application/pdf;base64," + pdfB64
                        + "\",\"persona\":\"" + d.laura.getCedula() + "\",\"confidencial\":true}", tokenGerente);
        assertEquals(201, voucher.statusCode());
        String idVoucher = campo(voucher.body(), "id");
        HttpResponse<String> egreso = post("/api/talento/egresos/" + d.laura.getCedula(),
                "{\"tipo\":\"DESPIDO\",\"fecha\":\"2026-11-18\",\"motivo\":\"Fin de contrato\","
                        + "\"voucher\":\"" + idVoucher + "\",\"devolvioEquipos\":\"true\"}", tokenGerente);
        assertEquals(201, egreso.statusCode(), egreso.body());
        assertEquals(200, get("/api/talento/egresos/1/expediente", tokenGerente).statusCode());

        // Módulo Seguridad 2FA TOTP
        HttpResponse<String> inicio2fa = post("/api/dos-pasos/iniciar", "{}", tokenGerente);
        assertEquals(200, inicio2fa.statusCode());
        String secreto2fa = campo(inicio2fa.body(), "secreto");
        assertNotNull(secreto2fa);
        String codigoTotp = Totp.codigo(secreto2fa, Totp.paso(reloj.instant()));
        HttpResponse<String> activar2fa = post("/api/dos-pasos/activar",
                "{\"codigo\":\"" + codigoTotp + "\"}", tokenGerente);
        assertEquals(200, activar2fa.statusCode(), activar2fa.body());
        assertTrue(d.gerente.tieneDosPasos());
    }

    @Test
    @DisplayName("Auditoría de copyright: cero marcas de inspiración o bancos de stock en el código y atribuciones ODbL activas")
    void auditoriaSinRiesgosDeCopyrightDeReferencias() throws Exception {
        String[] marcasReferenciaProhibidas = {
            "geovictoria", "timemark", "gps map camera", "san marino 3", "tiktok",
            "shutterstock", "gettyimages", "freepik", "flaticon", "fontawesome"
        };
        Path raizWeb = Path.of("ConstruTrack/src/construtrack/vista/web");
        if (Files.isDirectory(raizWeb)) {
            try (var arbol = Files.walk(raizWeb)) {
                arbol.filter(Files::isRegularFile)
                        .filter(p -> {
                            String n = p.getFileName().toString().toLowerCase();
                            return n.endsWith(".html") || n.endsWith(".css") || n.endsWith(".js") || n.endsWith(".svg");
                        })
                        .forEach(p -> {
                            try {
                                String minusculas = Files.readString(p, StandardCharsets.UTF_8).toLowerCase();
                                for (String marca : marcasReferenciaProhibidas) {
                                    assertFalse(minusculas.contains(marca),
                                            "Se encontró referencia externa «" + marca + "» en " + p);
                                }
                            } catch (Exception e) {
                                throw new RuntimeException(e);
                            }
                        });
            }
        }
        String portada = get("/", null).body();
        assertTrue(portada.contains("AteStackDev"));
        assertTrue(portada.contains("OpenStreetMap contributors"));
        String legalJs = get("/js/legal.js", null).body();
        assertTrue(legalJs.contains("Open Database License (ODbL 1.0)"));
        assertTrue(legalJs.contains("BSD-2-Clause License"));
        assertTrue(legalJs.contains("Uso Nominativo de Marcas de Terceros"));
        assertTrue(legalJs.contains("Apple®"));

        // Verificación de activos PWA iOS y proyecto nativo Swift / Xcode
        assertEquals(200, get("/sw.js", null).statusCode());
        assertEquals(200, get("/manifest.webmanifest", null).statusCode());
        assertEquals(200, get("/img/apple-touch-icon.png", null).statusCode());
        assertEquals(200, get("/img/icon-192.png", null).statusCode());
        assertEquals(200, get("/img/icon-512.png", null).statusCode());
    }
}
