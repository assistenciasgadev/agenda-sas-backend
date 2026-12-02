import type { Request } from 'express';

export type PapelProfissional = 'GESTOR' | 'ADMIN_UNIDADE' | 'ATENDENTE';

export type TipoTenant = 'SECRETARIA' | 'UNIDADE';

export interface EscopoProfissional {
  id: string;
  tenantId: string;
  papel: PapelProfissional;
  tipoTenant: TipoTenant;
}

export type PrincipalAutenticado =
  | {
      tipo: 'CIDADAO';
      sub: string;
      cidadaoId: string;
    }
  | {
      tipo: 'PROFISSIONAL';
      sub: string;
      profissionalId: string;
      vinculo?: EscopoProfissional;
    };

export interface RequisicaoAutenticada extends Request {
  principal?: PrincipalAutenticado;
}
