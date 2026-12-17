import { expect, test as base } from '@playwright/test';

// TestCafe failed a test on an uncaught error in the page, Playwright does not.
// This fixture keeps that check for every test: it listens from before the page loads
// and fails the test if the page threw.
export const test = base.extend<{ pageErrors: Error[] }>({
  pageErrors: [async ({ page }, use) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => { pageErrors.push(error); });

    await use(pageErrors);

    expect(pageErrors).toEqual([]);
  }, { auto: true }],
});

export { expect };
