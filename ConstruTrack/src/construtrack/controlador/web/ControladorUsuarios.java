package construtrack.controlador.web;

import construtrack.servicio.ServicioPersonal;
import construtrack.util.Json;

public class ControladorUsuarios implements ControladorWeb {
    private final ServicioPersonal personal;

    public ControladorUsuarios(ServicioPersonal personal) {
        this.personal = personal;
    }

    @Override
    public void registrarRutas(Enrutador enrutador) {
        enrutador.get("/api/personal/opciones", p -> {
                    p.usuario();
                    String supervisores = Json.lista(personal.listarSupervisores(p.usuario()), s -> new JsonObjeto()
                            .texto("cedula", s.getCedula()).texto("nombre", s.getNombre()).toString());
                    String obras = Json.lista(personal.listarObras(p.usuario()), o -> new JsonObjeto()
                            .texto("codigo", o.getCodigo()).texto("nombre", o.getNombre())
                            .logico("admitePersonal", o.admitePersonal()).toString());
                    return Respuesta.json(new JsonObjeto().crudo("supervisores", supervisores).crudo("obras", obras)
                            .crudo("catalogo", ControladorCatalogo.json(p.usuario().getEmpresa().getCatalogo()))
                            .crudo("areas", Json.lista(p.usuario().getEmpresa().listarAreas(), a -> new JsonObjeto()
                                    .texto("nombre", a.getNombre())
                                    .texto("supervisor", a.getSupervisor() == null ? null : a.getSupervisor().getNombre())
                                    .toString())).toString());
                })
                .get("/api/usuarios", p -> Respuesta.json(JsonMapper.usuarios(personal.listarVisibles(p.usuario()))))
                .post("/api/usuarios", p -> Respuesta.creado(
                        JsonMapper.usuario(personal.registrar(p.usuario(), p.cuerpo(Peticion.TAMANO_MAXIMO_FOTO_PERFIL)), false)))
                .get("/api/usuarios/{cedula}", p -> Respuesta.json(
                        JsonMapper.usuario(personal.ver(p.usuario(), p.parametro("cedula")), true,
                                !(p.usuario() instanceof construtrack.modelo.Empleado))))
                .put("/api/usuarios/{cedula}", p -> Respuesta.json(
                        JsonMapper.usuario(personal.actualizar(p.usuario(), p.parametro("cedula"),
                                p.cuerpo(Peticion.TAMANO_MAXIMO_FOTO_PERFIL)), false)))
                .put("/api/perfil/foto", p -> {
                    construtrack.modelo.Cuenta cuenta = p.cuentaOpcional();
                    construtrack.modelo.Usuario usuario = p.usuarioOpcional();
                    if (cuenta == null && usuario == null) {
                        throw new SesionRequeridaException();
                    }
                    String foto = personal.actualizarFotoPropia(
                            cuenta, usuario, p.cuerpo(Peticion.TAMANO_MAXIMO_FOTO_PERFIL).get("foto"));
                    return Respuesta.json(new JsonObjeto()
                            .texto("mensaje", foto == null ? "Fotografía eliminada de tu perfil." : "Fotografía de perfil actualizada.")
                            .texto("foto", foto)
                            .crudo("cuenta", cuenta == null ? "null" : JsonMapper.cuenta(cuenta))
                            .crudo("usuario", usuario == null ? "null" : JsonMapper.usuario(usuario, true))
                            .toString());
                });
    }
}
