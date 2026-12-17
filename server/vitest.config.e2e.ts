import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      NODE_ENV: 'test',
      PORT: '4000',
      DATABASE_URL: 'postgresql://vialrelay:test@localhost:5433/vialrelay_test',
      JWT_SECRET: '0123456789abcdef0123456789abcdef',
      JWT_REFRESH_SECRET: 'fedcba9876543210fedcba9876543210',
      CLIENT_ORIGIN: 'http://localhost:5173',
    },
  },
});
