# Development

The editor source is in JavaScript. [Webpack](https://webpack.js.org/), [TypeScript](https://www.typescriptlang.org/) and [Stylus](https://stylus-lang.com/) build it into `dist/`. Unit tests run in Chromium with [Vitest](https://vitest.dev/) browser mode and [Playwright](https://playwright.dev/), and the functional tests run in Playwright.


### Setup

Use the Node.js version from `.node-version` and the pnpm version from the `packageManager` field of `package.json` (Corepack picks it up). Then install the dependencies and build:

    pnpm install
    pnpm run build

`pnpm run build` writes a development build to `dist/`. `pnpm run build:prod` writes the production build that the package publishes, with the minified `dx-quill.min.js`.


### Playground

`pnpm run dev` starts the webpack dev server at [localhost:9002](http://localhost:9002) with a DevExtreme HtmlEditor page from `playground/` that loads the local build and rebuilds it on changes. The page takes DevExtreme from a DevExtreme checkout next to this repository: `_develop/prepare_playground.mjs` copies `../DevExtreme/packages/devextreme/artifacts/js` and `css` into `playground/`, so build DevExtreme there first.


### Testing

While Quill features an extensive javascript test suite, which you can run with:

    pnpm run test:unit

However some functionality can only be tested in a real browser. The functional tests run in Playwright
against the pages in `test/functional/example`, which load the build from `dist`. To install the browser
and run them:

    pnpm exec playwright install chromium
    pnpm run build:prod
    pnpm run test:functional

`pnpm run dev:test:unit` runs the unit tests in watch mode in a visible browser window, and `pnpm run dev:test:functional` builds the editor and runs the functional tests in a visible browser.

`pnpm run lint` checks the whole repository with ESLint.


### Workflow

A standard development workflow involves:

1. `pnpm run dev` - to develop and try the changes in the playground
2. `pnpm run dev:test:unit` - to run unit tests
3. `pnpm run lint` - to check the code
4. If everything is working, run the functional tests: `pnpm run test:functional`.
