import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequisicaoAutenticada } from '../auth.types';
import { ROLES_METADATA_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const handler = () => undefined;
  const controller = class {};
  const reflector = {
    getAllAndOverride: jest.fn(),
  };
  const guard = new RolesGuard(reflector as unknown as Reflector);

  function createContext(principal?: RequisicaoAutenticada['principal']) {
    const request = { principal } as RequisicaoAutenticada;
    return {
      getHandler: () => handler,
      getClass: () => controller,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows a professional with an allowed scoped role', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMIN_UNIDADE']);
    const context = createContext({
      tipo: 'PROFISSIONAL',
      sub: 'account-id',
      profissionalId: 'professional-id',
      vinculo: {
        id: 'link-id',
        tenantId: 'unit-id',
        papel: 'ADMIN_UNIDADE',
        tipoTenant: 'UNIDADE',
      },
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      ROLES_METADATA_KEY,
      [handler, controller],
    );
  });

  it('rejects a professional with a disallowed role', () => {
    reflector.getAllAndOverride.mockReturnValue(['GESTOR']);
    const context = createContext({
      tipo: 'PROFISSIONAL',
      sub: 'account-id',
      profissionalId: 'professional-id',
      vinculo: {
        id: 'link-id',
        tenantId: 'unit-id',
        papel: 'ATENDENTE',
        tipoTenant: 'UNIDADE',
      },
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('allows an unscoped professional route explicitly marked for professionals', () => {
    reflector.getAllAndOverride.mockReturnValue(['PROFISSIONAL']);
    const context = createContext({
      tipo: 'PROFISSIONAL',
      sub: 'account-id',
      profissionalId: 'professional-id',
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects requests without an authenticated principal', () => {
    reflector.getAllAndOverride.mockReturnValue(['CIDADAO']);

    expect(() => guard.canActivate(createContext())).toThrow(
      UnauthorizedException,
    );
  });
});
