package construtrack.controlador.web;

import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.HashSet;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Entrega HTTP de ConstruTrack.apk para Android")
class DescargaApkTest {

    @Test
    @DisplayName("GET /descargas/ConstruTrack.apk sirve un paquete Android válido y firmado")
    void sirveApkValidoPorHttp() throws Exception {
        HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidor.createContext("/", new ArchivosEstaticos());
        servidor.start();
        try {
            int puerto = servidor.getAddress().getPort();
            HttpClient cliente = HttpClient.newHttpClient();
            HttpRequest peticion = HttpRequest.newBuilder(
                    URI.create("http://127.0.0.1:" + puerto + "/descargas/ConstruTrack.apk"))
                    .GET()
                    .build();
            HttpResponse<byte[]> respuesta = cliente.send(peticion, HttpResponse.BodyHandlers.ofByteArray());

            assertEquals(200, respuesta.statusCode());
            assertEquals("application/vnd.android.package-archive",
                    respuesta.headers().firstValue("Content-Type").orElse(""));
            assertTrue(respuesta.headers().firstValue("Content-Disposition").orElse("")
                    .contains("ConstruTrack.apk"));

            byte[] apk = respuesta.body();
            assertTrue(apk.length > 10_000, "El APK debe tener contenido real compilado");
            assertEquals('P', (char) apk[0]);
            assertEquals('K', (char) apk[1]);

            Set<String> entradas = new HashSet<>();
            try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(apk))) {
                ZipEntry e;
                while ((e = zis.getNextEntry()) != null) {
                    entradas.add(e.getName());
                }
            }
            assertTrue(entradas.contains("AndroidManifest.xml"));
            assertTrue(entradas.contains("classes.dex"));
            assertTrue(entradas.contains("resources.arsc"));

            HttpResponse<String> tutorialJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/tutorial.js?v=3.0.1")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, tutorialJs.statusCode());
            assertTrue(tutorialJs.body().contains("PASOS_BIENVENIDA"));
            assertTrue(tutorialJs.body().contains("Soporte"));

            HttpResponse<String> accesoJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/acceso.js?v=3.0.1")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, accesoJs.statusCode());
            assertTrue(accesoJs.body().contains("pantallaBienvenida"));
            assertTrue(accesoJs.body().contains("Crear empresa"));
            assertTrue(accesoJs.body().contains("Contactar con soporte"));
            assertTrue(accesoJs.body().contains("bienvenida-arqui"));

            HttpResponse<String> appJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/app.js?v=3.0.1")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, appJs.statusCode());
            assertTrue(appJs.body().contains("abrir-menu-lateral"));
            assertTrue(appJs.body().contains("cerrarMenuLateralMovil"));

            HttpResponse<String> verJson = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/version.json")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, verJson.statusCode());
            assertTrue(verJson.body().contains("\"3.1.0\""));
            assertTrue(verJson.body().contains("ConstruTrack_PC.exe"));

            HttpResponse<byte[]> respPc = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/descargas/ConstruTrack_PC.exe")).GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray());
            assertEquals(200, respPc.statusCode());
            assertEquals("application/octet-stream",
                    respPc.headers().firstValue("Content-Type").orElse(""));
            assertTrue(respPc.headers().firstValue("Content-Disposition").orElse("")
                    .contains("ConstruTrack_PC.exe"));
            byte[] exePc = respPc.body();
            assertTrue(exePc.length > 15_000, "El ejecutable de Windows debe tener contenido real compilado");
            assertEquals('M', (char) exePc[0]);
            assertEquals('Z', (char) exePc[1]);

            HttpResponse<String> manifestResp = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/manifest.webmanifest")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, manifestResp.statusCode());
            assertTrue(manifestResp.body().contains("window-controls-overlay"));
            assertTrue(manifestResp.body().contains("shortcuts"));

            HttpResponse<String> assetLinks = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/.well-known/assetlinks.json")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, assetLinks.statusCode());
            assertTrue(assetLinks.body().contains("com.atestackdev.construtrack"));

            HttpResponse<String> i18nJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/i18n.js?v=3.0.9")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, i18nJs.statusCode());
            assertTrue(i18nJs.body().contains("Idioma"));

            HttpResponse<String> legalJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/legal.js?v=3.0.5")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, legalJs.statusCode());
            assertTrue(legalJs.body().contains("OpenStreetMap contributors"));
            assertTrue(legalJs.body().contains("BSD-2-Clause"));
            assertTrue(legalJs.body().contains("AteStackDev"));

            HttpResponse<String> marcacionJs = cliente.send(
                    HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + "/js/marcacion.js?v=3.0.5")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, marcacionJs.statusCode());
            assertFalse(marcacionJs.body().toLowerCase().contains("timemark"),
                    "No deben existir referencias a marcas de terceros en el módulo de marcación");
        } finally {
            servidor.stop(0);
        }
    }
}
