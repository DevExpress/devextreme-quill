import Delta from 'quill-delta';
import { Range } from '../../../core/selection';
import Quill from '../../../core';
import TableLite from '../../../modules/table/lite';
import TableMain from '../../../modules/table';

describe('Clipboard', function () {
  describe('events', function () {
    beforeEach(function () {
      this.quill = this.initialize(Quill, '<h1>0123</h1><p>5<em>67</em>8</p>');
      this.quill.setSelection(2, 5);
    });

    describe('paste', function () {
      beforeAll(function () {
        this.clipboardEvent = {
          clipboardData: {
            getData: (type) => (type === 'text/html' ? '<strong>|</strong>' : '|'),
          },
          preventDefault: () => {},
        };
      });

      it('pastes html data', function (done) {
        this.quill.clipboard.onCapturePaste(this.clipboardEvent);
        setTimeout(() => {
          expect(this.quill.root).toEqualHTML(
            '<p>01<strong>|</strong><em>7</em>8</p>',
          );
          expect(this.quill.getSelection()).toEqual(new Range(3));
          done();
        }, 2);
      });

      it('last line break should not be cut on a multiline text paste', function (done) {
        this.quill.setSelection(0, 8);

        const captureData = {
          ...this.clipboardEvent,
          clipboardData: {
            ...this.clipboardData,
            getData: (type) => (type === 'text/html' ? '1<br>' : '1\n'),
          },
        };

        this.quill.clipboard.onCapturePaste(captureData);
        setTimeout(() => {
          expect(this.quill.root).toEqualHTML(
            '<p>1</p><p>8</p>',
          );
          done();
        }, 2);
      });

      it('content with inline style should be rendered', function (done) {
        this.quill.setSelection(0, 0);
        const captureData = {
          ...this.clipboardEvent,
          clipboardData: {
            ...this.clipboardData,
            getData: (type) => {
              return type === 'text/html' ? '<p style="text-align: right;">123</p>' : '123';
            },
          },
        };

        this.quill.clipboard.onCapturePaste(captureData);

        setTimeout(() => {
          expect(this.quill.root).toEqualHTML(
            '<p class="ql-align-right">123</p><h1>0123</h1><p>5<em>67</em>8</p>',
          );
          done();
        }, 2);
      });

      describe('restoreStyleAttribute and replaceStyleAttribute methods', function () {
        beforeEach(function () {
          this.sourceReplaceStyleAttribute = Quill.replaceStyleAttribute;
          this.sourceRestoreStyleAttribute = Quill.restoreStyleAttribute;
          this.replaceStyleAttributeCallCount = 0;
          this.restoreStyleAttributeCallCount = 0;
          Quill.replaceStyleAttribute = () => {
            this.replaceStyleAttributeCallCount += 1;
          };
          Quill.restoreStyleAttribute = () => {
            this.restoreStyleAttributeCallCount += 1;
          };
        });

        afterEach(function () {
          Quill.replaceStyleAttribute = this.sourceReplaceStyleAttribute;
          Quill.restoreStyleAttribute = this.sourceRestoreStyleAttribute;
        });

        it('should be called on paste', function (done) {
          this.quill.setSelection(0, 0);
          const captureData = {
            ...this.clipboardEvent,
            clipboardData: {
              ...this.clipboardData,
              getData: (type) => {
                return type === 'text/html' ? '<p style="text-align: right;">123</p>' : '123';
              },
            },
          };

          this.quill.clipboard.onCapturePaste(captureData);

          setTimeout(() => {
            expect(this.replaceStyleAttributeCallCount).toEqual(1);
            expect(this.restoreStyleAttributeCallCount).toEqual(1);
            done();
          }, 2);
        });
      });

      // Copying from Word includes both html and files
      it('pastes html data if present with file', function (done) {
        const upload = spyOn(this.quill.uploader, 'upload');
        this.quill.clipboard.onCapturePaste({
          ...this.clipboardEvent,
          clipboardData: {
            ...this.clipboardEvent.clipboardData,
            files: ['file'],
          },
        });
        setTimeout(() => {
          expect(upload).not.toHaveBeenCalled();
          expect(this.quill.root).toEqualHTML(
            '<p>01<strong>|</strong><em>7</em>8</p>',
          );
          expect(this.quill.getSelection()).toEqual(new Range(3));
          done();
        }, 2);
      });

      it('pastes image file if present with image only html', function (done) {
        const upload = spyOn(this.quill.uploader, 'upload');
        this.quill.clipboard.onCapturePaste({
          ...this.clipboardEvent,
          clipboardData: {
            getData: (type) => (type === 'text/html'
              ? '<meta charset=\'utf-8\'><img src="/assets/favicon.png"/>'
              : '|'),
            files: ['file'],
          },
        });
        setTimeout(() => {
          expect(upload).toHaveBeenCalled();
          done();
        }, 2);
      });

      it('does not fire selection-change', function (done) {
        const change = jasmine.createSpy('change');
        this.quill.on('selection-change', change);
        this.quill.clipboard.onCapturePaste(this.clipboardEvent);
        setTimeout(function () {
          expect(change).not.toHaveBeenCalled();
          done();
        }, 2);
      });
    });

    describe('cut', () => {
      beforeEach(function () {
        this.clipboardData = {};
        this.clipboardEvent = {
          clipboardData: {
            setData: (type, data) => {
              this.clipboardData[type] = data;
            },
          },
          preventDefault: () => {},
        };
      });

      it('keeps formats of first line', function (done) {
        this.quill.clipboard.onCaptureCopy(this.clipboardEvent, true);
        setTimeout(() => {
          expect(this.quill.root).toEqualHTML('<h1>01<em>7</em>8</h1>');
          expect(this.quill.getSelection()).toEqual(new Range(2));
          expect(this.clipboardData['text/plain']).toEqual('23\n56');
          expect(this.clipboardData['text/html']).toEqual(
            '<h1>23</h1><p>5<em>6</em></p>',
          );
          done();
        }, 2);
      });
    });

    it('dangerouslyPasteHTML(html)', function () {
      this.quill.clipboard.dangerouslyPasteHTML('<i>ab</i><b>cd</b>');
      expect(this.quill.root).toEqualHTML(
        '<p><em>ab</em><strong>cd</strong></p>',
      );
    });

    it('dangerouslyPasteHTML(index, html)', function () {
      this.quill.clipboard.dangerouslyPasteHTML(2, '<b>ab</b>');
      expect(this.quill.root).toEqualHTML(
        '<h1>01<strong>ab</strong>23</h1><p>5<em>67</em>8</p>',
      );
    });
  });

  describe('convert', function () {
    beforeEach(function () {
      const quill = this.initialize(Quill, '');
      this.clipboard = quill.clipboard;
    });

    it('plain text', function () {
      const delta = this.clipboard.convert({ html: 'simple plain text' });
      expect(delta).toEqual(new Delta().insert('simple plain text'));
    });

    it('whitespace', function () {
      const html = '<div> 0 </div><div> <div> 1 2 <span> 3 </span> 4 </div> </div>'
        + '<div><span>5 </span><span>6 </span><span> 7</span><span> 8</span></div>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(new Delta().insert('0\n1 2  3  4\n5 6  7 8'));
    });

    it('inline whitespace', function () {
      const html = '<p>0 <strong>1</strong> 2</p>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(
        new Delta().insert('0 ').insert('1', { bold: true }).insert(' 2'),
      );
    });

    it('intentional whitespace', function () {
      const html = '<span>0&nbsp;<strong>1</strong>&nbsp;2</span>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(
        new Delta()
          .insert('0\u00a0')
          .insert('1', { bold: true })
          .insert('\u00a02'),
      );
    });

    it('consecutive intentional whitespace', function () {
      const html = '<strong>&nbsp;&nbsp;1&nbsp;&nbsp;</strong>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(
        new Delta().insert('\u00a0\u00a01\u00a0\u00a0', { bold: true }),
      );
    });

    it('break', function () {
      const html = '<div>0<br>1</div><div>2<br></div><div>3</div><div><br>4</div><div><br></div><div>5</div>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(new Delta().insert('0\n1\n2\n3\n\n4\n\n5'));
    });

    it('empty block', function () {
      const html = '<h1>Test</h1><h2></h2><p>Body</p>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(
        new Delta()
          .insert('Test\n', { header: 1 })
          .insert('\n', { header: 2 })
          .insert('Body'),
      );
    });

    it('mixed inline and block', function () {
      const delta = this.clipboard.convert({
        html: '<div>One<div>Two</div></div>',
      });
      expect(delta).toEqual(new Delta().insert('One\nTwo'));
    });

    it('alias', function () {
      const delta = this.clipboard.convert({
        html: '<b>Bold</b><i>Italic</i>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('Bold', { bold: true })
          .insert('Italic', { italic: true }),
      );
    });

    it('pre', function () {
      const html = '<pre> 01 \n 23 </pre>';
      const delta = this.clipboard.convert({ html });
      expect(delta).toEqual(
        new Delta().insert(' 01 \n 23 \n', { 'code-block': true }),
      );
    });

    it('nested list', function () {
      const delta = this.clipboard.convert({
        html: '<ol><li>One</li><li class="ql-indent-1">Alpha</li></ol>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('One\n', { list: 'ordered' })
          .insert('Alpha\n', { list: 'ordered', indent: 1 }),
      );
    });

    it('html nested list', function () {
      const delta = this.clipboard.convert({
        html: '<ol><li>One<ol><li>Alpha</li><li>Beta<ol><li>I</li></ol></li></ol></li></ol>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('One\n', { list: 'ordered' })
          .insert('Alpha\nBeta\n', { list: 'ordered', indent: 1 })
          .insert('I\n', { list: 'ordered', indent: 2 }),
      );
    });

    it('html nested bullet', function () {
      const delta = this.clipboard.convert({
        html: '<ul><li>One<ul><li>Alpha</li><li>Beta<ul><li>I</li></ul></li></ul></li></ul>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('One\n', { list: 'bullet' })
          .insert('Alpha\nBeta\n', { list: 'bullet', indent: 1 })
          .insert('I\n', { list: 'bullet', indent: 2 }),
      );
    });

    it('html nested checklist', function () {
      const delta = this.clipboard.convert({
        html:
          '<ul><li data-list="checked">One<ul><li data-list="checked">Alpha</li><li data-list="checked">Beta'
          + '<ul><li data-list="checked">I</li></ul></li></ul></li></ul>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('One\n', { list: 'checked' })
          .insert('Alpha\nBeta\n', { list: 'checked', indent: 1 })
          .insert('I\n', { list: 'checked', indent: 2 }),
      );
    });

    it('html partial list', function () {
      const delta = this.clipboard.convert({
        html: '<ol><li><ol><li><ol><li>iiii</li></ol></li><li>bbbb</li></ol></li><li>2222</li></ol>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('iiii\n', { list: 'ordered', indent: 2 })
          .insert('bbbb\n', { list: 'ordered', indent: 1 })
          .insert('2222\n', { list: 'ordered' }),
      );
    });

    it('block embed', function () {
      const delta = this.clipboard.convert({
        html: '<p>01</p><iframe src="#"></iframe><p>34</p>',
      });
      expect(delta).toEqual(
        new Delta().insert('01\n').insert({ video: '#' }).insert('34'),
      );
    });

    it('block embeds within blocks', function () {
      const delta = this.clipboard.convert({
        html: '<h1>01<iframe src="#"></iframe>34</h1><p>67</p>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('01\n', { header: 1 })
          .insert({ video: '#' }, { header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('wrapped block embed', function () {
      const delta = this.clipboard.convert({
        html: '<h1>01<a href="/"><iframe src="#"></iframe></a>34</h1><p>67</p>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('01\n', { header: 1 })
          .insert({ video: '#' }, { link: '/', header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('wrapped block embed with siblings', function () {
      const delta = this.clipboard.convert({
        html: '<h1>01<a href="/">a<iframe src="#"></iframe>b</a>34</h1><p>67</p>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('01', { header: 1 })
          .insert('a\n', { link: '/', header: 1 })
          .insert({ video: '#' }, { link: '/', header: 1 })
          .insert('b', { link: '/', header: 1 })
          .insert('34\n', { header: 1 })
          .insert('67'),
      );
    });

    it('attributor and style match', function () {
      const delta = this.clipboard.convert({
        html: '<p style="direction:rtl;">Test</p>',
      });
      expect(delta).toEqual(new Delta().insert('Test\n', { direction: 'rtl' }));
    });

    it('text decoration', function () {
      const delta = this.clipboard.convert({
        html: `
        <span style="text-decoration: underline;">test1</span>
        <span style="text-decoration: line-through;">test2</span>
        <span style="text-decoration: underline line-through;">test3</span>
        `,
      });

      expect(delta).toEqual(
        new Delta()
          .insert('test1', { underline: true })
          .insert('test2', { strike: true })
          .insert('test3', { strike: true, underline: true }),
      );
    });

    it('nested styles', function () {
      const delta = this.clipboard.convert({
        html: '<span style="color: red;"><span style="color: blue;">Test</span></span>',
      });
      expect(delta).toEqual(new Delta().insert('Test', { color: 'blue' }));
    });

    it('custom matcher', function () {
      this.clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        let index = 0;
        const regex = /https?:\/\/[^\s]+/g;
        let match = null;
        const composer = new Delta();

        while ((match = regex.exec(node.data))) {
          composer.retain(match.index - index);
          index = regex.lastIndex;
          composer.retain(match[0].length, { link: match[0] });
        }
        return delta.compose(composer);
      });
      const delta = this.clipboard.convert({
        html: 'http://github.com https://quilljs.com',
      });
      const expected = new Delta()
        .insert('http://github.com', { link: 'http://github.com' })
        .insert(' ')
        .insert('https://quilljs.com', { link: 'https://quilljs.com' });
      expect(delta).toEqual(expected);
    });

    it('does not execute javascript', function () {
      window.unsafeFunction = jasmine.createSpy('unsafeFunction');
      const html = "<img src='/assets/favicon.png' onload='window.unsafeFunction()'/>";
      this.clipboard.convert({ html });
      expect(window.unsafeFunction).not.toHaveBeenCalled();
      delete window.unsafeFunction;
    });

    it('xss', function () {
      const delta = this.clipboard.convert({
        html: '<script>alert(2);</script>',
      });
      expect(delta).toEqual(new Delta().insert(''));
    });

    it('text matcher', function () {
      this.clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        const composer = new Delta();

        composer.retain(node.data.length, { bold: true });

        return delta.compose(composer);
      });

      const delta = this.clipboard.convert({
        html: '',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', { bold: true });
      expect(delta).toEqual(expected);
    });

    it('text with new lines', function () {
      const delta = this.clipboard.convert({
        html: '',
        text: 'ab\nc\nd',
      });

      const expected = new Delta().insert('ab\nc\nd');
      expect(delta).toEqual(expected);
    });

    it('text matcher and html text content', function () {
      this.clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
        const composer = new Delta();

        composer.retain(node.data.length, { italic: true });

        return delta.compose(composer);
      });

      const delta = this.clipboard.convert({
        html: 'simple text',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', { italic: true });
      expect(delta).toEqual(expected);
    });

    it('apply several text matchers', function () {
      const prepareMatcher = (formatName) => (node, delta) => {
        const composer = new Delta();

        composer.retain(node.data.length, { [formatName]: true });

        return delta.compose(composer);
      };

      this.clipboard.addMatcher(Node.TEXT_NODE, prepareMatcher('bold'));
      this.clipboard.addMatcher(Node.TEXT_NODE, prepareMatcher('italic'));

      const delta = this.clipboard.convert({
        html: '',
        text: 'simple text',
      });

      const expected = new Delta().insert('simple text', {
        bold: true,
        italic: true,
      });
      expect(delta).toEqual(expected);
    });

    it('handle empty text correctly', function () {
      this.clipboard.addMatcher(Node.TEXT_NODE, (node, delta) => delta);

      const delta = this.clipboard.convert({
        html: null,
      });

      expect(delta).toEqual(new Delta());
    });

    it('handle stringified html markup as text', function () {
      this.clipboard.addMatcher(Node.TEXT_NODE, (node, delta) => delta);

      const delta = this.clipboard.convert({
        text: '<h1>123</h1>',
      });

      expect(delta).toEqual(new Delta().insert('<h1>123</h1>'));
    });
  });

  describe('table matchers', function () {
    beforeAll(function () {
      Quill.register({ 'modules/table': TableLite }, true);
    });
    afterAll(function () {
      Quill.register({ 'modules/table': TableMain }, true);
    });

    beforeEach(function () {
      this.quill = this.initialize(Quill, '', this.container, {
        modules: { table: true },
      });
    });

    it('html table', function () {
      const delta = this.quill.clipboard.convert({
        html:
          '<table>'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('A1\nA2\nA3\n', { tableHeaderCell: 1 })
          .insert('B1\n\nB3\n', { table: 2 }),
      );
    });

    it('table with dimensions', function () {
      const delta = this.quill.clipboard.convert({
        html:
          '<table height="400px" width="500px">'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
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
      const delta = this.quill.clipboard.convert({
        html:
          '<table>'
          + '<thead><tr><td width="20px" height="10px">A1</td><td width="50px">A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td height="100px">B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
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
      const delta = this.quill.clipboard.convert({
        html:
          '<table width="500px" height="200px">'
          + '<tbody><tr><td width="100px" height="200px">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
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
      const delta = this.quill.clipboard.convert({
        html:
          '<table style="height:400px; width: 500px;">'
          + '<thead><tr><td>A1</td><td>A2</td><td>A3</td></tr></thead>'
          + '<tbody><tr><td>B1</td><td></td><td>B3</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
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
      const delta = this.quill.clipboard.convert({
        html:
          '<table>'
          + '<tbody><tr><td style="width: 100px; height: 200px;">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
        new Delta()
          .insert('A1\n', { table: 1, cellWidth: '100px', cellHeight: '200px' })
          .insert('A2\n', { table: 1 }),
      );
    });

    it('table and cells with style dimensions', function () {
      const delta = this.quill.clipboard.convert({
        html:
          '<table style="width: 500px; height: 200px;">'
          + '<tbody><tr><td style="width: 100px; height: 200px;">A1</td><td>A2</td></tr></tbody>'
          + '</table>',
      });
      expect(delta).toEqual(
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
      const delta = this.quill.clipboard.convert({
        html: '<p width="20px" height="30px">test</p>',
      });
      expect(delta).toEqual(new Delta().insert('test'));
    });

    it('simple blocks with style dimensions', function () {
      const delta = this.quill.clipboard.convert({
        html: '<p style="width: 100px; height: 200px">test</p>',
      });
      expect(delta).toEqual(new Delta().insert('test'));
    });

    it('embeds', function () {
      const delta = this.quill.clipboard.convert({
        html: '<div>01<img src="/assets/favicon.png" height="200" width="300">34</div>',
      });
      const expected = new Delta()
        .insert('01')
        .insert(
          { image: '/assets/favicon.png' },
          { height: '200', width: '300' },
        )
        .insert('34');
      expect(delta).toEqual(expected);
    });
  });
});
