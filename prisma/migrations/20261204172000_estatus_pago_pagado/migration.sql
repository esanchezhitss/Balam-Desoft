-- El estatus de un pago cobrado es PAGADO; TERMINADO queda solo para el estatus del recibo
INSERT INTO "c_estatus_pago" ("descripcion")
SELECT 'PAGADO' WHERE NOT EXISTS (SELECT 1 FROM "c_estatus_pago" WHERE "descripcion" = 'PAGADO');

UPDATE "d_recibos" SET "id_estatus_pago" = (SELECT MIN("id_estatus_pago") FROM "c_estatus_pago" WHERE "descripcion" = 'PAGADO')
WHERE "id_estatus_pago" IN (SELECT "id_estatus_pago" FROM "c_estatus_pago" WHERE "descripcion" = 'TERMINADO');

DELETE FROM "c_estatus_pago" WHERE "descripcion" = 'TERMINADO';
