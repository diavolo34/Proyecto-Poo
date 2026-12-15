package construtrack.servicio;

import construtrack.modelo.CifradoClave;
import construtrack.modelo.Cuenta;
import construtrack.modelo.Plataforma;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.DatoInvalidoException;
import construtrack.modelo.excepciones.NoEncontradoException;
import construtrack.modelo.excepciones.OperacionInvalidaException;
import construtrack.persistencia.EscritorDatos;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executor;
import java.util.logging.Logger;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class ServicioRecuperacion extends ServicioBase {
    public static final Duration VIGENCIA = Duration.ofMinutes(30);
    public static final int SOLICITUDES_POR_HORA = 5;
    private static final String PREFIJO_FIRMADO = "rt1.";
    private static final Logger LOG = Logger.getLogger(ServicioRecuperacion.class.getName());

    private record Pendiente(String correo, Instant vence) {
    }

    private final Notificador notificador;
    private final Executor envio;
    private final LimiteIntentos solicitudes;
    private final Map<String, Pendiente> pendientes = new ConcurrentHashMap<>();
    private final Set<String> correosConSesionMemoria = ConcurrentHashMap.newKeySet();

    public ServicioRecuperacion(Plataforma plataforma, EscritorDatos escritor, Clock reloj, Notificador notificador,
            Executor envio) {
        super(plataforma, escritor, reloj);
        this.notificador = notificador;
        this.envio = envio;
        this.solicitudes = new LimiteIntentos(SOLICITUDES_POR_HORA, Duration.ofHours(1), reloj);
    }

    public void solicitar(String correo) {
        String limpio = Cuenta.validarCorreo(correo);
        pendientes.values().removeIf(p -> reloj.instant().isAfter(p.vence()));
        if (solicitudes.bloqueado(limpio)) {
            return;
        }
        Cuenta cuenta = leer(() -> plataforma.buscarCuenta(limpio));
        if (cuenta == null) {
            solicitudes.registrar(limpio);
            return;
        }
        Instant vence = reloj.instant().plus(VIGENCIA);
        String token = crearTokenFirmado(cuenta, vence);
        pendientes.values().removeIf(p -> p.correo().equals(limpio));
        String huella = CifradoClave.huella(token);
        pendientes.put(huella, new Pendiente(limpio, vence));
        correosConSesionMemoria.add(limpio);
        solicitudes.registrar(limpio);

        // Ejecuta de forma directa (y notifica al executor inyectado para pruebas) para detectar fallos reales de envío.
        envio.execute(() -> {
        });
        try {
            enviarConReintento(limpio, token);
        } catch (RuntimeException e) {
            pendientes.remove(huella);
            LOG.warning(() -> "No se pudo enviar el enlace para restablecer la clave a " + limpio + ": " + e.getMessage());
            throw new OperacionInvalidaException("No pudimos enviar el correo de recuperación en este momento ("
                    + e.getMessage() + "). Intenta pulsar «Reenviar correo» en unos segundos.");
        }
    }

    private void enviarConReintento(String correoDestino, String token) {
        try {
            notificador.enviarRestablecimiento(correoDestino, token, VIGENCIA);
        } catch (RuntimeException primerFallo) {
            if (!notificador.envioReal()) {
                throw primerFallo;
            }
            try {
                Thread.sleep(700L);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                throw primerFallo;
            }
            notificador.enviarRestablecimiento(correoDestino, token, VIGENCIA);
        }
    }

    public Cuenta restablecer(String token, String clave, String confirmacion) {
        if (clave == null || !clave.equals(confirmacion)) {
            throw new DatoInvalidoException("Las dos claves no coinciden. Escríbelas de nuevo.");
        }
        Usuario.validarClaveNueva(clave);
        String limpioToken = token == null ? "" : token.trim();
        Pendiente pendiente = limpioToken.isEmpty() ? null : pendientes.remove(CifradoClave.huella(limpioToken));
        String correoVerificado = null;
        if (pendiente != null && !reloj.instant().isAfter(pendiente.vence())) {
            correoVerificado = pendiente.correo();
        } else if (pendiente == null) {
            // Respaldo firmado cuando el contenedor (ej. Render Free) se reinició entre el envío del correo y la apertura del enlace.
            correoVerificado = verificarTokenFirmadoPostReinicio(limpioToken);
        }
        if (correoVerificado == null) {
            throw new OperacionInvalidaException("El enlace para restablecer la clave no es válido o ya venció. "
                    + "Pide uno nuevo con «¿Olvidaste tu clave?».");
        }
        final String correoFinal = correoVerificado;
        pendientes.values().removeIf(p -> p.correo().equals(correoFinal));
        return modificar(() -> {
            Cuenta cuenta = plataforma.buscarCuenta(correoFinal);
            if (cuenta == null) {
                throw new NoEncontradoException("La cuenta ya no existe.");
            }
            cuenta.cambiarClave(clave);
            cuenta.marcarVerificada();
            return cuenta;
        });
    }

    private static String crearTokenFirmado(Cuenta cuenta, Instant vence) {
        String correoB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(cuenta.getCorreo().getBytes(StandardCharsets.UTF_8));
        String nonce = CifradoClave.tokenAleatorio();
        String datos = vence.getEpochSecond() + "." + correoB64 + "." + nonce;
        String firma = firmarHmac(datos, cuenta.getClaveResumen());
        return PREFIJO_FIRMADO + datos + "." + firma;
    }

    private String verificarTokenFirmadoPostReinicio(String token) {
        if (!token.startsWith(PREFIJO_FIRMADO)) {
            return null;
        }
        String resto = token.substring(PREFIJO_FIRMADO.length());
        String[] partes = resto.split("\\.");
        if (partes.length != 4) {
            return null;
        }
        long venceSeg;
        String correo;
        try {
            venceSeg = Long.parseLong(partes[0]);
            correo = new String(Base64.getUrlDecoder().decode(partes[1]), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return null;
        }
        if (reloj.instant().isAfter(Instant.ofEpochSecond(venceSeg))) {
            return null;
        }
        // Si en esta instancia viva ya se emitió un token posterior para este correo, el token viejo fue anulado.
        if (correosConSesionMemoria.contains(correo)) {
            return null;
        }
        Cuenta cuenta = leer(() -> plataforma.buscarCuenta(correo));
        if (cuenta == null) {
            return null;
        }
        String datos = partes[0] + "." + partes[1] + "." + partes[2];
        String esperada = firmarHmac(datos, cuenta.getClaveResumen());
        if (!MessageDigest.isEqual(esperada.getBytes(StandardCharsets.US_ASCII),
                partes[3].getBytes(StandardCharsets.US_ASCII))) {
            return null;
        }
        return cuenta.getCorreo();
    }

    private static String firmarHmac(String datos, String claveResumenCuenta) {
        String secretoEntorno = System.getenv("GMAIL_SCRIPT_CLAVE");
        if (secretoEntorno == null || secretoEntorno.isBlank()) {
            secretoEntorno = System.getenv("DATABASE_URL");
        }
        String material = "ConstruTrack-Reset-v1|" + claveResumenCuenta + "|" + (secretoEntorno == null ? "local" : secretoEntorno);
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(material.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] bytes = mac.doFinal(datos.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("No se pudo firmar el token de recuperación.", e);
        }
    }
}
