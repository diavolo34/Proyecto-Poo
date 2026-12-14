package construtrack.controlador.web;

import construtrack.modelo.Usuario;
import construtrack.modelo.excepciones.PermisoDenegadoException;
import construtrack.servicio.Ingreso;
import construtrack.servicio.ServicioAutenticacion;
import construtrack.servicio.ServicioDosPasos;

public class ControladorSesion implements ControladorWeb {
    private final ServicioAutenticacion autenticacion;
    private final ServicioDosPasos dosPasos;
    private final GestorSesiones sesiones;
    private final boolean modoDemo;
    private final boolean demoPrivada;
    private final boolean permitirIngreso;

    public ControladorSesion(ServicioAutenticacion autenticacion, ServicioDosPasos dosPasos, GestorSesiones sesiones,
            boolean modoDemo, boolean demoPrivada, boolean permitirIngreso) {
        this.autenticacion = autenticacion;
        this.dosPasos = dosPasos;
        this.sesiones = sesiones;
        this.modoDemo = modoDemo;
        this.demoPrivada = demoPrivada;
        this.permitirIngreso = permitirIngreso;
    }

    @Override
    public void registrarRutas(Enrutador enrutador) {
        enrutador.get("/api/estado", this::estado)
                .post("/api/login", this::iniciarSesion)
                .post("/api/login/dos-pasos", this::completarDosPasos)
                .post("/api/logout", this::cerrarSesion)
                .post("/api/sesion/empresa", this::cambiarEmpresa)
                .get("/api/yo", this::yo);
    }

    private Respuesta cambiarEmpresa(Peticion p) {
        Usuario destino = sesiones.cambiarEmpresa(p.token(), p.cuerpo().get("empresa"));
        return Respuesta.json(JsonMapper.mensaje("Ahora estás trabajando en «" + destino.getEmpresa().getNombre()
                + "» como " + destino.getRol().toLowerCase() + ".", JsonMapper.usuario(destino, true)));
    }

    private Respuesta yo(Peticion p) {
        Usuario usuario = sesiones.obtenerUsuario(p.token());
        if (usuario != null) {
            return Respuesta.json(JsonMapper.usuario(usuario, true));
        }
        return Respuesta.json(new JsonObjeto().logico("pendiente", true)
                .crudo("cuenta", JsonMapper.cuenta(p.cuenta())).toString());
    }

    private Respuesta estado(Peticion p) {
        return Respuesta.json(new JsonObjeto()
                .texto("status", "ok")
                .texto("servidor", "Java")
                .texto("empresa", autenticacion.getNombreEmpresa())
                .numero("ahoraEpoch", autenticacion.ahoraEpochMs())
                .texto("zona", autenticacion.zonaId())
                .logico("demo", modoDemo)
                .logico("demoPrivada", demoPrivada)
                .toString());
    }

    private Respuesta iniciarSesion(Peticion p) {
        if (!permitirIngreso) {
            throw new PermisoDenegadoException("En la demostración privada se entra con la clave de demostración.");
        }
        String identificador = p.cuerpo().getOrDefault("identificador", p.cuerpo().get("cedula"));
        Ingreso ingreso = autenticacion.ingresar(identificador, p.cuerpo().get("clave"));
        if (ingreso.requiereDosPasos()) {
            return Respuesta.json(new JsonObjeto().logico("dosPasos", true).texto("desafio", dosPasos.crearDesafio(ingreso))
                    .toString());
        }
        return Respuesta.json(JsonMapper.sesion(sesiones.iniciarSesion(ingreso), ingreso));
    }

    private Respuesta completarDosPasos(Peticion p) {
        Ingreso ingreso = dosPasos.resolverDesafio(p.cuerpo().get("desafio"), p.cuerpo().get("codigo"));
        return Respuesta.json(JsonMapper.sesion(sesiones.iniciarSesion(ingreso), ingreso));
    }

    private Respuesta cerrarSesion(Peticion p) {
        sesiones.cerrarSesion(p.token());
        return Respuesta.json(JsonMapper.ok());
    }
}
