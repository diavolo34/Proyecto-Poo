package com.atestackdev.construtrack;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://construtrackfm.netlify.app/app.html";
    private static final int REQ_CAMERA = 1001;
    private static final int REQ_LOCATION = 1002;
    private static final int REQ_FILE_CHOOSER = 1003;
    private static final int REQ_INITIAL_PERMS = 1004;

    WebView webView;
    ProgressBar progressBar;
    PermissionRequest pendingWebPermission;
    GeolocationPermissions.Callback pendingGeoCallback;
    String pendingGeoOrigin;
    ValueCallback<Uri[]> pendingFileCallback;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0F172A"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0F172A"));
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        FrameLayout.LayoutParams pbParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(3), Gravity.TOP);
        root.addView(progressBar, pbParams);

        setContentView(root);
        configurarWebView();
        solicitarNotificacionesSiAplica();

        if (hayConexion()) {
            webView.loadUrl(APP_URL);
        } else {
            mostrarPantallaSinConexion();
        }
    }

    private int dp(int valor) {
        return Math.round(valor * getResources().getDisplayMetrics().density);
    }

    private void solicitarNotificacionesSiAplica() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_INITIAL_PERMS);
            }
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configurarWebView() {
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " ConstruTrackAndroid/3.0.1");

        SharedPreferences prefs = getSharedPreferences("construtrack_meta", MODE_PRIVATE);
        if (prefs.getInt("apk_build", 0) < 301) {
            webView.clearCache(true);
            prefs.edit().putInt("apk_build", 301).apply();
        }

        webView.addJavascriptInterface(new PuenteNativo(this), "ConstruTrackAndroid");
        webView.setWebViewClient(new ClienteWeb(this));
        webView.setWebChromeClient(new ClienteChrome(this));
    }

    static final class ClienteWeb extends WebViewClient {
        private final MainActivity act;

        ClienteWeb(MainActivity act) {
            this.act = act;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
            if ("mailto".equals(scheme) || "tel".equals(scheme) || "geo".equals(scheme)) {
                act.abrirExterno(uri);
                return true;
            }
            if ("construtrack".equals(scheme) && "reintentar".equals(uri.getHost())) {
                if (act.hayConexion()) {
                    view.loadUrl("https://construtrackfm.netlify.app/app.html");
                } else {
                    Toast.makeText(act, "Aún no hay conexión a internet.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            if (host.endsWith("netlify.app") || host.endsWith("onrender.com")
                    || "localhost".equals(host) || "127.0.0.1".equals(host)) {
                return false;
            }
            act.abrirExterno(uri);
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request != null && request.isForMainFrame()) {
                act.mostrarPantallaSinConexion();
            }
        }
    }

    static final class ClienteChrome extends WebChromeClient {
        private final MainActivity act;

        ClienteChrome(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            act.progressBar.setProgress(newProgress);
            act.progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            act.runOnUiThread(new TareaPermisoWeb(act, request));
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            act.runOnUiThread(new TareaPermisoGeo(act, origin, callback));
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
            if (act.pendingFileCallback != null) {
                act.pendingFileCallback.onReceiveValue(null);
            }
            act.pendingFileCallback = filePathCallback;
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                    "image/jpeg", "image/png", "image/webp", "application/pdf"
            });
            try {
                act.startActivityForResult(Intent.createChooser(intent, "Seleccionar documento o imagen"), 1003);
                return true;
            } catch (Exception e) {
                act.pendingFileCallback = null;
                return false;
            }
        }
    }

    static final class TareaPermisoWeb implements Runnable {
        private final MainActivity act;
        private final PermissionRequest request;

        TareaPermisoWeb(MainActivity act, PermissionRequest request) {
            this.act = act;
            this.request = request;
        }

        @Override
        public void run() {
            boolean pideCamara = false;
            for (String res : request.getResources()) {
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                    pideCamara = true;
                }
            }
            if (pideCamara && act.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                act.pendingWebPermission = request;
                act.requestPermissions(new String[]{Manifest.permission.CAMERA}, 1001);
            } else {
                request.grant(request.getResources());
            }
        }
    }

    static final class TareaPermisoGeo implements Runnable {
        private final MainActivity act;
        private final String origin;
        private final GeolocationPermissions.Callback callback;

        TareaPermisoGeo(MainActivity act, String origin, GeolocationPermissions.Callback callback) {
            this.act = act;
            this.origin = origin;
            this.callback = callback;
        }

        @Override
        public void run() {
            boolean tieneFino = act.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            boolean tieneGrueso = act.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (tieneFino || tieneGrueso) {
                callback.invoke(origin, true, false);
            } else {
                act.pendingGeoOrigin = origin;
                act.pendingGeoCallback = callback;
                act.requestPermissions(new String[]{
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION
                }, 1002);
            }
        }
    }

    void abrirExterno(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "No se encontró una aplicación para abrir este enlace.", Toast.LENGTH_SHORT).show();
        }
    }

    boolean hayConexion() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (cm == null) return true;
        Network activa = cm.getActiveNetwork();
        if (activa == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(activa);
        return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    void mostrarPantallaSinConexion() {
        String html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;"
                + "background:#0F172A;color:#F8FAFC;font-family:system-ui,-apple-system,Roboto,sans-serif;text-align:center}"
                + ".caja{max-width:360px;background:#131C2E;border:1px solid #223049;border-top:4px solid #E07A1F;"
                + "border-radius:16px;padding:28px 22px;box-shadow:0 20px 44px rgba(0,0,0,.45)}"
                + "h1{font-size:21px;margin:12px 0 8px}p{color:#94A3B8;font-size:14px;line-height:1.5;margin:0 0 20px}"
                + "a{display:block;background:#E07A1F;color:#FFF;text-decoration:none;font-weight:700;"
                + "padding:12px 18px;border-radius:10px;font-size:15px}"
                + "small{display:block;margin-top:16px;color:#64748B;font-size:12px}</style></head>"
                + "<body><div class='caja'>"
                + "<div style='font-size:38px'>🏗️</div>"
                + "<h1>Sin conexión a internet</h1>"
                + "<p>ConstruTrack necesita conexión para sincronizar tu asistencia GPS, proyectos y reportes con tu empresa.</p>"
                + "<a href='construtrack://reintentar'>Reintentar conexión</a>"
                + "<small>ConstruTrack v3.0 · Creado por AteStackDev</small>"
                + "</div></body></html>";
        webView.loadDataWithBaseURL("https://construtrackfm.netlify.app/", html, "text/html", "UTF-8", null);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA && pendingWebPermission != null) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) {
                List<String> concedidos = new ArrayList<>();
                for (String r : pendingWebPermission.getResources()) {
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) {
                        concedidos.add(r);
                    }
                }
                pendingWebPermission.grant(concedidos.toArray(new String[0]));
            } else {
                pendingWebPermission.deny();
                Toast.makeText(this, "Activa el permiso de cámara para tomar la foto de entrada o leer el QR.", Toast.LENGTH_LONG).show();
            }
            pendingWebPermission = null;
        } else if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
            boolean ok = false;
            for (int r : grantResults) {
                if (r == PackageManager.PERMISSION_GRANTED) ok = true;
            }
            pendingGeoCallback.invoke(pendingGeoOrigin, ok, false);
            if (!ok) {
                Toast.makeText(this, "Activa la ubicación para verificar tu asistencia en el proyecto.", Toast.LENGTH_LONG).show();
            }
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (pendingFileCallback == null) return;
            Uri[] resultados = null;
            if (resultCode == Activity.RESULT_OK && data != null && data.getData() != null) {
                resultados = new Uri[]{data.getData()};
            }
            pendingFileCallback.onReceiveValue(resultados);
            pendingFileCallback = null;
        }
    }

    @Override
    @SuppressWarnings({"deprecation", "unchecked"})
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){"
                            + "if(typeof Modal!=='undefined'&&Modal.abierto()){Modal.cerrar();return 'cerrado';}"
                            + "if(typeof cerrarMenuLateralMovil==='function'&&cerrarMenuLateralMovil()){return 'cerrado';}"
                            + "if(typeof ChatUI!=='undefined'&&ChatUI.abierto&&ChatUI.abierto()){ChatUI.cerrar();return 'cerrado';}"
                            + "var s=document.getElementById('selector-empresa');if(s&&s.open){s.open=false;return 'cerrado';}"
                            + "return '';})()",
                    new ReceptorBack(this));
            return;
        }
        super.onBackPressed();
    }

    @SuppressWarnings({"rawtypes", "unchecked"})
    static final class ReceptorBack implements ValueCallback {
        private final MainActivity act;

        ReceptorBack(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onReceiveValue(Object valorObj) {
            String valor = valorObj == null ? null : String.valueOf(valorObj);
            if (valor != null && valor.contains("cerrado")) {
                return;
            }
            if (act.webView != null && act.webView.canGoBack()) {
                act.webView.goBack();
            } else {
                act.salirSuperBack();
            }
        }
    }

    @SuppressWarnings("deprecation")
    void salirSuperBack() {
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    static final class TareaNotificarDescarga implements Runnable {
        private final MainActivity act;
        private final String mensaje;
        private final Uri uriAbrir;
        private final String tipoSeguro;

        TareaNotificarDescarga(MainActivity act, String mensaje, Uri uriAbrir, String tipoSeguro) {
            this.act = act;
            this.mensaje = mensaje;
            this.uriAbrir = uriAbrir;
            this.tipoSeguro = tipoSeguro;
        }

        @Override
        public void run() {
            Toast.makeText(act, mensaje, Toast.LENGTH_LONG).show();
            if (uriAbrir != null && tipoSeguro != null) {
                try {
                    Intent ver = new Intent(Intent.ACTION_VIEW);
                    ver.setDataAndType(uriAbrir, tipoSeguro);
                    ver.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    act.startActivity(Intent.createChooser(ver, "Abrir archivo"));
                } catch (Exception ignored) {
                }
            }
        }
    }

    public static final class PuenteNativo {
        private final MainActivity act;

        PuenteNativo(MainActivity act) {
            this.act = act;
        }

        @JavascriptInterface
        public boolean esAppNativa() {
            return true;
        }

        @JavascriptInterface
        public String versionApp() {
            return "3.0.1";
        }

        @JavascriptInterface
        public boolean guardarArchivo(String nombre, String mime, String base64Limpio) {
            try {
                String nombreSeguro = (nombre == null || nombre.trim().isEmpty() ? "reporte_construtrack.xlsx" : nombre.trim())
                        .replaceAll("[\\\\/:*?\"<>|]", "_");
                String tipoSeguro = (mime == null || mime.trim().isEmpty()) ? "application/octet-stream" : mime.trim();
                int coma = base64Limpio.indexOf(',');
                String payload = coma >= 0 ? base64Limpio.substring(coma + 1) : base64Limpio;
                byte[] bytes = Base64.decode(payload, Base64.DEFAULT);

                Uri uriGuardado = null;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues valores = new ContentValues();
                    valores.put(MediaStore.Downloads.DISPLAY_NAME, nombreSeguro);
                    valores.put(MediaStore.Downloads.MIME_TYPE, tipoSeguro);
                    valores.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    ContentResolver resolver = act.getContentResolver();
                    uriGuardado = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores);
                    if (uriGuardado != null) {
                        OutputStream out = resolver.openOutputStream(uriGuardado);
                        if (out != null) {
                            try {
                                out.write(bytes);
                            } finally {
                                out.close();
                            }
                        }
                    }
                } else {
                    File carpeta = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!carpeta.exists()) carpeta.mkdirs();
                    File destino = new File(carpeta, nombreSeguro);
                    FileOutputStream out = new FileOutputStream(destino);
                    try {
                        out.write(bytes);
                    } finally {
                        out.close();
                    }
                }

                act.runOnUiThread(new TareaNotificarDescarga(act, "Guardado en Descargas: " + nombreSeguro, uriGuardado, tipoSeguro));
                return true;
            } catch (Exception e) {
                act.runOnUiThread(new TareaNotificarDescarga(act, "No se pudo guardar el archivo: " + e.getMessage(), null, null));
                return false;
            }
        }
    }
}
