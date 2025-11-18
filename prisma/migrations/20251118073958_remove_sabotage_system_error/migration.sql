/*
  Warnings:

  - The values [SYSTEM_ERROR,SABOTAGE] on the enum `PowerUp` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PowerUp_new" AS ENUM ('TRIPLE_DOWN', 'BACKGROUND_CHECK', 'ANGEL_INVESTOR');
ALTER TABLE "Team" ALTER COLUMN "powerup" TYPE "PowerUp_new" USING ("powerup"::text::"PowerUp_new");
ALTER TABLE "Investment" ALTER COLUMN "powerupUsed" TYPE "PowerUp_new" USING ("powerupUsed"::text::"PowerUp_new");
ALTER TYPE "PowerUp" RENAME TO "PowerUp_old";
ALTER TYPE "PowerUp_new" RENAME TO "PowerUp";
DROP TYPE "PowerUp_old";
COMMIT;
