-- =====================================================================
--  PAGO EXPRESS — V4: reglas tomadas de la migración de Supabase de Erick
--  (PikPay/supabase/migrations/20261215000000_pikpay_base.sql), adaptadas
--  a este esquema. El esquema oficial sigue siendo el de V1–V3.
--
--  Ya existían en V1–V3 y no se repiten aquí:
--    · código corto único solo mientras está vigente (ux_ident_valor_activo)
--    · un solo pago vigente o completado por cobro (ux_tx_un_pago_vigente_por_cobro)
--    · el importe de la transacción debe coincidir con el del cobro (fn_validar_transaccion)
--    · resumen diario de ventas (v_ventas_diarias_comercio)
-- =====================================================================
SET search_path TO pagoexpress;

-- ---------------------------------------------------------------------
-- 1. Tope absoluto por cobro: $1,000,000.00 MXN.
--    Cada comercio puede tener un máximo menor (comercios.monto_maximo_cobro).
-- ---------------------------------------------------------------------
ALTER TABLE cobros
    ADD CONSTRAINT ck_cobros_importe_maximo CHECK (importe <= 1000000);

-- ---------------------------------------------------------------------
-- 2. Nadie puede pagar un cobro de su propio comercio (propietario u
--    operador activo). La validación también corre al cambiar el importe,
--    el cobro o el pagador, no solo al insertar.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_transaccion()
RETURNS TRIGGER AS $$
DECLARE
    v_importe     NUMERIC(12,2);
    v_comercio_id UUID;
    v_metodo      VARCHAR(20);
    v_cobro_id    UUID;
BEGIN
    SELECT importe, comercio_id INTO v_importe, v_comercio_id
      FROM cobros WHERE id = NEW.cobro_id;

    IF NEW.importe <> v_importe THEN
        RAISE EXCEPTION 'El importe de la transacción (%) no coincide con el del cobro (%)',
            NEW.importe, v_importe USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.identificador_id IS NOT NULL THEN
        SELECT metodo, cobro_id INTO v_metodo, v_cobro_id
          FROM identificadores_cobro WHERE id = NEW.identificador_id;
        IF v_cobro_id <> NEW.cobro_id OR v_metodo <> NEW.metodo_identificacion THEN
            RAISE EXCEPTION 'El identificador no corresponde al cobro o al método indicado'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- pagador_id es nulo cuando el QR se pagó desde la app de un banco
    IF NEW.pagador_id IS NOT NULL AND (
           EXISTS (SELECT 1 FROM comercios
                    WHERE id = v_comercio_id AND propietario_id = NEW.pagador_id)
        OR EXISTS (SELECT 1 FROM comercio_operadores
                    WHERE comercio_id = v_comercio_id AND usuario_id = NEW.pagador_id AND activo)
    ) THEN
        RAISE EXCEPTION 'El pagador no puede ser el propietario ni un operador del comercio que cobra'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = pagoexpress, pg_temp;

DROP TRIGGER tg_tx_validar ON transacciones;
CREATE TRIGGER tg_tx_validar
    BEFORE INSERT OR UPDATE OF importe, cobro_id, pagador_id ON transacciones
    FOR EACH ROW EXECUTE FUNCTION fn_validar_transaccion();

-- ---------------------------------------------------------------------
-- 3. Movimientos de cada usuario (pagos con signo negativo, cobros con
--    signo positivo). Útil para reportes y para consultar en Supabase.
--    Un cobro aparece para el propietario del comercio.
-- ---------------------------------------------------------------------
CREATE VIEW v_movimientos AS
SELECT  t.pagador_id           AS usuario_id,
        'PAGO'::text           AS tipo,
        t.id                   AS transaccion_id,
        c.id                   AS cobro_id,
        c.folio,
        co.nombre_comercial    AS contraparte,
        -t.importe             AS importe,
        c.concepto,
        t.metodo_identificacion AS metodo,
        t.fecha_finalizacion   AS fecha
FROM    transacciones t
JOIN    cobros    c  ON c.id  = t.cobro_id
JOIN    comercios co ON co.id = c.comercio_id
WHERE   t.estado = 'COMPLETADA' AND t.pagador_id IS NOT NULL
UNION ALL
SELECT  co.propietario_id,
        'COBRO'::text,
        t.id,
        c.id,
        c.folio,
        u.nombre || ' ' || u.apellidos,
        t.importe,
        c.concepto,
        t.metodo_identificacion,
        t.fecha_finalizacion
FROM    transacciones t
JOIN    cobros    c  ON c.id  = t.cobro_id
JOIN    comercios co ON co.id = c.comercio_id
LEFT JOIN usuarios u ON u.id  = t.pagador_id
WHERE   t.estado = 'COMPLETADA';
