# Development

Quill's source is in [ES6](http://www.ecma-international.org/ecma-262/6.0/index.html) and utilizes [Webpack](https://webpack.github.io/) to organize its files. The documentation site (hosted at [quilljs.com](https://quilljs.com/)) is built with [Jekyll](http://jekyllrb.com/). Unit tests run in Chromium with [Vitest](https://vitest.dev/) browser mode and [Playwright](https://playwright.dev/).

To develop Quill locally, you will want a copy of Quill's codebase, with the build pipeline and documentation site running locally. The documentation site lives in `doc/` but will use your local build instead of the CDN that the public site uses. This allows you to test changes on a local copy of all of the quilljs.com demos, such as the [standalone examples](https://github.com/quilljs/quill/blob/develop/docs/docs/standalone).


### Setup

The local development environment requires both Node.js and Ruby, along with their respective package managers. RVM and NVM are good solutions for installing and keeping Node.js and Ruby up to date. Mac users may need to also `xcode-select --install` to build nokogiri.

After installing Node.js, npm, Ruby, and bundler:

    npm ci
    bundle install
    npm run build

You can now try out the unit test suite. Install Chromium for Playwright once, then run the tests:

    pnpm exec playwright install chromium
    pnpm run test:unit

`pnpm run dev:test:unit` runs the unit tests in watch mode in a visible browser window. Webpack also provides a server to dynamically build and serve the latest copy of the source code. Jekyll does the same for the documentation site.

With two independent servers, it is useful to have a proxy to as a front end single point of access to jekyll and webpack. The documentation site is normally set up to fetch Quill from Quill's CDN, but the local proxy will serve a local build from webpack dev server instead.

All four services can be run with a single command thanks to [foreman](http://ddollar.github.io/foreman/):

    npm start

Once the terminal settles (with messages indicating success from `jekyll`, `proxy`, and `webpack`), you may access the different services as follows:

| Service                      | URL                                                                          |
| :--------------------------- | :--------------------------------------------------------------------------- |
| Jekyll Documentation Site    | [localhost:9000](http://localhost:9000)                                      |
| Standalone Editor (Full)     | [localhost:9000/standalone/full](http://localhost:9000/standalone/full/)     |
| Standalone Editor (Snow)     | [localhost:9000/standalone/snow](http://localhost:9000/standalone/snow/)     |
| Standalone Editor (Bubble)   | [localhost:9000/standalone/bubble](http://localhost:9000/standalone/bubble/) |
| Webpack Locally Hosted Build | [localhost:9080](http://localhost:9080)                                      |


### Testing

While Quill features an extensive javascript test suite, which you can run with:

    pnpm run test:unit

However some functionality can only be tested in a real browser. The functional tests run in Playwright
against the pages in `test/functional/example`, which load the build from `dist`. To install the browser
and run them:

    pnpm exec playwright install chromium
    pnpm run build
    pnpm run test:functional

`pnpm run dev:test:functional` builds the editor and runs the functional tests in a visible browser.


### Workflow

A standard development workflow involves:

1. `npm start` - to run development services
2. [localhost:9000/standalone/snow](http://localhost:9000/standalone/snow/) - to interactively develop and test an isolated example
3. `pnpm run dev:test:unit` - to run unit tests
4. If everything is working, run the functional tests: `pnpm run test:functional`.
