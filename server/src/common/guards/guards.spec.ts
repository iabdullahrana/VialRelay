import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../database/enums/domain.enums.js';
import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
import { assertHospitalAccess, HospitalScopeGuard } from './hospital-scope.guard.js';
import { RolesGuard } from './roles.guard.js';

function createMockContext(
  user?: AuthenticatedUser,
  reqExtras: Partial<{
    params: Record<string, unknown>;
    body: Record<string, unknown>;
    query: Record<string, unknown>;
  }> = {},
): ExecutionContext {
  return {
    getHandler: () => () => {},
    getClass: () => class {},
    switchToHttp: () => ({
      getRequest: () => ({ user, ...reqExtras }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard & HospitalScopeGuard (Module M4)', () => {
  const adminUser: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@vialrelay.org',
    fullName: 'Network Admin',
    role: UserRole.NETWORK_ADMIN,
    hospitalId: null,
    isActive: true,
  };

  const mayoPharma: AuthenticatedUser = {
    id: 'pharma-1',
    email: 'pharma.mayo@vialrelay.org',
    fullName: 'Mayo Pharmacist',
    role: UserRole.PHARMACIST,
    hospitalId: 'hospital-mayo',
    isActive: true,
  };

  describe('RolesGuard', () => {
    it('allows routes with @Public() or no @Roles() metadata', () => {
      const reflector = {
        getAllAndOverride: vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(guard.canActivate(createMockContext())).toBe(true);
    });

    it('permits NETWORK_ADMIN and blocks PHARMACIST on admin-only routes', () => {
      const reflector = {
        getAllAndOverride: vi.fn((key: string) => {
          if (key === 'isPublic') return false;
          if (key === 'roles') return [UserRole.NETWORK_ADMIN];
          return undefined;
        }),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(guard.canActivate(createMockContext(adminUser))).toBe(true);
      expect(() => guard.canActivate(createMockContext(mayoPharma))).toThrow(ForbiddenException);
    });
  });

  describe('HospitalScopeGuard', () => {
    const scopeReflector = {
      getAllAndOverride: vi.fn().mockReturnValue({ source: 'body', field: 'hospitalId' }),
    } as unknown as Reflector;

    it('allows NETWORK_ADMIN to target any hospital', () => {
      const guard = new HospitalScopeGuard(scopeReflector);
      const ctx = createMockContext(adminUser, { body: { hospitalId: 'hospital-other' } });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('allows PHARMACIST to access own hospital and rejects cross-hospital access', () => {
      const guard = new HospitalScopeGuard(scopeReflector);
      const ownCtx = createMockContext(mayoPharma, { body: { hospitalId: 'hospital-mayo' } });
      const otherCtx = createMockContext(mayoPharma, { body: { hospitalId: 'hospital-other' } });

      expect(guard.canActivate(ownCtx)).toBe(true);
      expect(() => guard.canActivate(otherCtx)).toThrow(ForbiddenException);
      expect(() => assertHospitalAccess(mayoPharma, 'hospital-other', 'batch')).toThrow(
        "Not your hospital's batch",
      );
    });
  });
});
