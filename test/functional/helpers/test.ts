import path from 'node:path';
import { expect, test as base } from '@playwright/test';

const dist = path.resolve(__dirname, '../../../dist');

// TestCafe failed a test on an uncaught error in the page, Playwright does not.
// The page keeps that check for every test, and some tests check nothing else.
export const test = base.extend<{ bundle: string }>({
  bundle: ['dx-quill.js', { option: true }],

  page: async ({ page, bundle }, use) => {
    const pageErrors: string[] = [];

    await page.route('**/src/dx-quill.js', (route) => route.fulfill({ path: path.join(dist, bundle) }));

    page.on('pageerror', (error) => { pageErrors.push(error.stack ?? error.message); });

    await use(page);

    expect(pageErrors, 'uncaught errors in the page').toEqual([]);
  },
});

export { expect };
