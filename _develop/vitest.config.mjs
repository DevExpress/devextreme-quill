import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export default defineConfig({
  root,
  define: {
    QUILL_VERSION: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      parchment: path.resolve(root, 'node_modules/parchment/src/parchment'),
    },
  },
  // Parchment's TypeScript sources need `useDefineForClassFields: false`, as ts-loader builds
  // them: a declared field such as `domNode!: HTMLElement` must not reset what the base
  // constructor set. Dependency pre-bundling would skip these options, so parchment is excluded.
  oxc: {
    typescript: { removeClassFieldsWithoutInitializer: true },
    assumptions: { setPublicClassFields: true },
  },
  optimizeDeps: {
    exclude: ['parchment'],
  },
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
        'themes/**',
        'utils/**',
        'core.js',
        'quill.js',
      ],
      reporter: ['text', 'html'],
      reportsDirectory: '.coverage',
    },
  },
});
