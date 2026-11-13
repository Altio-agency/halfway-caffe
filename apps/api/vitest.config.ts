import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test', DB_PROVIDER: 'sqlite', DATABASE_URL: 'file:../test.db', SESSION_SECRET: 'test-secret-test-secret-test-secret-123456', IP_HASH_SALT: 'test-salt-test-salt-1234',
      ADMIN_EMAIL: 'owner@test.example', ADMIN_PASSWORD: 'Owner-Passw0rd-Test', ADMIN_NAME: 'Test Owner', SITE_ORIGIN: 'http://localhost:4000', CORS_ORIGINS: 'http://localhost:3100',
    },
  },
});
