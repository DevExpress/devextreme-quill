import { expect, test } from '@playwright/test';
import { SHORTKEY, expectTableHtml, getEditor } from './helpers';

test.describe('HtmlEditor - table header', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/table_header.html');
  });

  test('cell should not be removed on typing if it is selected', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('c');

    await expectTableHtml(getEditor(page), `
      <table>
      <thead>
        <tr>
          <th><p>1</p></th>
          <th><p>2c</p></th>
          <th><p><br></p></th>
        </tr>
      </thead>
      </table>
      <p><br></p>
    `);
  });
});

test.describe('HtmlEditor - table', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/table.html');
  });

  test('cell should not be removed on typing if it is selected', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('c');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2c</p></td>
          <td><p><br></p></td>
        </tr>
      </tbody>
      </table>
      <p><br></p>
    `);
  });

  test('backspace press on the position after table should remove an empty line and not add it to the cell', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Backspace');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2</p></td>
          <td><p>3</p></td>
        </tr>
      </tbody>
      </table>
    `);
  });

  test('backspace in multiline cell should work as usual', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('4');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2</p></td>
          <td><p>3</p></td>
        </tr>
      </tbody>
      </table>
      <p><br></p>
    `);
  });

  test('backspace press on the position after table should only move a caret to cell if next line is not empty', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('g');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('w');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2</p></td>
          <td><p>3w</p></td>
        </tr>
      </tbody>
      </table>
      <p>g</p>
    `);
  });

  test('backspace press on the position after table should remove empty line and move caret to a cell if next line is empty', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('w');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2</p></td>
          <td><p>3w</p></td>
        </tr>
      </tbody>
      </table>
    `);
  });
});

test.describe('HtmlEditor - table (T1195607)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/table_no_new_line.html');
  });

  test('enter press on the position after table should add empty line and move caret to a next line (T1195607)', async ({ page }) => {
    await page.click('[data-table-cell="3"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('w');

    await expectTableHtml(getEditor(page), `
      <table>
      <tbody>
        <tr>
          <td><p>1</p></td>
          <td><p>2</p></td>
          <td><p>3</p></td>
        </tr>
      </tbody>
      </table>
      <p>w</p>
    `);
  });
});

test.describe('HtmlEditor - list copy/pasting into table', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test.beforeEach(async ({ page }) => {
    await page.goto('/table_copy_pasting.html');
  });

  test('Should be no errors when list is pasted into table cell(T1155500)', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.keyboard.press(`${SHORTKEY}+c`);
    await page.click('[data-table-cell="2"]');
    await page.keyboard.press(`${SHORTKEY}+v`);

    await expect(page.locator('.ql-editor li')).toHaveCount(4);
    expect(pageErrors).toEqual([]);
  });
});

test.describe('HtmlEditor - mutation content with table', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/table_drag_drop.html');
  });

  test('enter press on the position after table should add empty line and move caret to a next line (T1195607)', async ({ page }) => {
    // TestCafe failed a test on an uncaught page error, Playwright does not: check it explicitly.
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.evaluate(() => {
      const qlEditor = document.querySelector('.ql-editor')!;
      const table = document.createElement('table');

      table.innerHTML = '<tbody><tr><td><p><br/></p></td><td><p>Custom text</p></td></tr></tbody>';
      qlEditor.appendChild(table);
    });
    // Quill handles the DOM mutation in a MutationObserver callback: let it run before the check.
    await page.evaluate(() => new Promise<void>((resolve) => {
      requestAnimationFrame(() => { resolve(); });
    }));

    expect(pageErrors).toEqual([]);
  });
});
