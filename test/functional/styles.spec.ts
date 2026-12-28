import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from './helpers/test';

const stylesPath = path.resolve(__dirname, '../../dist/dx-quill.core.css');

test('Chrome should reject only the Firefox declaration of dx-quill.core.css', async ({ page }) => {
  const styles = readFileSync(stylesPath, 'utf8');
  const declarations = Array.from(
    styles.matchAll(/^ +([\w-]+): (.+);$/gm),
    ([, property, value]) => ({ property, value }),
  );

  const rejected = await page.evaluate(
    (items) => items.filter(({ property, value }) => !CSS.supports(property, value)),
    declarations,
  );

  expect(rejected).toEqual([{ property: '-moz-tab-size', value: '4' }]);
});
