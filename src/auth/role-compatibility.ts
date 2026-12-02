import type { PapelProfissional, TipoTenant } from './auth.types';

export function roleMatchesTenant(
  papel: PapelProfissional,
  tipoTenant: TipoTenant,
): boolean {
  return (
    (papel === 'GESTOR' && tipoTenant === 'SECRETARIA') ||
    ((papel === 'ADMIN_UNIDADE' || papel === 'ATENDENTE') &&
      tipoTenant === 'UNIDADE')
  );
}
