package construtrack.controlador.web;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class ArchivosEstaticos implements HttpHandler {
    private static final String CARPETA = "/construtrack/vista/web";

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        CabecerasSeguridad.pagina(exchange);
        String metodo = exchange.getRequestMethod();
        if (!"GET".equalsIgnoreCase(metodo) && !"HEAD".equalsIgnoreCase(metodo)) {
            responder404(exchange);
            return;
        }
        String ruta = exchange.getRequestURI().getPath();
        if (ruta == null || ruta.equals("/") || ruta.isEmpty()) {
            ruta = "/index.html";
        }
        String tipo = esRutaSegura(ruta) ? tipoContenidoPermitido(ruta) : null;
        InputStream archivo = tipo == null ? null : getClass().getResourceAsStream(CARPETA + ruta);
        if (archivo == null) {
            responder404(exchange);
            return;
        }
        try (InputStream entrada = archivo; OutputStream salida = exchange.getResponseBody()) {
            byte[] bytes = entrada.readAllBytes();
            exchange.getResponseHeaders().add("Content-Type", tipo);
            String rMin = ruta.toLowerCase(Locale.ROOT);
            if (rMin.endsWith(".apk") || rMin.endsWith(".exe")) {
                String nombreDescarga = ruta.substring(ruta.lastIndexOf('/') + 1);
                exchange.getResponseHeaders().set("Content-Disposition",
                        "attachment; filename=\"" + nombreDescarga + "\"");
            }
            if ("HEAD".equalsIgnoreCase(metodo)) {
                exchange.sendResponseHeaders(200, -1);
                return;
            }
            exchange.sendResponseHeaders(200, bytes.length);
            salida.write(bytes);
        }
    }

    private static boolean esRutaSegura(String ruta) {
        if ("/.well-known/assetlinks.json".equals(ruta)) {
            return true;
        }
        return ruta.startsWith("/") && !ruta.contains("..") && !ruta.contains("\\") && !ruta.contains("\0")
                && !ruta.startsWith("/.");
    }

    private static void responder404(HttpExchange exchange) throws IOException {
        byte[] mensaje = "404 - Recurso no encontrado".getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        exchange.sendResponseHeaders(404, mensaje.length);
        try (OutputStream salida = exchange.getResponseBody()) {
            salida.write(mensaje);
        }
    }

    private static String tipoContenidoPermitido(String ruta) {
        String r = ruta.toLowerCase(Locale.ROOT);
        if (r.endsWith(".html")) {
            return "text/html; charset=utf-8";
        }
        if (r.endsWith(".js")) {
            return "application/javascript; charset=utf-8";
        }
        if (r.endsWith(".css")) {
            return "text/css; charset=utf-8";
        }
        if (r.endsWith(".png")) {
            return "image/png";
        }
        if (r.endsWith(".jpg") || r.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        if (r.endsWith(".svg")) {
            return "image/svg+xml";
        }
        if (r.endsWith(".ico")) {
            return "image/x-icon";
        }
        if (r.endsWith(".webp")) {
            return "image/webp";
        }
        if (r.endsWith(".webmanifest")) {
            return "application/manifest+json; charset=utf-8";
        }
        if (r.equals("/version.json") || r.equals("/.well-known/assetlinks.json")) {
            return "application/json; charset=utf-8";
        }
        if (r.endsWith(".apk")) {
            return "application/vnd.android.package-archive";
        }
        if (r.endsWith(".exe")) {
            return "application/octet-stream";
        }
        return null;
    }
}
