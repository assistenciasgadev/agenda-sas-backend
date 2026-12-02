import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { RequisicaoAutenticada } from '../auth.types';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<RequisicaoAutenticada>();
    if (!request.principal) {
      throw new UnauthorizedException('Autenticação necessária');
    }

    return request.principal;
  },
);
