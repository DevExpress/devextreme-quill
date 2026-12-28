import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { build, mergeConfig } from 'vite';
import viteConfig from './vite.config.mjs';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

const { root } = viteConfig;
const dist = path.join(root, 'dist');

const OLDEST_SUPPORTED_BROWSERS = ['ios15', 'chrome79'];

const banner = `/*!
 * DevExtreme-Quill Editor v.${pkg.version}
 * https://js.devexpress.com/
 * Copyright (c) 2020, Developer Express Inc.
 * Copyright (c) 2017, Slab
 * Copyright (c) 2014, Jason Chen
 * Copyright (c) 2013, salesforce.com
 */
`;

function buildBundle(entry, fileName, minify = false) {
  return build(mergeConfig(viteConfig, {
    configFile: false,
    logLevel: 'warn',
    build: {
      outDir: dist,
      emptyOutDir: false,
      target: OLDEST_SUPPORTED_BROWSERS,
      minify,
      lib: {
        entry: path.join(root, entry),
        name: 'DevExpress.Quill',
        formats: ['umd'],
        fileName: () => fileName,
      },
      rolldownOptions: {
        output: {
          exports: 'default',
          intro: '"use strict";',
          postBanner: banner,
        },
      },
    },
  }));
}

function buildStyles() {
  const styles = readFileSync(path.join(root, 'assets/core.css'), 'utf8');
  writeFileSync(path.join(dist, 'dx-quill.core.css'), `${banner}${styles}`);
}

await Promise.all([
  buildBundle('quill.js', 'dx-quill.js'),
  buildBundle('quill.js', 'dx-quill.min.js', true),
  buildBundle('core.js', 'dx-quill.core.js'),
]);
buildStyles();
