import { expect, Locator, Page } from '@playwright/test';

export const SHORTKEY = 'ControlOrMeta';

export function getEditor(page: Page): Locator {
  return page.locator('.ql-editor');
}

export function getInnerHtml(editor: Locator): Promise<string> {
  return editor.evaluate((el) => el.innerHTML.replace(/&nbsp;/g, ' '));
}

export function sanitizeHtml(html: string | string[]): string {
  const input = typeof html === 'string' ? html : html.join('');

  return input.replace(/&nbsp;/g, ' ');
}

export function sanitizeTableHtml(html: string): string {
  return html.replace(/(<\w+)((\s+class\s*=\s*"[^"]*")|(\s+data-[\w-]+\s*=\s*"[^"]*"))*(\s*>)/gi, '$1$5');
}

export async function expectEditorHtml(editor: Locator, html: string): Promise<void> {
  await expect.poll(() => getInnerHtml(editor)).toBe(html);
}

export async function expectTableHtml(editor: Locator, html: string): Promise<void> {
  await expect.poll(async () => sanitizeTableHtml(await getInnerHtml(editor)))
    .toBe(html.replace(/\s/g, ''));
}

export async function pressKey(page: Page, key: string, count = 1): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await page.keyboard.press(key);
  }
}

export async function moveCaretToStart(page: Page): Promise<void> {
  await pressKey(page, 'ArrowUp', 20);
}

type DataNode = Node & { data: string };
export function getSelectionInTextNode(): string {
  const {
    anchorNode, anchorOffset, focusNode, focusOffset,
  } = document.getSelection()!;
  return JSON.stringify([
    (anchorNode as DataNode).data,
    anchorOffset,
    (focusNode as DataNode).data,
    focusOffset,
  ]);
}

export function getActiveElementId(page: Page): Promise<string | null> {
  return page.evaluate(() => (document.activeElement
    ? document.activeElement.id
    : null));
}
