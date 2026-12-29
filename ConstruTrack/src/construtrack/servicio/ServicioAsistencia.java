package construtrack.servicio;

import construtrack.modelo.ArchivoAdjunto;
import construtrack.modelo.DatosMarca;
import construtrack.modelo.Plataforma;
import construtrack.modelo.RegistroAsistencia;
import construtrack.modelo.Usuario;
import construtrack.persistencia.EscritorDatos;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ServicioAsistencia extends ServicioBase {
    private final ServicioArchivos archivos;

    public ServicioAsistencia(Plataforma plataforma, EscritorDatos escritor, Clock reloj) {
        this(plataforma, escritor, reloj, null);
    }

    public ServicioAsistencia(Plataforma plataforma, EscritorDatos escritor, Clock reloj, ServicioArchivos archivos) {
        super(plataforma, escritor, reloj);
        this.archivos = archivos;
    }

    public RegistroAsistencia marcarEntrada(Usuario usuario) {
        return marcarEntrada(usuario, null, null, null, null);
    }

    public RegistroAsistencia marcarSalida(Usuario usuario) {
        return marcarSalida(usuario, null, null, null, null);
    }

    public RegistroAsistencia marcarEntrada(Usuario usuario, String codigo, Double latitud, Double longitud, Double precision) {
        return marcarEntrada(usuario, codigo, latitud, longitud, precision, null, null, null);
    }

    public RegistroAsistencia marcarEntrada(Usuario usuario, String codigo, Double latitud, Double longitud, Double precision,
            byte[] fotoEntrada, String direccion, String nota) {
        if (fotoEntrada != null && fotoEntrada.length > 0) {
            ServicioArchivos.validarFotoAsistencia(fotoEntrada);
        }
        return modificar(() -> {
            verificarLicenciaOperativa(usuario);
            RegistroAsistencia registro = usuario.marcarEntrada(LocalDateTime.now(reloj),
                    new DatosMarca(codigo, latitud, longitud, precision, reloj.instant()));
            String fotoId = null;
            if (fotoEntrada != null && fotoEntrada.length > 0 && archivos != null) {
                ArchivoAdjunto adjunto = archivos.guardarFotoAsistenciaEnTransaccion(usuario, fotoEntrada);
                fotoId = adjunto.id();
            }
            if (fotoId != null || (direccion != null && !direccion.isBlank()) || (nota != null && !nota.isBlank())) {
                registro.registrarEvidenciaEntrada(fotoId, direccion, nota);
            }
            return registro;
        });
    }

    public RegistroAsistencia marcarSalida(Usuario usuario, String codigo, Double latitud, Double longitud, Double precision) {
        return modificar(() -> {
            verificarLicenciaOperativa(usuario);
            return usuario.marcarSalida(LocalDateTime.now(reloj),
                    new DatosMarca(codigo, latitud, longitud, precision, reloj.instant()));
        });
    }

    private void verificarLicenciaOperativa(Usuario usuario) {
        if (usuario != null && usuario.getEmpresa() != null) {
            LocalDate hoy = LocalDate.now(reloj);
            usuario.getEmpresa().asegurarExencionSiAdmin(hoy);
            usuario.getEmpresa().getSuscripcion().exigirOperativa(hoy);
        }
    }
}
