# ConstruTrack · proyecto NetBeans

Proyecto Java SE (Ant) sin dependencias externas. La clase principal es `construtrack.App`.

## Ejecutar

1. Abrir esta carpeta en NetBeans (`File → Open Project…`).
2. **Run** (F6). Se abre la ventana de escritorio y el servidor queda en http://localhost:8080
   (portada en `/`, sistema en `/app.html`).
3. Los datos se guardan en `datos_construtrack.txt` (en esta carpeta). Si lo borras, el sistema vuelve a empezar vacío (o con los datos de ejemplo si arrancas con `--demo`).

Variables de entorno opcionales: `PORT` (puerto, 8080), `DATOS` (archivo de datos) y `CORS_ORIGEN` (dominios autorizados,
separados por coma). Argumento `--sin-ventana` para levantar solo el servidor.

## Pruebas

`test/construtrack/` contiene 112 pruebas JUnit 5. En NetBeans: *Test Project* (Alt+F6). JUnit 5 viene incluido en
`lib/junit-platform-console-standalone-1.10.2.jar`, así que no hace falta instalar la biblioteca en NetBeans.
Por terminal (con Ant): `ant test`.

## Sin NetBeans

`dist/ConstruTrack.jar` ya va compilado. Con Java 17 o superior: doble clic en `Ejecutar.bat`
(o `Ejecutar_demo.bat` para entrar con los datos de ejemplo), o `java -jar dist/ConstruTrack.jar`.

## Paquetes

| Paquete | Contenido |
|---------|-----------|
| `construtrack` | `App`: arma las dependencias y arranca las dos vistas |
| `modelo` | `Usuario` (abstracta), `Empleado`, `Supervisor`, `Gerente`, `Area`, `Horario`, `Historial`, `RegistroAsistencia`, `Plataforma`, `Empresa`, `Obra` (proyecto) y `RetrasoObra`, `Catalogo` (puestos), `Periodo`, `Cuenta`, `Invitacion` y `CodigoInvitacion` (código de registro), `Firma`, `Estadisticas` |
| `modelo.novedades` | `Novedad` (abstracta) → `Licencia` (permiso laboral, reposo médico) y `ReporteObra` (retardo, inasistencia, accidente), `Justificable`, `FabricaNovedades` |
| `modelo.talento` · `modelo.inventario` | `Egreso`, `Expediente` · `Inventario`, `Articulo`, `Asignacion` |
| `modelo.alertas` | `ReglaAlerta` y 4 reglas, `Alerta`, `MonitorSupervision` |
| `modelo.reportes` | `Reporte` (Template Method) y 3 reportes, `Documento`, `FormateadorReporte` (CSV y texto) |
| `modelo.excepciones` | Errores del negocio (dato inválido, permiso denegado, no encontrado, operación inválida…) |
| `servicio` | Casos de uso: autenticación, asistencia, personal, áreas, permisos y reportes, proyectos, talento humano, inventario, archivos, supervisión, registro y códigos de registro |
| `persistencia` | `LectorDatos`, `EscritorDatos`, `RepositorioTexto`, `Almacen` (`AlmacenArchivo`, `AlmacenUpstash`), `RepositorioMemoria`, `GeneradorDatosPrueba` |
| `controlador.swing` | Una `Controladora` por pantalla y `AplicacionSwing` |
| `controlador.web` | `ServidorWeb`, `ManejadorApi`, `Enrutador`, controladores por recurso, `JsonMapper` |
| `vista.swing` | `Tema`, ventanas, paneles, diálogos y gráfico de barras |
| `vista/web` | `index.html` (portada), `app.html` (sistema), `css/estilos.css`, `js/` |
