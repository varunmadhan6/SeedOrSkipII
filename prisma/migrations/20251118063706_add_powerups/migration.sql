-- CreateEnum
CREATE TYPE "PowerUp" AS ENUM ('TRIPLE_DOWN', 'SYSTEM_ERROR', 'BACKGROUND_CHECK', 'SABOTAGE', 'ANGEL_INVESTOR');

-- AlterTable
ALTER TABLE "Investment" ADD COLUMN     "powerupUsed" "PowerUp";

-- AlterTable
ALTER TABLE "Startup" ADD COLUMN     "founderFact" TEXT;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "powerup" "PowerUp",
ADD COLUMN     "powerupUsed" BOOLEAN NOT NULL DEFAULT false;
