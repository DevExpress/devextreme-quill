import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { expect, test } from './helpers/test';

const root = path.resolve(__dirname, '../..');
const requireFromRoot = createRequire(path.join(root, 'package.json'));
const { files, version } = requireFromRoot('./package.json') as { files: string[]; version: string };
const bundles = files.filter((file) => /^dist\/.*\.js$/.test(file));

test('the package publishes bundles', () => {
  expect(bundles).toContain('dist/dx-quill.js');
});

bundles.forEach((bundle) => {
  const bundlePath = path.join(root, bundle);

  test.describe(`Bundle ${bundle}`, () => {
    test('script tag should add Quill to the existing DevExpress global', async ({ page }) => {
      await page.setContent('<div id="editor"></div>');
      await page.evaluate(() => { Object.assign(window, { DevExpress: { ui: 'existing' } }); });
      await page.addScriptTag({ path: bundlePath });

      const result = await page.evaluate(() => {
        const { DevExpress } = window as any;
        const editor = new DevExpress.Quill(document.getElementById('editor'));
        editor.setText('Test');

        return {
          ui: DevExpress.ui,
          version: DevExpress.Quill.version,
          html: editor.root.innerHTML,
        };
      });

      expect(result).toEqual({ ui: 'existing', version, html: '<p>Test</p>' });
    });

    test('AMD loader should get Quill as the module', async ({ page }) => {
      await page.evaluate(() => {
        const define = (_dependencies: string[], factory: () => unknown): void => {
          Object.assign(window, { amdModule: factory() });
        };
        Object.assign(window, { define: Object.assign(define, { amd: {} }) });
      });
      await page.addScriptTag({ path: bundlePath });

      const amdVersion = await page.evaluate(() => (window as any).amdModule.version);

      expect(amdVersion).toBe(version);
    });

    test('require in Node.js should return Quill', () => {
      const Quill = requireFromRoot(bundlePath);

      expect(Quill.version).toBe(version);
    });

    test('bundle should start with the license banner', () => {
      const code = readFileSync(bundlePath, 'utf8');

      expect(code.startsWith(`/*!\n * DevExtreme-Quill Editor v.${version}\n`)).toBe(true);
    });

    test('bundle code should run in strict mode', () => {
      const code = readFileSync(bundlePath, 'utf8');

      expect(code).toMatch(/function\s*\([^)]*\)\s*\{\s*(['"])use strict\1;/);
    });
  });
});
