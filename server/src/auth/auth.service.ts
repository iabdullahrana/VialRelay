import { createHash } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import type { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';

export const BCRYPT_ROUNDS = 12;
export const REFRESH_COOKIE_NAME = 'vr_refresh';

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  user: User;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Pre-hash arbitrary-length tokens with SHA-256 before bcrypt so we never
   * hit bcrypt's 72-byte input truncation limit on signed JWT strings.
   */
  private preHashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
  }

  async hashRefreshToken(token: string): Promise<string> {
    return bcrypt.hash(this.preHashToken(token), BCRYPT_ROUNDS);
  }

  async verifyRefreshToken(token: string, storedHash: string): Promise<boolean> {
    return bcrypt.compare(this.preHashToken(token), storedHash);
  }

  private async signTokenPair(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const accessPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      hospitalId: user.hospitalId,
      tokenType: 'access',
    };
    const refreshPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      hospitalId: user.hospitalId,
      tokenType: 'refresh',
    };

    const accessOptions: JwtSignOptions = {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>(
        'JWT_EXPIRES_IN',
        '15m',
      ) as JwtSignOptions['expiresIn'],
    };
    const refreshOptions: JwtSignOptions = {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>(
        'JWT_REFRESH_EXPIRES_IN',
        '7d',
      ) as JwtSignOptions['expiresIn'],
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, accessOptions),
      this.jwtService.signAsync(refreshPayload, refreshOptions),
    ]);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: User): User {
    const sanitized = Object.assign(new User(), user);
    sanitized.passwordHash = undefined as unknown as string;
    sanitized.refreshTokenHash = null;
    return sanitized;
  }

  async login(dto: LoginDto): Promise<AuthTokenPair> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.hospital', 'hospital')
      .where('LOWER(user.email) = :email', { email: normalizedEmail })
      .getOne();

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { accessToken, refreshToken } = await this.signTokenPair(user);
    const refreshTokenHash = await this.hashRefreshToken(refreshToken);

    await this.userRepository.update(user.id, {
      refreshTokenHash,
      lastLoginAt: new Date(),
    });

    user.lastLoginAt = new Date();
    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(incomingRefreshToken: string | undefined): Promise<AuthTokenPair> {
    if (!incomingRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(incomingRefreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    if (payload.tokenType !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token type');
    }

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .leftJoinAndSelect('user.hospital', 'hospital')
      .where('user.id = :id', { id: payload.sub })
      .getOne();

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Refresh session has been revoked');
    }

    const isValid = await this.verifyRefreshToken(incomingRefreshToken, user.refreshTokenHash);
    if (!isValid) {
      // Potential token reuse — revoke stored hash to force re-authentication.
      await this.userRepository.update(user.id, { refreshTokenHash: null });
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    const { accessToken, refreshToken } = await this.signTokenPair(user);
    const newRefreshHash = await this.hashRefreshToken(refreshToken);
    await this.userRepository.update(user.id, { refreshTokenHash: newRefreshHash });

    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.userRepository.update(userId, { refreshTokenHash: null });
    return { message: 'Logged out successfully' };
  }

  async getMe(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { hospital: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    return this.sanitizeUser(user);
  }
}
