import hljs from 'highlight.js';
import Delta from 'quill-delta';
import Quill from '../../../core/quill';
import BoldBlot from '../../../formats/bold';
import CodeBlock, { CodeBlockContainer } from '../../../formats/code';
import Syntax, { CodeBlock as SyntaxCodeBlock } from '../../../modules/syntax';
import { initialize } from '../../helpers/unit';

const HIGHLIGHT_INTERVAL = 10;

describe('Syntax', function () {
  let quill;
  let moduleHighlightSpy;
  let optimizeSpy;

  beforeAll(function () {
    Syntax.register();
    Syntax.DEFAULTS.languages = [
      { key: 'javascript', label: 'Javascript' },
      { key: 'ruby', label: 'Ruby' },
    ];
  });

  afterAll(function () {
    Quill.register(CodeBlock, true);
    Quill.register(CodeBlockContainer, true);
  });

  beforeEach(function () {
    moduleHighlightSpy = vi.spyOn(Syntax.prototype, 'highlight');
    optimizeSpy = vi.fn();
  });

  async function waitForHighlight() {
    await vi.waitFor(() => {
      expect(moduleHighlightSpy).toHaveBeenCalled();
      expect(moduleHighlightSpy.mock.invocationCallOrder.at(-1))
        .toBeGreaterThan(optimizeSpy.mock.invocationCallOrder.at(-1) ?? 0);
    });
  }

  function initializeQuill(codeBlockText) {
    const codeBlockMarkup = codeBlockText ?? 'var test = 1;<br>var bugz = 0;<br>';
    const container = initialize(
      HTMLElement,
      `<pre data-language="javascript">${codeBlockMarkup}</pre>
      <p><br></p>`,
    );
    quill = new Quill(container, {
      modules: {
        syntax: {
          hljs,
          interval: HIGHLIGHT_INTERVAL,
        },
      },
    });
    quill.on(Quill.events.SCROLL_OPTIMIZE, optimizeSpy);
  }

  describe('highlightjs api', function () {
    it('logs no deprecation warning after code-block is applied (T1247520)', async function () {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      initializeQuill();

      await waitForHighlight();
      const logArgs = consoleSpy.mock.calls;
      expect(consoleSpy, `console.log was called with "${logArgs}"`)
        .not.toHaveBeenCalled();
      consoleSpy.mockClear();
    });

    it('works with no errors if old version of highlightjs is used', async function () {
      const { versionString } = hljs;
      const initialCodeBlockText = 'my text\n';

      hljs.versionString = '10.1.4';
      const highlightSpy = vi.spyOn(hljs, 'highlight').mockReturnValue({ value: initialCodeBlockText });

      initializeQuill(initialCodeBlockText);

      await waitForHighlight();
      expect(highlightSpy).toHaveBeenCalledWith('javascript', initialCodeBlockText);
      hljs.versionString = versionString;
      highlightSpy.mockClear();
    });

    it('uses modern api for new versions', async function () {
      const { versionString } = hljs;
      const initialCodeBlockText = 'my text\n';

      hljs.versionString = '12.1.1';
      const highlightSpy = vi.spyOn(hljs, 'highlight').mockReturnValue({ value: initialCodeBlockText });

      initializeQuill(initialCodeBlockText);

      await waitForHighlight();
      expect(highlightSpy).toHaveBeenCalledWith(initialCodeBlockText, { language: 'javascript' });
      hljs.versionString = versionString;
      highlightSpy.mockClear();
    });
  });

  describe('highlighting', function () {
    beforeEach(function () {
      initializeQuill();
    });

    it('initialize', function () {
      expect(quill.root).toEqualHTML(
        `<div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript">var test = 1;</div>
          <div class="ql-code-block" data-language="javascript">var bugz = 0;</div>
        </div>
        <p><br></p>`,
      );
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('var bugz = 0;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\n'),
      );
    });

    it('adds token', async function () {
      await waitForHighlight();
      expect(quill.root).toEqualHTML(
        `<div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> test = <span class="ql-token hljs-number">1</span>;</div>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`,
      );
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('var bugz = 0;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\n'),
      );
    });

    it('tokens do not escape', async function () {
      quill.deleteText(22, 6);
      await waitForHighlight();
      expect(quill.root).toEqualHTML(`
        <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> test = <span class="ql-token hljs-number">1</span>;</div>
        </div>
        <p>var bugz</p>`);
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('var bugz\n'),
      );
    });

    it('change language', async function () {
      quill.formatLine(0, 20, 'code-block', 'ruby');
      await waitForHighlight();
      expect(quill.root).toEqualHTML(`
        <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="ruby">var test = <span class="ql-token hljs-number">1</span>;</div>
          <div class="ql-code-block" data-language="ruby">var bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`);
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'ruby' })
          .insert('var bugz = 0;')
          .insert('\n', { 'code-block': 'ruby' })
          .insert('\n'),
      );
    });

    it('invalid language', async function () {
      quill.formatLine(0, 20, 'code-block', 'invalid');
      await waitForHighlight();
      expect(quill.root).toEqualHTML(`
        <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="plain">var test = 1;</div>
          <div class="ql-code-block" data-language="plain">var bugz = 0;</div>
        </div>
        <p><br></p>`);
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'plain' })
          .insert('var bugz = 0;')
          .insert('\n', { 'code-block': 'plain' })
          .insert('\n'),
      );
    });

    it('unformat first line', async function () {
      quill.formatLine(0, 1, 'code-block', false);
      await waitForHighlight();
      expect(quill.root).toEqualHTML(`
        <p>var test = 1;</p>
        <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`);
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;\nvar bugz = 0;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\n'),
      );
    });

    it('split container', async function () {
      quill.updateContents(new Delta().retain(14).insert('\n'));
      await waitForHighlight();
      expect(quill.root).toEqualHTML(
        `
        <div class="ql-code-block-container" spellcheck="false">
          <select class="ql-ui" contenteditable="false">
            <option value="javascript">Javascript</option>
            <option value="ruby">Ruby</option>
          </select>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> test = <span class="ql-token hljs-number">1</span>;</div>
        </div>
        <p><br></p>
        <div class="ql-code-block-container" spellcheck="false">
          <select class="ql-ui" contenteditable="false">
            <option value="javascript">Javascript</option>
            <option value="ruby">Ruby</option>
          </select>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`,
        false,
        false,
      );
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\nvar bugz = 0;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\n'),
      );
    });

    it('merge containers', async function () {
      quill.updateContents(new Delta().retain(14).insert('\n'));
      await waitForHighlight();
      quill.deleteText(14, 1);
      await waitForHighlight();
      expect(quill.root).toEqualHTML(
        `
        <div class="ql-code-block-container" spellcheck="false">
          <select class="ql-ui" contenteditable="false">
            <option value="javascript">Javascript</option>
            <option value="ruby">Ruby</option>
          </select>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> test = <span class="ql-token hljs-number">1</span>;</div>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`,
        false,
        false,
      );
      expect(quill.getContents()).toStrictEqual(
        new Delta()
          .insert('var test = 1;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('var bugz = 0;')
          .insert('\n', { 'code-block': 'javascript' })
          .insert('\n'),
      );
    });

    it('code language', function () {
      expect(quill.getSemanticHTML()).toContain(
        'data-language="javascript"',
      );
    });

    it('should not call selection change if editor is not focused to not refocus (T1233316)', function () {
      quill.setSelection(1, 1);
      quill.root.blur();

      const setSelectionSpy = vi.spyOn(quill, 'setSelection').mockImplementation(() => {});
      quill.getModule('syntax').highlight();

      expect(setSelectionSpy).not.toHaveBeenCalled();
      setSelectionSpy.mockClear();
    });

    describe('allowedChildren', function () {
      beforeAll(function () {
        SyntaxCodeBlock.allowedChildren.push(BoldBlot);
      });

      afterAll(function () {
        SyntaxCodeBlock.allowedChildren.pop();
      });

      it('modification', async function () {
        quill.formatText(2, 3, 'bold', true);
        await waitForHighlight();
        expect(quill.root).toEqualHTML(`
        <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">va</span><strong><span class="ql-token hljs-keyword">r</span> t</strong>est = <span class="ql-token hljs-number">1</span>;</div>
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">var</span> bugz = <span class="ql-token hljs-number">0</span>;</div>
        </div>
        <p><br></p>`);
        expect(quill.getContents()).toStrictEqual(
          new Delta()
            .insert('va')
            .insert('r t', { bold: true })
            .insert('est = 1;')
            .insert('\n', { 'code-block': 'javascript' })
            .insert('var bugz = 0;')
            .insert('\n', { 'code-block': 'javascript' })
            .insert('\n'),
        );
      });

      it('removal', async function () {
        quill.formatText(2, 3, 'bold', true);
        await waitForHighlight();
        quill.formatLine(0, 15, 'code-block', false);
        expect(quill.root).toEqualHTML(
          '<p>va<strong>r t</strong>est = 1;</p><p>var bugz = 0;</p><p><br></p>',
        );
        expect(quill.getContents()).toStrictEqual(
          new Delta()
            .insert('va')
            .insert('r t', { bold: true })
            .insert('est = 1;\nvar bugz = 0;\n\n'),
        );
      });

      it('addition', async function () {
        quill.setText('var test = 1;\n');
        quill.formatText(2, 3, 'bold', true);
        quill.formatLine(0, 1, 'code-block', 'javascript');
        await waitForHighlight();
        expect(quill.root).toEqualHTML(`
          <div class="ql-code-block-container" spellcheck="false">
          <div class="ql-code-block" data-language="javascript"><span class="ql-token hljs-keyword">va</span><strong><span class="ql-token hljs-keyword">r</span> t</strong>est = <span class="ql-token hljs-number">1</span>;</div>
        </div>`);
        expect(quill.getContents()).toStrictEqual(
          new Delta()
            .insert('va')
            .insert('r t', { bold: true })
            .insert('est = 1;')
            .insert('\n', { 'code-block': 'javascript' }),
        );
      });
    });
  });
});
