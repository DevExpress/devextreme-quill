import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8090;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: path.join(root, 'test/functional'),
  testMatch: '**/*.spec.ts',
  outputDir: path.join(root, 'test-results'),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: path.join(root, 'playwright-report') }]]
    : [['list']],
  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1200, height: 800 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'dx-quill.js' },
    { name: 'dx-quill.min.js', testIgnore: ['**/bundle.spec.ts', '**/styles.spec.ts'], use: { bundle: 'dx-quill.min.js' } },
  ],
  // The example pages load the build from `test/functional/example/src`,
  // `copy-dist` copies `dist` there.
  webServer: {
    command: `pnpm run copy-dist && http-server ./test/functional/example -p ${port} -c-1 -s`,
    cwd: root,
    url: `${baseURL}/index.html`,
    reuseExistingServer: !process.env.CI,
  },
});
