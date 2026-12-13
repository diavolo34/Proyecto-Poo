package construtrack.modelo.reportes;

import construtrack.modelo.Periodo;
import construtrack.modelo.RegistroAsistencia;
import construtrack.modelo.Usuario;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

public final class ExportadorExcel {
    public static final String MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private ExportadorExcel() {
    }

    public record FilaFoto(List<String> celdas, byte[] foto, String extension) {
    }

    public static byte[] exportarDocumento(String nombreHoja, Documento documento) {
        return construir(limpiarHoja(nombreHoja), documento, null, List.of());
    }

    public static byte[] exportarAsistenciaConFotos(Documento resumen, List<Usuario> personas, Periodo periodo,
            Function<String, byte[]> lectorFotos) {
        List<String> columnasDetalle = List.of(
                "Fecha", "Cédula", "Trabajador", "Rol", "Proyecto", "Entrada", "Salida",
                "Llegada", "Horas", "Verificación", "Coordenadas GPS", "Dirección / Nota en sitio",
                "Foto verificada (Entrada)");
        record Item(Usuario u, RegistroAsistencia r) {
        }
        List<Item> registros = new ArrayList<>();
        for (Usuario u : personas) {
            for (RegistroAsistencia r : u.getAsistencias()) {
                if (periodo == null || (!r.getFecha().isBefore(periodo.getDesde()) && !r.getFecha().isAfter(periodo.getHasta()))) {
                    registros.add(new Item(u, r));
                }
            }
        }
        registros.sort(Comparator.comparing((Item i) -> i.r().getFecha()).reversed()
                .thenComparing(i -> i.r().getHoraEntrada()));

        List<FilaFoto> filas = new ArrayList<>();
        for (Item item : registros) {
            Usuario u = item.u();
            RegistroAsistencia r = item.r();
            byte[] bytesFoto = r.getFotoEntrada() != null && lectorFotos != null
                    ? lectorFotos.apply(r.getFotoEntrada()) : null;
            String ext = extensionImagen(bytesFoto);
            if (ext == null) {
                bytesFoto = null;
            }
            RegistroAsistencia.Ubicacion gps = r.getUbicacionEntrada();
            String textoGps = gps == null ? "Sin GPS"
                    : String.format(Locale.ROOT, "%.6f, %.6f%s", gps.latitud(), gps.longitud(),
                            gps.precision() == null ? "" : " (±" + Math.round(gps.precision()) + " m)");
            StringBuilder detalleSitio = new StringBuilder();
            if (!r.getDireccionEntrada().isEmpty()) {
                detalleSitio.append(r.getDireccionEntrada());
            }
            if (!r.getNotaEntrada().isEmpty()) {
                if (detalleSitio.length() > 0) {
                    detalleSitio.append(" · Nota: ");
                }
                detalleSitio.append(r.getNotaEntrada());
            }
            String estadoFoto = bytesFoto != null ? "" : (r.getFotoEntrada() != null ? "Foto no disponible" : "Sin foto");
            List<String> celdas = List.of(
                    r.getFecha().format(FECHA),
                    u.getCedula(),
                    u.getNombre(),
                    u.getRol(),
                    u.getObra() == null ? "—" : u.getObra().getNombre(),
                    r.getHoraEntrada().toString(),
                    r.getHoraSalida() == null ? "En curso" : r.getHoraSalida().toString(),
                    r.isTarde() ? "Tarde" : "Puntual",
                    r.getHoraSalida() == null ? "—" : String.format(Locale.ROOT, "%.1f h", r.minutosTrabajados() / 60.0),
                    r.getVerificacion().getNombre(),
                    textoGps,
                    detalleSitio.length() == 0 ? "—" : detalleSitio.toString(),
                    estadoFoto);
            filas.add(new FilaFoto(celdas, bytesFoto, ext));
        }
        return construir("Resumen de asistencia", resumen, columnasDetalle, filas);
    }

    private static byte[] construir(String tituloHoja1, Documento doc1, List<String> columnasHoja2, List<FilaFoto> filasHoja2) {
        boolean tieneHoja2 = columnasHoja2 != null;
        List<ImagenAnclada> imagenes = new ArrayList<>();
        if (tieneHoja2) {
            int colFoto = columnasHoja2.size() - 1;
            for (int i = 0; i < filasHoja2.size(); i++) {
                FilaFoto fila = filasHoja2.get(i);
                if (fila.foto() != null && fila.extension() != null) {
                    int idxImagen = imagenes.size() + 1;
                    // Fila 0 es título, fila 1 encabezados, datos empiezan en fila 2 (0-based para DrawingML)
                    imagenes.add(new ImagenAnclada(idxImagen, "image" + idxImagen + "." + fila.extension(),
                            fila.foto(), fila.extension(), colFoto, i + 2));
                }
            }
        }
        boolean tieneImagenes = !imagenes.isEmpty();

        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(salida, StandardCharsets.UTF_8)) {
            escribirXml(zip, "[Content_Types].xml", contentTypes(tieneHoja2, tieneImagenes));
            escribirXml(zip, "_rels/.rels", relsRaiz());
            escribirXml(zip, "xl/workbook.xml", workbookXml(tituloHoja1, tieneHoja2 ? "Registros y fotos GPS" : null));
            escribirXml(zip, "xl/_rels/workbook.xml.rels", workbookRels(tieneHoja2));
            escribirXml(zip, "xl/styles.xml", stylesXml());
            escribirXml(zip, "xl/worksheets/sheet1.xml", hojaDocumentoXml(doc1));
            if (tieneHoja2) {
                escribirXml(zip, "xl/worksheets/sheet2.xml", hojaFotosXml(
                        "Detalle de asistencias y fotos GPS verificadas · ConstruTrack",
                        columnasHoja2, filasHoja2, tieneImagenes));
                if (tieneImagenes) {
                    escribirXml(zip, "xl/worksheets/_rels/sheet2.xml.rels",
                            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing\" Target=\"../drawings/drawing1.xml\"/>"
                            + "</Relationships>");
                    escribirXml(zip, "xl/drawings/drawing1.xml", drawingXml(imagenes));
                    escribirXml(zip, "xl/drawings/_rels/drawing1.xml.rels", drawingRelsXml(imagenes));
                    for (ImagenAnclada img : imagenes) {
                        zip.putNextEntry(new ZipEntry("xl/media/" + img.nombreArchivo()));
                        zip.write(img.datos());
                        zip.closeEntry();
                    }
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo generar el archivo Excel.", e);
        }
        return salida.toByteArray();
    }

    private record ImagenAnclada(int indice, String nombreArchivo, byte[] datos, String extension, int columna0, int fila0) {
    }

    private static String extensionImagen(byte[] d) {
        if (d == null || d.length < 12) {
            return null;
        }
        if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if ((d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') {
            return "png";
        }
        if (d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F' && d[8] == 'W' && d[9] == 'E'
                && d[10] == 'B' && d[11] == 'P') {
            return "webp";
        }
        return null;
    }

    private static void escribirXml(ZipOutputStream zip, String ruta, String contenido) throws IOException {
        zip.putNextEntry(new ZipEntry(ruta));
        zip.write(contenido.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static String contentTypes(boolean tieneHoja2, boolean tieneImagenes) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">")
                .append("<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>")
                .append("<Default Extension=\"xml\" ContentType=\"application/xml\"/>")
                .append("<Default Extension=\"jpg\" ContentType=\"image/jpeg\"/>")
                .append("<Default Extension=\"png\" ContentType=\"image/png\"/>")
                .append("<Default Extension=\"webp\" ContentType=\"image/webp\"/>")
                .append("<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>")
                .append("<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>")
                .append("<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>");
        if (tieneHoja2) {
            sb.append("<Override PartName=\"/xl/worksheets/sheet2.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>");
        }
        if (tieneImagenes) {
            sb.append("<Override PartName=\"/xl/drawings/drawing1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.drawing+xml\"/>");
        }
        sb.append("</Types>");
        return sb.toString();
    }

    private static String relsRaiz() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
                + "</Relationships>";
    }

    private static String workbookXml(String hoja1, String hoja2) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" ")
                .append("xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">")
                .append("<sheets>");
        if (hoja2 != null) {
            // Ponemos primero la hoja con fotos para que se vea inmediatamente al abrir el Excel
            sb.append("<sheet name=\"").append(xml(limpiarHoja(hoja2))).append("\" sheetId=\"2\" r:id=\"rId2\"/>");
            sb.append("<sheet name=\"").append(xml(limpiarHoja(hoja1))).append("\" sheetId=\"1\" r:id=\"rId1\"/>");
        } else {
            sb.append("<sheet name=\"").append(xml(limpiarHoja(hoja1))).append("\" sheetId=\"1\" r:id=\"rId1\"/>");
        }
        sb.append("</sheets></workbook>");
        return sb.toString();
    }

    private static String workbookRels(boolean tieneHoja2) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">")
                .append("<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>");
        if (tieneHoja2) {
            sb.append("<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet2.xml\"/>");
        }
        sb.append("<Relationship Id=\"rIdStyles\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>")
                .append("</Relationships>");
        return sb.toString();
    }

    private static String stylesXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
                + "<fonts count=\"3\">"
                + "<font><sz val=\"10\"/><color rgb=\"FF0F172A\"/><name val=\"Calibri\"/></font>"
                + "<font><b/><sz val=\"10\"/><color rgb=\"FFFFFFFF\"/><name val=\"Calibri\"/></font>"
                + "<font><b/><sz val=\"13\"/><color rgb=\"FF1E4E79\"/><name val=\"Calibri\"/></font>"
                + "</fonts>"
                + "<fills count=\"4\">"
                + "<fill><patternFill patternType=\"none\"/></fill>"
                + "<fill><patternFill patternType=\"gray125\"/></fill>"
                + "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF1E4E79\"/><bgColor indexed=\"64\"/></patternFill></fill>"
                + "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFF8FAFC\"/><bgColor indexed=\"64\"/></patternFill></fill>"
                + "</fills>"
                + "<borders count=\"2\">"
                + "<border><left/><right/><top/><bottom/><diagonal/></border>"
                + "<border>"
                + "<left style=\"thin\"><color rgb=\"FFE2E8F0\"/></left>"
                + "<right style=\"thin\"><color rgb=\"FFE2E8F0\"/></right>"
                + "<top style=\"thin\"><color rgb=\"FFE2E8F0\"/></top>"
                + "<bottom style=\"thin\"><color rgb=\"FFE2E8F0\"/></bottom>"
                + "<diagonal/></border>"
                + "</borders>"
                + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
                + "<cellXfs count=\"4\">"
                + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"3\" borderId=\"1\" xfId=\"0\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>"
                + "</cellXfs>"
                + "</styleSheet>";
    }

    private static String hojaDocumentoXml(Documento doc) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">");
        sb.append("<cols>");
        for (int c = 0; c < doc.getColumnas().size(); c++) {
            int ancho = Math.max(14, Math.min(36, doc.getColumnas().get(c).length() + 6));
            sb.append("<col min=\"").append(c + 1).append("\" max=\"").append(c + 1)
                    .append("\" width=\"").append(ancho).append("\" customWidth=\"1\"/>");
        }
        sb.append("</cols><sheetData>");
        sb.append("<row r=\"1\" ht=\"26\" customHeight=\"1\">")
                .append(celdaTexto(0, 1, doc.getTitulo() + " · AteStackDev", 2))
                .append("</row>");
        sb.append("<row r=\"2\" ht=\"22\" customHeight=\"1\">");
        for (int c = 0; c < doc.getColumnas().size(); c++) {
            sb.append(celdaTexto(c, 2, doc.getColumnas().get(c), 1));
        }
        sb.append("</row>");
        List<List<String>> filas = doc.getFilas();
        for (int f = 0; f < filas.size(); f++) {
            int numFila = f + 3;
            int estilo = f % 2 == 0 ? 0 : 3;
            sb.append("<row r=\"").append(numFila).append("\" ht=\"20\" customHeight=\"1\">");
            List<String> celdas = filas.get(f);
            for (int c = 0; c < celdas.size(); c++) {
                sb.append(celdaTexto(c, numFila, celdas.get(c), estilo));
            }
            sb.append("</row>");
        }
        sb.append("</sheetData></worksheet>");
        return sb.toString();
    }

    private static String hojaFotosXml(String titulo, List<String> columnas, List<FilaFoto> filas, boolean tieneImagenes) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" ")
                .append("xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">");
        sb.append("<cols>");
        int[] anchos = { 13, 14, 24, 13, 22, 10, 10, 11, 10, 16, 26, 36, 28 };
        for (int c = 0; c < columnas.size(); c++) {
            int ancho = c < anchos.length ? anchos[c] : 18;
            sb.append("<col min=\"").append(c + 1).append("\" max=\"").append(c + 1)
                    .append("\" width=\"").append(ancho).append("\" customWidth=\"1\"/>");
        }
        sb.append("</cols><sheetData>");
        sb.append("<row r=\"1\" ht=\"26\" customHeight=\"1\">")
                .append(celdaTexto(0, 1, titulo, 2))
                .append("</row>");
        sb.append("<row r=\"2\" ht=\"24\" customHeight=\"1\">");
        for (int c = 0; c < columnas.size(); c++) {
            sb.append(celdaTexto(c, 2, columnas.get(c), 1));
        }
        sb.append("</row>");
        for (int f = 0; f < filas.size(); f++) {
            FilaFoto fila = filas.get(f);
            int numFila = f + 3;
            int estilo = f % 2 == 0 ? 0 : 3;
            int alto = fila.foto() != null ? 98 : 22;
            sb.append("<row r=\"").append(numFila).append("\" ht=\"").append(alto).append("\" customHeight=\"1\">");
            for (int c = 0; c < fila.celdas().size(); c++) {
                sb.append(celdaTexto(c, numFila, fila.celdas().get(c), estilo));
            }
            sb.append("</row>");
        }
        sb.append("</sheetData>");
        if (tieneImagenes) {
            sb.append("<drawing r:id=\"rId1\"/>");
        }
        sb.append("</worksheet>");
        return sb.toString();
    }

    private static String drawingXml(List<ImagenAnclada> imagenes) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\" ")
                .append("xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" ")
                .append("xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">");
        for (ImagenAnclada img : imagenes) {
            sb.append("<xdr:twoCellAnchor editAs=\"oneCell\">")
                    .append("<xdr:from><xdr:col>").append(img.columna0()).append("</xdr:col><xdr:colOff>38100</xdr:colOff>")
                    .append("<xdr:row>").append(img.fila0()).append("</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from>")
                    .append("<xdr:to><xdr:col>").append(img.columna0() + 1).append("</xdr:col><xdr:colOff>-38100</xdr:colOff>")
                    .append("<xdr:row>").append(img.fila0() + 1).append("</xdr:row><xdr:rowOff>-38100</xdr:rowOff></xdr:to>")
                    .append("<xdr:pic>")
                    .append("<xdr:nvPicPr><xdr:cNvPr id=\"").append(img.indice() + 1).append("\" name=\"Foto ")
                    .append(img.indice()).append("\"/><xdr:cNvPicPr><a:picLocks noChangeAspect=\"1\"/></xdr:cNvPicPr></xdr:nvPicPr>")
                    .append("<xdr:blipFill><a:blip r:embed=\"rId").append(img.indice()).append("\"/>")
                    .append("<a:stretch><a:fillRect/></a:stretch></xdr:blipFill>")
                    .append("<xdr:spPr><a:prstGeom prst=\"rect\"><a:avLst/></a:prstGeom></xdr:spPr>")
                    .append("</xdr:pic><xdr:clientData/></xdr:twoCellAnchor>");
        }
        sb.append("</xdr:wsDr>");
        return sb.toString();
    }

    private static String drawingRelsXml(List<ImagenAnclada> imagenes) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">");
        for (ImagenAnclada img : imagenes) {
            sb.append("<Relationship Id=\"rId").append(img.indice())
                    .append("\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/image\" Target=\"../media/")
                    .append(img.nombreArchivo()).append("\"/>");
        }
        sb.append("</Relationships>");
        return sb.toString();
    }

    private static String celdaTexto(int col0, int fila1, String valor, int estilo) {
        String ref = nombreColumna(col0) + fila1;
        String seguro = blindarTexto(valor);
        return "<c r=\"" + ref + "\" s=\"" + estilo + "\" t=\"inlineStr\"><is><t xml:space=\"preserve\">"
                + xml(seguro) + "</t></is></c>";
    }

    private static String blindarTexto(String valor) {
        if (valor == null) {
            return "";
        }
        String limpio = valor.replaceAll("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]", "");
        if (!limpio.isEmpty()) {
            char primero = limpio.charAt(0);
            if (primero == '=' || primero == '+' || primero == '@') {
                return "'" + limpio;
            }
        }
        return limpio;
    }

    private static String nombreColumna(int col0) {
        StringBuilder sb = new StringBuilder();
        int n = col0;
        while (n >= 0) {
            sb.insert(0, (char) ('A' + (n % 26)));
            n = (n / 26) - 1;
        }
        return sb.toString();
    }

    private static String limpiarHoja(String nombre) {
        String limpio = (nombre == null ? "Reporte" : nombre).replaceAll("[\\\\/*?:\\[\\]]", " ").trim();
        if (limpio.isEmpty()) {
            limpio = "Reporte";
        }
        return limpio.length() > 31 ? limpio.substring(0, 31).trim() : limpio;
    }

    private static String xml(String texto) {
        return texto.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
