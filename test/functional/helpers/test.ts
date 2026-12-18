import { expect, test as base } from '@playwright/test';

// TestCafe failed a test on an uncaught error in the page, Playwright does not.
// The page keeps that check for every test, and some tests check nothing else.
export const test = base.extend({
  page: async ({ page }, use) => {
    const pageErrors: string[] = [];

    page.on('pageerror', (error) => { pageErrors.push(error.stack ?? error.message); });

    await use(page);

    expect(pageErrors, 'uncaught errors in the page').toEqual([]);
  },
});

export { expect };
