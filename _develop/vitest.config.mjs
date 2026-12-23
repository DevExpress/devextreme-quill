import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.mjs';

export default mergeConfig(viteConfig, defineConfig({
  test: {
    include: ['test/unit/**/*.js'],
    setupFiles: ['test/unit.js'],
    globals: true,
    restoreMocks: true,
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
    coverage: {
      provider: 'v8',
      include: [
        'attributors/**',
        'blots/**',
        'core/**',
        'formats/**',
        'modules/**',
        'parchment/**',
        'utils/**',
        'core.js',
        'quill.js',
      ],
      reporter: ['text', 'html'],
      reportsDirectory: '.coverage',
    },
  },
}));
