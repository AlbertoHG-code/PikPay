CREATE SCHEMA IF NOT EXISTS pagoexpress;
SET search_path TO pagoexpress, public;

CREATE TABLE usuarios (
    id                uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre            varchar(120) NOT NULL,
    email             varchar(254) NOT NULL,
    telefono          varchar(13)  NOT NULL
                      CONSTRAINT ck_usuarios_telefono CHECK (telefono ~ '^\+52[0-9]{10}$'),
    password_hash     varchar(100) NOT NULL,           -- BCrypt
    intentos_fallidos smallint     NOT NULL DEFAULT 0
                      CONSTRAINT ck_usuarios_intentos CHECK (intentos_fallidos >= 0),
    bloqueado_hasta   timestamptz,
    activo            boolean      NOT NULL DEFAULT true,
    creado_en         timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_usuarios_email ON usuarios (lower(email));


CREATE TABLE sesiones (
    id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id         uuid        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    refresh_token_hash char(64)    NOT NULL UNIQUE,
    expira_en          timestamptz NOT NULL,
    revocado_en        timestamptz,
    creado_en          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_sesiones_vigencia CHECK (expira_en > creado_en)
);
CREATE INDEX ix_sesiones_usuario ON sesiones (usuario_id);

CREATE TABLE dispositivos (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    fcm_token  text        NOT NULL UNIQUE,
    plataforma varchar(10) NOT NULL
               CONSTRAINT ck_dispositivos_plataforma CHECK (plataforma IN ('ANDROID', 'IOS')),
    creado_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_dispositivos_usuario ON dispositivos (usuario_id);

CREATE TABLE cuentas_bancarias (
    id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id       uuid        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    alias            varchar(60) NOT NULL,
    titular          varchar(120) NOT NULL,
    tipo_titular     varchar(8)  NOT NULL DEFAULT 'PERSON'
                     CONSTRAINT ck_cuentas_tipo CHECK (tipo_titular IN ('PERSON', 'BUSINESS')),
    clabe            char(18)    NOT NULL UNIQUE
                     CONSTRAINT ck_cuentas_clabe CHECK (clabe ~ '^[0-9]{18}$'),
    token_proveedor  varchar(40) UNIQUE,               -- nulo hasta que Pey responde
    codi_status      varchar(10) NOT NULL DEFAULT 'PENDING'
                     CONSTRAINT ck_cuentas_status
                     CHECK (codi_status IN ('PENDING', 'PROCESSING', 'ACTIVE', 'ERROR')),
    codi_error       text,
    creado_en        timestamptz NOT NULL DEFAULT now(),
    actualizado_en   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_cuentas_id_usuario UNIQUE (id, usuario_id)   -- para la FK compuesta de cobros
);
CREATE INDEX ix_cuentas_usuario ON cuentas_bancarias (usuario_id);

CREATE TABLE cobros (
    id                 uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    cobrador_id        uuid          NOT NULL REFERENCES usuarios (id),
    cuenta_bancaria_id uuid          NOT NULL,
    monto              numeric(12,2) NOT NULL
                       CONSTRAINT ck_cobros_monto CHECK (monto > 0 AND monto <= 1000000),
    concepto           varchar(40)   NOT NULL,         -- límite de Pey
    num_referencia     varchar(7)    NOT NULL
                       CONSTRAINT ck_cobros_numref CHECK (num_referencia ~ '^[0-9]{1,7}$'),
    estado             varchar(10)   NOT NULL DEFAULT 'PENDIENTE'
                       CONSTRAINT ck_cobros_estado
                       CHECK (estado IN ('PENDIENTE', 'EN_PROCESO', 'PAGADO', 'EXPIRADO', 'CANCELADO')),
    codigo_corto       char(6)
                       CONSTRAINT ck_cobros_codigo CHECK (codigo_corto ~ '^[0-9]{6}$'),
    token_nfc          varchar(64)   UNIQUE,
    qr_codi_id         varchar(40)   UNIQUE,           -- IDC de Banxico/Pey
    qr_string          text,
    expira_en          timestamptz   NOT NULL,
    creado_en          timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT ck_cobros_vigencia CHECK (expira_en > creado_en),
    CONSTRAINT fk_cobros_cuenta_del_cobrador
        FOREIGN KEY (cuenta_bancaria_id, cobrador_id)
        REFERENCES cuentas_bancarias (id, usuario_id)
);
CREATE INDEX ix_cobros_cobrador ON cobros (cobrador_id, creado_en DESC);
CREATE INDEX ix_cobros_vigentes ON cobros (expira_en) WHERE estado IN ('PENDIENTE', 'EN_PROCESO');
-- Un código corto solo es único mientras el cobro siga vigente.
CREATE UNIQUE INDEX uq_cobros_codigo_vigente ON cobros (codigo_corto)
    WHERE estado IN ('PENDIENTE', 'EN_PROCESO');

CREATE TABLE transacciones (
    id                     uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    cobro_id               uuid          NOT NULL REFERENCES cobros (id),
    pagador_id             uuid          REFERENCES usuarios (id) ON DELETE SET NULL,
    metodo                 varchar(14)   NOT NULL
                           CONSTRAINT ck_trans_metodo CHECK (metodo IN ('QR', 'CODIGO_CORTO', 'NFC')),
    monto                  numeric(12,2) NOT NULL CONSTRAINT ck_trans_monto CHECK (monto > 0),
    estado                 varchar(15)   NOT NULL
                           CONSTRAINT ck_trans_estado
                           CHECK (estado IN ('EN_AUTORIZACION', 'COMPLETADA', 'RECHAZADA', 'DUPLICADA')),
    id_transaccion_externa varchar(64)   UNIQUE,       -- transactionId de Pey
    clave_rastreo          varchar(40),
    clave_idempotencia     varchar(64)   NOT NULL UNIQUE,
    creado_en              timestamptz   NOT NULL DEFAULT now(),
    pagado_en              timestamptz,
    CONSTRAINT ck_trans_fecha_pago
        CHECK ((estado IN ('COMPLETADA', 'DUPLICADA')) = (pagado_en IS NOT NULL))
);
CREATE INDEX ix_trans_cobro   ON transacciones (cobro_id);
CREATE INDEX ix_trans_pagador ON transacciones (pagador_id, pagado_en DESC);
CREATE UNIQUE INDEX uq_trans_completada ON transacciones (cobro_id) WHERE estado = 'COMPLETADA';
CREATE UNIQUE INDEX uq_trans_push_activo ON transacciones (cobro_id) WHERE estado = 'EN_AUTORIZACION';
CREATE FUNCTION fn_validar_transaccion() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_monto    numeric(12,2);
    v_cobrador uuid;
BEGIN
    SELECT monto, cobrador_id INTO v_monto, v_cobrador
      FROM pagoexpress.cobros WHERE id = NEW.cobro_id;

    IF NEW.monto <> v_monto THEN
        RAISE EXCEPTION 'El monto de la transacción (%) no coincide con el del cobro (%)',
            NEW.monto, v_monto USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.pagador_id IS NOT NULL AND NEW.pagador_id = v_cobrador THEN
        RAISE EXCEPTION 'El pagador no puede ser el mismo que el cobrador'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END $$;

CREATE TRIGGER trg_validar_transaccion
    BEFORE INSERT OR UPDATE OF monto, cobro_id, pagador_id ON transacciones
    FOR EACH ROW EXECUTE FUNCTION fn_validar_transaccion();

CREATE TABLE notificaciones (
    id           uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id   uuid         NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    cobro_id     uuid         REFERENCES cobros (id) ON DELETE SET NULL,
    titulo       varchar(80)  NOT NULL,
    mensaje      varchar(255) NOT NULL,
    estado_envio varchar(10)  NOT NULL DEFAULT 'PENDIENTE'
                 CONSTRAINT ck_notif_estado CHECK (estado_envio IN ('PENDIENTE', 'ENVIADA', 'FALLIDA')),
    creado_en    timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX ix_notif_usuario ON notificaciones (usuario_id, creado_en DESC);
CREATE INDEX ix_notif_pendientes ON notificaciones (creado_en) WHERE estado_envio = 'PENDIENTE';

CREATE TABLE webhook_eventos (
    webhook_id   varchar(100) PRIMARY KEY,
    tipo         varchar(60)  NOT NULL,
    payload      jsonb        NOT NULL,
    recibido_en  timestamptz  NOT NULL DEFAULT now(),
    procesado_en timestamptz,
    error        text
);
CREATE INDEX ix_webhook_pendientes ON webhook_eventos (recibido_en) WHERE procesado_en IS NULL;

CREATE TABLE bitacora (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid        REFERENCES usuarios (id) ON DELETE SET NULL,
    tipo       varchar(11) NOT NULL
               CONSTRAINT ck_bitacora_tipo CHECK (tipo IN ('AUDITORIA', 'INTEGRACION')),
    accion     varchar(60) NOT NULL,
    request_id varchar(64),                            -- requestId de Pey
    detalle    jsonb       NOT NULL DEFAULT '{}'::jsonb,
    creado_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_bitacora_tipo_fecha ON bitacora (tipo, creado_en DESC);
CREATE INDEX ix_bitacora_usuario ON bitacora (usuario_id, creado_en DESC);

CREATE VIEW v_movimientos AS
SELECT t.pagador_id  AS usuario_id,
       'PAGO'::text  AS tipo,
       t.id          AS transaccion_id,
       -t.monto      AS importe,
       c.concepto,
       t.metodo,
       t.pagado_en   AS fecha
  FROM transacciones t
  JOIN cobros c ON c.id = t.cobro_id
 WHERE t.estado = 'COMPLETADA' AND t.pagador_id IS NOT NULL
UNION ALL
SELECT c.cobrador_id,
       'COBRO'::text,
       t.id,
       t.monto,
       c.concepto,
       t.metodo,
       t.pagado_en
  FROM transacciones t
  JOIN cobros c ON c.id = t.cobro_id
 WHERE t.estado = 'COMPLETADA';

CREATE VIEW v_ventas_diarias AS
SELECT c.cobrador_id,
       (t.pagado_en AT TIME ZONE 'America/Mexico_City')::date AS dia,
       t.metodo,
       count(*)       AS num_pagos,
       sum(t.monto)   AS total
  FROM transacciones t
  JOIN cobros c ON c.id = t.cobro_id
 WHERE t.estado = 'COMPLETADA'
 GROUP BY c.cobrador_id, dia, t.metodo;
