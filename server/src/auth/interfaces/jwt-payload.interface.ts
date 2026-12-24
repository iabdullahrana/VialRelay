import type { UserRole } from '../../database/enums/domain.enums.js';

export type JwtTokenType = 'access' | 'refresh';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  hospitalId: string | null;
  tokenType: JwtTokenType;
  iat?: number;
  exp?: number;
}
