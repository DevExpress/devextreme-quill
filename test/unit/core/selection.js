import Selection, { Range } from '../../../core/selection';
import Cursor from '../../../blots/cursor';
import Emitter from '../../../core/emitter';
import { container, initialize } from '../../helpers/unit';

describe('Selection', function () {
  let setup;
  let selection;

  beforeEach(function () {
    setup = (html, index, container) => {
      selection = initialize(Selection, html, container);
      selection.setRange(new Range(index));
    };
  });

  describe('focus()', function () {
    let textarea;

    beforeEach(function () {
      initialize(HTMLElement, '<textarea>Test</textarea><div></div>');
      selection = initialize(
        Selection,
        '<p>0123</p>',
        container.lastChild,
      );
      textarea = container.querySelector('textarea');
      textarea.focus();
      textarea.select();
    });

    it('initial focus', function () {
      expect(selection.hasFocus()).toBe(false);
      selection.focus();
      expect(selection.hasFocus()).toBe(true);
    });

    it('restore last range', function () {
      const range = new Range(1, 2);
      selection.setRange(range);
      textarea.focus();
      textarea.select();
      expect(selection.hasFocus()).toBe(false);
      selection.focus();
      expect(selection.hasFocus()).toBe(true);
      expect(selection.getRange()[0]).toStrictEqual(range);
    });
  });

  describe('focusing should not trigger scroll', function () {
    beforeEach(function () {
      initialize(HTMLElement, '<div></div>');
      selection = initialize(Selection, '<p>0123</p>', container);
      vi.spyOn(selection.root, 'focus');
    });

    it('on focus method call (T1297029)', function () {
      selection.focus();
      expect(selection.root.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    });

    it('on setNativeRange method call', function () {
      selection.setNativeRange(container.firstChild, 0);
      expect(selection.root.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    });
  });

  describe('getRange()', function () {
    it('empty document', function () {
      const selection = initialize(Selection, '');
      selection.setNativeRange(container.querySelector('br'), 0);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(0);
      expect(range.length).toStrictEqual(0);
    });

    it('empty line', function () {
      const selection = initialize(
        Selection,
        '<p>0</p><p><br></p><p>3</p>',
      );
      selection.setNativeRange(container.querySelector('br'), 0);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(2);
      expect(range.length).toStrictEqual(0);
    });

    it('end of line', function () {
      const selection = initialize(Selection, '<p>0</p>');
      selection.setNativeRange(container.firstChild.firstChild, 1);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(1);
      expect(range.length).toStrictEqual(0);
    });

    it('text node', function () {
      const selection = initialize(Selection, '<p>0123</p>');
      selection.setNativeRange(container.firstChild.firstChild, 1);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(1);
      expect(range.length).toStrictEqual(0);
    });

    it('no exceptions should be presented when offset is negative', function () {
      const selection = initialize(Selection, '<p>0123</p>');
      selection.setNativeRange(container.firstChild.firstChild, -1);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(0);
      expect(range.length).toStrictEqual(0);
    });

    it('line boundaries', function () {
      const selection = initialize(Selection, '<p><br></p><p>12</p>');
      selection.setNativeRange(
        container.firstChild,
        0,
        container.lastChild.lastChild,
        2,
      );
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(0);
      expect(range.length).toStrictEqual(3);
    });

    it('nested text node', function () {
      const selection = initialize(
        Selection,
        `
        <p><strong><em>01</em></strong></p>
        <ol>
          <li data-list="bullet"><em><u>34</u></em></li>
        </ol>`,
      );
      selection.setNativeRange(
        container.querySelector('em').firstChild,
        1,
        container.querySelector('u').firstChild,
        1,
      );
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(1);
      expect(range.length).toStrictEqual(3);
    });

    it('between embed across lines', function () {
      const selection = initialize(
        Selection,
        `
        <p>
          <img src="/assets/favicon.png">
          <img src="/assets/favicon.png">
        </p>
        <p>
          <img src="/assets/favicon.png">
          <img src="/assets/favicon.png">
        </p>`,
      );
      selection.setNativeRange(
        container.firstChild,
        1,
        container.lastChild,
        1,
      );
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(1);
      expect(range.length).toStrictEqual(3);
    });

    it('between embed across list', function () {
      const selection = initialize(
        Selection,
        `
        <p>
          <img src="/assets/favicon.png">
          <img src="/assets/favicon.png">
        </p>
        <ol>
          <li data-list="bullet">
            <img src="/assets/favicon.png">
            <img src="/assets/favicon.png">
          </li>
        </ol>`,
      );
      selection.setNativeRange(
        container.firstChild,
        1,
        container.lastChild.firstChild,
        2,
      );
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(1);
      expect(range.length).toStrictEqual(3);
    });

    it('between inlines', function () {
      const selection = initialize(
        Selection,
        '<p><em>01</em><s>23</s><u>45</u></p>',
      );
      selection.setNativeRange(
        container.firstChild,
        1,
        container.firstChild,
        2,
      );
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(2);
      expect(range.length).toStrictEqual(2);
    });

    it('between blocks', function () {
      const selection = initialize(
        Selection,
        `
        <p>01</p>
        <p><br></p>
        <ol>
          <li data-list="bullet">45</li>
          <li data-list="bullet">78</li>
        </ol>`,
      );
      selection.setNativeRange(container, 1, container.lastChild, 1);
      const [range] = selection.getRange();
      expect(range.index).toStrictEqual(3);
      expect(range.length).toStrictEqual(4);
    });

    it('wrong input', function () {
      const container = initialize(
        HTMLElement,
        `
        <textarea>Test</textarea>
        <div></div>`,
      );
      const selection = initialize(
        Selection,
        '<p>0123</p>',
        container.lastChild,
      );
      container.firstChild.select();
      const [range] = selection.getRange();
      expect(range).toStrictEqual(null);
    });
  });

  describe('setRange()', function () {
    it('empty document', function () {
      const selection = initialize(Selection, '');
      const expected = new Range(0);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(expected);
      expect(selection.hasFocus()).toBe(true);
    });

    it('empty lines', function () {
      const selection = initialize(
        Selection,
        `
        <p><br></p>
        <ol>
          <li data-list="bullet"><br></li>
        </ol>`,
      );
      const expected = new Range(0, 1);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(range);
      expect(selection.hasFocus()).toBe(true);
    });

    it('nested text node', function () {
      const selection = initialize(
        Selection,
        `
        <p><strong><em>01</em></strong></p>
        <ol>
          <li data-list="bullet"><em><u>34</u></em></li>
        </ol>`,
      );
      const expected = new Range(1, 3);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(expected);
      expect(selection.hasFocus()).toBe(true);
    });

    it('between inlines', function () {
      const selection = initialize(
        Selection,
        '<p><em>01</em><s>23</s><u>45</u></p>',
      );
      const expected = new Range(2, 2);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(expected);
      expect(selection.hasFocus()).toBe(true);
    });

    it('single embed', function () {
      const selection = initialize(
        Selection,
        '<p><img src="/assets/favicon.png"></p>',
      );
      const expected = new Range(1, 0);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(expected);
      expect(selection.hasFocus()).toBe(true);
    });

    it('between embeds', function () {
      const selection = initialize(
        Selection,
        `
        <p>
          <img src="/assets/favicon.png">
          <img src="/assets/favicon.png">
        </p>
        <ol>
          <li data-list="bullet">
            <img src="/assets/favicon.png">
            <img src="/assets/favicon.png">
          </li>
        </ol>`,
      );
      const expected = new Range(1, 3);
      selection.setRange(expected);
      const [range] = selection.getRange();
      expect(range).toStrictEqual(expected);
      expect(selection.hasFocus()).toBe(true);
    });

    it('null', function () {
      const selection = initialize(Selection, '<p>0123</p>');
      selection.setRange(new Range(1));
      let [range] = selection.getRange();
      expect(range).not.toStrictEqual(null);
      selection.setRange(null);
      [range] = selection.getRange();
      expect(range).toStrictEqual(null);
      expect(selection.hasFocus()).toBe(false);
    });

    it('after format', async function () {
      const selection = initialize(Selection, '<p>0123 567 9012</p>');
      selection.setRange(new Range(5));
      selection.format('bold', true);
      selection.format('bold', false);
      selection.setRange(new Range(8));
      const [range] = await new Promise((resolve) => {
        selection.emitter.once(Emitter.events.SCROLL_OPTIMIZE, () => {
          resolve(selection.getRange());
        });
      });
      expect(range.index).toStrictEqual(8);
    });
  });

  describe('format()', function () {
    it('trailing', function () {
      setup('<p>0123</p>', 4);
      selection.format('bold', true);
      expect(selection.getRange()[0].index).toStrictEqual(4);
      expect(container).toEqualHTML(`
        <p>0123<strong><span class="ql-cursor">${Cursor.CONTENTS}</span></strong></p>
      `);
    });

    it('split nodes', function () {
      setup('<p><em>0123</em></p>', 2);
      selection.format('bold', true);
      expect(selection.getRange()[0].index).toStrictEqual(2);
      expect(container).toEqualHTML(`
        <p>
          <em>01</em>
          <strong><em><span class="ql-cursor">${Cursor.CONTENTS}</span></em></strong>
          <em>23</em>
        </p>
      `);
    });

    it('between characters', function () {
      setup('<p><em>0</em><strong>1</strong></p>', 1);
      selection.format('underline', true);
      expect(selection.getRange()[0].index).toStrictEqual(1);
      expect(container).toEqualHTML(`
        <p><em>0<u><span class="ql-cursor">${Cursor.CONTENTS}</span></u></em><strong>1</strong></p>
      `);
    });

    it('empty line', function () {
      setup('<p><br></p>', 0);
      selection.format('bold', true);
      expect(selection.getRange()[0].index).toStrictEqual(0);
      expect(container).toEqualHTML(`
        <p><strong><span class="ql-cursor">${Cursor.CONTENTS}</span></strong></p>
      `);
    });

    it('cursor interference', function () {
      setup('<p>0123</p>', 2);
      selection.format('underline', true);
      selection.scroll.update();
      const native = selection.getNativeRange();
      expect(native.start.node).toStrictEqual(selection.cursor.textNode);
    });

    it('multiple', function () {
      setup('<p>0123</p>', 2);
      selection.format('color', 'red');
      selection.format('italic', true);
      selection.format('underline', true);
      selection.format('background', 'blue');
      expect(selection.getRange()[0].index).toStrictEqual(2);
      expect(container).toEqualHTML(`
        <p>
          01
          <em style="color: red; background-color: blue;"><u>
            <span class="ql-cursor">${Cursor.CONTENTS}</span>
          </u></em>
          23
        </p>
      `);
    });

    it('remove format', function () {
      setup('<p><strong>0123</strong></p>', 2);
      selection.format('italic', true);
      selection.format('underline', true);
      selection.format('italic', false);
      expect(selection.getRange()[0].index).toStrictEqual(2);
      expect(container).toEqualHTML(`
        <p>
          <strong>
            01<u><span class="ql-cursor">${Cursor.CONTENTS}</span></u>23
          </strong>
        </p>
      `);
    });

    it('selection change cleanup', function () {
      setup('<p>0123</p>', 2);
      selection.format('italic', true);
      selection.setRange(new Range(0, 0));
      selection.scroll.update();
      expect(container).toEqualHTML('<p>0123</p>');
    });

    it('text change cleanup', function () {
      setup('<p>0123</p>', 2);
      selection.format('italic', true);
      selection.cursor.textNode.data = `${Cursor.CONTENTS}|`;
      selection.setNativeRange(selection.cursor.textNode, 2);
      selection.scroll.update();
      expect(container).toEqualHTML('<p>01<em>|</em>23</p>');
    });

    it('no cleanup', function () {
      setup('<p>0123</p><p><br></p>', 2);
      selection.format('italic', true);
      container.removeChild(container.lastChild);
      selection.scroll.update();
      expect(selection.getRange()[0].index).toStrictEqual(2);
      expect(container).toEqualHTML(`
        <p>01<em><span class="ql-cursor">${Cursor.CONTENTS}</span></em>23</p>
      `);
    });
  });

  describe('getBounds()', function () {
    let div;
    let float;
    let reference;
    let bounds;

    beforeEach(function () {
      container.classList.add('ql-editor');
      container.style.fontFamily = 'monospace';
      container.style.lineHeight = /Trident/i.test(navigator.userAgent)
        ? '18px'
        : 'initial';
      initialize(HTMLElement, '<div></div><div>&nbsp;</div>');
      div = container.firstChild;
      div.style.border = '1px solid #777';
      // float is for visually a check, does not affect test itself
      float = container.lastChild;
      float.style.backgroundColor = 'red';
      float.style.position = 'absolute';
      float.style.width = '1px';
      if (reference != null) return;
      initialize(HTMLElement, '<p><span>0</span></p>', div);
      const span = div.firstChild.firstChild;
      const bounds = span.getBoundingClientRect();
      reference = {
        height: bounds.height,
        left: bounds.left,
        lineHeight: span.parentNode.offsetHeight,
        width: bounds.width,
        top: bounds.top,
      };
      initialize(HTMLElement, '', div);
    });

    afterEach(function () {
      float.style.left = `${bounds.left}px`;
      float.style.top = `${bounds.top}px`;
      float.style.height = `${bounds.height}px`;
    });

    it('empty document', function () {
      const selection = initialize(Selection, '<p><br></p>', div);
      bounds = selection.getBounds(0);
      if (/Android/i.test(navigator.userAgent)) return; // false positive on emulators atm
      expect(bounds.left).toBeApproximately(reference.left, 1);
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(reference.top, 1);
    });

    it('empty line', function () {
      const selection = initialize(
        Selection,
        `
        <p>0000</p>
        <p><br></p>
        <p>0000</p>`,
        div,
      );
      bounds = selection.getBounds(5);
      if (/Android/i.test(navigator.userAgent)) return; // false positive on emulators atm
      expect(bounds.left).toBeApproximately(reference.left, 1);
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(
        reference.top + reference.lineHeight,
        2,
      );
    });

    it('plain text', function () {
      const selection = initialize(Selection, '<p>0123</p>', div);
      bounds = selection.getBounds(2);
      expect(bounds.left).toBeApproximately(
        reference.left + reference.width * 2,
        2,
      );
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(reference.top, 1);
    });

    it('multiple characters', function () {
      const selection = initialize(Selection, '<p>0123</p>', div);
      bounds = selection.getBounds(1, 2);
      expect(bounds.left).toBeApproximately(
        reference.left + reference.width,
        2,
      );
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(reference.top, 1);
      expect(bounds.width).toBeApproximately(reference.width * 2, 2);
    });

    it('start of line', function () {
      const selection = initialize(
        Selection,
        `
        <p>0000</p>
        <p>0000</p>`,
        div,
      );
      bounds = selection.getBounds(5);
      expect(bounds.left).toBeApproximately(reference.left, 1);
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(
        reference.top + reference.lineHeight,
        1,
      );
    });

    it('end of line', function () {
      const selection = initialize(
        Selection,
        `
        <p>0000</p>
        <p>0000</p>
        <p>0000</p>`,
        div,
      );
      bounds = selection.getBounds(9);
      expect(bounds.left).toBeApproximately(
        reference.left + reference.width * 4,
        4,
      );
      expect(bounds.height).toBeApproximately(reference.height, 1);
      expect(bounds.top).toBeApproximately(
        reference.top + reference.lineHeight,
        1,
      );
    });

    it('multiple lines', function () {
      const selection = initialize(
        Selection,
        `
        <p>0000</p>
        <p>0000</p>
        <p>0000</p>`,
        div,
      );
      bounds = selection.getBounds(2, 4);
      expect(bounds.left).toBeApproximately(reference.left, 1);
      expect(bounds.height).toBeApproximately(
        reference.height * 2,
        2,
      );
      expect(bounds.top).toBeApproximately(reference.top, 1);
      expect(bounds.width).toBeGreaterThan(3 * reference.width);
    });

    it('large text', function () {
      const selection = initialize(
        Selection,
        '<p><span class="ql-size-large">0000</span></p>',
        div,
      );
      const span = div.querySelector('span');
      if (/Trident/i.test(navigator.userAgent)) {
        span.style.lineHeight = '27px';
      }
      bounds = selection.getBounds(2);
      expect(bounds.left).toBeApproximately(
        reference.left + span.offsetWidth / 2,
        1,
      );
      expect(bounds.height).toBeApproximately(span.offsetHeight, 1);
      expect(bounds.top).toBeApproximately(reference.top, 1);
    });

    it('image', function () {
      const selection = initialize(
        Selection,
        `
        <p>
          <img src="/assets/favicon.png" width="32px" height="32px">
          <img src="/assets/favicon.png" width="32px" height="32px">
        </p>`,
        div,
      );
      bounds = selection.getBounds(1);
      expect(bounds.left).toBeApproximately(reference.left + 32, 1);
      expect(bounds.height).toBeApproximately(32, 1);
      expect(bounds.top).toBeApproximately(reference.top, 1);
    });

    it('beyond document', function () {
      const selection = initialize(Selection, '<p>0123</p>');
      expect(() => {
        bounds = selection.getBounds(10, 0);
      }).not.toThrow();
      expect(() => {
        bounds = selection.getBounds(0, 10);
      }).not.toThrow();
    });
  });

  describe('ShadowDom', function () {
    let containerForShadow;
    let componentContainer;

    beforeEach(function () {
      containerForShadow = document.body.appendChild(document.createElement('div'));
      containerForShadow.attachShadow({ mode: 'open' });

      containerForShadow.shadowRoot.innerHTML = '<div></div>';

      componentContainer = containerForShadow.shadowRoot.querySelector('div');
    });

    afterEach(function () {
      containerForShadow.remove();
    });

    it('getNativeRange should return actual result for selected content', function () {
      setup('<p id="text_wrapper">0123</p>', 0, componentContainer);
      const { shadowRoot } = containerForShadow;
      const textWrapper = shadowRoot.getElementById('text_wrapper');
      const range = new window.Range();
      range.setStart(textWrapper, 0);
      range.setEnd(textWrapper, 1);
      shadowRoot.getSelection().removeAllRanges();
      shadowRoot.getSelection().addRange(range);

      const nativeSelection = selection.getNativeRange();

      expect(nativeSelection.start.offset).toStrictEqual(0);
      expect(nativeSelection.end.offset).toStrictEqual(4);
    });

    it('hasFocus should return actual state', function () {
      setup('<p>0123</p>', 2, componentContainer);
      const textWrapper = containerForShadow.shadowRoot.querySelector('p');

      textWrapper.focus();

      expect(selection.hasFocus()).toStrictEqual(true);
    });
  });
});
