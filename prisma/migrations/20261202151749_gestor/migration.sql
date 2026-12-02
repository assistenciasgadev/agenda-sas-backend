/*
  Warnings:

  - The values [GESTOR_SAS] on the enum `PapelProfissional` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PapelProfissional_new" AS ENUM ('GESTOR', 'ADMIN_UNIDADE', 'ATENDENTE');
ALTER TABLE "VinculoProfissional" ALTER COLUMN "papel" TYPE "PapelProfissional_new" USING ("papel"::text::"PapelProfissional_new");
ALTER TYPE "PapelProfissional" RENAME TO "PapelProfissional_old";
ALTER TYPE "PapelProfissional_new" RENAME TO "PapelProfissional";
DROP TYPE "public"."PapelProfissional_old";
COMMIT;
