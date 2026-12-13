package construtrack.modelo.reportes;

import java.util.List;

public class FormateadorCSV implements FormateadorReporte {
    private static final String BOM = "﻿";

    @Override
    public String formatear(Documento documento) {
        StringBuilder sb = new StringBuilder(BOM);
        sb.append(linea(documento.getColumnas())).append("\r\n");
        for (List<String> fila : documento.getFilas()) {
            sb.append(linea(fila)).append("\r\n");
        }
        return sb.toString();
    }

    private static String linea(List<String> celdas) {
        StringBuilder sb = new StringBuilder();
        for (String celda : celdas) {
            if (sb.length() > 0) {
                sb.append(';');
            }
            sb.append(escapar(celda));
        }
        return sb.toString();
    }

    private static String escapar(String valor) {
        String seguro = valor;
        if (!seguro.isEmpty()) {
            char primero = seguro.charAt(0);
            if (primero == '=' || primero == '+' || primero == '@') {
                seguro = "'" + seguro;
            }
        }
        if (seguro.contains(";") || seguro.contains("\"") || seguro.contains("\n") || seguro.contains("\r")) {
            return "\"" + seguro.replace("\"", "\"\"") + "\"";
        }
        return seguro;
    }

    @Override
    public String mime() {
        return "text/csv";
    }

    @Override
    public String extension() {
        return "csv";
    }
}
