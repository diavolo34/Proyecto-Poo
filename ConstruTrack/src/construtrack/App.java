package construtrack;

import construtrack.controlador.swing.AplicacionSwing;
import construtrack.controlador.web.ServidorWeb;
import construtrack.modelo.Plataforma;
import construtrack.modelo.novedades.FabricaNovedades;
import construtrack.persistencia.Almacen;
import construtrack.persistencia.AlmacenArchivo;
import construtrack.persistencia.AlmacenArchivos;
import construtrack.persistencia.AlmacenArchivosCarpeta;
import construtrack.persistencia.AlmacenArchivosDrive;
import construtrack.persistencia.AlmacenArchivosSql;
import construtrack.persistencia.AlmacenMemoria;
import construtrack.persistencia.AlmacenUpstash;
import construtrack.persistencia.BaseDatosSql;
import construtrack.persistencia.GeneradorDatosPrueba;
import construtrack.persistencia.RepositorioDatos;
import construtrack.persistencia.RepositorioSql;
import construtrack.persistencia.RepositorioTexto;
import construtrack.servicio.Notificador;
import construtrack.servicio.NotificadorBrevo;
import construtrack.servicio.NotificadorConsola;
import construtrack.servicio.NotificadorGmail;
import construtrack.servicio.Servicios;
import java.awt.GraphicsEnvironment;
import java.io.IOException;
import java.net.BindException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.swing.SwingUtilities;

public final class App {
    private App() {
    }

    public static void main(String[] args) throws Exception {
        int puerto = Integer.parseInt(entorno("PORT", "8080"));

        ZoneId zona = ZoneId.of(entorno("ZONA", "America/Caracas"));
        TimeZone.setDefault(TimeZone.getTimeZone(zona));
        Clock reloj = Clock.system(zona);

        boolean modoDemo = Arrays.asList(args).contains("--demo") || "true".equalsIgnoreCase(entorno("DEMO", "false"));
        String claveDemo = entorno("DEMO_CLAVE", "");

        FabricaNovedades fabrica = FabricaNovedades.conTiposPorDefecto();
        BaseDatosSql baseSql = baseDatosSql();
        java.util.function.Supplier<construtrack.modelo.Empresa> datosIniciales =
                modoDemo ? new GeneradorDatosPrueba(reloj, fabrica) : () -> null;
        RepositorioDatos repositorio = baseSql != null
                ? new RepositorioSql(baseSql, datosIniciales, fabrica)
                : new RepositorioTexto(almacen(), datosIniciales, fabrica);
        Plataforma plataforma = repositorio.cargar();
        ExecutorService correos = Executors.newSingleThreadExecutor(tarea -> {
            Thread hilo = new Thread(tarea, "envio-correos");
            hilo.setDaemon(true);
            return hilo;
        });
        AlmacenArchivos archivos = baseSql != null ? new AlmacenArchivosSql(baseSql) : almacenArchivos();
        Servicios servicios = new Servicios(plataforma, repositorio, reloj, repositorio.siguienteIdNovedad(),
                notificador(puerto), correos, archivos);
        Servicios demo = claveDemo.isEmpty() ? null : demoPrivada(reloj, fabrica);

        ServidorWeb web;
        try {
            web = new ServidorWeb(servicios, modoDemo, demo, claveDemo, puerto, entorno("CORS_ORIGEN", "*"));
        } catch (BindException e) {
            System.err.println("El puerto " + puerto + " ya está en uso. ¿Tienes ConstruTrack abierto en otra ventana?"
                    + " Ciérralo y vuelve a ejecutar, o define otro puerto con la variable de entorno PORT.");
            System.exit(1);
            return;
        }
        web.iniciar();
        System.out.println("ConstruTrack · AteStackDev listo en " + web.getUrl()
                + " (" + plataforma.listarEmpresas().size() + " empresa(s), datos en " + repositorio.descripcionAlmacen()
                + ", correo " + (servicios.invitaciones().correoReal() ? "real activado" : "solo registrado en consola")
                + ", adjuntos en " + archivos.descripcion()
                + ", " + (modoDemo ? "modo demostración" : "modo producción")
                + (demo == null ? "" : ", demo privada en /demo") + ")");

        boolean sinVentana = Arrays.asList(args).contains("--sin-ventana");
        if (!sinVentana && !GraphicsEnvironment.isHeadless()) {
            SwingUtilities.invokeLater(() -> new AplicacionSwing(servicios, web.getUrl(), modoDemo).iniciar());
        }
    }

    private static Servicios demoPrivada(Clock reloj, FabricaNovedades fabrica) {
        RepositorioTexto memoria = new RepositorioTexto(new AlmacenMemoria(), new GeneradorDatosPrueba(reloj, fabrica), fabrica);
        Plataforma plataforma = memoria.cargar();
        return new Servicios(plataforma, memoria, reloj, memoria.siguienteIdNovedad(), new NotificadorConsola());
    }

    private static Notificador notificador(int puerto) {
        String script = entorno("GMAIL_SCRIPT_URL", "");
        String claveScript = entorno("GMAIL_SCRIPT_CLAVE", "");
        String clave = entorno("BREVO_API_KEY", "");
        boolean correoRealActivo = (!script.isEmpty() && !claveScript.isEmpty()) || !clave.isEmpty();
        String sitioPorDefecto = correoRealActivo ? "https://construtrackfm.netlify.app" : "http://localhost:" + puerto;
        String sitio = entorno("URL_SITIO", sitioPorDefecto);
        if (!script.isEmpty() && !claveScript.isEmpty()) {
            return new NotificadorGmail(script, claveScript, sitio);
        }
        String remitente = entorno("CORREO_REMITENTE", "atestackdev@gmail.com");
        if (!clave.isEmpty() && !remitente.isEmpty()) {
            return new NotificadorBrevo(NotificadorBrevo.API, clave, remitente, sitio);
        }
        return new NotificadorConsola(sitio);
    }

    private static BaseDatosSql baseDatosSql() {
        String urlBd = entorno("DATABASE_URL", "");
        if (urlBd.isEmpty()) {
            return null;
        }
        return new BaseDatosSql(urlBd, entorno("DB_USER", ""), entorno("DB_PASSWORD", ""));
    }

    private static AlmacenArchivos almacenArchivos() {
        String script = entorno("GMAIL_SCRIPT_URL", "");
        String claveScript = entorno("GMAIL_SCRIPT_CLAVE", "");
        if (!script.isEmpty() && !claveScript.isEmpty() && "true".equalsIgnoreCase(entorno("ADJUNTOS_EN_DRIVE", "false"))) {
            return new AlmacenArchivosDrive(script, claveScript);
        }
        return new AlmacenArchivosCarpeta(Path.of(entorno("ADJUNTOS", "adjuntos_construtrack")));
    }

    private static Almacen almacen() {
        String url = entorno("UPSTASH_REDIS_REST_URL", "");
        String token = entorno("UPSTASH_REDIS_REST_TOKEN", "");
        if (!url.isEmpty() && !token.isEmpty()) {
            return new AlmacenUpstash(url, token, entorno("UPSTASH_CLAVE", "construtrack:datos"));
        }
        return new AlmacenArchivo(Path.of(entorno("DATOS", "datos_construtrack.txt")));
    }

    private static final Map<String, String> ARCHIVO_ENV = cargarArchivoEnv();

    private static String entorno(String nombre, String porDefecto) {
        String valor = System.getenv(nombre);
        if (valor == null || valor.isBlank()) {
            valor = ARCHIVO_ENV.get(nombre);
        }
        return valor == null || valor.isBlank() ? porDefecto : valor;
    }

    private static Map<String, String> cargarArchivoEnv() {
        Map<String, String> mapa = new HashMap<>();
        for (Path candidato : new Path[] { Path.of(".env"), Path.of("..", ".env") }) {
            if (Files.isRegularFile(candidato)) {
                try {
                    for (String linea : Files.readAllLines(candidato, StandardCharsets.UTF_8)) {
                        String limpia = linea.trim();
                        if (limpia.isEmpty() || limpia.startsWith("#")) {
                            continue;
                        }
                        int igual = limpia.indexOf('=');
                        if (igual > 0) {
                            String clave = limpia.substring(0, igual).trim();
                            String valor = limpia.substring(igual + 1).trim();
                            if ((valor.startsWith("\"") && valor.endsWith("\""))
                                    || (valor.startsWith("'") && valor.endsWith("'"))) {
                                valor = valor.substring(1, valor.length() - 1);
                            }
                            mapa.putIfAbsent(clave, valor);
                        }
                    }
                } catch (IOException ignored) {
                }
            }
        }
        return mapa;
    }
}
