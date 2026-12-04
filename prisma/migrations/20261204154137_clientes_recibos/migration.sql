-- CreateTable
CREATE TABLE "clientes" (
    "id_cliente" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "apellido_paterno" VARCHAR(100) NOT NULL,
    "apellido_materno" VARCHAR(100),
    "direccion" VARCHAR(100),
    "telefono" VARCHAR(20),
    "referencias" VARCHAR(100),
    "tel_referencia" VARCHAR(100),
    "curp" VARCHAR(18),
    "ine" VARCHAR(100),

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id_cliente")
);

-- CreateTable
CREATE TABLE "c_estatus_pago" (
    "id_estatus_pago" SERIAL NOT NULL,
    "descripcion" VARCHAR(100) NOT NULL,

    CONSTRAINT "c_estatus_pago_pkey" PRIMARY KEY ("id_estatus_pago")
);

-- CreateTable
CREATE TABLE "c_estatus_recibo" (
    "id_estatus_recibo" SERIAL NOT NULL,
    "descripcion" VARCHAR(100) NOT NULL,

    CONSTRAINT "c_estatus_recibo_pkey" PRIMARY KEY ("id_estatus_recibo")
);

-- CreateTable
CREATE TABLE "c_tipo_plan" (
    "id_tipo_plan" SERIAL NOT NULL,
    "descripcion" VARCHAR(100) NOT NULL,

    CONSTRAINT "c_tipo_plan_pkey" PRIMARY KEY ("id_tipo_plan")
);

-- CreateTable
CREATE TABLE "c_planes_renta" (
    "id_plan_renta" SERIAL NOT NULL,
    "desc_plan" VARCHAR(100) NOT NULL,
    "numero_recibos" INTEGER NOT NULL,
    "costo_plan" DECIMAL(10,2) NOT NULL,
    "descuento" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "id_tipo_plan" INTEGER NOT NULL,

    CONSTRAINT "c_planes_renta_pkey" PRIMARY KEY ("id_plan_renta")
);

-- CreateTable
CREATE TABLE "c_recibos" (
    "id_recibo" SERIAL NOT NULL,
    "fecha_contrato" DATE NOT NULL,
    "fecha_vencimiento" DATE NOT NULL,
    "costo_total_pagar" DECIMAL(10,2) NOT NULL,
    "id_plan_renta" INTEGER NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "id_estatus_recibo" INTEGER NOT NULL,
    "id_usuario" TEXT NOT NULL,

    CONSTRAINT "c_recibos_pkey" PRIMARY KEY ("id_recibo")
);

-- CreateTable
CREATE TABLE "d_recibos" (
    "id_d_recibo" SERIAL NOT NULL,
    "id_recibo" INTEGER NOT NULL,
    "fecha_pago" DATE,
    "id_estatus_pago" INTEGER NOT NULL,
    "total_a_pagar" DECIMAL(10,2) NOT NULL,
    "id_usuario" TEXT NOT NULL,

    CONSTRAINT "d_recibos_pkey" PRIMARY KEY ("id_d_recibo")
);

-- CreateIndex
CREATE INDEX "c_recibos_id_cliente_idx" ON "c_recibos"("id_cliente");

-- CreateIndex
CREATE INDEX "d_recibos_id_recibo_idx" ON "d_recibos"("id_recibo");

-- AddForeignKey
ALTER TABLE "c_planes_renta" ADD CONSTRAINT "c_planes_renta_id_tipo_plan_fkey" FOREIGN KEY ("id_tipo_plan") REFERENCES "c_tipo_plan"("id_tipo_plan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c_recibos" ADD CONSTRAINT "c_recibos_id_plan_renta_fkey" FOREIGN KEY ("id_plan_renta") REFERENCES "c_planes_renta"("id_plan_renta") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c_recibos" ADD CONSTRAINT "c_recibos_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c_recibos" ADD CONSTRAINT "c_recibos_id_estatus_recibo_fkey" FOREIGN KEY ("id_estatus_recibo") REFERENCES "c_estatus_recibo"("id_estatus_recibo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c_recibos" ADD CONSTRAINT "c_recibos_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "d_recibos" ADD CONSTRAINT "d_recibos_id_recibo_fkey" FOREIGN KEY ("id_recibo") REFERENCES "c_recibos"("id_recibo") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "d_recibos" ADD CONSTRAINT "d_recibos_id_estatus_pago_fkey" FOREIGN KEY ("id_estatus_pago") REFERENCES "c_estatus_pago"("id_estatus_pago") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "d_recibos" ADD CONSTRAINT "d_recibos_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
