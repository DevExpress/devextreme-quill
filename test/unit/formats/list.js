import Delta from 'quill-delta';
import Editor from '../../../core/editor';
import { container, initialize } from '../../helpers/unit';

describe('List', () => {
  it('add', () => {
    const editor = initialize(
      Editor,
      `
      <p>0123</p>
      <p>5678</p>
      <p>0123</p>`,
    );
    editor.formatText(9, 1, { list: 'ordered' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123\n5678')
        .insert('\n', { list: 'ordered' })
        .insert('0123\n'),
    );
    expect(container).toEqualHTML(`
      <p>0123</p>
      <ol><li data-list="ordered">5678</li></ol>
      <p>0123</p>
    `);
  });

  it('checklist', () => {
    const editor = initialize(
      Editor,
      `
      <p>0123</p>
      <p>5678</p>
      <p>0123</p>
    `,
    );
    editor.scroll.domNode.classList.add('ql-editor');
    editor.formatText(4, 1, { list: 'checked' });
    editor.formatText(9, 1, { list: 'unchecked' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123')
        .insert('\n', { list: 'checked' })
        .insert('5678')
        .insert('\n', { list: 'unchecked' })
        .insert('0123\n'),
    );
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="checked">0123</li>
        <li data-list="unchecked">5678</li>
      </ol>
      <p>0123</p>
    `);
  });

  it('remove', () => {
    const editor = initialize(
      Editor,
      `
      <p>0123</p>
      <ol><li data-list="ordered">5678</li></ol>
      <p>0123</p>
    `,
    );
    editor.formatText(9, 1, { list: null });
    expect(editor.getDelta()).toStrictEqual(new Delta().insert('0123\n5678\n0123\n'));
    expect(container).toEqualHTML(`
      <p>0123</p>
      <p>5678</p>
      <p>0123</p>
    `);
  });

  it('replace', () => {
    const editor = initialize(
      Editor,
      `
      <p>0123</p>
      <ol><li data-list="ordered">5678</li></ol>
      <p>0123</p>
    `,
    );
    editor.formatText(9, 1, { list: 'bullet' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123\n5678')
        .insert('\n', { list: 'bullet' })
        .insert('0123\n'),
    );
    expect(container).toEqualHTML(`
      <p>0123</p>
      <ol><li data-list="bullet">5678</li></ol>
      <p>0123</p>
    `);
  });

  it('replace checklist with bullet', () => {
    const editor = initialize(
      Editor,
      `
      <ol>
        <li data-list="checked">0123</li>
      </ol>
    `,
    );
    editor.formatText(4, 1, { list: 'bullet' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta().insert('0123').insert('\n', { list: 'bullet' }),
    );
    expect(container).toEqualHTML(`
      <ol><li data-list="bullet">0123</li></ol>
    `);
  });

  it('replace with attributes', () => {
    const editor = initialize(
      Editor,
      '<ol><li data-list="ordered" class="ql-align-center">0123</li></ol>',
    );
    editor.formatText(4, 1, { list: 'bullet' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123')
        .insert('\n', { align: 'center', list: 'bullet' }),
    );
    expect(container).toEqualHTML(
      '<ol><li data-list="bullet" class="ql-align-center">0123</li></ol>',
    );
  });

  it('format merge', () => {
    const editor = initialize(
      Editor,
      `
      <ol><li data-list="ordered">0123</li></ol>
      <p>5678</p>
      <ol><li data-list="ordered">0123</li></ol>
    `,
    );
    editor.formatText(9, 1, { list: 'ordered' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123')
        .insert('\n', { list: 'ordered' })
        .insert('5678')
        .insert('\n', { list: 'ordered' })
        .insert('0123')
        .insert('\n', { list: 'ordered' }),
    );
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="ordered">0123</li>
        <li data-list="ordered">5678</li>
        <li data-list="ordered">0123</li>
      </ol>`);
  });

  it('delete merge', () => {
    const editor = initialize(
      Editor,
      `
      <ol><li data-list="ordered">0123</li></ol>
      <p>5678</p>
      <ol><li data-list="ordered">0123</li></ol>`,
    );
    editor.deleteText(5, 5);
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123')
        .insert('\n', { list: 'ordered' })
        .insert('0123')
        .insert('\n', { list: 'ordered' }),
    );
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="ordered">0123</li>
        <li data-list="ordered">0123</li>
      </ol>`);
  });

  it('merge checklist', () => {
    const editor = initialize(
      Editor,
      `
      <ol><li data-list="checked">0123</li></ol>
      <p>5678</p>
      <ol><li data-list="checked">0123</li></ol>
    `,
    );
    editor.formatText(9, 1, { list: 'checked' });
    expect(editor.getDelta()).toStrictEqual(
      new Delta()
        .insert('0123')
        .insert('\n', { list: 'checked' })
        .insert('5678')
        .insert('\n', { list: 'checked' })
        .insert('0123')
        .insert('\n', { list: 'checked' }),
    );
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="checked">0123</li>
        <li data-list="checked">5678</li>
        <li data-list="checked">0123</li>
      </ol>`);
  });

  it('empty line interop', () => {
    const editor = initialize(
      Editor,
      '<ol><li data-list="ordered"><br></li></ol>',
    );
    editor.insertText(0, 'Test');
    expect(container).toEqualHTML(
      '<ol><li data-list="ordered">Test</li></ol>',
    );
    editor.deleteText(0, 4);
    expect(container).toEqualHTML(
      '<ol><li data-list="ordered"><br></li></ol>',
    );
  });

  it('delete multiple items', () => {
    const editor = initialize(
      Editor,
      `
      <ol>
        <li data-list="ordered">0123</li>
        <li data-list="ordered">5678</li>
        <li data-list="ordered">0123</li>
      </ol>`,
    );
    editor.deleteText(2, 5);
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="ordered">0178</li>
        <li data-list="ordered">0123</li>
      </ol>`);
  });

  it('delete across last item', () => {
    const editor = initialize(
      Editor,
      `
      <ol><li data-list="ordered">0123</li></ol>
      <p>5678</p>`,
    );
    editor.deleteText(2, 5);
    expect(container).toEqualHTML('<p>0178</p>');
  });

  it('delete partial', () => {
    const editor = initialize(
      Editor,
      '<p>0123</p><ol><li data-list="ordered">5678</li></ol>',
    );
    editor.deleteText(2, 5);
    expect(container).toEqualHTML(
      '<ol><li data-list="ordered">0178</li></ol>',
    );
  });

  it('nested list replacement', () => {
    const editor = initialize(
      Editor,
      `
      <ol>
        <li data-list="bullet">One</li>
        <li data-list="bullet" class='ql-indent-1'>Alpha</li>
        <li data-list="bullet">Two</li>
      </ol>
    `,
    );
    editor.formatLine(1, 10, { list: 'bullet' });
    expect(container).toEqualHTML(`
      <ol>
        <li data-list="bullet">One</li>
        <li data-list="bullet" class='ql-indent-1'>Alpha</li>
        <li data-list="bullet">Two</li>
      </ol>
    `);
  });

  it('copy atttributes', () => {
    const editor = initialize(
      Editor,
      '<p class="ql-align-center">Test</p>',
    );
    editor.formatLine(4, 1, { list: 'bullet' });
    expect(container).toEqualHTML(
      '<ol><li data-list="bullet" class="ql-align-center">Test</li></ol>',
    );
  });

  it('insert block embed', () => {
    const editor = initialize(
      Editor,
      '<ol><li data-list="ordered">Test</li></ol>',
    );
    editor.insertEmbed(
      2,
      'video',
      'https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0',
    );
    expect(container).toEqualHTML(`
      <ol><li data-list="ordered">Te</li></ol>
      <iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0"></iframe>
      <ol><li data-list="ordered">st</li></ol>
    `);
  });

  it('insert block embed at beginning', () => {
    const editor = initialize(
      Editor,
      '<ol><li data-list="ordered">Test</li></ol>',
    );
    editor.insertEmbed(
      0,
      'video',
      'https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0',
    );
    expect(container).toEqualHTML(`
      <iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0"></iframe>
      <ol><li data-list="ordered">Test</li></ol>
    `);
  });

  it('insert block embed at end', () => {
    const editor = initialize(
      Editor,
      '<ol><li data-list="ordered">Test</li></ol>',
    );
    editor.insertEmbed(
      4,
      'video',
      'https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0',
    );
    expect(container).toEqualHTML(`
      <ol><li data-list="ordered">Test</li></ol>
      <iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/QHH3iSeDBLo?showinfo=0"></iframe>
      <ol><li data-list="ordered"><br></li></ol>
    `);
  });
});
