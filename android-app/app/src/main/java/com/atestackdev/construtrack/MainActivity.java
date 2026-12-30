package com.atestackdev.construtrack;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.app.KeyguardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.hardware.biometrics.BiometricPrompt;
import android.location.Location;
import android.location.LocationManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executor;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String HOST_WEB = "construtrackfm.netlify.app";
    static final String HOST_GH_PAGES = "diavolo34.github.io";
    static final String HOST_API = "construtrack-api.onrender.com";
    static final String APP_URL = "https://diavolo34.github.io/Proyecto-Poo/app.html";
    static final String APP_URL_RESPALDO = "https://construtrack-api.onrender.com/app.html";
    static final int REQ_PERMISOS_APP = 1001;
    static final int REQ_FILE_CHOOSER = 1003;
    static final int REQ_INITIAL_PERMS = 1004;
    static final int REQ_KEYGUARD = 1005;
    static final int REQ_KEYGUARD_GUARDAR_HUELLA = 1006;
    static final int REQ_KEYGUARD_LOGIN_HUELLA = 1007;
    static final String ALIAS_LLAVE_HUELLA = "construtrack_login_bio_v1";

    FrameLayout root;
    WebView webView;
    ProgressBar progressBar;
    LinearLayout splashView;
    LinearLayout bloqueoView;
    PermissionRequest pendingWebPermission;
    GeolocationPermissions.Callback pendingGeoCallback;
    String pendingGeoOrigin;
    ValueCallback<Uri[]> pendingFileCallback;
    File archivoCamaraPendiente;
    Uri uriCamaraPendiente;
    boolean pidiendoPermisosSistema;
    boolean enPantallaOffline;
    boolean desbloqueadoEnEstaSesion;
    long ultimoSegundoPlanoMs;
    ConnectivityManager.NetworkCallback monitorRed;
    String pendienteBioId;
    String pendienteBioClave;
    String pendienteBioNombre;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configurarBarrasSistema();

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0F172A"));
        root.setOnApplyWindowInsetsListener(new AplicadorInsets());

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

        splashView = construirSplashNativo();
        root.addView(splashView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        bloqueoView = construirVistaBloqueoBiometrico();
        bloqueoView.setVisibility(View.GONE);
        root.addView(bloqueoView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        configurarWebView();
        registrarMonitorRed();
        ServicioAlertasJob.asegurarCanal(this);
        ServicioAlertasJob.programar(this);
        solicitarNotificacionesSiAplica();

        String urlInicial = resolverUrlDesdeIntent(getIntent());
        cargarAppPrincipal(urlInicial);
        root.postDelayed(new TareaOcultarSplash(this), 6000L);

        verificarBloqueoBiometricoAlEntrar();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String urlEnlace = resolverUrlDesdeIntent(intent);
        if (urlEnlace != null && webView != null) {
            cargarAppPrincipal(urlEnlace);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        ultimoSegundoPlanoMs = System.currentTimeMillis();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (ultimoSegundoPlanoMs > 0 && System.currentTimeMillis() - ultimoSegundoPlanoMs > 180_000L) {
            desbloqueadoEnEstaSesion = false;
            verificarBloqueoBiometricoAlEntrar();
        }
    }

    @SuppressWarnings("deprecation")
    private void configurarBarrasSistema() {
        try {
            Window w = getWindow();
            if (w != null) {
                int marino = Color.parseColor("#0F172A");
                w.setStatusBarColor(marino);
                w.setNavigationBarColor(marino);
            }
        } catch (Exception ignored) {
        }
    }

    static final class AplicadorInsets implements View.OnApplyWindowInsetsListener {
        @Override
        @SuppressWarnings("deprecation")
        public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
            if (insets == null) return null;
            int top;
            int bottom;
            int left;
            int right;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets barras = insets.getInsets(WindowInsets.Type.systemBars());
                top = barras.top;
                bottom = barras.bottom;
                left = barras.left;
                right = barras.right;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft();
                right = insets.getSystemWindowInsetRight();
            }
            v.setPadding(left, top, right, bottom);
            return insets;
        }
    }

    private LinearLayout construirSplashNativo() {
        LinearLayout caja = new LinearLayout(this);
        caja.setOrientation(LinearLayout.VERTICAL);
        caja.setGravity(Gravity.CENTER);
        caja.setBackgroundColor(Color.parseColor("#0F172A"));
        caja.setClickable(true);
        int pad = dp(28);
        caja.setPadding(pad, pad, pad, pad);

        VistaEmblemaSplash icono = new VistaEmblemaSplash(this);
        LinearLayout.LayoutParams lpIcono = new LinearLayout.LayoutParams(dp(84), dp(84));
        lpIcono.bottomMargin = dp(16);
        caja.addView(icono, lpIcono);

        TextView titulo = new TextView(this);
        titulo.setText("ConstruTrack");
        titulo.setTextColor(Color.parseColor("#F8FAFC"));
        titulo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26);
        titulo.setTypeface(Typeface.DEFAULT_BOLD);
        titulo.setGravity(Gravity.CENTER);
        caja.addView(titulo);

        TextView sub = new TextView(this);
        sub.setText("Asistencia GPS y control de proyectos · AteStackDev");
        sub.setTextColor(Color.parseColor("#94A3B8"));
        sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lpSub = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lpSub.topMargin = dp(6);
        lpSub.bottomMargin = dp(24);
        caja.addView(sub, lpSub);

        ProgressBar giro = new ProgressBar(this);
        LinearLayout.LayoutParams lpGiro = new LinearLayout.LayoutParams(dp(32), dp(32));
        caja.addView(giro, lpGiro);

        return caja;
    }

    static final class VistaEmblemaSplash extends View {
        private final Paint pintura = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF rect = new RectF();
        private final Path casa = new Path();

        VistaEmblemaSplash(Context ctx) {
            super(ctx);
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            float h = getHeight();
            if (w <= 0 || h <= 0) return;

            pintura.setColor(Color.parseColor("#1E4E79"));
            rect.set(0, 0, w, h);
            canvas.drawRoundRect(rect, w * 0.22f, h * 0.22f, pintura);

            casa.reset();
            casa.moveTo(w * 0.25f, h * 0.72f);
            casa.lineTo(w * 0.25f, h * 0.41f);
            casa.lineTo(w * 0.50f, h * 0.25f);
            casa.lineTo(w * 0.75f, h * 0.41f);
            casa.lineTo(w * 0.75f, h * 0.72f);
            casa.lineTo(w * 0.59f, h * 0.72f);
            casa.lineTo(w * 0.59f, h * 0.53f);
            casa.lineTo(w * 0.41f, h * 0.53f);
            casa.lineTo(w * 0.41f, h * 0.72f);
            casa.close();
            pintura.setColor(Color.WHITE);
            canvas.drawPath(casa, pintura);

            pintura.setColor(Color.parseColor("#E07A1F"));
            rect.set(w * 0.65f, h * 0.19f, w * 0.75f, h * 0.41f);
            canvas.drawRoundRect(rect, w * 0.03f, h * 0.03f, pintura);
        }
    }

    void ocultarSplashSuave() {
        if (splashView == null || splashView.getVisibility() != View.VISIBLE) return;
        splashView.animate()
                .alpha(0f)
                .setDuration(240L)
                .withEndAction(new TareaFinAnimacionSplash(this))
                .start();
    }

    static final class TareaOcultarSplash implements Runnable {
        private final MainActivity act;

        TareaOcultarSplash(MainActivity act) {
            this.act = act;
        }

        @Override
        public void run() {
            act.ocultarSplashSuave();
        }
    }

    static final class TareaFinAnimacionSplash implements Runnable {
        private final MainActivity act;

        TareaFinAnimacionSplash(MainActivity act) {
            this.act = act;
        }

        @Override
        public void run() {
            if (act.splashView != null) {
                act.splashView.setVisibility(View.GONE);
            }
        }
    }

    private LinearLayout construirVistaBloqueoBiometrico() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setBackgroundColor(Color.parseColor("#0F172A"));
        panel.setClickable(true);
        int pad = dp(28);
        panel.setPadding(pad, pad, pad, pad);

        VistaEmblemaSplash icono = new VistaEmblemaSplash(this);
        LinearLayout.LayoutParams lpIco = new LinearLayout.LayoutParams(dp(72), dp(72));
        lpIco.bottomMargin = dp(16);
        panel.addView(icono, lpIco);

        TextView t = new TextView(this);
        t.setText("Sesión protegida");
        t.setTextColor(Color.parseColor("#F8FAFC"));
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setGravity(Gravity.CENTER);
        panel.addView(t);

        TextView desc = new TextView(this);
        desc.setText("Verifica tu identidad con huella dactilar, rostro o bloqueo del teléfono para entrar a ConstruTrack.");
        desc.setTextColor(Color.parseColor("#94A3B8"));
        desc.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        desc.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lpDesc = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lpDesc.topMargin = dp(8);
        lpDesc.bottomMargin = dp(22);
        panel.addView(desc, lpDesc);

        Button btn = new Button(this);
        btn.setText("Desbloquear ahora");
        btn.setAllCaps(false);
        btn.setTextColor(Color.WHITE);
        btn.setBackgroundColor(Color.parseColor("#E07A1F"));
        btn.setPadding(dp(22), dp(12), dp(22), dp(12));
        btn.setOnClickListener(new ClicDesbloquearBiometria(this));
        panel.addView(btn, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        return panel;
    }

    static final class ClicDesbloquearBiometria implements View.OnClickListener {
        private final MainActivity act;

        ClicDesbloquearBiometria(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onClick(View v) {
            act.lanzarPromptBiometrico();
        }
    }

    SharedPreferences preferencias() {
        return getSharedPreferences("construtrack_meta", MODE_PRIVATE);
    }

    boolean dispositivoSoportaBiometria() {
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        boolean tieneBloqueo = km != null && km.isKeyguardSecure();
        boolean tieneHuella = getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
        return tieneBloqueo || (Build.VERSION.SDK_INT >= 28 && tieneHuella);
    }

    void verificarBloqueoBiometricoAlEntrar() {
        SharedPreferences p = preferencias();
        boolean activa = p.getBoolean("biometria_activa", false);
        String token = p.getString("sesion_token", "");
        if (activa && token != null && !token.trim().isEmpty() && !desbloqueadoEnEstaSesion && dispositivoSoportaBiometria()) {
            bloqueoView.setVisibility(View.VISIBLE);
            lanzarPromptBiometrico();
        } else {
            bloqueoView.setVisibility(View.GONE);
        }
    }

    @SuppressWarnings("deprecation")
    void lanzarPromptBiometrico() {
        if (Build.VERSION.SDK_INT >= 28 && getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) {
            try {
                CancellationSignal senal = new CancellationSignal();
                senal.setOnCancelListener(new CanceladorBiometria());
                Executor ejecutor = new EjecutorUi(this);
                BiometricPrompt.Builder builder = new BiometricPrompt.Builder(this)
                        .setTitle("ConstruTrack · Acceso seguro")
                        .setSubtitle("Confirma tu huella dactilar o rostro")
                        .setNegativeButton("Usar PIN / Cancelar", ejecutor, new ClicBotonNegativoBiometria(this));
                BiometricPrompt prompt = builder.build();
                prompt.authenticate(senal, ejecutor, new CallbackBiometria(this));
                return;
            } catch (Exception ignored) {
            }
        }
        lanzarCredencialDispositivo();
    }

    @SuppressWarnings("deprecation")
    void lanzarCredencialDispositivo() {
        try {
            KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardSecure()) {
                Intent i = km.createConfirmDeviceCredentialIntent(
                        "ConstruTrack", "Confirma el bloqueo de tu teléfono para continuar");
                if (i != null) {
                    startActivityForResult(i, REQ_KEYGUARD);
                    return;
                }
            }
        } catch (Exception ignored) {
        }
        desbloqueadoEnEstaSesion = true;
        if (bloqueoView != null) bloqueoView.setVisibility(View.GONE);
    }

    static final class CanceladorBiometria implements CancellationSignal.OnCancelListener {
        @Override
        public void onCancel() {
        }
    }

    static final class EjecutorUi implements Executor {
        private final MainActivity act;

        EjecutorUi(MainActivity act) {
            this.act = act;
        }

        @Override
        public void execute(Runnable command) {
            act.runOnUiThread(command);
        }
    }

    static final class ClicBotonNegativoBiometria implements DialogInterface.OnClickListener {
        private final MainActivity act;

        ClicBotonNegativoBiometria(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onClick(DialogInterface dialog, int which) {
            act.lanzarCredencialDispositivo();
        }
    }

    static final class CallbackBiometria extends BiometricPrompt.AuthenticationCallback {
        private final MainActivity act;

        CallbackBiometria(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
            super.onAuthenticationSucceeded(result);
            act.desbloqueadoEnEstaSesion = true;
            if (act.bloqueoView != null) {
                act.bloqueoView.setVisibility(View.GONE);
            }
        }

        @Override
        public void onAuthenticationError(int errorCode, CharSequence errString) {
            super.onAuthenticationError(errorCode, errString);
        }
    }

    SecretKey obtenerOCrearLlaveHuella() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS_LLAVE_HUELLA)) {
            KeyStore.Entry entry = ks.getEntry(ALIAS_LLAVE_HUELLA, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                ALIAS_LLAVE_HUELLA,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build();
        kg.init(spec);
        return kg.generateKey();
    }

    void ejecutarJsSeguro(String script) {
        runOnUiThread(new TareaEvaluarJs(this, script));
    }

    static final class TareaEvaluarJs implements Runnable {
        private final MainActivity act;
        private final String script;

        TareaEvaluarJs(MainActivity act, String script) {
            this.act = act;
            this.script = script;
        }

        @Override
        public void run() {
            if (act.webView != null && script != null) {
                act.webView.evaluateJavascript(script, null);
            }
        }
    }

    void completarGuardadoCredencialHuella() {
        try {
            if (pendienteBioId == null || pendienteBioClave == null) {
                notificarEventoHuellaJs("error", "No había datos listos para vincular con la huella.");
                return;
            }
            SecretKey key = obtenerOCrearLlaveHuella();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            String payload = pendienteBioId + "\n" + pendienteBioClave;
            byte[] cifrado = cipher.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            preferencias().edit()
                    .putString("bio_login_iv", Base64.encodeToString(iv, Base64.NO_WRAP))
                    .putString("bio_login_ct", Base64.encodeToString(cifrado, Base64.NO_WRAP))
                    .putString("bio_login_id", pendienteBioId)
                    .putString("bio_login_nombre", pendienteBioNombre == null ? pendienteBioId : pendienteBioNombre)
                    .apply();
            pendienteBioId = null;
            pendienteBioClave = null;
            pendienteBioNombre = null;
            notificarEventoHuellaJs("guardado", "");
        } catch (Exception e) {
            pendienteBioId = null;
            pendienteBioClave = null;
            pendienteBioNombre = null;
            notificarEventoHuellaJs("error", "No se pudo cifrar el acceso biométrico en este dispositivo.");
        }
    }

    void completarLecturaCredencialHuella() {
        try {
            SharedPreferences p = preferencias();
            String ivB64 = p.getString("bio_login_iv", "");
            String ctB64 = p.getString("bio_login_ct", "");
            if (ivB64 == null || ivB64.isEmpty() || ctB64 == null || ctB64.isEmpty()) {
                notificarEventoHuellaJs("error", "No hay una huella vinculada en este teléfono.");
                return;
            }
            SecretKey key = obtenerOCrearLlaveHuella();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            byte[] iv = Base64.decode(ivB64, Base64.NO_WRAP);
            byte[] ct = Base64.decode(ctB64, Base64.NO_WRAP);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            String plano = new String(cipher.doFinal(ct), StandardCharsets.UTF_8);
            int salto = plano.indexOf('\n');
            if (salto <= 0) {
                notificarEventoHuellaJs("error", "Los datos biométricos guardados no son válidos.");
                return;
            }
            String id = plano.substring(0, salto);
            String clave = plano.substring(salto + 1);
            String js = "if(typeof window.__recibirLoginHuellaNativo==='function'){"
                    + "window.__recibirLoginHuellaNativo(" + JSONObject.quote(id) + "," + JSONObject.quote(clave) + ");}";
            ejecutarJsSeguro(js);
        } catch (Exception e) {
            notificarEventoHuellaJs("error", "No se pudo validar la huella guardada. Inicia sesión con tu clave.");
        }
    }

    void notificarEventoHuellaJs(String tipo, String detalle) {
        String js = "if(typeof window.__eventoHuellaNativa==='function'){"
                + "window.__eventoHuellaNativa(" + JSONObject.quote(tipo == null ? "" : tipo)
                + "," + JSONObject.quote(detalle == null ? "" : detalle) + ");}";
        ejecutarJsSeguro(js);
    }

    @SuppressWarnings("deprecation")
    void iniciarFlujoGuardarHuellaUi() {
        if (!dispositivoSoportaBiometria()) {
            notificarEventoHuellaJs("error", "Configura primero una huella dactilar o bloqueo de pantalla en tu Android.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 28 && getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) {
            try {
                CancellationSignal senal = new CancellationSignal();
                senal.setOnCancelListener(new CanceladorBiometria());
                Executor ejecutor = new EjecutorUi(this);
                BiometricPrompt prompt = new BiometricPrompt.Builder(this)
                        .setTitle("Activar inicio con huella")
                        .setSubtitle("Coloca tu huella dactilar para vincular tu cuenta")
                        .setNegativeButton("Cancelar", ejecutor, new ClicCancelarGuardarHuella(this))
                        .build();
                prompt.authenticate(senal, ejecutor, new CallbackGuardarHuella(this));
                return;
            } catch (Exception ignored) {
            }
        }
        try {
            KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardSecure()) {
                Intent i = km.createConfirmDeviceCredentialIntent(
                        "Activar acceso rápido", "Confirma el bloqueo de tu teléfono para activar el acceso rápido");
                if (i != null) {
                    startActivityForResult(i, REQ_KEYGUARD_GUARDAR_HUELLA);
                    return;
                }
            }
        } catch (Exception ignored) {
        }
        notificarEventoHuellaJs("error", "No se pudo abrir el lector de huella del dispositivo.");
    }

    @SuppressWarnings("deprecation")
    void iniciarFlujoLoginHuellaUi() {
        if (!dispositivoSoportaBiometria()) {
            notificarEventoHuellaJs("error", "Este dispositivo no tiene huella dactilar ni bloqueo seguro activo.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 28 && getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) {
            try {
                CancellationSignal senal = new CancellationSignal();
                senal.setOnCancelListener(new CanceladorBiometria());
                Executor ejecutor = new EjecutorUi(this);
                String nombre = preferencias().getString("bio_login_nombre", "");
                String subtitulo = (nombre != null && !nombre.isEmpty())
                        ? ("Entrar como " + nombre)
                        : "Coloca tu huella dactilar para iniciar sesión";
                BiometricPrompt prompt = new BiometricPrompt.Builder(this)
                        .setTitle("Iniciar sesión con huella")
                        .setSubtitle(subtitulo)
                        .setNegativeButton("Usar clave", ejecutor, new ClicCancelarLoginHuella(this))
                        .build();
                prompt.authenticate(senal, ejecutor, new CallbackLoginHuella(this));
                return;
            } catch (Exception ignored) {
            }
        }
        try {
            KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardSecure()) {
                Intent i = km.createConfirmDeviceCredentialIntent(
                        "Iniciar sesión en ConstruTrack", "Confirma tu identidad para iniciar sesión");
                if (i != null) {
                    startActivityForResult(i, REQ_KEYGUARD_LOGIN_HUELLA);
                    return;
                }
            }
        } catch (Exception ignored) {
        }
        notificarEventoHuellaJs("error", "No se pudo iniciar el lector biométrico.");
    }

    static final class ClicCancelarGuardarHuella implements DialogInterface.OnClickListener {
        private final MainActivity act;

        ClicCancelarGuardarHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onClick(DialogInterface dialog, int which) {
            act.pendienteBioId = null;
            act.pendienteBioClave = null;
            act.pendienteBioNombre = null;
            act.notificarEventoHuellaJs("cancelado", "Activación de huella cancelada.");
        }
    }

    static final class CallbackGuardarHuella extends BiometricPrompt.AuthenticationCallback {
        private final MainActivity act;

        CallbackGuardarHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
            super.onAuthenticationSucceeded(result);
            act.completarGuardadoCredencialHuella();
        }

        @Override
        public void onAuthenticationError(int errorCode, CharSequence errString) {
            super.onAuthenticationError(errorCode, errString);
            act.pendienteBioId = null;
            act.pendienteBioClave = null;
            act.pendienteBioNombre = null;
            act.notificarEventoHuellaJs("cancelado", errString == null ? "" : String.valueOf(errString));
        }
    }

    static final class ClicCancelarLoginHuella implements DialogInterface.OnClickListener {
        private final MainActivity act;

        ClicCancelarLoginHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onClick(DialogInterface dialog, int which) {
            act.notificarEventoHuellaJs("cancelado", "");
        }
    }

    static final class CallbackLoginHuella extends BiometricPrompt.AuthenticationCallback {
        private final MainActivity act;

        CallbackLoginHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
            super.onAuthenticationSucceeded(result);
            act.completarLecturaCredencialHuella();
        }

        @Override
        public void onAuthenticationError(int errorCode, CharSequence errString) {
            super.onAuthenticationError(errorCode, errString);
            act.notificarEventoHuellaJs("cancelado", errString == null ? "" : String.valueOf(errString));
        }
    }

    static final class TareaIniciarGuardarHuella implements Runnable {
        private final MainActivity act;

        TareaIniciarGuardarHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void run() {
            act.iniciarFlujoGuardarHuellaUi();
        }
    }

    static final class TareaIniciarLoginHuella implements Runnable {
        private final MainActivity act;

        TareaIniciarLoginHuella(MainActivity act) {
            this.act = act;
        }

        @Override
        public void run() {
            act.iniciarFlujoLoginHuellaUi();
        }
    }

    private String resolverUrlDesdeIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) {
            return null;
        }
        Uri data = intent.getData();
        if (data == null) return null;
        String host = data.getHost() == null ? "" : data.getHost().toLowerCase(Locale.ROOT);
        if (!esHostPermitido(host)) return null;
        String query = data.getEncodedQuery();
        String frag = data.getEncodedFragment();
        StringBuilder destino = new StringBuilder(APP_URL);
        if (query != null && !query.isEmpty()) {
            destino.append('?').append(query);
        }
        if (frag != null && !frag.isEmpty()) {
            destino.append('#').append(frag);
        }
        return destino.toString();
    }

    void cargarAppPrincipal(String urlEspecifica) {
        String destino = (urlEspecifica != null && !urlEspecifica.isEmpty()) ? urlEspecifica : APP_URL;
        if (hayConexion()) {
            enPantallaOffline = false;
            webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
            Map<String, String> cabeceras = new HashMap<>();
            cabeceras.put("Cache-Control", "no-cache");
            cabeceras.put("Pragma", "no-cache");
            webView.loadUrl(destino, cabeceras);
        } else {
            // Intentar abrir desde caché local del WebView para permitir marcación offline con GPS satelital
            enPantallaOffline = false;
            webView.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
            webView.loadUrl(destino);
        }
    }

    private void registrarMonitorRed() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return;
            monitorRed = new MonitorConexion(this);
            cm.registerDefaultNetworkCallback(monitorRed);
        } catch (Exception ignored) {
        }
    }

    static final class MonitorConexion extends ConnectivityManager.NetworkCallback {
        private final MainActivity act;

        MonitorConexion(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onAvailable(Network network) {
            act.runOnUiThread(new TareaReconexionRed(act));
        }
    }

    static final class TareaReconexionRed implements Runnable {
        private final MainActivity act;

        TareaReconexionRed(MainActivity act) {
            this.act = act;
        }

        @Override
        public void run() {
            if (act.webView == null) return;
            if (act.enPantallaOffline) {
                Toast.makeText(act, "Conexión recuperada · Cargando ConstruTrack…", Toast.LENGTH_SHORT).show();
                act.cargarAppPrincipal(null);
            } else {
                act.webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
                act.webView.evaluateJavascript(
                        "if(typeof window.sincronizarColaOffline==='function'){window.sincronizarColaOffline();}",
                        null);
            }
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
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false);

        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " ConstruTrackAndroid/3.1.0");

        SharedPreferences prefs = preferencias();
        if (prefs.getInt("apk_build", 0) < 310) {
            webView.clearCache(true);
            prefs.edit().putInt("apk_build", 310).apply();
        }

        webView.addJavascriptInterface(new PuenteNativo(this), "ConstruTrackAndroid");
        webView.setWebViewClient(new ClienteWeb(this));
        webView.setWebChromeClient(new ClienteChrome(this));
        webView.setDownloadListener(new DescargadorNativo(this));
    }

    static boolean esHostPermitido(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        return HOST_GH_PAGES.equals(h)
                || HOST_WEB.equals(h)
                || HOST_API.equals(h)
                || h.endsWith(".pages.dev")
                || "localhost".equals(h)
                || "127.0.0.1".equals(h);
    }

    static final class DescargadorNativo implements DownloadListener {
        private final MainActivity act;

        DescargadorNativo(MainActivity act) {
            this.act = act;
        }

        @Override
        public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
            if (url == null || (!url.startsWith("https://") && !url.startsWith("http://"))) {
                return;
            }
            try {
                String nombre = URLUtil.guessFileName(url, contentDisposition, mimetype);
                DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                if (mimetype != null && !mimetype.isEmpty()) req.setMimeType(mimetype);
                if (userAgent != null) req.addRequestHeader("User-Agent", userAgent);
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null) req.addRequestHeader("Cookie", cookies);
                req.setTitle(nombre);
                req.setDescription("Descargando archivo de ConstruTrack…");
                req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, nombre);
                DownloadManager dm = (DownloadManager) act.getSystemService(DOWNLOAD_SERVICE);
                if (dm != null) {
                    dm.enqueue(req);
                    Toast.makeText(act, "Descargando en Descargas: " + nombre, Toast.LENGTH_LONG).show();
                }
            } catch (Exception e) {
                act.abrirExterno(Uri.parse(url));
            }
        }
    }

    static final class ClienteWeb extends WebViewClient {
        private final MainActivity act;

        ClienteWeb(MainActivity act) {
            this.act = act;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ("mailto".equals(scheme) || "tel".equals(scheme) || "geo".equals(scheme)) {
                act.abrirExterno(uri);
                return true;
            }
            if ("construtrack".equals(scheme) && "reintentar".equals(uri.getHost())) {
                if (act.hayConexion()) {
                    act.cargarAppPrincipal(null);
                } else {
                    Toast.makeText(act, "Aún no hay conexión a internet.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
            if (esHostPermitido(uri.getHost())) {
                return false;
            }
            act.abrirExterno(uri);
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            act.ocultarSplashSuave();
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, android.webkit.WebResourceResponse errorResponse) {
            super.onReceivedHttpError(view, request, errorResponse);
            if (request != null && request.isForMainFrame() && errorResponse != null && errorResponse.getStatusCode() == 404) {
                Uri u = request.getUrl();
                if (u != null && HOST_GH_PAGES.equalsIgnoreCase(u.getHost())) {
                    act.cargarAppPrincipal(APP_URL_RESPALDO);
                }
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request != null && request.isForMainFrame()) {
                act.ocultarSplashSuave();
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
        public Bitmap getDefaultVideoPoster() {
            return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
        }

        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            act.progressBar.setProgress(newProgress);
            act.progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            if (newProgress >= 85) {
                act.ocultarSplashSuave();
            }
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
            act.archivoCamaraPendiente = null;
            act.uriCamaraPendiente = null;

            List<Intent> iniciales = new ArrayList<>();
            if (act.checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                try {
                    File temporal = ProveedorArchivos.crearArchivoTemporalCamara(act);
                    Uri uriFoto = ProveedorArchivos.uriParaArchivo(temporal);
                    Intent camaraIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    camaraIntent.putExtra(MediaStore.EXTRA_OUTPUT, uriFoto);
                    camaraIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    if (camaraIntent.resolveActivity(act.getPackageManager()) != null) {
                        act.archivoCamaraPendiente = temporal;
                        act.uriCamaraPendiente = uriFoto;
                        iniciales.add(camaraIntent);
                    }
                } catch (Exception ignored) {
                }
            }

            Intent selectorArchivos = new Intent(Intent.ACTION_GET_CONTENT);
            selectorArchivos.addCategory(Intent.CATEGORY_OPENABLE);
            selectorArchivos.setType("*/*");
            selectorArchivos.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                    "image/jpeg", "image/png", "image/webp", "application/pdf"
            });

            Intent chooser = Intent.createChooser(selectorArchivos, "Tomar foto o seleccionar documento");
            if (!iniciales.isEmpty()) {
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, iniciales.toArray(new Intent[0]));
            }
            try {
                act.startActivityForResult(chooser, REQ_FILE_CHOOSER);
                return true;
            } catch (Exception e) {
                act.pendingFileCallback = null;
                return false;
            }
        }
    }

    void procesarColaPermisos() {
        boolean tieneCamara = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        boolean tieneLoc = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;

        if (pendingWebPermission != null && tieneCamara) {
            List<String> concedidos = new ArrayList<>();
            for (String r : pendingWebPermission.getResources()) {
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) {
                    concedidos.add(r);
                }
            }
            pendingWebPermission.grant(concedidos.toArray(new String[0]));
            pendingWebPermission = null;
        }
        if (pendingGeoCallback != null && tieneLoc) {
            pendingGeoCallback.invoke(pendingGeoOrigin, true, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        }
        if (pidiendoPermisosSistema) {
            return;
        }

        List<String> solicitar = new ArrayList<>();
        if (pendingWebPermission != null && !tieneCamara) {
            solicitar.add(Manifest.permission.CAMERA);
            if (!tieneLoc) {
                solicitar.add(Manifest.permission.ACCESS_FINE_LOCATION);
                solicitar.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            }
        } else if (pendingGeoCallback != null && !tieneLoc) {
            solicitar.add(Manifest.permission.ACCESS_FINE_LOCATION);
            solicitar.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            if (!tieneCamara) {
                solicitar.add(Manifest.permission.CAMERA);
            }
        }

        if (!solicitar.isEmpty()) {
            pidiendoPermisosSistema = true;
            requestPermissions(solicitar.toArray(new String[0]), REQ_PERMISOS_APP);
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
            if (!pideCamara) {
                request.grant(request.getResources());
                return;
            }
            if (act.pendingWebPermission != null && act.pendingWebPermission != request) {
                act.pendingWebPermission.deny();
            }
            act.pendingWebPermission = request;
            act.procesarColaPermisos();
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
            act.pendingGeoOrigin = origin;
            act.pendingGeoCallback = callback;
            act.procesarColaPermisos();
        }
    }

    @SuppressWarnings("deprecation")
    static boolean ubicacionEsMock(Location loc) {
        if (loc == null) return false;
        if (Build.VERSION.SDK_INT >= 31) {
            return loc.isMock();
        }
        return loc.isFromMockProvider();
    }

    Location obtenerMejorUbicacionSistema() {
        boolean tieneFino = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean tieneGrueso = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        if (!tieneFino && !tieneGrueso) return null;
        try {
            LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            if (lm == null) return null;
            String[] proveedores = new String[]{
                    LocationManager.GPS_PROVIDER,
                    LocationManager.NETWORK_PROVIDER,
                    LocationManager.PASSIVE_PROVIDER
            };
            Location mejor = null;
            for (String p : proveedores) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l == null) continue;
                    if (ubicacionEsMock(l)) {
                        return l;
                    }
                    if (mejor == null || l.getTime() > mejor.getTime()) {
                        mejor = l;
                    }
                } catch (Exception ignored) {
                }
            }
            return mejor;
        } catch (Exception e) {
            return null;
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
        enPantallaOffline = true;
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
                + "<p>ConstruTrack se reconectará automáticamente apenas regrese la señal móvil o Wi-Fi.</p>"
                + "<a href='construtrack://reintentar'>Reintentar conexión ahora</a>"
                + "<small>ConstruTrack v3.0.7 · Creado por AteStackDev</small>"
                + "</div></body></html>";
        webView.loadDataWithBaseURL("https://construtrackfm.netlify.app/", html, "text/html", "UTF-8", null);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERMISOS_APP) {
            if (grantResults == null || grantResults.length == 0) {
                pidiendoPermisosSistema = false;
                procesarColaPermisos();
                return;
            }
            pidiendoPermisosSistema = false;
            boolean tieneCamara = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
            boolean tieneLoc = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;

            if (pendingWebPermission != null) {
                if (tieneCamara) {
                    List<String> concedidos = new ArrayList<>();
                    for (String r : pendingWebPermission.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) {
                            concedidos.add(r);
                        }
                    }
                    pendingWebPermission.grant(concedidos.toArray(new String[0]));
                } else {
                    pendingWebPermission.deny();
                    Toast.makeText(this, "Activa el permiso de cámara para tomar la foto de entrada.", Toast.LENGTH_LONG).show();
                }
                pendingWebPermission = null;
            }
            if (pendingGeoCallback != null) {
                pendingGeoCallback.invoke(pendingGeoOrigin, tieneLoc, false);
                if (!tieneLoc) {
                    Toast.makeText(this, "Activa la ubicación para verificar tu asistencia en el proyecto.", Toast.LENGTH_LONG).show();
                }
                pendingGeoCallback = null;
                pendingGeoOrigin = null;
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_KEYGUARD) {
            if (resultCode == Activity.RESULT_OK) {
                desbloqueadoEnEstaSesion = true;
                if (bloqueoView != null) bloqueoView.setVisibility(View.GONE);
            }
            return;
        }
        if (requestCode == REQ_KEYGUARD_GUARDAR_HUELLA) {
            if (resultCode == Activity.RESULT_OK) {
                completarGuardadoCredencialHuella();
            } else {
                pendienteBioId = null;
                pendienteBioClave = null;
                pendienteBioNombre = null;
                notificarEventoHuellaJs("cancelado", "Activación cancelada.");
            }
            return;
        }
        if (requestCode == REQ_KEYGUARD_LOGIN_HUELLA) {
            if (resultCode == Activity.RESULT_OK) {
                completarLecturaCredencialHuella();
            } else {
                notificarEventoHuellaJs("cancelado", "");
            }
            return;
        }
        if (requestCode == REQ_FILE_CHOOSER) {
            if (pendingFileCallback == null) return;
            Uri[] resultados = null;
            if (resultCode == Activity.RESULT_OK) {
                if (data != null && data.getData() != null) {
                    resultados = new Uri[]{data.getData()};
                } else if (archivoCamaraPendiente != null && archivoCamaraPendiente.exists()
                        && archivoCamaraPendiente.length() > 0 && uriCamaraPendiente != null) {
                    resultados = new Uri[]{uriCamaraPendiente};
                }
            }
            pendingFileCallback.onReceiveValue(resultados);
            pendingFileCallback = null;
            archivoCamaraPendiente = null;
            uriCamaraPendiente = null;
        }
    }

    @Override
    @SuppressWarnings({"deprecation", "unchecked"})
    public void onBackPressed() {
        if (bloqueoView != null && bloqueoView.getVisibility() == View.VISIBLE) {
            moveTaskToBack(true);
            return;
        }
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
        if (monitorRed != null) {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
                if (cm != null) cm.unregisterNetworkCallback(monitorRed);
            } catch (Exception ignored) {
            }
            monitorRed = null;
        }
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
            return "3.1.0";
        }

        @JavascriptInterface
        public void guardarSesionNativa(String token) {
            String limpio = token == null ? "" : token.trim();
            act.preferencias().edit().putString("sesion_token", limpio).apply();
            if (limpio.isEmpty()) {
                act.desbloqueadoEnEstaSesion = false;
            } else {
                act.desbloqueadoEnEstaSesion = true;
            }
        }

        @JavascriptInterface
        public String obtenerSesionNativa() {
            return act.preferencias().getString("sesion_token", "");
        }

        @JavascriptInterface
        public void guardarColaOffline(String json) {
            act.preferencias().edit().putString("cola_offline", json == null ? "[]" : json).apply();
        }

        @JavascriptInterface
        public String leerColaOffline() {
            return act.preferencias().getString("cola_offline", "[]");
        }

        @JavascriptInterface
        public boolean tieneBiometria() {
            return act.dispositivoSoportaBiometria();
        }

        @JavascriptInterface
        public boolean biometriaActiva() {
            return act.preferencias().getBoolean("biometria_activa", false);
        }

        @JavascriptInterface
        public boolean activarBiometria(boolean activar) {
            if (activar && !act.dispositivoSoportaBiometria()) {
                return false;
            }
            act.preferencias().edit().putBoolean("biometria_activa", activar).apply();
            return true;
        }

        @JavascriptInterface
        public boolean tieneLoginHuellaGuardado() {
            if (!act.dispositivoSoportaBiometria()) return false;
            SharedPreferences p = act.preferencias();
            String iv = p.getString("bio_login_iv", "");
            String ct = p.getString("bio_login_ct", "");
            return iv != null && !iv.isEmpty() && ct != null && !ct.isEmpty();
        }

        @JavascriptInterface
        public String nombreLoginHuella() {
            return act.preferencias().getString("bio_login_nombre", "");
        }

        @JavascriptInterface
        public String identificadorLoginHuella() {
            return act.preferencias().getString("bio_login_id", "");
        }

        @JavascriptInterface
        public void guardarLoginHuella(String identificador, String clave, String nombreMostrar) {
            if (identificador == null || identificador.trim().isEmpty() || clave == null || clave.isEmpty()) {
                act.notificarEventoHuellaJs("error", "Faltan las credenciales para activar el acceso con huella.");
                return;
            }
            act.pendienteBioId = identificador.trim();
            act.pendienteBioClave = clave;
            act.pendienteBioNombre = (nombreMostrar == null || nombreMostrar.trim().isEmpty())
                    ? identificador.trim()
                    : nombreMostrar.trim();
            act.runOnUiThread(new TareaIniciarGuardarHuella(act));
        }

        @JavascriptInterface
        public void solicitarLoginHuella() {
            act.runOnUiThread(new TareaIniciarLoginHuella(act));
        }

        @JavascriptInterface
        public void borrarLoginHuella() {
            act.preferencias().edit()
                    .remove("bio_login_iv")
                    .remove("bio_login_ct")
                    .remove("bio_login_id")
                    .remove("bio_login_nombre")
                    .apply();
        }

        @JavascriptInterface
        public boolean esUbicacionSimulada() {
            Location loc = act.obtenerMejorUbicacionSistema();
            return ubicacionEsMock(loc);
        }

        @JavascriptInterface
        public String obtenerUbicacionNativa() {
            Location loc = act.obtenerMejorUbicacionSistema();
            if (loc == null) return "";
            boolean mock = ubicacionEsMock(loc);
            return String.format(Locale.US,
                    "{\"latitud\":%.7f,\"longitud\":%.7f,\"precision\":%.1f,\"simulada\":%s}",
                    Double.valueOf(loc.getLatitude()),
                    Double.valueOf(loc.getLongitude()),
                    Float.valueOf(loc.getAccuracy()),
                    Boolean.valueOf(mock));
        }

        @JavascriptInterface
        public void mostrarNotificacion(String titulo, String texto) {
            ServicioAlertasJob.publicarNotificacion(
                    act,
                    (int) (System.currentTimeMillis() & 0x7FFF),
                    titulo == null ? "ConstruTrack" : titulo,
                    texto == null ? "" : texto);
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
