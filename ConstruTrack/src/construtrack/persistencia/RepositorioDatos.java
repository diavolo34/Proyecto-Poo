package construtrack.persistencia;

public interface RepositorioDatos extends LectorDatos, EscritorDatos {
    int siguienteIdNovedad();

    String descripcionAlmacen();
}
