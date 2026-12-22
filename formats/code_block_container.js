import { escapeText } from '../blots/text';
import Container from '../blots/container';

class CodeBlockContainer extends Container {
  static create(value) {
    const domNode = super.create(value);
    domNode.setAttribute('spellcheck', false);
    return domNode;
  }

  code(index, length) {
    const text = this.children
      .map((child) => (child.length() <= 1 ? '' : child.domNode.textContent))
      .join('\n')
      .slice(index, index + length);
    return escapeText(text);
  }

  html(index, length) {
    // `\n`s are needed in order to support empty lines at the beginning and the end.
    // https://html.spec.whatwg.org/multipage/syntax.html#element-restrictions
    return `<pre>\n${this.code(index, length)}\n</pre>`;
  }
}
CodeBlockContainer.blotName = 'code-block-container';
CodeBlockContainer.className = 'ql-code-block-container';
CodeBlockContainer.tagName = 'DIV';

export default CodeBlockContainer;
