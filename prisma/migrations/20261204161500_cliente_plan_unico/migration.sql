-- CreateIndex
CREATE UNIQUE INDEX "c_recibos_id_cliente_id_plan_renta_key" ON "c_recibos"("id_cliente", "id_plan_renta");
