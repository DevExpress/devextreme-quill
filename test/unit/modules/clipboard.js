import Delta from 'quill-delta';
import { Range } from '../../../core/selection';
import Quill from '../../../core';
import TableLite from '../../../modules/table/lite';
import TableMain from '../../../modules/table';
import { container, initialize, sleep } from '../../helpers/unit';

describe('Clipboard', function () {
  describe('events', function () {
    let quill;
    let clipboardEvent;
    let clipboardData;

    beforeEach(function () {
      quill = initialize(Quill, '<h1>0123</h1><p>5<em>67</em>8</p>');
      quill.setSelection(2, 5);
    });

    describe('paste', function () {
      beforeAll(function () {
        clipboardEvent = {
          clipboardData: {
            getData: (type) => (type === 'text/html' ? '<strong>|</strong>' : '|'),
          },
          preventDefault: () => {},
        };
      });

      it('pastes html data', async function () {
        quill.clipboard.onCapturePaste(clipboardEvent);
        await sleep(2);
        expect(quill.root).toEqualHTML(
          '<p>01<strong>|</strong><em>7</em>8</p>',
        );
        expect(quill.getSelection()).toStrictEqual(new Range(3));
      });

      it('last line break should not be cut on a multiline text paste', async function () {
        quill.setSelection(0, 8);

        const captureData = {
          ...clipboardEvent,
          clipboardData: {
            ...clipboardData,
            getData: (type) => (type === 'text/html' ? '1<br>' : '1\n'),
          },
        };

        quill.clipboard.onCapturePaste(captureData);
        await sleep(2);
        expect(quill.root).toEqualHTML(
          '<p>1</p><p>8</p>',
        );
      });

      it('content with inline style should be rendered', async function () {
        quill.setSelection(0, 0);
        const captureData = {
          ...clipboardEvent,
          clipboardData: {
            ...clipboardData,
            getData: (type) => {
              return type === 'text/html' ? '<p style="text-align: right;">123</p>' : '123';
            },
          },
        };

        quill.clipboard.onCapturePaste(captureData);

        await sleep(2);
        expect(quill.root).toEqualHTML(
          '<p class="ql-align-right">123</p><h1>0123</h1><p>5<em>67</em>8</p>',
        );
      });

      describe('restoreStyleAttribute and replaceStyleAttribute methods', function () {
        let sourceReplaceStyleAttribute;
        let sourceRestoreStyleAttribute;
        let replaceStyleAttributeCallCount;
        let restoreStyleAttributeCallCount;

        beforeEach(function () {
          sourceReplaceStyleAttribute = Quill.replaceStyleAttribute;
          sourceRestoreStyleAttribute = Quill.restoreStyleAttribute;
          replaceStyleAttributeCallCount = 0;
          restoreStyleAttributeCallCount = 0;
          Quill.replaceStyleAttribute = () => {
            replaceStyleAttributeCallCount += 1;
          };
          Quill.restoreStyleAttribute = () => {
            restoreStyleAttributeCallCount += 1;
          };
        });

        afterEach(function () {
          Quill.replaceStyleAttribute = sourceReplaceStyleAttribute;
          Quill.restoreStyleAttribute = sourceRestoreStyleAttribute;
        });

        it('should be called on paste', async function () {
          quill.setSelection(0, 0);
          const captureData = {
            ...clipboardEvent,
            clipboardData: {
              ...clipboardData,
              getData: (type) => {
                return type === 'text/html' ? '<p style="text-align: right;">123</p>' : '123';
              },
            },
          };

          quill.clipboard.onCapturePaste(captureData);

          await sleep(2);
          expect(replaceStyleAttributeCallCount).toStrictEqual(1);
          expect(restoreStyleAttributeCallCount).toStrictEqual(1);
        });
      });

      // Copying from Word includes both html and files
      it('pastes html data if present with file', async function () {
        const upload = vi.spyOn(quill.uploader, 'upload').mockImplementation(() => {});
        quill.clipboard.onCapturePaste({
          ...clipboardEvent,
          clipboardData: {
            ...clipboardEvent.clipboardData,
            files: ['file'],
          },
        });
        await sleep(2);
        expect(upload).not.toHaveBeenCalled();
        expect(quill.root).toEqualHTML(
          '<p>01<strong>|</strong><em>7</em>8</p>',
        );
        expect(quill.getSelection()).toStrictEqual(new Range(3));
      });

      it('pastes image file if present with image only html', async function () {
        const upload = vi.spyOn(quill.uploader, 'upload').mockImplementation(() => {});
        quill.clipboard.onCapturePaste({
          ...clipboardEvent,
          clipboardData: {
            getData: (type) => (type === 'text/html'
              ? '<meta charset=\'utf-8\'><img src="/assets/favicon.png"/>'
              : '|'),
            files: ['file'],
          },
        });
        await sleep(2);
        expect(upload).toHaveBeenCalled();
      });

      it('does not fire selection-change', async function () {
        const change = vi.fn();
        quill.on('selection-change', change);
        quill.clipboard.onCapturePaste(clipboardEvent);
        await sleep(2);
        expect(change).not.toHaveBeenCalled();
      });
    });

    describe('cut', () => {
      beforeEach(function () {
        clipboardData = {};
        clipboardEvent = {
          clipboardData: {
            setData: (type, data) => {
              clipboardData[type] = data;
            },
          },
          preventDefault: () => {},
        };
      });

      it('keeps formats of first line', async function () {
        quill.clipboard.onCaptureCopy(clipboardEvent, true);
        await sleep(2);
        expect(quill.root).toEqualHTML('<h1>01<em>7</em>8</h1>');
        expect(quill.getSelection()).toStrictEqual(new Range(2));
        expect(clipboardData['text/plain']).toStrictEqual('23\n56');
        expect(clipboardData['text/html']).toStrictEqual(
          '<h1>23</h1><p>5<em>6</em></p>',
        );
      });
    });

    it('dangerouslyPasteHTML(html)', function () {
      quill.clipboard.dangerouslyPasteHTML('<i>ab</i><b>cd</b>');
      expect(quill.root).toEqualHTML(
        '<p><em>ab</em><strong>cd</strong></p>',
      );
    });

    it('dangerouslyPasteHTML(index, html)', function () {
      quill.clipboard.dangerouslyPasteHTML(2, '<b>ab</b>');
      expect(quill.root).toEqualHTML(
        '<h1>01<strong>ab</strong>23</h1><p>5<em>67</em>8</p>',
      );
    });
  });

  describe('convert', function () {
    let clipboard;

    beforeEach(function () {
      const quill = initialize(Quill, '');
      clipboard = quill.clipboard;
    });

    it('plain text', function () {
      const delta = clipboard.convert({ html: 'simple plain text' });
      expect(delta).toStrictEqual(new Delta().insert('simple plain text'));
    });

    it('whitespace', function () {
      const html = '<div> 0 </div><div> <div> 1 2 <span> 3 </span> 4 </div> </div>'
        + '<div><span>5 </span><span>6 </span><span> 7</span><span> 8</span></div>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(new Delta().insert('0\n1 2  3  4\n5 6  7 8'));
    });

    it('inline whitespace', function () {
      const html = '<p>0 <strong>1</strong> 2</p>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(
        new Delta().insert('0 ').insert('1', { bold: true }).insert(' 2'),
      );
    });

    it('intentional whitespace', function () {
      const html = '<span>0&nbsp;<strong>1</strong>&nbsp;2</span>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('0\u00a0')
          .insert('1', { bold: true })
          .insert('\u00a02'),
      );
    });

    it('consecutive intentional whitespace', function () {
      const html = '<strong>&nbsp;&nbsp;1&nbsp;&nbsp;</strong>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(
        new Delta().insert('\u00a0\u00a01\u00a0\u00a0', { bold: true }),
      );
    });

    it('break', function () {
      const html = '<div>0<br>1</div><div>2<br></div><div>3</div><div><br>4</div><div><br></div><div>5</div>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(new Delta().insert('0\n1\n2\n3\n\n4\n\n5'));
    });

    it('empty block', function () {
      const html = '<h1>Test</h1><h2></h2><p>Body</p>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('Test\n', { header: 1 })
          .insert('\n', { header: 2 })
          .insert('Body'),
      );
    });

    it('mixed inline and block', function () {
      const delta = clipboard.convert({
        html: '<div>One<div>Two</div></div>',
      });
      expect(delta).toStrictEqual(new Delta().insert('One\nTwo'));
    });

    it('alias', function () {
      const delta = clipboard.convert({
        html: '<b>Bold</b><i>Italic</i>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('Bold', { bold: true })
          .insert('Italic', { italic: true }),
      );
    });

    it('pre', function () {
      const html = '<pre> 01 \n 23 </pre>';
      const delta = clipboard.convert({ html });
      expect(delta).toStrictEqual(
        new Delta().insert(' 01 \n 23 \n', { 'code-block': true }),
      );
    });

    it('nested list', function () {
      const delta = clipboard.convert({
        html: '<ol><li>One</li><li class="ql-indent-1">Alpha</li></ol>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('One\n', { list: 'ordered' })
          .insert('Alpha\n', { list: 'ordered', indent: 1 }),
      );
    });

    it('html nested list', function () {
      const delta = clipboard.convert({
        html: '<ol><li>One<ol><li>Alpha</li><li>Beta<ol><li>I</li></ol></li></ol></li></ol>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('One\n', { list: 'ordered' })
          .insert('Alpha\nBeta\n', { list: 'ordered', indent: 1 })
          .insert('I\n', { list: 'ordered', indent: 2 }),
      );
    });

    it('html nested bullet', function () {
      const delta = clipboard.convert({
        html: '<ul><li>One<ul><li>Alpha</li><li>Beta<ul><li>I</li></ul></li></ul></li></ul>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('One\n', { list: 'bullet' })
          .insert('Alpha\nBeta\n', { list: 'bullet', indent: 1 })
          .insert('I\n', { list: 'bullet', indent: 2 }),
      );
    });

    it('html nested checklist', function () {
      const delta = clipboard.convert({
        html:
          '<ul><li data-list="checked">One<ul><li data-list="checked">Alpha</li><li data-list="checked">Beta'
          + '<ul><li data-list="checked">I</li></ul></li></ul></li></ul>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('One\n', { list: 'checked' })
          .insert('Alpha\nBeta\n', { list: 'checked', indent: 1 })
          .insert('I\n', { list: 'checked', indent: 2 }),
      );
    });

    it('html partial list', function () {
      const delta = clipboard.convert({
        html: '<ol><li><ol><li><ol><li>iiii</li></ol></li><li>bbbb</li></ol></li><li>2222</li></ol>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('iiii\n', { list: 'ordered', indent: 2 })
          .insert('bbbb\n', { list: 'ordered', indent: 1 })
          .insert('2222\n', { list: 'ordered' }),
      );
    });

    it('block embed', function () {
      const delta = clipboard.convert({
        html: '<p>01</p><iframe src="about:blank"></iframe><p>34</p>',
      });
      expect(delta).toStrictEqual(
        new Delta().insert('01\n').insert({ video: 'about:blank' }).insert('34'),
      );
    });

    it('block embeds within blocks', function () {
      const delta = clipboard.convert({
        html: '<h1>01<iframe src="about:blank"></iframe>34</h1><p>67</p>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('01\n', { header: 1 })
          .insert({ video: 'about:blank' }, { header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('wrapped block embed', function () {
      const delta = clipboard.convert({
        html: '<h1>01<a href="/"><iframe src="about:blank"></iframe></a>34</h1><p>67</p>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('01\n', { header: 1 })
          .insert({ video: 'about:blank' }, { link: '/', header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('wrapped block embed with siblings', function () {
      const delta = clipboard.convert({
        html: '<h1>01<a href="/">a<iframe src="about:blank"></iframe>b</a>34</h1><p>67</p>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('01', { header: 1 })
          .insert('a\n', { link: '/', header: 1 })
          .insert({ video: 'about:blank' }, { link: '/', header: 1 })
          .insert('b', { link: '/', header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('attributor and style match', function () {
      const delta = clipboard.convert({
        html: '<p style="direction:rtl;">Test</p>',
      });
      expect(delta).toStrictEqual(new Delta().insert('Test\n', { direction: 'rtl' }));
    });

    it('text decoration', function () {
      const delta = clipboard.convert({
        html: `
        <span style="text-decoration: underline;">test1</span>
        <span style="text-decoration: line-through;">test2</span>
        <span style="text-decoration: underline line-through;">test3</span>
        `,
      });

      expect(delta).toStrictEqual(
        new Delta()
          .insert('test1', { underline: true })
          .insert('test2', { strike: true })
          .insert('test3', { strike: true, underline: true }),
      );
    });

    it('nested styles', function () {
      const delta = clipboard.convert({
        html: '<span style="color: red;"><span style="color: blue;">Test</span></span>',
      });
      expect(delta).toStrictEqual(new Delta().insert('Test', { color: 'blue' }));
    });

    it('custom matcher', function () {
      clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        let index = 0;
        const regex = /https?:\/\/[^\s]+/g;
        const composer = new Delta();

        let match = regex.exec(node.data);
        while (match !== null) {
          composer.retain(match.index - index);
          index = regex.lastIndex;
          composer.retain(match[0].length, { link: match[0] });
          match = regex.exec(node.data);
        }
        return delta.compose(composer);
      });
      const delta = clipboard.convert({
        html: 'http://github.com https://quilljs.com',
      });
      const expected = new Delta()
        .insert('http://github.com', { link: 'http://github.com' })
        .insert(' ')
        .insert('https://quilljs.com', { link: 'https://quilljs.com' });
      expect(delta).toStrictEqual(expected);
    });

    it('does not execute javascript', function () {
      window.unsafeFunction = vi.fn();
      const html = "<img src='/assets/favicon.png' onload='window.unsafeFunction()'/>";
      clipboard.convert({ html });
      expect(window.unsafeFunction).not.toHaveBeenCalled();
      delete window.unsafeFunction;
    });

    it('xss', function () {
      const delta = clipboard.convert({
        html: '<script>alert(2);</script>',
      });
      expect(delta).toStrictEqual(new Delta().insert(''));
    });

    it('text matcher', function () {
      clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        const composer = new Delta();

        composer.retain(node.data.length, { bold: true });

        return delta.compose(composer);
      });

      const delta = clipboard.convert({
        html: '',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', { bold: true });
      expect(delta).toStrictEqual(expected);
    });

    it('text with new lines', function () {
      const delta = clipboard.convert({
        html: '',
        text: 'ab\nc\nd',
      });

      const expected = new Delta().insert('ab\nc\nd');
      expect(delta).toStrictEqual(expected);
    });

    it('text matcher and html text content', function () {
      clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        const composer = new Delta();

        composer.retain(node.data.length, { italic: true });

        return delta.compose(composer);
      });

      const delta = clipboard.convert({
        html: 'simple text',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', { italic: true });
      expect(delta).toStrictEqual(expected);
    });

    it('apply several text matchers', function () {
      const prepareMatcher = (formatName) => (node, delta) => {
        const composer = new Delta();

        composer.retain(node.data.length, { [formatName]: true });

        return delta.compose(composer);
      };

      clipboard.addMatcher(Node.TEXT_NODE, prepareMatcher('bold'));
      clipboard.addMatcher(Node.TEXT_NODE, prepareMatcher('italic'));

      const delta = clipboard.convert({
        html: '',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', {
        bold: true,
        italic: true,
      });
      expect(delta).toStrictEqual(expected);
    });

    it('handle empty text correctly', function () {
      clipboard.addMatcher(Node.TEXT_NODE, (node, delta) => delta);

      const delta = clipboard.convert({
        html: null,
      });

      expect(delta).toStrictEqual(new Delta());
    });

    it('handle stringified html markup as text', function () {
      clipboard.addMatcher(Node.TEXT_NODE, (node, delta) => delta);

      const delta = clipboard.convert({
        text: '<h1>123</h1>',
      });

      expect(delta).toStrictEqual(new Delta().insert('<h1>123</h1>'));
    });
  });

  describe('table matchers', function () {
    let quill;

    beforeAll(function () {
      Quill.register({ 'modules/table': TableLite }, true);
    });
    afterAll(function () {
      Quill.register({ 'modules/table': TableMain }, true);
    });

    beforeEach(function () {
      quill = initialize(Quill, '', container, {
        modules: { table: true },
      });
    });

    it('html table', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table>'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\nA2\nA3\n', { tableHeaderCell: 1 })
          .insert('B1\n\nB3\n', { table: 2 }),
      );
    });

    it('table with dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table height="400px" width="500px">'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\nA2\nA3\n', {
            tableHeaderCell: 1,
            tableWidth: '500px',
            tableHeight: '400px',
          })
          .insert('B1\n\nB3\n', {
            table: 2,
            tableWidth: '500px',
            tableHeight: '400px',
          }),
      );
    });

    it('table cells with dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table>'
          + '<thead><tr><td width="20px" height="10px">A1</td><td width="50px">A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td height="100px">B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\n', {
            tableHeaderCell: 1,
            cellWidth: '20px',
            cellHeight: '10px',
          })
          .insert('A2\n', { tableHeaderCell: 1, cellWidth: '50px' })
          .insert('A3\n', { tableHeaderCell: 1 })
          .insert('B1\n\n', { table: 2 })
          .insert('B3\n', { table: 2, cellHeight: '100px' }),
      );
    });

    it('table and cells with dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table width="500px" height="200px">'
          + '<tbody><tr><td width="100px" height="200px">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\n', {
            table: 1,
            tableWidth: '500px',
            tableHeight: '200px',
            cellWidth: '100px',
            cellHeight: '200px',
          })
          .insert('A2\n', {
            table: 1,
            tableWidth: '500px',
            tableHeight: '200px',
          }),
      );
    });

    it('table with style dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table style="height:400px; width: 500px;">'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\nA2\nA3\n', {
            tableHeaderCell: 1,
            tableWidth: '500px',
            tableHeight: '400px',
          })
          .insert('B1\n\nB3\n', {
            table: 2,
            tableWidth: '500px',
            tableHeight: '400px',
          }),
      );
    });

    it('table cells with style dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table>'
          + '<tbody><tr><td style="width: 100px; height: 200px;">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\n', { table: 1, cellWidth: '100px', cellHeight: '200px' })
          .insert('A2\n', { table: 1 }),
      );
    });

    it('table and cells with style dimensions', function () {
      const delta = quill.clipboard.convert({
        html:
          '<table style="width: 500px; height: 200px;">'
          + '<tbody><tr><td style="width: 100px; height: 200px;">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toStrictEqual(
        new Delta()
          .insert('A1\n', {
            table: 1,
            tableWidth: '500px',
            tableHeight: '200px',
            cellWidth: '100px',
            cellHeight: '200px',
          })
          .insert('A2\n', {
            table: 1,
            tableWidth: '500px',
            tableHeight: '200px',
          }),
      );
    });

    it('simple blocks with dimensions', function () {
      const delta = quill.clipboard.convert({
        html: '<p width="20px" height="30px">test</p>',
      });
      expect(delta).toStrictEqual(new Delta().insert('test'));
    });

    it('simple blocks with style dimensions', function () {
      const delta = quill.clipboard.convert({
        html: '<p style="width: 100px; height: 200px">test</p>',
      });
      expect(delta).toStrictEqual(new Delta().insert('test'));
    });

    it('embeds', function () {
      const delta = quill.clipboard.convert({
        html: '<div>01<img src="/assets/favicon.png" height="200" width="300">34</div>',
      });
      const expected = new Delta()
        .insert('01')
        .insert(
          { image: '/assets/favicon.png' },
          { height: '200', width: '300' },
        )
        .insert('34');
      expect(delta).toStrictEqual(expected);
    });
  });
});
