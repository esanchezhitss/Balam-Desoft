-- Marca como TERMINADO los recibos cuyos pagos (no cancelados) ya están todos TERMINADOS
UPDATE "c_recibos" SET "id_estatus_recibo" = (SELECT MIN("id_estatus_recibo") FROM "c_estatus_recibo" WHERE "descripcion" = 'TERMINADO')
WHERE "id_estatus_recibo" <> (SELECT MIN("id_estatus_recibo") FROM "c_estatus_recibo" WHERE "descripcion" = 'CANCELADO')
AND EXISTS (
  SELECT 1 FROM "d_recibos" d JOIN "c_estatus_pago" e ON e."id_estatus_pago" = d."id_estatus_pago"
  WHERE d."id_recibo" = "c_recibos"."id_recibo" AND e."descripcion" <> 'CANCELADO'
)
AND NOT EXISTS (
  SELECT 1 FROM "d_recibos" d JOIN "c_estatus_pago" e ON e."id_estatus_pago" = d."id_estatus_pago"
  WHERE d."id_recibo" = "c_recibos"."id_recibo" AND e."descripcion" NOT IN ('CANCELADO', 'TERMINADO')
);
