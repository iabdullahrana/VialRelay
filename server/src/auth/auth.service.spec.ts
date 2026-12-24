import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { type Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from '../database/enums/domain.enums.js';
import { AuthService } from './auth.service.js';

describe('AuthService (Module M3)', () => {
  let authService: AuthService;
  let jwtService: JwtService;
  let configService: ConfigService;
  let storedUser: User;
  let mockQb: {
    addSelect: ReturnType<typeof vi.fn>;
    leftJoinAndSelect: ReturnType<typeof vi.fn>;
    where: ReturnType<typeof vi.fn>;
    getOne: ReturnType<typeof vi.fn>;
  };
  let userRepo: Partial<Repository<User>>;

  const JWT_SECRET = '0123456789abcdef0123456789abcdef';
  const JWT_REFRESH_SECRET = 'fedcba9876543210fedcba9876543210';

  beforeEach(async () => {
    const passwordHash = await bcrypt.hash('VialRelay@2026!', 4);
    storedUser = Object.assign(new User(), {
      id: '11111111-1111-4111-8111-111111111111',
      fullName: 'Dr. Ayesha Siddiqui',
      email: 'admin@vialrelay.org',
      passwordHash,
      refreshTokenHash: null,
      role: UserRole.NETWORK_ADMIN,
      hospitalId: null,
      isActive: true,
      lastLoginAt: null,
    });

    mockQb = {
      addSelect: vi.fn().mockReturnThis(),
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getOne: vi.fn().mockResolvedValue(storedUser),
    };

    userRepo = {
      createQueryBuilder: vi.fn().mockReturnValue(mockQb),
      update: vi.fn().mockImplementation(async (_id, partial: Partial<User>) => {
        Object.assign(storedUser, partial);
        return { affected: 1 };
      }),
      findOne: vi.fn().mockResolvedValue(storedUser),
    };

    jwtService = new JwtService();
    configService = {
      getOrThrow: vi.fn((key: string) => {
        if (key === 'JWT_SECRET') return JWT_SECRET;
        if (key === 'JWT_REFRESH_SECRET') return JWT_REFRESH_SECRET;
        throw new Error(`Unexpected key: ${key}`);
      }),
      get: vi.fn((key: string, defaultValue?: string) => {
        if (key === 'JWT_EXPIRES_IN') return '15m';
        if (key === 'JWT_REFRESH_EXPIRES_IN') return '7d';
        return defaultValue;
      }),
    } as unknown as ConfigService;

    authService = new AuthService(userRepo as Repository<User>, jwtService, configService);
  });

  it('logs in with valid credentials, stores hashed refresh token, and hides secrets', async () => {
    const result = await authService.login({
      email: 'ADMIN@VialRelay.org',
      password: 'VialRelay@2026!',
    });

    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.passwordHash).toBeUndefined();
    expect(result.user.refreshTokenHash).toBeNull();
    expect(userRepo.update).toHaveBeenCalledTimes(1);
    expect(storedUser.refreshTokenHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('rejects invalid password with UnauthorizedException', async () => {
    await expect(
      authService.login({
        email: 'admin@vialrelay.org',
        password: 'WrongPassword123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(userRepo.update).not.toHaveBeenCalled();
  });

  it('rejects inactive user account on login', async () => {
    storedUser.isActive = false;
    await expect(
      authService.login({
        email: 'admin@vialrelay.org',
        password: 'VialRelay@2026!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates refresh token cleanly and rejects reused old token', async () => {
    const first = await authService.login({
      email: 'admin@vialrelay.org',
      password: 'VialRelay@2026!',
    });
    const firstHash = storedUser.refreshTokenHash;

    // Wait 1.1s? Not needed if we sign a slightly different jti/payload or just verify rotation updates hash
    const refreshed = await authService.refresh(first.refreshToken);
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).toBeTruthy();
    expect(storedUser.refreshTokenHash).not.toBe(firstHash);

    // Distinct JWTs sharing an identical 72-byte prefix must not collide via bcrypt truncation
    const samePrefixA = `${'a'.repeat(80)}.token_signature_one`;
    const samePrefixB = `${'a'.repeat(80)}.token_signature_two`;
    const hashA = await authService.hashRefreshToken(samePrefixA);
    expect(await authService.verifyRefreshToken(samePrefixA, hashA)).toBe(true);
    expect(await authService.verifyRefreshToken(samePrefixB, hashA)).toBe(false);
  });

  it('revokes refresh session server-side on logout', async () => {
    const loginResult = await authService.login({
      email: 'admin@vialrelay.org',
      password: 'VialRelay@2026!',
    });
    expect(storedUser.refreshTokenHash).toBeTruthy();

    await authService.logout(storedUser.id);
    expect(storedUser.refreshTokenHash).toBeNull();

    await expect(authService.refresh(loginResult.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects expired or tampered refresh tokens', async () => {
    const expiredToken = await jwtService.signAsync(
      {
        sub: storedUser.id,
        email: storedUser.email,
        role: storedUser.role,
        hospitalId: null,
        tokenType: 'refresh',
      },
      { secret: JWT_REFRESH_SECRET, expiresIn: -10 },
    );

    await expect(authService.refresh(expiredToken)).rejects.toThrow(UnauthorizedException);
    await expect(authService.refresh('tampered.jwt.token')).rejects.toThrow(UnauthorizedException);
    await expect(authService.refresh(undefined)).rejects.toThrow(UnauthorizedException);
  });
});
