import Delta from 'quill-delta';
import Editor from '../../../core/editor';
import { initialize } from '../../helpers/unit';

describe('Color', function () {
  it('add', function () {
    const editor = initialize(Editor, '<p>0123</p>');
    editor.formatText(1, 2, { color: 'red' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta().insert('0').insert('12', { color: 'red' }).insert('3\n'),
    );
    expect(editor.scroll.domNode).toEqualHTML(
      '<p>0<span style="color: red;">12</span>3</p>',
    );
  });

  it('remove', function () {
    const editor = initialize(
      Editor,
      '<p>0<strong style="color: red;">12</strong>3</p>',
    );
    editor.formatText(1, 2, { color: false });
    const delta = new Delta()
      .insert('0')
      .insert('12', { bold: true })
      .insert('3\n');
    expect(editor.getDelta()).toStrictEqual(delta);
    expect(editor.scroll.domNode).toEqualHTML('<p>0<strong>12</strong>3</p>');
  });

  it('remove unwrap', function () {
    const editor = initialize(
      Editor,
      '<p>0<span style="color: red;">12</span>3</p>',
    );
    editor.formatText(1, 2, { color: false });
    expect(editor.getDelta()).toStrictEqual(new Delta().insert('0123\n'));
    expect(editor.scroll.domNode).toEqualHTML('<p>0123</p>');
  });

  it('invalid scope', function () {
    const editor = initialize(Editor, '<p>0123</p>');
    const initial = editor.scroll.domNode.innerHTML;
    editor.formatText(4, 1, { color: 'red' });
    expect(editor.getDelta()).toStrictEqual(new Delta().insert('0123\n'));
    expect(editor.scroll.domNode).toEqualHTML(initial);
  });
});
