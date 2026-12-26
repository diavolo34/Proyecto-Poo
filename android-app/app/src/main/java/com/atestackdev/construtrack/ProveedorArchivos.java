package com.atestackdev.construtrack;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

public final class ProveedorArchivos extends ContentProvider {
    public static final String AUTORIDAD = "com.atestackdev.construtrack.fileprovider";

    public static File crearArchivoTemporalCamara(Context ctx) throws IOException {
        File dir = new File(ctx.getCacheDir(), "capturas");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        File[] viejos = dir.listFiles();
        if (viejos != null) {
            long limite = System.currentTimeMillis() - 3600_000L;
            for (File f : viejos) {
                if (f.lastModified() < limite) {
                    f.delete();
                }
            }
        }
        File nuevo = new File(dir, "soporte_" + System.currentTimeMillis() + ".jpg");
        nuevo.createNewFile();
        return nuevo;
    }

    public static Uri uriParaArchivo(File archivo) {
        return new Uri.Builder()
                .scheme("content")
                .authority(AUTORIDAD)
                .appendPath(archivo.getName())
                .build();
    }

    private File resolverSeguro(Uri uri) throws FileNotFoundException {
        Context ctx = getContext();
        if (ctx == null || uri == null) {
            throw new FileNotFoundException("URI invalida");
        }
        String nombre = uri.getLastPathSegment();
        if (nombre == null || nombre.contains("..") || nombre.contains("/") || nombre.contains("\\")) {
            throw new FileNotFoundException("Nombre no permitido");
        }
        try {
            File dirBase = new File(ctx.getCacheDir(), "capturas").getCanonicalFile();
            File destino = new File(dirBase, nombre).getCanonicalFile();
            if (!destino.getPath().startsWith(dirBase.getPath())) {
                throw new FileNotFoundException("Ruta fuera de contenedor seguro");
            }
            return destino;
        } catch (IOException e) {
            throw new FileNotFoundException("No se pudo validar ruta");
        }
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        try {
            File f = resolverSeguro(uri);
            String[] cols = projection != null ? projection : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
            MatrixCursor cursor = new MatrixCursor(cols, 1);
            Object[] fila = new Object[cols.length];
            for (int i = 0; i < cols.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) {
                    fila[i] = f.getName();
                } else if (OpenableColumns.SIZE.equals(cols[i])) {
                    fila[i] = Long.valueOf(f.length());
                } else {
                    fila[i] = null;
                }
            }
            cursor.addRow(fila);
            return cursor;
        } catch (Exception e) {
            return null;
        }
    }

    @Override
    public String getType(Uri uri) {
        return "image/jpeg";
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        try {
            File f = resolverSeguro(uri);
            return f.delete() ? 1 : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException();
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File f = resolverSeguro(uri);
        int flags;
        if ("r".equals(mode)) {
            flags = ParcelFileDescriptor.MODE_READ_ONLY;
        } else if ("w".equals(mode) || "wt".equals(mode)) {
            flags = ParcelFileDescriptor.MODE_WRITE_ONLY | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE;
        } else if ("rw".equals(mode) || "rwt".equals(mode)) {
            flags = ParcelFileDescriptor.MODE_READ_WRITE | ParcelFileDescriptor.MODE_CREATE;
        } else {
            throw new IllegalArgumentException("Modo no soportado: " + mode);
        }
        return ParcelFileDescriptor.open(f, flags);
    }
}
