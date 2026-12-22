import Block from '../blots/block';
import Break from '../blots/break';
import Cursor from '../blots/cursor';
import TextBlot from '../blots/text';
import Quill from '../core/quill';
import CodeBlockContainer from './code_block_container';
import Code from './inline_code';

class CodeBlock extends Block {
  static register() {
    Quill.register(CodeBlockContainer);
  }
}
CodeBlock.blotName = 'code-block';
CodeBlock.className = 'ql-code-block';
CodeBlock.tagName = 'DIV';

CodeBlockContainer.allowedChildren = [CodeBlock];

CodeBlock.allowedChildren = [TextBlot, Break, Cursor];
CodeBlock.requiredContainer = CodeBlockContainer;
CodeBlock.TAB = '  ';

// eslint-disable-next-line no-restricted-exports
export { Code, CodeBlockContainer, CodeBlock as default };
