package com.atestackdev.construtrack;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public final class ServicioAlertasJob extends JobService {
    public static final String CANAL_ID = "construtrack_operaciones";
    private static final int JOB_ID = 701;
    private static final String API_BASE = "https://construtrack-api.onrender.com";

    private volatile HiloRevision hiloActivo;

    public static void asegurarCanal(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel canal = new NotificationChannel(
                CANAL_ID,
                "Operaciones y alertas ConstruTrack",
                NotificationManager.IMPORTANCE_DEFAULT);
        canal.setDescription("Avisos de asistencia, sincronización sin conexión y alertas de proyectos");
        nm.createNotificationChannel(canal);
    }

    public static void publicarNotificacion(Context ctx, int id, String titulo, String texto) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        asegurarCanal(ctx);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Intent abrir = new Intent(ctx, MainActivity.class);
        abrir.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flagsPi = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(ctx, id, abrir, flagsPi);

        Notification notif = new Notification.Builder(ctx, CANAL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(titulo)
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        nm.notify(id, notif);
    }

    public static void programar(Context ctx) {
        try {
            JobScheduler js = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null) return;
            for (JobInfo existente : js.getAllPendingJobs()) {
                if (existente.getId() == JOB_ID) {
                    return;
                }
            }
            ComponentName comp = new ComponentName(ctx, ServicioAlertasJob.class);
            JobInfo info = new JobInfo.Builder(JOB_ID, comp)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(15L * 60L * 1000L)
                    .setPersisted(true)
                    .build();
            js.schedule(info);
        } catch (Exception ignored) {
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        hiloActivo = new HiloRevision(this, params);
        hiloActivo.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        HiloRevision h = hiloActivo;
        if (h != null) {
            h.cancelado = true;
            h.interrupt();
        }
        return true;
    }

    static final class HiloRevision extends Thread {
        private final ServicioAlertasJob servicio;
        private final JobParameters params;
        volatile boolean cancelado;

        HiloRevision(ServicioAlertasJob servicio, JobParameters params) {
            this.servicio = servicio;
            this.params = params;
        }

        @Override
        public void run() {
            try {
                SharedPreferences prefs = servicio.getSharedPreferences("construtrack_meta", Context.MODE_PRIVATE);
                String token = prefs.getString("sesion_token", "");
                if (token == null || token.trim().isEmpty() || cancelado) {
                    return;
                }
                String yoJson = consultarGet(API_BASE + "/api/yo", token);
                if (yoJson == null || cancelado) return;

                if (yoJson.contains("\"rol\":\"Gerente\"") || yoJson.contains("\"rol\":\"Supervisor\"")) {
                    String alertasJson = consultarGet(API_BASE + "/api/supervision/alertas?periodo=ultimos7", token);
                    if (alertasJson != null && alertasJson.startsWith("[") && alertasJson.length() > 5) {
                        int firma = alertasJson.hashCode();
                        int anterior = prefs.getInt("ultima_firma_alertas", 0);
                        if (firma != anterior) {
                            prefs.edit().putInt("ultima_firma_alertas", firma).apply();
                            if (anterior != 0) {
                                publicarNotificacion(
                                        servicio,
                                        2001,
                                        "ConstruTrack · Nuevas alertas operativas",
                                        "Hay novedades o alertas recientes de supervisión en tu empresa.");
                            }
                        }
                    }
                }
            } catch (Exception ignored) {
            } finally {
                servicio.jobFinished(params, false);
            }
        }

        private static String consultarGet(String urlStr, String token) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(urlStr).openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(15000);
                conn.setRequestProperty("Authorization", "Bearer " + token);
                conn.setRequestProperty("Accept", "application/json");
                if (conn.getResponseCode() != 200) return null;
                InputStream in = conn.getInputStream();
                BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
                StringBuilder sb = new StringBuilder();
                String linea;
                while ((linea = br.readLine()) != null) {
                    sb.append(linea);
                }
                br.close();
                return sb.toString();
            } catch (Exception e) {
                return null;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
    }
}
