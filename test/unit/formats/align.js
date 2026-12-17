import Delta from 'quill-delta';
import Editor from '../../../core/editor';
import { initialize } from '../../helpers/unit';

describe('Align', () => {
  it('add', () => {
    const editor = initialize(Editor, '<p>0123</p>');
    editor.formatText(4, 1, { align: 'center' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta().insert('0123').insert('\n', { align: 'center' }),
    );
    expect(editor.scroll.domNode).toEqualHTML(
      '<p class="ql-align-center">0123</p>',
    );
  });

  it('remove', () => {
    const editor = initialize(
      Editor,
      '<p class="ql-align-center">0123</p>',
    );
    editor.formatText(4, 1, { align: false });
    expect(editor.getDelta()).toStrictEqual(new Delta().insert('0123\n'));
    expect(editor.scroll.domNode).toEqualHTML('<p>0123</p>');
  });

  it('whitelist', () => {
    const editor = initialize(
      Editor,
      '<p class="ql-align-center">0123</p>',
    );
    const initial = editor.scroll.domNode.innerHTML;
    editor.formatText(4, 1, { align: 'middle' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta().insert('0123').insert('\n', { align: 'center' }),
    );
    expect(editor.scroll.domNode).toEqualHTML(initial);
  });

  it('invalid scope', () => {
    const editor = initialize(Editor, '<p>0123</p>');
    const initial = editor.scroll.domNode.innerHTML;
    editor.formatText(1, 2, { align: 'center' });
    expect(editor.getDelta()).toStrictEqual(new Delta().insert('0123\n'));
    expect(editor.scroll.domNode).toEqualHTML(initial);
  });
});
