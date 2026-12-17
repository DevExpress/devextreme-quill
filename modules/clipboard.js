import Delta from 'quill-delta';
import {
  Attributor,
  ClassAttributor,
  EmbedBlot,
  Scope,
  StyleAttributor,
  BlockBlot,
} from 'parchment';
import { BlockEmbed } from '../blots/block';
import Quill from '../core/quill';
import logger from '../core/logger';
import Module from '../core/module';

import { AlignAttribute, AlignStyle } from '../formats/align';
import { BackgroundStyle } from '../formats/background';
import CodeBlock from '../formats/code';
import { ColorStyle } from '../formats/color';
import { DirectionAttribute, DirectionStyle } from '../formats/direction';
import { FontStyle } from '../formats/font';
import { SizeStyle } from '../formats/size';
import { deleteRange } from './keyboard';
import capitalize from '../utils/capitalize';

const debug = logger('quill:clipboard');

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

function applyFormat(delta, format, value) {
  if (typeof format === 'object') {
    return Object.keys(format).reduce(
      (newDelta, key) => applyFormat(newDelta, key, format[key]),
      delta,
    );
  }
  return delta.reduce((newDelta, op) => {
    if (op.attributes && op.attributes[format]) {
      return newDelta.push(op);
    }
    const formats = value ? { [format]: value } : {};
    return newDelta.insert(op.insert, { ...formats, ...op.attributes });
  }, new Delta());
}

function matchAlias(format, node, delta) {
  return applyFormat(delta, format, true);
}
const ATTRIBUTE_ATTRIBUTORS = [AlignAttribute, DirectionAttribute].reduce(
  (acc, attr) => {
    acc[attr.keyName] = attr;
    return acc;
  },
  {},
);

const STYLE_ATTRIBUTORS = [
  AlignStyle,
  BackgroundStyle,
  ColorStyle,
  DirectionStyle,
  FontStyle,
  SizeStyle,
].reduce((acc, attr) => {
  acc[attr.keyName] = attr;
  return acc;
}, {});

function matchAttributor(node, delta, scroll) {
  if (['TD', 'TH', 'TR', 'TABLE'].indexOf(node.tagName) === -1) {
    const attributes = Attributor.keys(node);
    const classes = ClassAttributor.keys(node);
    const styles = StyleAttributor.keys(node);
    const formats = {};
    attributes
      .concat(classes)
      .concat(styles)
      .forEach((name) => {
        let attr = scroll.query(name, Scope.ATTRIBUTE);
        if (attr != null) {
          formats[attr.attrName] = attr.value(node);
          if (formats[attr.attrName]) return;
        }
        attr = ATTRIBUTE_ATTRIBUTORS[name];
        if (attr != null && (attr.attrName === name || attr.keyName === name)) {
          formats[attr.attrName] = attr.value(node) || undefined;
        }
        attr = STYLE_ATTRIBUTORS[name];
        if (attr != null && (attr.attrName === name || attr.keyName === name)) {
          attr = STYLE_ATTRIBUTORS[name];
          formats[attr.attrName] = attr.value(node) || undefined;
        }
      });
    if (Object.keys(formats).length > 0) {
      return applyFormat(delta, formats);
    }
  }
  return delta;
}

function deltaEndsWith(delta, text) {
  let endText = '';
  for (
    let i = delta.ops.length - 1;
    i >= 0 && endText.length < text.length;
    --i // eslint-disable-line no-plusplus
  ) {
    const op = delta.ops[i];
    if (typeof op.insert !== 'string') break;
    endText = op.insert + endText;
  }
  return endText.slice(-1 * text.length) === text;
}

function matchBlot(node, delta, scroll) {
  const match = scroll.query(node);
  if (match == null) return delta;
  if (match.prototype instanceof EmbedBlot) {
    const embed = {};
    const value = match.value(node);
    if (value != null) {
      embed[match.blotName] = value;
      return new Delta().insert(embed, match.formats(node, scroll));
    }
  } else {
    if (match.prototype instanceof BlockBlot && !deltaEndsWith(delta, '\n')) {
      delta.insert('\n');
    }
    if (typeof match.formats === 'function') {
      return applyFormat(delta, match.blotName, match.formats(node, scroll));
    }
  }
  return delta;
}

function matchBreak(node, delta) {
  if (!deltaEndsWith(delta, '\n')) {
    delta.insert('\n');
  }
  return delta;
}

function matchCodeBlock(node, delta, scroll) {
  const match = scroll.query('code-block');
  const language = match ? match.formats(node, scroll) : true;
  return applyFormat(delta, 'code-block', language);
}

function matchIgnore() {
  return new Delta();
}

function matchIndent(node, delta, scroll) {
  const match = scroll.query(node);
  if (
    match == null
    || match.blotName !== 'list'
    || !deltaEndsWith(delta, '\n')
  ) {
    return delta;
  }
  let indent = -1;
  let parent = node.parentNode;
  while (parent != null) {
    if (['OL', 'UL'].indexOf(parent.tagName) !== -1) {
      indent += 1;
    }
    parent = parent.parentNode;
  }
  if (indent <= 0) return delta;
  return delta.reduce((composed, op) => {
    if (op.attributes && typeof op.attributes.indent === 'number') {
      return composed.push(op);
    }
    return composed.insert(op.insert, { indent, ...(op.attributes || {}) });
  }, new Delta());
}

function matchList(node, delta) {
  const list = node.tagName === 'OL' ? 'ordered' : 'bullet';
  return applyFormat(delta, 'list', list);
}

function isLine(node) {
  if (node.childNodes.length === 0) return false; // Exclude embed blocks
  return (
    [
      'address',
      'article',
      'blockquote',
      'canvas',
      'dd',
      'div',
      'dl',
      'dt',
      'fieldset',
      'figcaption',
      'figure',
      'footer',
      'form',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'header',
      'iframe',
      'li',
      'main',
      'nav',
      'ol',
      'output',
      'p',
      'pre',
      'section',
      'table',
      'td',
      'tr',
      'ul',
      'video',
    ].indexOf(node.tagName.toLowerCase()) !== -1
  );
}

function matchNewline(node, delta, scroll) {
  if (!deltaEndsWith(delta, '\n')) {
    if (isLine(node)) {
      return delta.insert('\n');
    }
    if (delta.length() > 0 && node.nextSibling) {
      let { nextSibling } = node;
      while (nextSibling != null) {
        if (isLine(nextSibling)) {
          return delta.insert('\n');
        }
        const match = scroll.query(nextSibling);
        if (match?.prototype instanceof BlockEmbed) {
          return delta.insert('\n');
        }
        nextSibling = nextSibling.firstChild;
      }
    }
  }
  return delta;
}

function matchStyles(node, deltaArg) {
  let delta = deltaArg;
  const formats = {};
  const style = node.style || {};

  ['height', 'width'].forEach((dimension) => {
    const isCell = ['TD', 'TH'].indexOf(node.tagName) !== -1;
    const isTable = node.tagName === 'TABLE';
    if ((isCell || isTable) && style[dimension]) {
      const name = `${isTable ? 'table' : 'cell'}${capitalize(dimension)}`;
      formats[name] = style[dimension];
    }
  });
  if (style.fontStyle === 'italic') {
    formats.italic = true;
  }
  if (style.textDecoration.indexOf('underline') !== -1) {
    formats.underline = true;
  }
  if (style.textDecoration.indexOf('line-through') !== -1) {
    formats.strike = true;
  }
  if (
    style.fontWeight.indexOf('bold') === 0
    || parseInt(style.fontWeight, 10) >= 700
  ) {
    formats.bold = true;
  }
  if (Object.keys(formats).length > 0) {
    delta = applyFormat(delta, formats);
  }
  if (parseFloat(style.textIndent || 0) > 0) {
    // Could be 0.5in
    return new Delta().insert('\t').concat(delta);
  }
  return delta;
}

const preNodes = new WeakMap();
function isPre(node) {
  if (node == null) return false;
  if (!preNodes.has(node)) {
    if (node.tagName === 'PRE') {
      preNodes.set(node, true);
    } else {
      preNodes.set(node, isPre(node.parentNode));
    }
  }
  return preNodes.get(node);
}

function matchText(node, delta) {
  let text = node.data;
  // Word represents empty line with <o:p>&nbsp;</o:p>
  if (node.parentNode.tagName === 'O:P') {
    return delta.insert(text.trim());
  }
  if (text.trim().length === 0 && text.indexOf('\n') !== -1) {
    return delta;
  }
  if (!isPre(node)) {
    const replacer = (collapse, match) => {
      const replaced = match.replace(/[^\u00a0]/g, ''); // \u00a0 is nbsp;
      return replaced.length < 1 && collapse ? ' ' : replaced;
    };
    text = text.replace(/\r\n/g, ' ').replace(/\n/g, ' ');
    text = text.replace(/\s\s+/g, replacer.bind(replacer, true)); // collapse whitespace
    if (
      (node.previousSibling == null && isLine(node.parentNode))
      || (node.previousSibling != null && isLine(node.previousSibling))
    ) {
      text = text.replace(/^\s+/, replacer.bind(replacer, false));
    }
    if (
      (node.nextSibling == null && isLine(node.parentNode))
      || (node.nextSibling != null && isLine(node.nextSibling))
    ) {
      text = text.replace(/\s+$/, replacer.bind(replacer, false));
    }
  }
  return delta.insert(text);
}

const CLIPBOARD_CONFIG = [
  [TEXT_NODE, matchText],
  [TEXT_NODE, matchNewline],
  ['br', matchBreak],
  [ELEMENT_NODE, matchNewline],
  [ELEMENT_NODE, matchBlot],
  [ELEMENT_NODE, matchAttributor],
  [ELEMENT_NODE, matchStyles],
  ['li', matchIndent],
  ['ol, ul', matchList],
  ['pre', matchCodeBlock],
  ['b', matchAlias.bind(matchAlias, 'bold')],
  ['i', matchAlias.bind(matchAlias, 'italic')],
  ['strike', matchAlias.bind(matchAlias, 'strike')],
  ['style', matchIgnore],
];

const HTML_TEXT_MATCHERS = [matchText, matchNewline];

function traverse(scroll, node, elementMatchers, textMatchers, nodeMatches, multilineParagraphArg) {
  let multilineParagraph = multilineParagraphArg;
  // Post-order
  if (node.nodeType === node.TEXT_NODE) {
    return textMatchers.reduce((delta, matcher) => matcher(node, delta, scroll), new Delta());
  }
  if (node.nodeType === node.ELEMENT_NODE) {
    return Array.from(node.childNodes || []).reduce((delta, childNode, idx, allNodes) => {
      let childrenDelta = traverse(
        scroll,
        childNode,
        elementMatchers,
        textMatchers,
        nodeMatches,
        multilineParagraph,
      );
      const nextNode = idx < allNodes.length - 1 && allNodes[idx + 1];
      const isNextNodeList = nextNode
        && nextNode.nodeType === node.ELEMENT_NODE
        && ['ul', 'ol'].indexOf(nextNode.tagName.toLowerCase()) > -1;

      if (childNode.nodeType === node.ELEMENT_NODE) {
        multilineParagraph = childNode.tagName.toLowerCase() === 'br';
        childrenDelta = elementMatchers.reduce(
          (reducedDelta, matcher) => matcher(childNode, reducedDelta, scroll),
          childrenDelta,
        );
        childrenDelta = (nodeMatches.get(childNode) || []).reduce(
          (reducedDelta, matcher) => matcher(childNode, reducedDelta, scroll),
          childrenDelta,
        );
      }

      const newDelta = delta.concat(childrenDelta);

      if (multilineParagraph && isNextNodeList) {
        newDelta.insert('\n');
      }

      return newDelta;
    }, new Delta());
  }
  return new Delta();
}

function matchPlainText(node, delta) {
  let text = node.data || '';
  text = text.replace(/\r\n/g, '\n');
  return delta.insert(text);
}

class Clipboard extends Module {
  constructor(quill, options) {
    super(quill, options);
    this.quill.root.addEventListener('copy', (e) => this.onCaptureCopy(e, false));
    this.quill.root.addEventListener('cut', (e) => this.onCaptureCopy(e, true));
    this.quill.root.addEventListener('paste', this.onCapturePaste.bind(this));
    this.matchers = [];
    this.tableBlots = options.tableBlots ?? [];
    this.multilineParagraph = false;
    CLIPBOARD_CONFIG.concat(this.options.matchers).forEach(
      ([selector, matcher]) => {
        this.addMatcher(selector, matcher);
      },
    );
  }

  addMatcher(selector, matcher) {
    this.matchers.push([selector, matcher]);
  }

  addTableBlot(blotName) {
    this.tableBlots.push(blotName);
  }

  convert({ html, text, keepLastNewLine }, formats = {}) {
    if (formats[CodeBlock.blotName]) {
      return new Delta().insert(text, {
        [CodeBlock.blotName]: formats[CodeBlock.blotName],
      });
    }

    return html
      ? this.applyMatchers(html, keepLastNewLine, formats)
      : this.applyTextMatchers(text);
  }

  applyTextMatchers(text = '') {
    if (text.length === 0) {
      return new Delta();
    }

    const matchers = this.prepareTextMatching();
    const element = this.quill.root.ownerDocument.createElement('div');
    element.textContent = text;
    const node = element.childNodes[0];

    return matchers.reduce(
      (delta, matcher) => matcher(node, delta, this.quill.scroll),
      new Delta(),
    );
  }

  applyMatchers(html, keepLastNewLine, formats = {}) {
    // NOTE: Operations with style attribute is required
    // to prevent a 'unsafe-inline' CSP error in DOMParser.
    const htmlWithoutStyles = Quill.replaceStyleAttribute(html);
    const doc = new DOMParser().parseFromString(htmlWithoutStyles, 'text/html');
    Quill.restoreStyleAttribute(doc);

    const container = doc.body;
    const nodeMatches = new WeakMap();

    const [elementMatchers, textMatchers] = this.prepareMatching(
      container,
      nodeMatches,
    );
    const delta = traverse(
      this.quill.scroll,
      container,
      elementMatchers,
      textMatchers,
      nodeMatches,
      this.multilineParagraph,
    );
    // Remove trailing newline
    if (
      !keepLastNewLine
      && deltaEndsWith(delta, '\n')
      && (delta.ops[delta.ops.length - 1].attributes == null
        || Object.values(formats).some((blotName) => this.tableBlots.includes(blotName)))
    ) {
      return delta.compose(new Delta().retain(delta.length() - 1).delete(1));
    }
    return delta;
  }

  dangerouslyPasteHTML(index, html, source = Quill.sources.API) {
    if (typeof index === 'string') {
      const delta = this.convert({ html: index, text: '' });
      this.quill.setContents(delta, html);
      this.quill.setSelection(0, Quill.sources.SILENT);
    } else {
      const paste = this.convert({ html, text: '' });
      this.quill.updateContents(
        new Delta().retain(index).concat(paste),
        source,
      );
      this.quill.setSelection(index + paste.length(), Quill.sources.SILENT);
    }
  }

  onCaptureCopy(e, isCut = false) {
    if (e.defaultPrevented) return;
    if (e.clipboardData) {
      e.preventDefault();
    } else {
      return;
    }
    const [range] = this.quill.selection.getRange();
    if (range == null) return;
    const { html, text } = this.onCopy(range, isCut);
    e.clipboardData.setData('text/plain', text);
    e.clipboardData.setData('text/html', html);
    if (isCut) {
      this.raiseCallback('onCut', e);
      deleteRange({ range, quill: this.quill });
    }
  }

  onCapturePaste(e) {
    if (e.defaultPrevented || !this.quill.isEnabled()) {
      return;
    }

    this.raiseCallback('onPaste', e);

    if (e.clipboardData) {
      e.preventDefault();
    } else {
      return;
    }

    const range = this.quill.getSelection(true);

    if (range == null) {
      return;
    }

    const html = e.clipboardData.getData('text/html');
    const files = Array.from(e.clipboardData.files || []);
    if (!html && files.length > 0) {
      this.quill.uploader.upload(range, files);
      return;
    }

    if (html && files.length > 0) {
      const { body } = new DOMParser().parseFromString(html, 'text/html');
      const documentContainsImage = body.childElementCount === 1
        && body.firstElementChild.tagName === 'IMG';

      if (documentContainsImage) {
        this.quill.uploader.upload(range, files);
        return;
      }
    }

    const text = e.clipboardData.getData('text/plain');
    this.onPaste(range, {
      html,
      text,
      keepLastNewLine: true,
    });
  }

  raiseCallback(name, event) {
    const callback = this.options[name];

    if (callback && typeof callback === 'function') {
      callback(event);
    }
  }

  onCopy({ index, length }) {
    const text = this.quill.getText(index, length);
    const html = this.quill.getSemanticHTML(index, length);
    return { html, text };
  }

  onPaste(range, { text, html, keepLastNewLine }) {
    const formats = this.quill.getFormat(range.index);
    const pastedDelta = this.convert({ text, html, keepLastNewLine }, formats);
    debug.log('onPaste', pastedDelta, { text, html });
    const delta = new Delta()
      .retain(range.index)
      .delete(range.length)
      .concat(pastedDelta);
    this.quill.updateContents(delta, Quill.sources.USER);
    // range.length contributes to delta.length()
    this.quill.setSelection(
      delta.length() - range.length,
      Quill.sources.SILENT,
    );
    this.quill.scrollIntoView();
  }

  prepareMatching(container, nodeMatches) {
    const elementMatchers = [];
    const textMatchers = [];
    this.matchers.forEach((pair) => {
      const [selector, matcher] = pair;
      switch (selector) {
        case TEXT_NODE:
          textMatchers.push(matcher);
          break;
        case ELEMENT_NODE:
          elementMatchers.push(matcher);
          break;
        default:
          Array.from(container.querySelectorAll(selector)).forEach((node) => {
            if (nodeMatches.has(node)) {
              const matches = nodeMatches.get(node);
              matches.push(matcher);
            } else {
              nodeMatches.set(node, [matcher]);
            }
          });
          break;
      }
    });
    return [elementMatchers, textMatchers];
  }

  prepareTextMatching() {
    const textMatchers = [matchPlainText];

    this.matchers.forEach((pair) => {
      const [selector, matcher] = pair;
      if (
        HTML_TEXT_MATCHERS.indexOf(matcher) === -1
        && selector === TEXT_NODE
      ) {
        textMatchers.push(matcher);
      }
    });

    return textMatchers;
  }
}
Clipboard.DEFAULTS = {
  matchers: [],
};

export {
  // eslint-disable-next-line no-restricted-exports
  Clipboard as default,
  matchAttributor,
  matchBlot,
  matchNewline,
  matchText,
  traverse,
  applyFormat,
  deltaEndsWith,
};
