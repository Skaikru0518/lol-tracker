-- AlterTable
ALTER TABLE "LadderName" ADD COLUMN     "championIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "enrichedAt" TIMESTAMP(3),
ADD COLUMN     "role" TEXT,
ADD COLUMN     "roleShare" INTEGER;
