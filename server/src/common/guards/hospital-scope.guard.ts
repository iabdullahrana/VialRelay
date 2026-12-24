import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../database/enums/domain.enums.js';
import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
import {
  HOSPITAL_SCOPE_KEY,
  type HospitalScopeOptions,
} from '../decorators/hospital-scope.decorator.js';

/**
 * Service-layer ownership guard for resources whose `hospitalId` is resolved
 * from the database (e.g. a batch or emergency loan).
 */
export function assertHospitalAccess(
  user: AuthenticatedUser,
  targetHospitalId: string,
  resourceLabel = 'resource',
): void {
  if (user.role === UserRole.NETWORK_ADMIN) {
    return;
  }
  if (!user.hospitalId || user.hospitalId !== targetHospitalId) {
    throw new ForbiddenException(`Not your hospital's ${resourceLabel}`);
  }
}

@Injectable()
export class HospitalScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const scope = this.reflector.getAllAndOverride<Required<HospitalScopeOptions>>(
      HOSPITAL_SCOPE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!scope) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      params?: Record<string, unknown>;
      body?: Record<string, unknown>;
      query?: Record<string, unknown>;
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authentication context missing');
    }

    if (user.role === UserRole.NETWORK_ADMIN) {
      return true;
    }

    const container = request[scope.source];
    const rawTarget = container?.[scope.field];
    const targetHospitalId = typeof rawTarget === 'string' ? rawTarget : undefined;

    if (!targetHospitalId) {
      return true;
    }

    assertHospitalAccess(user, targetHospitalId);
    return true;
  }
}
