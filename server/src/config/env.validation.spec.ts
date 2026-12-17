import { envValidationSchema } from './env.validation.js';

describe('envValidationSchema', () => {
  const validEnv = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://vialrelay:secret@localhost:5433/vialrelay_db',
    JWT_SECRET: '0123456789abcdef0123456789abcdef',
    JWT_REFRESH_SECRET: 'fedcba9876543210fedcba9876543210',
    CLIENT_ORIGIN: 'http://localhost:5173',
  };

  it('accepts a valid environment configuration', () => {
    const result = envValidationSchema.validate(validEnv, { abortEarly: false });
    expect(result.error).toBeUndefined();
    expect(result.value.PORT).toBe(4000);
  });

  it('rejects boot when DATABASE_URL is missing', () => {
    const { DATABASE_URL: _removed, ...withoutDb } = validEnv;
    const result = envValidationSchema.validate(withoutDb, { abortEarly: false });
    expect(result.error).toBeDefined();
    expect(result.error?.message).toContain('DATABASE_URL');
  });

  it('rejects boot when JWT_SECRET is missing or shorter than 32 characters', () => {
    const result = envValidationSchema.validate(
      { ...validEnv, JWT_SECRET: 'too_short' },
      { abortEarly: false },
    );
    expect(result.error).toBeDefined();
    expect(result.error?.message).toContain('JWT_SECRET');
  });
});
