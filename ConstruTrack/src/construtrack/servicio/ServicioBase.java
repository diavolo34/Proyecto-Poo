package construtrack.servicio;

import construtrack.modelo.Empresa;
import construtrack.modelo.Plataforma;
import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.persistencia.EscritorDatos;
import java.time.Clock;
import java.util.function.Consumer;
import java.util.function.Supplier;

abstract class ServicioBase {
    protected final Plataforma plataforma;
    protected final EscritorDatos escritor;
    protected final Clock reloj;

    protected ServicioBase(Plataforma plataforma, EscritorDatos escritor, Clock reloj) {
        this.plataforma = plataforma;
        this.escritor = escritor;
        this.reloj = reloj;
    }

    protected Empresa empresaDe(Usuario actual) {
        if (actual == null || actual.getEmpresa() == null) {
            throw new PermisoDenegadoException("Aún no perteneces a una empresa.");
        }
        return actual.getEmpresa();
    }

    protected <T> T leer(Supplier<T> consulta) {
        synchronized (plataforma) {
            return consulta.get();
        }
    }

    protected <T> T modificar(Supplier<T> cambio) {
        return modificar(cambio, null);
    }

    protected <T> T modificar(Supplier<T> cambio, Consumer<T> deshacer) {
        synchronized (plataforma) {
            T resultado = cambio.get();
            try {
                escritor.guardar(plataforma);
            } catch (RuntimeException e) {
                if (deshacer != null) {
                    try {
                        deshacer.accept(resultado);
                    } catch (RuntimeException ignored) {
                    }
                }
                throw e;
            }
            return resultado;
        }
    }
}
