import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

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
  // Parchment's TypeScript sources need `useDefineForClassFields: false`:
  // a declared field such as `domNode!: HTMLElement` must not reset what the base
  // constructor set. Dependency pre-bundling would skip these options, so parchment is excluded.
  oxc: {
    typescript: { removeClassFieldsWithoutInitializer: true },
    assumptions: { setPublicClassFields: true },
  },
  optimizeDeps: {
    exclude: ['parchment'],
  },
});
