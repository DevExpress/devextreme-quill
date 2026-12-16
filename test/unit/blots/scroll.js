import Emitter from '../../../core/emitter';
import Selection, { Range } from '../../../core/selection';
import Cursor from '../../../blots/cursor';
import Scroll from '../../../blots/scroll';
import { initialize, sleep } from '../../helpers/unit';

describe('Scroll', function () {
  it('initialize empty document', function () {
    const scroll = initialize(Scroll, '');
    expect(scroll.domNode).toEqualHTML('<p><br></p>');
  });

  it('api change', function () {
    const scroll = initialize(Scroll, '<p>Hello World!</p>');
    vi.spyOn(scroll.emitter, 'emit');
    scroll.insertAt(5, '!');
    expect(scroll.emitter.emit).toHaveBeenCalledWith(
      Emitter.events.SCROLL_OPTIMIZE,
      expect.any(Array),
      expect.any(Object),
    );
  });

  it('user change', async function () {
    const scroll = initialize(Scroll, '<p>Hello World!</p>');
    vi.spyOn(scroll.emitter, 'emit');
    scroll.domNode.firstChild.appendChild(document.createTextNode('!'));
    await sleep(1);
    expect(scroll.emitter.emit).toHaveBeenCalledWith(
      Emitter.events.SCROLL_OPTIMIZE,
      expect.any(Array),
      expect.any(Object),
    );
    expect(scroll.emitter.emit).toHaveBeenCalledWith(
      Emitter.events.SCROLL_UPDATE,
      Emitter.sources.USER,
      expect.any(Array),
    );
  });

  it('prevent dragstart', function () {
    const scroll = initialize(Scroll, '<p>Hello World!</p>');
    const dragstart = new Event('dragstart');
    vi.spyOn(dragstart, 'preventDefault').mockImplementation(() => {});
    scroll.domNode.dispatchEvent(dragstart);
    expect(dragstart.preventDefault).toHaveBeenCalled();
  });

  describe('leaf()', function () {
    it('text', function () {
      const scroll = initialize(Scroll, '<p>Tests</p>');
      const [leaf, offset] = scroll.leaf(2);
      expect(leaf.value()).toStrictEqual('Tests');
      expect(offset).toStrictEqual(2);
    });

    it('precise', function () {
      const scroll = initialize(
        Scroll,
        '<p><u>0</u><s>1</s><u>2</u><s>3</s><u>4</u></p>',
      );
      const [leaf, offset] = scroll.leaf(3);
      expect(leaf.value()).toStrictEqual('2');
      expect(offset).toStrictEqual(1);
    });

    it('newline', function () {
      const scroll = initialize(Scroll, '<p>0123</p><p>5678</p>');
      const [leaf, offset] = scroll.leaf(4);
      expect(leaf.value()).toStrictEqual('0123');
      expect(offset).toStrictEqual(4);
    });

    it('cursor', function () {
      const selection = initialize(Selection, '<p><u>0</u>1<u>2</u></p>');
      selection.setRange(new Range(2));
      selection.format('strike', true);
      const [leaf, offset] = selection.scroll.leaf(2);
      expect(leaf instanceof Cursor).toBe(true);
      expect(offset).toStrictEqual(0);
    });

    it('beyond document', function () {
      const scroll = initialize(Scroll, '<p>Test</p>');
      const [leaf, offset] = scroll.leaf(10);
      expect(leaf).toStrictEqual(null);
      expect(offset).toStrictEqual(-1);
    });
  });
});
