import Delta from 'quill-delta';
import Quill from '../../../core';
import { globalRegistry } from '../../../core/quill';
import { getLastChangeIndex } from '../../../modules/history';
import { container, initialize, sleep } from '../../helpers/unit';

describe('History', function () {
  describe('getLastChangeIndex', function () {
    it('delete', function () {
      const delta = new Delta().retain(4).delete(2);
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(4);
    });

    it('delete with inserts', function () {
      const delta = new Delta().retain(4).insert('test').delete(2);
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(8);
    });

    it('insert text', function () {
      const delta = new Delta().retain(4).insert('testing');
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(11);
    });

    it('insert embed', function () {
      const delta = new Delta().retain(4).insert({ image: true });
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(5);
    });

    it('insert with deletes', function () {
      const delta = new Delta().retain(4).delete(3).insert('!');
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(5);
    });

    it('format', function () {
      const delta = new Delta().retain(4).retain(3, { bold: true });
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(7);
    });

    it('format newline', function () {
      const delta = new Delta().retain(4).retain(1, { align: 'left' });
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(4);
    });

    it('format mixed', function () {
      const delta = new Delta()
        .retain(4)
        .retain(1, { align: 'left', bold: true });
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(4);
    });

    it('insert newline', function () {
      const delta = new Delta().retain(4).insert('a\n');
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(5);
    });

    it('mutliple newline inserts', function () {
      const delta = new Delta().retain(4).insert('ab\n\n');
      expect(getLastChangeIndex(globalRegistry, delta)).toStrictEqual(7);
    });
  });

  describe('undo/redo', function () {
    let quill;
    let original;

    beforeEach(function () {
      initialize(HTMLElement, '<div><p>The lazy fox</p></div>');
      quill = new Quill(container.firstChild, {
        modules: {
          history: { delay: 400 },
        },
      });
      original = quill.getContents();
    });

    it('limits undo stack size', function () {
      const quill = new Quill(container.firstChild, {
        modules: {
          history: { delay: 0, maxStack: 2 },
        },
      });
      ['A', 'B', 'C'].forEach(function (text) {
        quill.insertText(0, text);
      });
      expect(quill.history.stack.undo.length).toStrictEqual(2);
    });

    it('user change', function () {
      quill.root.firstChild.innerHTML = 'The lazy foxes';
      quill.update();
      const changed = quill.getContents();
      expect(changed).not.toStrictEqual(original);
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(original);
      quill.history.redo();
      expect(quill.getContents()).toStrictEqual(changed);
    });

    it('merge changes', function () {
      expect(quill.history.stack.undo.length).toStrictEqual(0);
      quill.updateContents(new Delta().retain(12).insert('e'));
      expect(quill.history.stack.undo.length).toStrictEqual(1);
      quill.updateContents(new Delta().retain(13).insert('s'));
      expect(quill.history.stack.undo.length).toStrictEqual(1);
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(original);
      expect(quill.history.stack.undo.length).toStrictEqual(0);
    });

    it('dont merge changes', async function () {
      expect(quill.history.stack.undo.length).toStrictEqual(0);
      quill.updateContents(new Delta().retain(12).insert('e'));
      expect(quill.history.stack.undo.length).toStrictEqual(1);
      await sleep(quill.history.options.delay * 1.25);
      quill.updateContents(new Delta().retain(13).insert('s'));
      expect(quill.history.stack.undo.length).toStrictEqual(2);
    });

    it('multiple undos', async function () {
      expect(quill.history.stack.undo.length).toStrictEqual(0);
      quill.updateContents(new Delta().retain(12).insert('e'));
      const contents = quill.getContents();
      await sleep(quill.history.options.delay * 1.25);
      quill.updateContents(new Delta().retain(13).insert('s'));
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(contents);
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(original);
    });

    it('transform api change', function () {
      quill.history.options.userOnly = true;
      quill.updateContents(
        new Delta().retain(12).insert('es'),
        Quill.sources.USER,
      );
      quill.history.lastRecorded = 0;
      quill.updateContents(
        new Delta().retain(14).insert('!'),
        Quill.sources.USER,
      );
      quill.history.undo();
      quill.updateContents(
        new Delta().retain(4).delete(5),
        Quill.sources.API,
      );
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('The foxes\n'),
      );
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(new Delta().insert('The fox\n'));
      quill.history.redo();
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('The foxes\n'),
      );
      quill.history.redo();
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('The foxes!\n'),
      );
    });

    it('transform preserve intention', function () {
      const url = 'https://www.google.com/';
      quill.history.options.userOnly = true;
      quill.updateContents(
        new Delta().insert(url, { link: url }),
        Quill.sources.USER,
      );
      quill.history.lastRecorded = 0;
      quill.updateContents(
        new Delta().delete(url.length).insert('Google', { link: url }),
        Quill.sources.API,
      );
      quill.history.lastRecorded = 0;
      quill.updateContents(
        new Delta().retain(quill.getLength() - 1).insert('!'),
        Quill.sources.USER,
      );
      quill.history.lastRecorded = 0;
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('Google', { link: url }).insert('The lazy fox!\n'),
      );
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('Google', { link: url }).insert('The lazy fox\n'),
      );
      quill.history.undo();
      expect(quill.getContents()).toStrictEqual(
        new Delta().insert('Google', { link: url }).insert('The lazy fox\n'),
      );
    });

    it('ignore remote changes', function () {
      quill.history.options.delay = 0;
      quill.history.options.userOnly = true;
      quill.setText('\n');
      quill.insertText(0, 'a', Quill.sources.USER);
      quill.insertText(1, 'b', Quill.sources.API);
      quill.insertText(2, 'c', Quill.sources.USER);
      quill.insertText(3, 'd', Quill.sources.API);
      expect(quill.getText()).toStrictEqual('abcd\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('abd\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('bd\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('abd\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('abcd\n');
    });

    it('correctly transform against remote changes', function () {
      quill.history.options.delay = 0;
      quill.history.options.userOnly = true;
      quill.setText('b\n');
      quill.insertText(1, 'd', Quill.sources.USER);
      quill.insertText(0, 'a', Quill.sources.USER);
      quill.insertText(2, 'c', Quill.sources.API);
      expect(quill.getText()).toStrictEqual('abcd\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('bcd\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('bc\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('bcd\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('abcd\n');
    });

    it('correctly transform against remote changes breaking up an insert', function () {
      quill.history.options.delay = 0;
      quill.history.options.userOnly = true;
      quill.setText('\n');
      quill.insertText(0, 'ABC', Quill.sources.USER);
      quill.insertText(3, '4', Quill.sources.API);
      quill.insertText(2, '3', Quill.sources.API);
      quill.insertText(1, '2', Quill.sources.API);
      quill.insertText(0, '1', Quill.sources.API);
      expect(quill.getText()).toStrictEqual('1A2B3C4\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('1234\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('1A2B3C4\n');
      quill.history.undo();
      expect(quill.getText()).toStrictEqual('1234\n');
      quill.history.redo();
      expect(quill.getText()).toStrictEqual('1A2B3C4\n');
    });
  });
});
