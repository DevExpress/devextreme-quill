import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import typescriptPlugin from '@typescript-eslint/eslint-plugin';
import globals from 'globals';

const functionalTests = ['test/functional/**/*.ts'];

// Core checks kept from airbnb-base that need no options.
const airbnbChecks = [
  'block-scoped-var',
  'consistent-return',
  'default-case-last',
  'default-param-last',
  'dot-notation',
  'grouped-accessor-pairs',
  'guard-for-in',
  'no-array-constructor',
  'no-await-in-loop',
  'no-caller',
  'no-constructor-return',
  'no-eval',
  'no-extend-native',
  'no-extra-bind',
  'no-implied-eval',
  'no-iterator',
  'no-lone-blocks',
  'no-lonely-if',
  'no-loop-func',
  'no-multi-assign',
  'no-multi-str',
  'no-nested-ternary',
  'no-new',
  'no-new-func',
  'no-new-wrappers',
  'no-object-constructor',
  'no-octal-escape',
  'no-plusplus',
  'no-promise-executor-return',
  'no-proto',
  'no-script-url',
  'no-self-compare',
  'no-sequences',
  'no-shadow',
  'no-template-curly-in-string',
  'no-throw-literal',
  'no-undef-init',
  'no-unneeded-ternary',
  'no-unreachable-loop',
  'no-unused-expressions',
  'no-useless-computed-key',
  'no-useless-concat',
  'no-useless-constructor',
  'no-useless-rename',
  'no-useless-return',
  'no-var',
  'object-shorthand',
  'operator-assignment',
  'prefer-const',
  'prefer-object-spread',
  'prefer-promise-reject-errors',
  'prefer-rest-params',
  'prefer-spread',
  'prefer-template',
  'radix',
  'symbol-description',
  'yoda',
];

export default defineConfig([globalIgnores([
  'dist/**/*',
  'docs/**/*',
  'node_modules/**/*',
  'playground/css/**/*',
  'playground/js/**/*',
  'test/functional/example/**/*',
]),
js.configs.recommended,
stylistic.configs.customize({
  arrowParens: true,
  braceStyle: '1tbs',
  jsx: false,
  quoteProps: 'as-needed',
  semi: true,
}),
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
    ...Object.fromEntries(airbnbChecks.map((rule) => [rule, 'error'])),
    'array-callback-return': ['error', { allowImplicit: true }],
    curly: ['error', 'multi-line'],
    'default-case': ['error', { commentPattern: '^no default$' }],
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'new-cap': ['error', { newIsCap: true, capIsNew: false }],
    'no-alert': 'warn',
    'no-cond-assign': ['error', 'always'],
    'no-console': 'warn',
    'no-else-return': ['error', { allowElseIf: false }],
    'no-restricted-exports': ['error', { restrictedNamedExports: ['default', 'then'] }],
    'no-return-assign': ['error', 'always'],
    'no-unsafe-optional-chaining': ['error', { disallowArithmeticOperators: true }],
    'no-unused-vars': ['error', { ignoreRestSiblings: true }],
    'no-use-before-define': ['error', { functions: false }],
    'prefer-arrow-callback': 'warn',
    'valid-typeof': ['error', { requireStringLiterals: true }],

    // Formatting that differs from the @stylistic preset.
    '@stylistic/function-call-spacing': 'error',
    '@stylistic/max-len': ['error', 100, 2, {
      ignoreUrls: true,
      ignoreRegExpLiterals: true,
      ignoreStrings: true,
      ignoreTemplateLiterals: true,
    }],
    '@stylistic/no-extra-semi': 'error',
    '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
    '@stylistic/semi-style': 'error',
    '@stylistic/switch-colon-spacing': 'error',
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
  },
},
{
  files: ['test/**/*.js'],

  languageOptions: {
    globals: globals.vitest,
  },

  rules: {
    // The specs keep the `function` callbacks they had under Jasmine.
    'prefer-arrow-callback': 'off',

    // Tests create objects only to check what their constructors subscribe to.
    'no-new': 'off',

    // Tests pass `javascript:` URLs to check that the sanitizers reject them.
    'no-script-url': 'off',
  },
},
...typescriptPlugin.configs['flat/recommended']
  .map((config) => ({ ...config, files: functionalTests })),
{
  // TestCafe tests in TypeScript.
  files: functionalTests,

  languageOptions: {
    globals: {
      ...globals.node,
      fixture: 'readonly',
      test: 'readonly',
    },
  },
}]);
