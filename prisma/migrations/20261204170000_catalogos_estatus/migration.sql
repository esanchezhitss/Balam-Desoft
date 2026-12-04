-- Catálogo de estatus de pago: PENDIENTE, CANCELADO, TERMINADO
INSERT INTO "c_estatus_pago" ("descripcion")
SELECT v FROM (VALUES ('PENDIENTE'), ('CANCELADO'), ('TERMINADO')) AS t(v)
WHERE NOT EXISTS (SELECT 1 FROM "c_estatus_pago" WHERE "descripcion" = t.v);

UPDATE "d_recibos" SET "id_estatus_pago" = (SELECT MIN("id_estatus_pago") FROM "c_estatus_pago" WHERE "descripcion" = 'PENDIENTE')
WHERE "id_estatus_pago" IN (SELECT "id_estatus_pago" FROM "c_estatus_pago" WHERE UPPER("descripcion") IN ('PENDIENTE', 'PENDIENTE POR TERMINAR') AND "descripcion" <> 'PENDIENTE');
UPDATE "d_recibos" SET "id_estatus_pago" = (SELECT MIN("id_estatus_pago") FROM "c_estatus_pago" WHERE "descripcion" = 'TERMINADO')
WHERE "id_estatus_pago" IN (SELECT "id_estatus_pago" FROM "c_estatus_pago" WHERE UPPER("descripcion") IN ('PAGADO', 'TERMINADO') AND "descripcion" <> 'TERMINADO');
UPDATE "d_recibos" SET "id_estatus_pago" = (SELECT MIN("id_estatus_pago") FROM "c_estatus_pago" WHERE "descripcion" = 'CANCELADO')
WHERE "id_estatus_pago" IN (SELECT "id_estatus_pago" FROM "c_estatus_pago" WHERE UPPER("descripcion") = 'CANCELADO' AND "descripcion" <> 'CANCELADO');

DELETE FROM "c_estatus_pago" WHERE "descripcion" NOT IN ('PENDIENTE', 'CANCELADO', 'TERMINADO')
AND NOT EXISTS (SELECT 1 FROM "d_recibos" d WHERE d."id_estatus_pago" = "c_estatus_pago"."id_estatus_pago");

-- Catálogo de estatus de recibo: CANCELADO, PENDIENTE, PAGADO, TERMINADO
INSERT INTO "c_estatus_recibo" ("descripcion")
SELECT v FROM (VALUES ('CANCELADO'), ('PENDIENTE'), ('PAGADO'), ('TERMINADO')) AS t(v)
WHERE NOT EXISTS (SELECT 1 FROM "c_estatus_recibo" WHERE "descripcion" = t.v);

UPDATE "c_recibos" SET "id_estatus_recibo" = (SELECT MIN("id_estatus_recibo") FROM "c_estatus_recibo" WHERE "descripcion" = 'PENDIENTE')
WHERE "id_estatus_recibo" IN (SELECT "id_estatus_recibo" FROM "c_estatus_recibo" WHERE UPPER("descripcion") IN ('PENDIENTE', 'ACTIVO') AND "descripcion" <> 'PENDIENTE');
UPDATE "c_recibos" SET "id_estatus_recibo" = (SELECT MIN("id_estatus_recibo") FROM "c_estatus_recibo" WHERE "descripcion" = 'PAGADO')
WHERE "id_estatus_recibo" IN (SELECT "id_estatus_recibo" FROM "c_estatus_recibo" WHERE UPPER("descripcion") IN ('PAGADO', 'ADELANTADO') AND "descripcion" <> 'PAGADO');
UPDATE "c_recibos" SET "id_estatus_recibo" = (SELECT MIN("id_estatus_recibo") FROM "c_estatus_recibo" WHERE "descripcion" = 'CANCELADO')
WHERE "id_estatus_recibo" IN (SELECT "id_estatus_recibo" FROM "c_estatus_recibo" WHERE UPPER("descripcion") = 'CANCELADO' AND "descripcion" <> 'CANCELADO');

DELETE FROM "c_estatus_recibo" WHERE "descripcion" NOT IN ('CANCELADO', 'PENDIENTE', 'PAGADO', 'TERMINADO')
AND NOT EXISTS (SELECT 1 FROM "c_recibos" r WHERE r."id_estatus_recibo" = "c_estatus_recibo"."id_estatus_recibo");
