import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import devextremeJavascriptConfig from 'eslint-config-devextreme/javascript';
import devextremeTestcafeConfig from 'eslint-config-devextreme/testcafe';
import devextremeTypescriptConfig from 'eslint-config-devextreme/typescript';

const functionalTests = ['test/functional/**/*.ts'];

export default defineConfig([globalIgnores([
  'dist/**/*',
  'docs/**/*',
  'node_modules/**/*',
  'playground/css/**/*',
  'playground/js/**/*',
  'test/functional/example/**/*',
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
    'class-methods-use-this': 'off',

    'import/no-extraneous-dependencies': ['error', {
      devDependencies: [
        '_develop/**',
        'test/**',
        'eslint.config.mjs',
      ],
    }],

    'max-classes-per-file': 'off',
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
  // Build and test scripts that run in Node.js.
  files: ['_develop/**/*.{js,mjs}', 'test/functional/runner.js'],

  languageOptions: {
    globals: globals.node,
  },

  rules: {
    // The console is how these command-line scripts report progress and errors.
    'no-console': 'off',
  },
},
{
  files: ['_develop/**/*.js', 'test/functional/runner.js'],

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
...[...devextremeTypescriptConfig, ...devextremeTestcafeConfig]
  .map((config) => ({ ...config, files: functionalTests })),
{
  // TestCafe tests in TypeScript.
  files: functionalTests,

  languageOptions: {
    globals: globals.node,
    parserOptions: {
      project: './test/functional/tsconfig.json',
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
