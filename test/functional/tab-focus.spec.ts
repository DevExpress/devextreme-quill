import { expect, test } from '@playwright/test';
import { expectEditorHtml, getActiveElementId, getEditor } from './helpers';

test.describe('HtmlEditor - tab focus (default inlineTabInsertion: true)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('Tab in plain text is trapped by default and inserts a tab character', async ({ page }) => {
    const editor = getEditor(page);

    await editor.click();
    await page.keyboard.type('Test');
    await page.keyboard.press('Tab');

    await expect.poll(() => getActiveElementId(page)).not.toBe('after-editor');
    await expectEditorHtml(editor, '<p>Test\t</p>');
  });

  test('Shift+Tab in plain text moves focus to the previous element (unaffected by inlineTabInsertion)', async ({ page }) => {
    const editor = getEditor(page);

    await editor.click();
    await page.keyboard.type('Test');
    await page.keyboard.press('Shift+Tab');

    await expect.poll(() => getActiveElementId(page)).toBe('before-editor');
    await expectEditorHtml(editor, '<p>Test</p>');
  });
});

test.describe('HtmlEditor - tab focus (inlineTabInsertion: false)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html?inlineTabInsertion=false');
  });

  test('Tab in plain text moves focus to the next element instead of being trapped', async ({ page }) => {
    const editor = getEditor(page);

    await editor.click();
    await page.keyboard.type('Test');
    await page.keyboard.press('Tab');

    await expect.poll(() => getActiveElementId(page)).toBe('after-editor');
    await expectEditorHtml(editor, '<p>Test</p>');
  });

  test('Shift+Tab in plain text moves focus to the previous element instead of being trapped', async ({ page }) => {
    const editor = getEditor(page);

    await editor.click();
    await page.keyboard.type('Test');
    await page.keyboard.press('Shift+Tab');

    await expect.poll(() => getActiveElementId(page)).toBe('before-editor');
    await expectEditorHtml(editor, '<p>Test</p>');
  });
});
