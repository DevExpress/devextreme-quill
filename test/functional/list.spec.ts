import { expect, test } from './helpers/test';
import { getEditor, getInnerHtml, sanitizeTableHtml } from './helpers';

const removeSpaces = (html: string): string => html.replace(/\s/g, '');

test.describe('HtmlEditor - list', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/list.html');
  });

  test('multiline break before list should not merge with the 1st list item (T1206652)', async ({ page }) => {
    const editor = getEditor(page);

    await expect.poll(async () => removeSpaces(sanitizeTableHtml(await getInnerHtml(editor))))
      .toBe(removeSpaces(`
      <p>Test Headline<br><br></p>
      <ol>
        <li><span class="ql-ui" contenteditable="false"></span>First</li>
        <li><span class="ql-ui" contenteditable="false"></span>Second</li>
        <li><span class="ql-ui" contenteditable="false"></span>Third</li>
      </ol>
    `));
  });
});
