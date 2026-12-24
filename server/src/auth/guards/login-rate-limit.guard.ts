import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

/**
 * Pure-ESM rate-limit guard for authentication endpoints (5 attempts / minute / IP).
 */
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, AttemptBucket>();

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : undefined) ??
      req.ip ??
      req.socket?.remoteAddress ??
      'unknown';

    const now = Date.now();
    const existing = this.buckets.get(clientIp);

    if (!existing || existing.resetAt <= now) {
      this.buckets.set(clientIp, { count: 1, resetAt: now + WINDOW_MS });
      return true;
    }

    if (existing.count >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many login attempts. Please wait 60 seconds and retry.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    return true;
  }
}
