package construtrack.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import construtrack.controlador.web.ServidorWeb;
import construtrack.modelo.AdministradoresPlataforma;
import construtrack.modelo.CicloFacturacion;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Empresa;
import construtrack.modelo.EstadoSuscripcion;
import construtrack.modelo.Gerente;
import construtrack.modelo.Horario;
import construtrack.modelo.PlanComercial;
import construtrack.modelo.Plataforma;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.modelo.novedades.FabricaNovedades;
import construtrack.persistencia.AlmacenMemoria;
import construtrack.persistencia.RepositorioTexto;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Base64;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class SuscripcionPlanesYAdminsTest {
    private Clock reloj;
    private Plataforma plataforma;
    private AlmacenMemoria almacen;
    private RepositorioTexto repositorio;
    private Servicios servicios;
    private ServidorWeb web;
    private HttpClient http;

    @BeforeEach
    void preparar() throws Exception {
        reloj = Clock.fixed(Instant.parse("2026-12-28T14:00:00Z"), ZoneId.of("America/Caracas"));
        almacen = new AlmacenMemoria();
        repositorio = new RepositorioTexto(almacen, () -> null, FabricaNovedades.conTiposPorDefecto());
        plataforma = repositorio.cargar();
        servicios = new Servicios(plataforma, repositorio, reloj, 1, new NotificadorConsola());
        web = new ServidorWeb(servicios, 0, "*");
        web.iniciar();
        http = HttpClient.newHttpClient();
    }

    @AfterEach
    void detener() {
        if (web != null) {
            web.detener();
        }
    }

    @Test
    @DisplayName("Los 3 correos de administrador tienen permisos globales y sus empresas son exentas ($0 ilimitadas), bloqueando dominios falsos")
    void tresAdministradoresAutorizadosYEmpresasExentasSinCobro() {
        assertTrue(AdministradoresPlataforma.esAdmin("atestackdev@gmail.com"));
        assertTrue(AdministradoresPlataforma.esAdmin("MANZANOFRANCISCO69@GMAIL.COM"));
        assertTrue(AdministradoresPlataforma.esAdmin("fjmanzano.21@est.ucab.edu.ve"));

        // Prevención anti-spoofing: mismo prefijo en otro dominio NO es administrador
        assertFalse(AdministradoresPlataforma.esAdmin("atestackdev@dominiofalso.com"));
        assertFalse(AdministradoresPlataforma.esAdmin("manzanofrancisco69@yahoo.com"));
        assertFalse(AdministradoresPlataforma.esAdmin("cliente@constructora.com"));

        String[] correosAdmin = {
            "atestackdev@gmail.com",
            "manzanofrancisco69@gmail.com",
            "fjmanzano.21@est.ucab.edu.ve"
        };
        for (int i = 0; i < correosAdmin.length; i++) {
            Cuenta c = servicios.registro().registrar(Map.of(
                    "tipo", "gerente",
                    "empresa", "Empresa Propia " + (i + 1),
                    "correo", correosAdmin[i],
                    "nombre", "Francisco",
                    "apellido", "Admin",
                    "documento", "2995510" + i,
                    "telefono", "+58 412 000000" + i,
                    "clave", "ClaveSegura123",
                    "confirmacion", "ClaveSegura123"
            ));
            assertTrue(c.perteneceAEmpresa());
            Empresa emp = plataforma.buscarEmpresa("Empresa Propia " + (i + 1));
            assertNotNull(emp);
            assertTrue(emp.getSuscripcion().esExenta(), "La empresa de " + correosAdmin[i] + " debe ser exenta de cobro");
            assertEquals(EstadoSuscripcion.EXENTA, emp.getSuscripcion().getEstado());
            assertEquals(PlanComercial.EXENTO_ADMIN, emp.getSuscripcion().getPlan());
            assertEquals(0, emp.getSuscripcion().cupoMaximoPersonal(), "0 representa cupo ilimitado");
            assertTrue(emp.getSuscripcion().permiteOperar(servicios.suscripcion().hoy()));

            // Puede marcar asistencia inmediatamente sin esperar aprobación
            assertNotNull(servicios.asistencia().marcarEntrada(c.getUsuario()));

            // Tiene acceso completo al Panel Maestro
            assertEquals(i + 1, servicios.suscripcion().listarTodasParaAdmin(c, c.getUsuario()).size());
        }
    }

    @Test
    @DisplayName("Una empresa preexistente cuyo gerente tenga uno de los 3 correos de administrador pasa automáticamente a Exenta ($0)")
    void empresaPreexistenteDeAdministradorQuedaExentaAlCargar() {
        Empresa existente = plataforma.crearEmpresa("ucab project");
        Cuenta cuentaAdmin = new Cuenta("manzanofrancisco69@gmail.com", "Clave1234", "Francisco", "Valero",
                "29955199", "+58 414 1112233", java.time.LocalDateTime.now(reloj));
        plataforma.agregarCuenta(cuentaAdmin);
        Gerente g = (Gerente) Usuario.restaurar(Gerente.ROL, "29955199", "Francisco Valero",
                cuentaAdmin.getClaveResumen(), Horario.desdeTexto("LU,MA,MI,JU,VI", "08:00", "17:00"));
        existente.agregarUsuario(g);
        g.vincularCuenta(cuentaAdmin);
        repositorio.guardar(plataforma);

        Plataforma recargada = repositorio.cargar();
        Empresa ucab = recargada.buscarEmpresa("ucab project");
        assertNotNull(ucab);
        assertTrue(ucab.getSuscripcion().esExenta(), "La empresa preexistente del administrador queda exenta sin cobro");
        assertEquals(EstadoSuscripcion.EXENTA, ucab.getSuscripcion().getEstado());
    }

    @Test
    @DisplayName("Empresa de cliente externo nace en PENDIENTE_APROBACION, no puede marcar asistencia hasta que un admin apruebe su mes gratis y bloquea doble prueba")
    void flujoMesGratuitoSujetoAAprobacionDeAdministrador() {
        Cuenta admin = servicios.registro().registrar(Map.of(
                "correo", "atestackdev@gmail.com",
                "nombre", "AteStack",
                "apellido", "Dev",
                "documento", "10101010",
                "telefono", "+58 412 1111111",
                "clave", "Admin1234",
                "confirmacion", "Admin1234"
        ));

        Cuenta cliente = servicios.registro().registrar(Map.of(
                "tipo", "gerente",
                "empresa", "Constructora Los Llanos",
                "correo", "gerencia@losllanos.com",
                "nombre", "Roberto",
                "apellido", "Méndez",
                "documento", "15222333",
                "telefono", "+58 414 2223344",
                "clave", "Cliente1234",
                "confirmacion", "Cliente1234"
        ));

        Empresa empCliente = plataforma.buscarEmpresa("Constructora Los Llanos");
        assertNotNull(empCliente);
        assertEquals(EstadoSuscripcion.PENDIENTE_APROBACION, empCliente.getSuscripcion().getEstado());
        assertFalse(empCliente.getSuscripcion().permiteOperar(servicios.suscripcion().hoy()));

        // El cliente NO puede abrir el Panel Maestro ni aprobarse a sí mismo
        assertThrows(PermisoDenegadoException.class,
                () -> servicios.suscripcion().listarTodasParaAdmin(cliente, cliente.getUsuario()));
        assertThrows(PermisoDenegadoException.class,
                () -> servicios.suscripcion().aprobarPruebaGratuita(cliente, cliente.getUsuario(), "Constructora Los Llanos", "30", ""));

        // Tampoco puede marcar asistencia ni exportar reportes mientras esté pendiente
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.asistencia().marcarEntrada(cliente.getUsuario()));
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.supervision().exportar(cliente.getUsuario(), "asistencia", "csv", "ultimos7"));

        // El administrador aprueba el mes gratuito (30 días)
        servicios.suscripcion().aprobarPruebaGratuita(admin, null, "Constructora Los Llanos", "30", "Aprobada en reunión");
        assertEquals(EstadoSuscripcion.PRUEBA_ACTIVA, empCliente.getSuscripcion().getEstado());
        assertTrue(empCliente.getSuscripcion().permiteOperar(servicios.suscripcion().hoy()));
        assertEquals(30L, empCliente.getSuscripcion().diasRestantes(servicios.suscripcion().hoy()));

        // Ahora sí puede marcar asistencia y exportar Excel
        assertNotNull(servicios.asistencia().marcarEntrada(cliente.getUsuario()));
        assertNotNull(servicios.supervision().exportar(cliente.getUsuario(), "asistencia", "xlsx", "ultimos7"));

        // No permite otorgar un segundo mes gratuito estándar
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.suscripcion().aprobarPruebaGratuita(admin, null, "Constructora Los Llanos", "30", ""));
    }

    @Test
    @DisplayName("Control de cupos de personal y proyectos según el plan contratado")
    void limiteDeCuposDePersonalYProyectosPorPlan() {
        Cuenta admin = servicios.registro().registrar(Map.of(
                "correo", "fjmanzano.21@est.ucab.edu.ve",
                "nombre", "Francisco",
                "apellido", "Manzano",
                "documento", "29955001",
                "telefono", "+58 412 5556677",
                "clave", "Admin1234",
                "confirmacion", "Admin1234"
        ));
        Cuenta cliente = servicios.registro().registrar(Map.of(
                "tipo", "gerente",
                "empresa", "Cuadrilla Sur",
                "correo", "jefe@cuadrillasur.com",
                "nombre", "Luis",
                "apellido", "Rivas",
                "documento", "16111222",
                "telefono", "+58 414 8889900",
                "clave", "Cliente1234",
                "confirmacion", "Cliente1234"
        ));

        // Activar Plan Cuadrilla (hasta 15 personas y 3 proyectos)
        servicios.suscripcion().cambiarPlanComoAdmin(admin, null, Map.of(
                "empresa", "Cuadrilla Sur",
                "plan", "CUADRILLA",
                "ciclo", "MENSUAL",
                "cuposExtra", "0"
        ));

        // Crear 3 proyectos funciona; el 4to proyecto se bloquea en Plan Cuadrilla
        for (int i = 1; i <= 3; i++) {
            servicios.obras().crear(cliente.getUsuario(), Map.of(
                    "nombre", "Obra " + i,
                    "ubicacion", "Sector " + i,
                    "inicio", "2026-12-28",
                    "fin", "2027-03-01"
            ));
        }
        assertThrows(OperacionInvalidaException.class, () -> servicios.obras().crear(cliente.getUsuario(), Map.of(
                "nombre", "Obra 4 Excedida",
                "ubicacion", "Sector 4",
                "inicio", "2026-12-28",
                "fin", "2027-03-01"
        )));

        // En Plan Cuadrilla CSV funciona, pero .xlsx con fotos exige Constructora Pro o Corporativo
        assertNotNull(servicios.supervision().exportar(cliente.getUsuario(), "asistencia", "csv", "ultimos7"));
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.supervision().exportar(cliente.getUsuario(), "asistencia", "xlsx", "ultimos7"));

        // El gerente es 1 persona activa; puede agregar 14 más (total 15), la 16ta se bloquea
        for (int i = 1; i <= 14; i++) {
            servicios.personal().registrar(cliente.getUsuario(), Map.of(
                    "rol", "Empleado",
                    "cedula", String.valueOf(31000000 + i),
                    "nombre", "Trabajador Obra " + (char) ('A' + i),
                    "clave", "Obrero123",
                    "dias", "LU,MA,MI,JU,VI",
                    "horaEntrada", "08:00",
                    "horaSalida", "17:00"
            ));
        }
        assertThrows(OperacionInvalidaException.class, () -> servicios.personal().registrar(cliente.getUsuario(), Map.of(
                "rol", "Empleado",
                "cedula", "31000099",
                "nombre", "Trabajador Excedido",
                "clave", "Obrero123",
                "dias", "LU,MA,MI,JU,VI",
                "horaEntrada", "08:00",
                "horaSalida", "17:00"
        )));
    }

    @Test
    @DisplayName("API HTTP completa: catálogo de planes, reporte de comprobante, aprobación admin, bono por referido y persistencia")
    void apiHttpComprobantePagoReferidoYPersistencia() throws Exception {
        // 1. Catálogo público GET /api/planes con los 4 planes comerciales + Prueba Guiada
        HttpResponse<String> planesResp = get("/api/planes", null);
        assertEquals(200, planesResp.statusCode());
        assertTrue(planesResp.body().contains("BASICO"));
        assertTrue(planesResp.body().contains("4.99"));
        assertTrue(planesResp.body().contains("CUADRILLA"));
        assertTrue(planesResp.body().contains("14.99"));
        assertTrue(planesResp.body().contains("CONSTRUCTORA_PRO"));
        assertTrue(planesResp.body().contains("249"));
        assertTrue(planesResp.body().contains("CORPORATIVO"));
        assertTrue(planesResp.body().contains("390"));

        // 2. Registrar Admin (manzanofrancisco69@gmail.com) + Empresa A (referidora) + Empresa B (referida)
        String regAdmin = post("/api/registro", "{\"correo\":\"manzanofrancisco69@gmail.com\",\"nombre\":\"Francisco\","
                + "\"apellido\":\"Manzano\",\"documento\":\"29955199\",\"telefono\":\"+58 412 1234567\","
                + "\"clave\":\"Admin1234\",\"confirmacion\":\"Admin1234\"}", null).body();
        String tokAdmin = campo(regAdmin, "token");
        assertTrue(regAdmin.contains("\"esSuperAdmin\":true"));

        String regEmpA = post("/api/registro", "{\"tipo\":\"gerente\",\"empresa\":\"Constructora Pionera\","
                + "\"correo\":\"gerente@pionera.com\",\"nombre\":\"Marta\",\"apellido\":\"Gómez\","
                + "\"documento\":\"14888999\",\"telefono\":\"+58 414 1112222\","
                + "\"clave\":\"Clave1234\",\"confirmacion\":\"Clave1234\"}", null).body();
        String tokA = campo(regEmpA, "token");
        assertTrue(regEmpA.contains("\"esSuperAdmin\":false"));

        // Admin activa Plan Cuadrilla mensual (30 días) a Constructora Pionera
        assertEquals(200, post("/api/admin/licencias/cambiar-plan",
                "{\"empresa\":\"Constructora Pionera\",\"plan\":\"CUADRILLA\",\"ciclo\":\"MENSUAL\",\"cuposExtra\":\"0\"}",
                tokAdmin).statusCode());

        Empresa empA = plataforma.buscarEmpresa("Constructora Pionera");
        String codigoRefA = empA.getSuscripcion().getCodigoReferidoPropio();
        assertEquals(30L, empA.getSuscripcion().diasRestantes(servicios.suscripcion().hoy()));

        // Empresa B se registra usando el código de referido de Constructora Pionera y sube comprobante anual Pro
        String regEmpB = post("/api/registro", "{\"tipo\":\"gerente\",\"empresa\":\"Ingeniería Delta\","
                + "\"correo\":\"pagos@delta.com\",\"nombre\":\"Carlos\",\"apellido\":\"Ruiz\","
                + "\"documento\":\"17333444\",\"telefono\":\"+58 412 3334444\","
                + "\"clave\":\"Clave1234\",\"confirmacion\":\"Clave1234\",\"codigoReferido\":\"" + codigoRefA + "\"}",
                null).body();
        String tokB = campo(regEmpB, "token");

        // Un usuario no administrador recibe 403 en /api/admin/licencias
        assertEquals(403, get("/api/admin/licencias", tokB).statusCode());

        String pdfMini = "data:application/pdf;base64,"
                + Base64.getEncoder().encodeToString("%PDF-1.4 recibo zelle 990".getBytes(StandardCharsets.UTF_8));
        HttpResponse<String> pagoResp = post("/api/suscripcion/pagos",
                "{\"plan\":\"CONSTRUCTORA_PRO\",\"ciclo\":\"ANUAL\",\"cuposExtra\":\"2\","
                        + "\"metodoPago\":\"Zelle (USD)\",\"referencia\":\"ZELLE-998877\","
                        + "\"comprobanteDatos\":\"" + pdfMini + "\",\"comprobanteNombre\":\"recibo.pdf\"}", tokB);
        assertEquals(201, pagoResp.statusCode(), pagoResp.body());

        // El admin consulta el Panel Maestro y aprueba el pago #1 de Ingeniería Delta
        HttpResponse<String> panelResp = get("/api/admin/licencias", tokAdmin);
        assertEquals(200, panelResp.statusCode());
        assertTrue(panelResp.body().contains("ZELLE-998877"));

        HttpResponse<String> revResp = post("/api/admin/licencias/revisar-pago",
                "{\"empresa\":\"Ingeniería Delta\",\"pagoId\":\"1\",\"accion\":\"APROBAR\",\"nota\":\"Zelle confirmado\"}",
                tokAdmin);
        assertEquals(200, revResp.statusCode(), revResp.body());

        Empresa empB = plataforma.buscarEmpresa("Ingeniería Delta");
        assertEquals(EstadoSuscripcion.ACTIVA, empB.getSuscripcion().getEstado());
        assertEquals(PlanComercial.CONSTRUCTORA_PRO, empB.getSuscripcion().getPlan());
        assertEquals(CicloFacturacion.ANUAL, empB.getSuscripcion().getCiclo());
        assertEquals(47, empB.getSuscripcion().cupoMaximoPersonal(), "45 base + 2 extra");
        assertEquals(365L, empB.getSuscripcion().diasRestantes(servicios.suscripcion().hoy()));

        // Constructora Pionera recibió automáticamente +30 días de bono por referido (30 + 30 = 60 días)
        assertEquals(1, empA.getSuscripcion().getMesesBonoReferidos());
        assertEquals(60L, empA.getSuscripcion().diasRestantes(servicios.suscripcion().hoy()));

        // Persistencia completa en RepositorioTexto conserva plan, estado, pagos y bonos
        Plataforma recargada = repositorio.cargar();
        Empresa deltaCargada = recargada.buscarEmpresa("Ingeniería Delta");
        assertEquals(PlanComercial.CONSTRUCTORA_PRO, deltaCargada.getSuscripcion().getPlan());
        assertEquals(47, deltaCargada.getSuscripcion().cupoMaximoPersonal());
        assertEquals(1, deltaCargada.getSuscripcion().getPagos().size());
        assertEquals(1, recargada.buscarEmpresa("Constructora Pionera").getSuscripcion().getMesesBonoReferidos());
    }

    @Test
    @DisplayName("Plan Básico ($4,99) permite asistencia base para 5 usuarios y 1 proyecto pero bloquea módulos avanzados; Plan Corporativo ($39,99) es 100% ilimitado")
    void planBasicoBloqueaModulosAvanzadosYCorporativoEsIlimitado() {
        Cuenta admin = servicios.registro().registrar(Map.of(
                "correo", "atestackdev@gmail.com",
                "nombre", "AteStack",
                "apellido", "Dev",
                "documento", "10999888",
                "telefono", "+58 412 9998877",
                "clave", "Admin1234",
                "confirmacion", "Admin1234"
        ));
        Cuenta micro = servicios.registro().registrar(Map.of(
                "tipo", "gerente",
                "empresa", "Remodelaciones Express",
                "correo", "contacto@remodelaciones.com",
                "nombre", "Pedro",
                "apellido", "Salazar",
                "documento", "18555666",
                "telefono", "+58 414 5556677",
                "clave", "Micro1234",
                "confirmacion", "Micro1234"
        ));

        // Plan Básico rechaza cupos adicionales (> 0)
        assertThrows(construtrack.modelo.excepciones.DatoInvalidoException.class, () ->
                servicios.suscripcion().cambiarPlanComoAdmin(admin, null, Map.of(
                        "empresa", "Remodelaciones Express",
                        "plan", "BASICO",
                        "ciclo", "MENSUAL",
                        "cuposExtra", "2"
                )));

        // Activar Plan Básico ($4,99/mes · tope fijo 5 personas y 1 proyecto)
        servicios.suscripcion().cambiarPlanComoAdmin(admin, null, Map.of(
                "empresa", "Remodelaciones Express",
                "plan", "BASICO",
                "ciclo", "MENSUAL",
                "cuposExtra", "0"
        ));
        Empresa empMicro = plataforma.buscarEmpresa("Remodelaciones Express");
        assertEquals(PlanComercial.BASICO, empMicro.getSuscripcion().getPlan());
        assertEquals(5, empMicro.getSuscripcion().cupoMaximoPersonal());
        assertEquals(1, empMicro.getSuscripcion().cupoMaximoProyectos());

        // Funciones base permitidas: 1 proyecto, marcación de asistencia y exportación CSV
        servicios.obras().crear(micro.getUsuario(), Map.of(
                "nombre", "Local Centro",
                "ubicacion", "Av. Bolívar",
                "inicio", "2026-12-28",
                "fin", "2027-02-01"
        ));
        assertNotNull(servicios.asistencia().marcarEntrada(micro.getUsuario()));
        assertNotNull(servicios.supervision().exportar(micro.getUsuario(), "asistencia", "csv", "ultimos7"));

        // El 2do proyecto se bloquea en Plan Básico
        assertThrows(OperacionInvalidaException.class, () -> servicios.obras().crear(micro.getUsuario(), Map.of(
                "nombre", "Local Norte",
                "ubicacion", "Av. Libertador",
                "inicio", "2026-12-28",
                "fin", "2027-02-01"
        )));

        // Puede registrar 4 trabajadores más (1 gerente + 4 = 5); el 6to se bloquea
        for (int i = 1; i <= 4; i++) {
            servicios.personal().registrar(micro.getUsuario(), Map.of(
                    "rol", "Empleado",
                    "cedula", String.valueOf(32000000 + i),
                    "nombre", "Operario Basico " + (char) ('A' + i),
                    "clave", "Obrero123",
                    "dias", "LU,MA,MI,JU,VI",
                    "horaEntrada", "08:00",
                    "horaSalida", "17:00"
            ));
        }
        assertThrows(OperacionInvalidaException.class, () -> servicios.personal().registrar(micro.getUsuario(), Map.of(
                "rol", "Empleado",
                "cedula", "32000099",
                "nombre", "Operario Sexto",
                "clave", "Obrero123",
                "dias", "LU,MA,MI,JU,VI",
                "horaEntrada", "08:00",
                "horaSalida", "17:00"
        )));

        // Módulos avanzados bloqueados en Plan Básico: Excel .xlsx, Permisos/Reportes, Inventario y Talento Humano
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.supervision().exportar(micro.getUsuario(), "asistencia", "xlsx", "ultimos7"));
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.novedades().registrar(micro.getUsuario(),
                        construtrack.modelo.novedades.Categoria.LICENCIA,
                        "PERMISO_LABORAL", "32000001",
                        java.time.LocalDate.of(2026, 12, 29), java.time.LocalDate.of(2026, 12, 29),
                        "Cita personal", Map.of()));
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.inventario().crear(micro.getUsuario(), Map.of(
                        "categoria", "HERRAMIENTA",
                        "nombre", "Taladro Bosch",
                        "cantidad", "2"
                )));
        assertThrows(OperacionInvalidaException.class,
                () -> servicios.talento().registrarEgreso(micro.getUsuario(), "32000001", Map.of(
                        "tipo", "RENUNCIA",
                        "fecha", "2026-12-28",
                        "motivo", "Fin de contrato"
                )));

        // Mejorar a Plan Corporativo ($39,99/mes · $390/año) desbloquea cupos ilimitados (0) y todos los módulos
        servicios.suscripcion().cambiarPlanComoAdmin(admin, null, Map.of(
                "empresa", "Remodelaciones Express",
                "plan", "CORPORATIVO",
                "ciclo", "ANUAL",
                "cuposExtra", "0"
        ));
        assertEquals(PlanComercial.CORPORATIVO, empMicro.getSuscripcion().getPlan());
        assertEquals(0, empMicro.getSuscripcion().cupoMaximoPersonal(), "0 = personal ilimitado");
        assertEquals(0, empMicro.getSuscripcion().cupoMaximoProyectos(), "0 = proyectos ilimitados");
        assertTrue(empMicro.getSuscripcion().getPlan().esIlimitado());
        assertNotNull(servicios.obras().crear(micro.getUsuario(), Map.of(
                "nombre", "Local Norte",
                "ubicacion", "Av. Libertador",
                "inicio", "2026-12-28",
                "fin", "2027-02-01"
        )));
        assertNotNull(servicios.inventario().crear(micro.getUsuario(), Map.of(
                "categoria", "HERRAMIENTA",
                "nombre", "Taladro Bosch",
                "cantidad", "2"
        )));
        assertNotNull(servicios.supervision().exportar(micro.getUsuario(), "asistencia", "xlsx", "ultimos7"));
    }

    @Test
    @DisplayName("La portada pública incluye la sección Planes y Precios con los 4 planes comerciales y la prueba guiada")
    void portadaIncluyePlanesYPrecios() throws Exception {
        HttpResponse<String> portada = get("/index.html", null);
        assertEquals(200, portada.statusCode());
        assertTrue(portada.body().contains("id=\"planes\""));
        assertTrue(portada.body().contains("Plan Básico"));
        assertTrue(portada.body().contains("Plan Cuadrilla"));
        assertTrue(portada.body().contains("Constructora Pro"));
        assertTrue(portada.body().contains("Plan Corporativo"));
        assertTrue(portada.body().contains("Prueba Guiada"));
    }

    private HttpResponse<String> get(String ruta, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(web.getUrl() + ruta)).GET();
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String ruta, String json, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(web.getUrl() + ruta))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String campo(String json, String clave) {
        String patron = "\"" + clave + "\":\"";
        int idx = json.indexOf(patron);
        if (idx < 0) {
            return null;
        }
        int ini = idx + patron.length();
        int fin = json.indexOf('"', ini);
        return fin < 0 ? null : json.substring(ini, fin);
    }
}
