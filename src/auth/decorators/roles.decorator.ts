import { SetMetadata } from '@nestjs/common';
import type { PapelProfissional } from '../auth.types';

export type CargoAutorizado = 'CIDADAO' | 'PROFISSIONAL' | PapelProfissional;

export const ROLES_METADATA_KEY = 'allowed-roles';

export const Roles = (...roles: CargoAutorizado[]) =>
  SetMetadata(ROLES_METADATA_KEY, roles);
