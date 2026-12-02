import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequisicaoAutenticada } from '../auth.types';
import {
  CargoAutorizado,
  ROLES_METADATA_KEY,
} from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<CargoAutorizado[]>(
      ROLES_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!roles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequisicaoAutenticada>();
    const principal = request.principal;
    if (!principal) {
      throw new UnauthorizedException('Autenticação necessária');
    }

    if (principal.tipo === 'CIDADAO') {
      if (roles.includes('CIDADAO')) {
        return true;
      }
    } else if (
      roles.includes('PROFISSIONAL') ||
      (principal.vinculo && roles.includes(principal.vinculo.papel))
    ) {
      return true;
    }

    throw new ForbiddenException('Cargo sem permissão para esta operação');
  }
}
