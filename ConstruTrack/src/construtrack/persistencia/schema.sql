-- =============================================================================
-- ConstruTrack · Esquema Relacional Propio (PostgreSQL 14+)
-- Creado por AteStackDev (atestackdev@gmail.com)
-- Almacena todas las entidades operativas, asistencias GPS y archivos binarios.
-- =============================================================================

CREATE TABLE IF NOT EXISTS empresas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(160) NOT NULL UNIQUE,
    orden INTEGER NOT NULL DEFAULT 0,
    creada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS catalogo_puestos (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL,
    puesto VARCHAR(160) NOT NULL,
    PRIMARY KEY (empresa_id, puesto)
);

CREATE TABLE IF NOT EXISTS obras (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(64) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    ubicacion VARCHAR(240) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin_estimada DATE NOT NULL,
    latitud DOUBLE PRECISION,
    longitud DOUBLE PRECISION,
    radio_metros INTEGER NOT NULL DEFAULT 150,
    exige_codigo BOOLEAN NOT NULL DEFAULT FALSE,
    secreto_codigo VARCHAR(128),
    estado VARCHAR(32) NOT NULL,
    fecha_inicio_real DATE,
    fecha_conclusion DATE,
    orden INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (empresa_id, codigo)
);

CREATE TABLE IF NOT EXISTS usuarios (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    cedula VARCHAR(32) NOT NULL,
    rol VARCHAR(32) NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    clave_resumen TEXT NOT NULL,
    horario_dias VARCHAR(64) NOT NULL,
    hora_entrada TIME NOT NULL,
    hora_salida TIME NOT NULL,
    fecha_ingreso DATE,
    secreto_dos_pasos VARCHAR(128),
    respaldos_dos_pasos TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_egreso DATE,
    puesto VARCHAR(160),
    area_nombre VARCHAR(160),
    obra_codigo VARCHAR(64),
    supervisor_cedula VARCHAR(32),
    cuenta_correo VARCHAR(200),
    foto TEXT,
    orden INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (empresa_id, cedula),
    FOREIGN KEY (empresa_id, obra_codigo) REFERENCES obras(empresa_id, codigo) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS areas (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nombre VARCHAR(160) NOT NULL,
    supervisor_cedula VARCHAR(32),
    orden INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (empresa_id, nombre),
    FOREIGN KEY (empresa_id, supervisor_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS retrasos_obra (
    empresa_id INTEGER NOT NULL,
    obra_codigo VARCHAR(64) NOT NULL,
    id INTEGER NOT NULL,
    fecha TIMESTAMP NOT NULL,
    reportado_cedula VARCHAR(32),
    reportado_nombre VARCHAR(180),
    motivo TEXT NOT NULL,
    fin_anterior DATE NOT NULL,
    fin_nuevo DATE NOT NULL,
    revisado_cedula VARCHAR(32),
    revisado_nombre VARCHAR(180),
    fecha_revision TIMESTAMP,
    PRIMARY KEY (empresa_id, obra_codigo, id),
    FOREIGN KEY (empresa_id, obra_codigo) REFERENCES obras(empresa_id, codigo) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS archivos_binarios (
    id VARCHAR(128) PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    tipo VARCHAR(100) NOT NULL,
    datos BYTEA NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS archivos_metadatos (
    id VARCHAR(128) PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nombre VARCHAR(200) NOT NULL,
    tipo VARCHAR(100) NOT NULL,
    tamano BIGINT NOT NULL,
    fecha TIMESTAMP NOT NULL,
    subido_cedula VARCHAR(32),
    subido_nombre VARCHAR(180),
    cedula_persona VARCHAR(32),
    confidencial BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS registros_asistencia (
    id BIGSERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL,
    usuario_cedula VARCHAR(32) NOT NULL,
    orden INTEGER NOT NULL DEFAULT 0,
    fecha DATE NOT NULL,
    hora_entrada TIME NOT NULL,
    hora_salida TIME,
    tarde BOOLEAN NOT NULL,
    estado_extra VARCHAR(32) NOT NULL,
    verificacion VARCHAR(32) NOT NULL,
    motivo_verificacion TEXT NOT NULL DEFAULT '',
    lat_entrada DOUBLE PRECISION,
    lon_entrada DOUBLE PRECISION,
    prec_entrada DOUBLE PRECISION,
    lat_salida DOUBLE PRECISION,
    lon_salida DOUBLE PRECISION,
    prec_salida DOUBLE PRECISION,
    foto_entrada_id VARCHAR(128),
    direccion_entrada VARCHAR(255) NOT NULL DEFAULT '',
    nota_entrada VARCHAR(200) NOT NULL DEFAULT '',
    FOREIGN KEY (empresa_id, usuario_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS novedades (
    id INTEGER PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo_tipo VARCHAR(64) NOT NULL,
    afectado_cedula VARCHAR(32) NOT NULL,
    registrada_cedula VARCHAR(32),
    registrada_nombre VARCHAR(180),
    desde DATE NOT NULL,
    hasta DATE NOT NULL,
    descripcion TEXT NOT NULL,
    fecha_registro TIMESTAMP NOT NULL,
    estado VARCHAR(32) NOT NULL,
    revisada_cedula VARCHAR(32),
    revisada_nombre VARCHAR(180),
    nota TEXT NOT NULL DEFAULT '',
    fecha_revision TIMESTAMP,
    extras_texto TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (empresa_id, afectado_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS articulos_inventario (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(64) NOT NULL,
    categoria VARCHAR(64) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    marca VARCHAR(160) NOT NULL DEFAULT '',
    serie VARCHAR(160) NOT NULL DEFAULT '',
    cantidad INTEGER NOT NULL CHECK (cantidad >= 1),
    estado VARCHAR(64) NOT NULL,
    nota TEXT NOT NULL DEFAULT '',
    orden INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (empresa_id, codigo)
);

CREATE TABLE IF NOT EXISTS asignaciones_inventario (
    empresa_id INTEGER NOT NULL,
    id INTEGER NOT NULL,
    articulo_codigo VARCHAR(64) NOT NULL,
    persona_cedula VARCHAR(32),
    persona_nombre VARCHAR(180),
    cantidad INTEGER NOT NULL CHECK (cantidad >= 1),
    fecha TIMESTAMP NOT NULL,
    entregado_cedula VARCHAR(32),
    entregado_nombre VARCHAR(180),
    obra VARCHAR(200),
    devolucion_prevista DATE,
    nota TEXT NOT NULL DEFAULT '',
    fecha_devolucion TIMESTAMP,
    recibido_cedula VARCHAR(32),
    recibido_nombre VARCHAR(180),
    condicion VARCHAR(64),
    nota_devolucion TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (empresa_id, id),
    FOREIGN KEY (empresa_id, articulo_codigo) REFERENCES articulos_inventario(empresa_id, codigo) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS egresos_talento (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    id INTEGER NOT NULL,
    cedula VARCHAR(32) NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    rol VARCHAR(32) NOT NULL,
    puesto VARCHAR(160),
    area VARCHAR(160),
    fecha_ingreso DATE,
    tipo VARCHAR(32) NOT NULL,
    fecha DATE NOT NULL,
    motivo TEXT NOT NULL,
    registrado_cedula VARCHAR(32),
    registrado_nombre VARCHAR(180),
    fecha_registro TIMESTAMP NOT NULL,
    voucher_id VARCHAR(128) NOT NULL,
    carta_id VARCHAR(128),
    devolvio_equipos BOOLEAN NOT NULL,
    nota_equipos TEXT NOT NULL DEFAULT '',
    ficha_eliminada TIMESTAMP,
    expediente TEXT,
    PRIMARY KEY (empresa_id, id)
);

CREATE TABLE IF NOT EXISTS invitaciones (
    codigo VARCHAR(64) PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    rol VARCHAR(32) NOT NULL,
    supervisor_cedula VARCHAR(32),
    obra_codigo VARCHAR(64),
    creada_por_cedula VARCHAR(32) NOT NULL,
    creada TIMESTAMP NOT NULL,
    vence TIMESTAMP NOT NULL,
    estado VARCHAR(32) NOT NULL,
    usada_por_correo VARCHAR(200),
    usada TIMESTAMP,
    puesto VARCHAR(160),
    area VARCHAR(160),
    orden INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (empresa_id, supervisor_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id, creada_por_cedula) REFERENCES usuarios(empresa_id, cedula) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cuentas (
    correo VARCHAR(200) PRIMARY KEY,
    clave_resumen TEXT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    apellido VARCHAR(120) NOT NULL,
    documento VARCHAR(32) NOT NULL,
    telefono VARCHAR(64) NOT NULL,
    registrada TIMESTAMP NOT NULL,
    usuario_cedula VARCHAR(32),
    verificada BOOLEAN NOT NULL DEFAULT TRUE,
    foto TEXT,
    orden INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto TEXT;
ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS foto TEXT;

CREATE TABLE IF NOT EXISTS suscripciones_empresa (
    empresa_id INTEGER PRIMARY KEY REFERENCES empresas(id) ON DELETE CASCADE,
    plan VARCHAR(40) NOT NULL,
    estado VARCHAR(40) NOT NULL,
    ciclo VARCHAR(32) NOT NULL,
    fecha_inicio DATE,
    fecha_vencimiento DATE,
    cupos_extra INTEGER NOT NULL DEFAULT 0,
    prueba_gratis_usada BOOLEAN NOT NULL DEFAULT FALSE,
    codigo_referido_propio VARCHAR(64) NOT NULL,
    referido_por_codigo VARCHAR(64) NOT NULL DEFAULT '',
    bono_referido_otorgado BOOLEAN NOT NULL DEFAULT FALSE,
    meses_bono_referidos INTEGER NOT NULL DEFAULT 0,
    aprobada_por VARCHAR(200) NOT NULL DEFAULT '',
    nota_admin TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pagos_suscripcion (
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    id INTEGER NOT NULL,
    plan VARCHAR(40) NOT NULL,
    ciclo VARCHAR(32) NOT NULL,
    cupos_extra INTEGER NOT NULL DEFAULT 0,
    monto_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    metodo_pago VARCHAR(120) NOT NULL,
    referencia VARCHAR(160) NOT NULL,
    archivo_comprobante_id VARCHAR(128),
    nota_cliente TEXT NOT NULL DEFAULT '',
    codigo_referido_usado VARCHAR(64) NOT NULL DEFAULT '',
    fecha_solicitud TIMESTAMP NOT NULL,
    estado VARCHAR(32) NOT NULL,
    revisado_por VARCHAR(200) NOT NULL DEFAULT '',
    nota_revision TEXT NOT NULL DEFAULT '',
    fecha_revision TIMESTAMP,
    PRIMARY KEY (empresa_id, id)
);

CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_asistencia_usuario_fecha ON registros_asistencia(empresa_id, usuario_cedula, fecha);
CREATE INDEX IF NOT EXISTS idx_novedades_afectado ON novedades(empresa_id, afectado_cedula);
CREATE INDEX IF NOT EXISTS idx_archivos_empresa ON archivos_metadatos(empresa_id);
