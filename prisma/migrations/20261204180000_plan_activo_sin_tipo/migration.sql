-- AlterTable
ALTER TABLE "c_planes_renta" ADD COLUMN "activo" BOOLEAN NOT NULL DEFAULT true;

-- DropForeignKey
ALTER TABLE "c_planes_renta" DROP CONSTRAINT IF EXISTS "c_planes_renta_id_tipo_plan_fkey";

-- AlterTable
ALTER TABLE "c_planes_renta" DROP COLUMN "id_tipo_plan";

-- DropTable
DROP TABLE "c_tipo_plan";
