import { sanitizeAuditMetadata } from './audit-sanitizer.js';

describe('sanitizeAuditMetadata (Module M7/M8)', () => {
  it('strips passwords, tokens, secrets, cookies, and hashes recursively', () => {
    const cleaned = sanitizeAuditMetadata({
      refCode: 'VR-2026-ABCDEF',
      password: 'plaintext-password',
      passwordHash: '$2b$12$secret',
      accessToken: 'jwt-value',
      nested: {
        refreshToken: 'refresh-value',
        cookie: 'vr_refresh=abc',
        unitsReserved: 4,
      },
    });

    expect(cleaned).toEqual({
      refCode: 'VR-2026-ABCDEF',
      nested: {
        unitsReserved: 4,
      },
    });
  });
});
