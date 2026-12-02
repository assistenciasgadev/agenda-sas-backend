DROP INDEX IF EXISTS "ContaCidadao_login_key";
DROP INDEX IF EXISTS "ContaProfissional_emailLogin_key";

ALTER TABLE "ContaCidadao" DROP COLUMN IF EXISTS "login";
ALTER TABLE "ContaProfissional" DROP COLUMN IF EXISTS "emailLogin";
