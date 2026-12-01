import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
  // React Native is only loaded lazily by the theme; tests never touch it.
  resolve: { alias: { 'react-native': new URL('./tests/rn-stub.ts', import.meta.url).pathname } },
});
