package construtrack.controlador.web;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import construtrack.modelo.excepciones.CredencialesInvalidasException;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.DemasiadosIntentosException;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.logging.Level;
import java.util.logging.Logger;

public class ManejadorApi implements HttpHandler {
    private static final Logger LOG = Logger.getLogger(ManejadorApi.class.getName());
    public static final int MAX_PETICIONES_POR_VENTANA = 250;
    public static final long VENTANA_RAFAGA_MS = 10_000L;

    private static final class VentanaIp {
        long inicioMs;
        int conteo;

        VentanaIp(long inicioMs, int conteo) {
            this.inicioMs = inicioMs;
            this.conteo = conteo;
        }
    }

    private final Enrutador enrutador = new Enrutador();
    private final GestorSesiones sesiones;
    private final String origenPermitido;
    private final String prefijo;
    private final int limiteRafaga;
    private final long ventanaRafagaMs;
    private final Map<String, VentanaIp> traficoPorIp = new ConcurrentHashMap<>();

    public ManejadorApi(GestorSesiones sesiones, List<ControladorWeb> controladores, String origenPermitido) {
        this(sesiones, controladores, origenPermitido, "", MAX_PETICIONES_POR_VENTANA, VENTANA_RAFAGA_MS);
    }

    public ManejadorApi(GestorSesiones sesiones, List<ControladorWeb> controladores, String origenPermitido,
            String prefijo) {
        this(sesiones, controladores, origenPermitido, prefijo, MAX_PETICIONES_POR_VENTANA, VENTANA_RAFAGA_MS);
    }

    public ManejadorApi(GestorSesiones sesiones, List<ControladorWeb> controladores, String origenPermitido,
            String prefijo, int limiteRafaga, long ventanaRafagaMs) {
        this.sesiones = sesiones;
        this.origenPermitido = origenPermitido;
        this.prefijo = prefijo;
        this.limiteRafaga = Math.max(1, limiteRafaga);
        this.ventanaRafagaMs = Math.max(100L, ventanaRafagaMs);
        for (ControladorWeb controlador : controladores) {
            controlador.registrarRutas(enrutador);
        }
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        CabecerasSeguridad.api(exchange);
        exchange.getResponseHeaders().add("Access-Control-Allow-Origin", origenPara(exchange));
        exchange.getResponseHeaders().add("Vary", "Origin");
        exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type, Authorization");
        exchange.getResponseHeaders().add("Access-Control-Expose-Headers", "Content-Disposition");
        if ("OPTIONS".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return;
        }
        if (superaLimiteRafaga(exchange)) {
            exchange.getResponseHeaders().set("Retry-After", "10");
            enviar(exchange, Respuesta.error(429,
                    "Demasiadas peticiones por segundo desde esta dirección. Espera unos segundos e intenta de nuevo."));
            return;
        }
        enviar(exchange, atender(new Peticion(exchange, sesiones, prefijo)));
    }

    private boolean superaLimiteRafaga(HttpExchange exchange) {
        String ip = ipCliente(exchange);
        long ahora = System.currentTimeMillis();
        if (traficoPorIp.size() > 4096) {
            traficoPorIp.entrySet().removeIf(e -> ahora - e.getValue().inicioMs > ventanaRafagaMs * 2);
        }
        boolean[] bloqueado = { false };
        traficoPorIp.compute(ip, (k, v) -> {
            if (v == null || ahora - v.inicioMs >= ventanaRafagaMs) {
                return new VentanaIp(ahora, 1);
            }
            v.conteo++;
            if (v.conteo > limiteRafaga) {
                bloqueado[0] = true;
            }
            return v;
        });
        return bloqueado[0];
    }

    private static String ipCliente(HttpExchange exchange) {
        String reenviada = exchange.getRequestHeaders().getFirst("X-Forwarded-For");
        if (reenviada != null && !reenviada.isBlank()) {
            return reenviada.split(",")[0].trim();
        }
        InetSocketAddress remota = exchange.getRemoteAddress();
        return remota == null || remota.getAddress() == null ? "local" : remota.getAddress().getHostAddress();
    }

    private String origenPara(HttpExchange exchange) {
        if ("*".equals(origenPermitido)) {
            return "*";
        }
        String origen = exchange.getRequestHeaders().getFirst("Origin");
        for (String permitido : origenPermitido.split(",")) {
            if (permitido.trim().equals(origen)) {
                return origen;
            }
        }
        if (origen != null && origenPermitido.contains("construtrackfm.netlify.app")
                && ("https://diavolo34.github.io".equals(origen)
                        || origen.matches("^https://([a-z0-9-]+\\.)?construtrack[a-z0-9-]*\\.pages\\.dev$"))) {
            return origen;
        }
        return origenPermitido.split(",")[0].trim();
    }

    private Respuesta atender(Peticion peticion) {
        try {
            return enrutador.atender(peticion);
        } catch (SesionRequeridaException | CredencialesInvalidasException e) {
            return Respuesta.error(401, e.getMessage());
        } catch (DemasiadosIntentosException e) {
            return Respuesta.error(429, e.getMessage());
        } catch (DatoInvalidoException | IllegalArgumentException e) {
            return Respuesta.error(400, e.getMessage());
        } catch (PermisoDenegadoException e) {
            return Respuesta.error(403, e.getMessage());
        } catch (NoEncontradoException e) {
            return Respuesta.error(404, e.getMessage());
        } catch (OperacionInvalidaException e) {
            return Respuesta.error(409, e.getMessage());
        } catch (RuntimeException e) {
            LOG.log(Level.SEVERE, "Error no controlado en " + peticion.ruta(), e);
            return Respuesta.error(500, "Ocurrió un error inesperado en el servidor. Intenta de nuevo.");
        }
    }

    private void enviar(HttpExchange exchange, Respuesta respuesta) throws IOException {
        byte[] bytes = respuesta.getBytes();
        exchange.getResponseHeaders().add("Content-Type", respuesta.getTipo());
        if (respuesta.getNombreArchivo() != null) {
            String nombre = respuesta.getNombreArchivo().replaceAll("[^\\w. -]", "_");
            exchange.getResponseHeaders().add("Content-Disposition",
                    (respuesta.esDescargaForzada() ? "attachment" : "inline") + "; filename=\"" + nombre + "\"");
        }
        if ("HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(respuesta.getCodigo(), -1);
            return;
        }
        exchange.sendResponseHeaders(respuesta.getCodigo(), bytes.length);
        try (OutputStream salida = exchange.getResponseBody()) {
            salida.write(bytes);
        }
    }
}
