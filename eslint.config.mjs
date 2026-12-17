import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import devextremeJavascriptConfig from 'eslint-config-devextreme/javascript';
import devextremeTypescriptConfig from 'eslint-config-devextreme/typescript';

const functionalTests = ['test/functional/**/*.ts'];
const typings = ['index.d.ts'];

export default defineConfig([globalIgnores([
  'dist/**/*',
  'docs/**/*',
  'node_modules/**/*',
  'playground/css/**/*',
  'playground/js/**/*',
  'playwright-report/**/*',
  'test/functional/example/**/*',
  'test-results/**/*',
]),
...devextremeJavascriptConfig,
{
  languageOptions: {
    globals: {
      ...globals.browser,
      ...globals.commonjs,
    },

    ecmaVersion: 2020,
    sourceType: 'module',
  },

  rules: {
    'import/no-extraneous-dependencies': ['error', {
      devDependencies: [
        '_develop/**',
        'test/**',
        'eslint.config.mjs',
      ],
    }],
  },
},
{
  // convertHTML and convertListHTML call each other, and the Quill class and expandConfig
  // refer to each other, so one function of each pair is used before it is defined.
  files: ['core/editor.js', 'core/quill.js'],

  rules: {
    'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
  },
},
{
  // These functions change what they get on purpose: the text node, the scrolling container,
  // the elements and module options in Quill, the position objects, the history stack,
  // the format record and the test container.
  files: [
    'blots/embed.js',
    'core/quill.js',
    'core/selection.js',
    'modules/history.js',
    'modules/table/utils/prepare_attr_matcher.js',
    'test/helpers/unit.js',
  ],

  rules: {
    'no-param-reassign': ['error', { props: false }],
  },
},
{
  // length() and value() of the blots override Parchment and are called on instances,
  // and the other methods are part of the editor's instance API, so none can become static.
  files: [
    'blots/break.js',
    'blots/cursor.js',
    'blots/multiline_break.js',
    'blots/scroll.js',
    'core/editor.js',
    'core/selection.js',
    'formats/table/index.js',
    'formats/table/lite.js',
  ],

  rules: {
    'class-methods-use-this': 'off',
  },
},
{
  // These modules still define several classes each: a blot with its container
  // or its parts, Range with Selection, the syntax module with its blots.
  // They move to one class per file in a separate change.
  files: [
    'blots/block.js',
    'core/selection.js',
    'formats/code.js',
    'formats/list.js',
    'formats/table/index.js',
    'formats/table/lite.js',
    'modules/syntax.js',
  ],

  rules: {
    'max-classes-per-file': 'off',
  },
},
{
  // Build and test scripts that run in Node.js.
  files: ['_develop/**/*.{js,mjs}'],

  languageOptions: {
    globals: globals.node,
  },

  rules: {
    // The console is how these command-line scripts report progress and errors.
    'no-console': 'off',
  },
},
{
  files: ['_develop/**/*.js'],

  languageOptions: {
    sourceType: 'commonjs',
  },
},
{
  // Classic script: it declares globals for the inline script of playground/index.html.
  files: ['playground/**/*.js'],

  languageOptions: {
    sourceType: 'script',
    parserOptions: {
      ecmaFeatures: { globalReturn: false },
    },
  },
},
{
  files: ['test/**/*.js'],

  languageOptions: {
    globals: globals.vitest,
  },

  rules: {
    // Tests create objects only to check what their constructors subscribe to.
    'no-new': 'off',

    // Tests pass `javascript:` URLs to check that the sanitizers reject them.
    'no-script-url': 'off',
  },
},
{
  files: ['test/helpers/unit.js'],

  rules: {
    // `container` is replaced before every test, and the specs read it through the live binding.
    'import/no-mutable-exports': 'off',
  },
},
...devextremeTypescriptConfig.map((config) => ({ ...config, files: functionalTests })),
{
  // Playwright tests in TypeScript.
  files: functionalTests,

  languageOptions: {
    globals: globals.node,
    parserOptions: {
      project: './test/functional/tsconfig.json',
      tsconfigRootDir: import.meta.dirname,
    },
  },

  // The rules of the playwright config of eslint-config-devextreme 2.0.3, except no-only-tests:
  // replace them with that config after the update.
  rules: {
    'class-methods-use-this': 'warn',
    'no-await-in-loop': 'off',
    'no-restricted-globals': 'off',
    'no-restricted-syntax': 'off',
    'require-await': 'off',
    'import/no-extraneous-dependencies': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-unsafe-return': 'off',
    '@typescript-eslint/no-non-null-assertion': 'off',
    '@typescript-eslint/no-unused-vars': ['error', {
      ignoreRestSiblings: true,
      caughtErrors: 'none',
    }],
    '@typescript-eslint/explicit-function-return-type': ['error', {
      allowExpressions: true,
    }],
  },
},
...devextremeTypescriptConfig.map((config) => ({ ...config, files: typings })),
{
  // The package typings. Their tsconfig is not named tsconfig.json,
  // so that ts-loader and Vite do not apply it to the parchment sources.
  files: typings,

  languageOptions: {
    parserOptions: {
      project: './tsconfig.eslint.json',
      tsconfigRootDir: import.meta.dirname,
    },
  },
},
{
  files: ['eslint.config.mjs', '_develop/vitest.config.mjs'],

  rules: {
    // eslint-import-resolver-node ignores package "exports",
    // and eslint/config and vitest/config are defined only there.
    'import/no-unresolved': ['error', { ignore: ['^eslint/config$', '^vitest/config$'] }],
  },
}]);
