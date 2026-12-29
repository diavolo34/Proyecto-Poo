package construtrack.controlador.web;

import construtrack.modelo.Cuenta;
import construtrack.modelo.Gerente;
import construtrack.modelo.Usuario;
import construtrack.servicio.Ingreso;
import construtrack.servicio.ServicioRegistro;

public class ControladorRegistro implements ControladorWeb {
    private final ServicioRegistro registro;
    private final GestorSesiones sesiones;

    public ControladorRegistro(ServicioRegistro registro, GestorSesiones sesiones) {
        this.registro = registro;
        this.sesiones = sesiones;
    }

    @Override
    public void registrarRutas(Enrutador enrutador) {
        enrutador.post("/api/registro", this::registrar)
                .post("/api/unirse", this::unirse)
                .post("/api/empresas", this::crearEmpresa)
                .post("/api/empresas/eliminar", this::eliminarEmpresa)
                .post("/api/verificacion", this::confirmarCorreo)
                .post("/api/verificacion/reenviar", this::reenviarCodigo);
    }

    private Respuesta confirmarCorreo(Peticion p) {
        Cuenta cuenta = p.cuenta();
        Usuario usuario = registro.confirmarCorreo(cuenta, p.cuerpo().get("codigo"));
        String mensaje = usuario != null && usuario.getRol().equals(Gerente.ROL)
                ? "¡Correo confirmado! Tu empresa «" + usuario.getEmpresa().getNombre() + "» está lista."
                : "¡Correo confirmado!";
        return Respuesta.json(new JsonObjeto().texto("mensaje", mensaje)
                .crudo("cuenta", JsonMapper.cuenta(cuenta))
                .crudo("usuario", usuario == null ? "null" : JsonMapper.usuario(usuario, true)).toString());
    }

    private Respuesta reenviarCodigo(Peticion p) {
        registro.reenviarCodigo(p.cuenta());
        return Respuesta.json(new JsonObjeto().texto("mensaje", "Te enviamos un código nuevo. Revisa tu correo y la carpeta de spam.")
                .toString());
    }

    private Respuesta registrar(Peticion p) {
        Cuenta cuenta = registro.registrar(p.cuerpo(Peticion.TAMANO_MAXIMO_FOTO_PERFIL));
        Ingreso ingreso = new Ingreso(cuenta, cuenta.getUsuario());
        return Respuesta.creado(JsonMapper.sesion(sesiones.iniciarSesion(ingreso), ingreso));
    }

    private Cuenta exigirCuentaParaMultiempresa(Peticion p) {
        Cuenta cuenta = sesiones.obtenerCuenta(p.token());
        if (cuenta != null) {
            return cuenta;
        }
        if (sesiones.obtenerUsuario(p.token()) != null) {
            throw new construtrack.modelo.excepciones.PermisoDenegadoException(
                    "Para crear o unirte a varias empresas debes iniciar sesión con una cuenta de correo registrada.");
        }
        throw new SesionRequeridaException();
    }

    private Respuesta unirse(Peticion p) {
        Usuario usuario = registro.unirse(exigirCuentaParaMultiempresa(p), p.cuerpo().get("codigo"));
        sesiones.seleccionarEmpresa(p.token(), usuario.getEmpresa().getNombre());
        return Respuesta.json(JsonMapper.mensaje("¡Te damos la bienvenida a " + usuario.getEmpresa().getNombre()
                + "! Ya eres " + usuario.getRol().toLowerCase() + ".", JsonMapper.usuario(usuario, true)));
    }

    private Respuesta crearEmpresa(Peticion p) {
        java.util.Map<String, String> c = p.cuerpo();
        Usuario gerente = registro.crearEmpresa(exigirCuentaParaMultiempresa(p), c.get("nombre"), c.get("codigoReferido"));
        sesiones.seleccionarEmpresa(p.token(), gerente.getEmpresa().getNombre());
        boolean exenta = gerente.getEmpresa().getSuscripcion().esExenta();
        String msg = exenta
                ? ("Tu empresa «" + gerente.getEmpresa().getNombre() + "» está lista con licencia propia exenta de cobro.")
                : ("Tu empresa «" + gerente.getEmpresa().getNombre() + "» fue registrada. AteStackDev revisará tu solicitud de mes gratuito o puedes activar un plan.");
        return Respuesta.creado(JsonMapper.mensaje(msg, JsonMapper.usuario(gerente, true)));
    }

    private Respuesta eliminarEmpresa(Peticion p) {
        Usuario actual = p.usuario();
        String nombreEliminada = actual.getEmpresa().getNombre();
        Cuenta cuenta = actual.getCuenta();
        Usuario siguiente = registro.eliminarEmpresa(
                actual,
                p.cuerpo().get("empresa"),
                p.cuerpo().get("confirmacion"),
                p.cuerpo().get("clave"),
                p.cuerpo().get("codigo"));
        if (siguiente != null && siguiente.getEmpresa() != null) {
            sesiones.seleccionarEmpresa(p.token(), siguiente.getEmpresa().getNombre());
        } else if (cuenta == null) {
            sesiones.cerrarSesion(p.token());
        } else {
            sesiones.seleccionarEmpresa(p.token(), null);
        }
        return Respuesta.json(new JsonObjeto()
                .texto("mensaje", "La empresa «" + nombreEliminada + "» fue eliminada de forma permanente.")
                .logico("pendiente", siguiente == null)
                .crudo("cuenta", cuenta == null ? "null" : JsonMapper.cuenta(cuenta))
                .crudo("usuario", siguiente == null ? "null" : JsonMapper.usuario(siguiente, true))
                .toString());
    }
}
