import cloneDeep from 'lodash.clonedeep';
import merge from 'lodash.merge';
import Delta, { AttributeMap, Op } from 'quill-delta';
import { LeafBlot, Scope } from 'parchment';
import isEqual from '../utils/is_equal';
import { Range } from './selection';
import CursorBlot from '../blots/cursor';
import Block, { BlockEmbed, bubbleFormats } from '../blots/block';
import Break from '../blots/break';
import TextBlot, { escapeText } from '../blots/text';
import removeClass from '../utils/remove_class';
import isDefined from '../utils/is_defined';

const ASCII = /^[ -~]*$/;

function removeIndentClass(classString) {
  return classString.replace(/ql-indent-\d/g, '').trim();
}

function getBlotNodeAttributes({ domNode }) {
  if (!domNode.hasAttributes()) {
    return '';
  }

  const { attributes } = domNode;
  let attributesString = ' ';

  for (let i = 0; i < attributes.length; i += 1) {
    const { name } = attributes[i];
    let { value } = attributes[i];

    if (name === 'class') {
      value = removeIndentClass(value);
    }

    if (value.length && name.indexOf('data-') === -1) {
      attributesString += `${name}="${value}"`;
    }
  }

  return attributesString.length > 1 ? attributesString : '';
}

function getListType(type, child) {
  const tag = type === 'ordered' ? 'ol' : 'ul';
  const attributes = child ? `${getBlotNodeAttributes(child)}` : '';
  switch (type) {
    case 'checked':
      return [tag, `${attributes} data-list="checked"`];
    case 'unchecked':
      return [tag, `${attributes} data-list="unchecked"`];
    default:
      return [tag, attributes];
  }
}

function convertListHTML(items, lastIndent, types) {
  if (items.length === 0) {
    const [endTag] = getListType(types.pop());
    if (lastIndent <= 0) {
      return `</li></${endTag}>`;
    }
    return `</li></${endTag}>${convertListHTML([], lastIndent - 1, types)}`;
  }
  const [{
    child, offset, length, indent, type,
  }, ...rest] = items;
  const [tag, attribute] = getListType(type, child);
  if (indent > lastIndent) {
    types.push(type);
    if (indent === lastIndent + 1) {
      return `<${tag}><li${attribute}>${convertHTML(
        child,
        offset,
        length,
      )}${convertListHTML(rest, indent, types)}`;
    }
    return `<${tag}><li>${convertListHTML(items, lastIndent + 1, types)}`;
  }
  const previousType = types[types.length - 1];
  if (indent === lastIndent && type === previousType) {
    return `</li><li${attribute}>${convertHTML(
      child,
      offset,
      length,
    )}${convertListHTML(rest, indent, types)}`;
  }
  const [endTag] = getListType(types.pop());
  return `</li></${endTag}>${convertListHTML(items, lastIndent - 1, types)}`;
}

function handleBreakLine(linkedList, parts) {
  if (linkedList.length === 1 && linkedList.head instanceof Break) {
    parts.push('<br>');
  }
}

function removeTableServiceClasses(blot, domNode) {
  const BLOTS_WITH_SERVICE_CLASS = [
    'tableCellLine',
    'tableHeaderCellLine',
    'tableCell',
    'tableHeaderCell',
  ];

  if (BLOTS_WITH_SERVICE_CLASS.includes(blot.statics.blotName)) {
    removeClass(domNode, blot.statics.className);
  }

  return domNode;
}

function extractNodeFromBlot(blot) {
  const domNode = blot.domNode.cloneNode(true);

  return removeTableServiceClasses(blot, domNode);
}

function convertHTML(blot, index, length, isRoot = false) {
  if (typeof blot.html === 'function') {
    return blot.html(index, length);
  }
  if (blot instanceof TextBlot) {
    return escapeText(blot.value().slice(index, index + length));
  }
  if (blot.children) {
    // TODO fix API
    if (blot.statics.blotName === 'list-container') {
      const items = [];
      blot.children.forEachAt(index, length, (child, offset, childLength) => {
        const formats = child.formats();
        items.push({
          child,
          offset,
          length: childLength,
          indent: formats.indent || 0,
          type: formats.list,
        });
      });
      return convertListHTML(items, -1, []);
    }
    const parts = [];
    blot.children.forEachAt(index, length, (child, offset, childLength) => {
      parts.push(convertHTML(child, offset, childLength));
    });

    handleBreakLine(blot.children, parts);

    if (isRoot || blot.statics.blotName === 'list') {
      return parts.join('');
    }

    const domNode = extractNodeFromBlot(blot);

    const { outerHTML, innerHTML } = domNode;
    const [start, end] = outerHTML.split(`>${innerHTML}<`);
    if (start.indexOf('<table') === 0) {
      return `${start.replace(/(\sdata-.+?=["'].*?["'])/g, '')}>${parts
        .join('')
        .replace(/(\sdata-table.+?=["'].*?["'])/g, '')}<${end}`;
    }
    return `${start}>${parts.join('')}<${end}`;
  }
  return blot.domNode.outerHTML;
}

function combineFormats(formats, combined) {
  return Object.keys(combined).reduce((acc, name) => {
    if (formats[name] == null) return acc;
    if (combined[name] === formats[name]) {
      acc[name] = combined[name];
    } else if (Array.isArray(combined[name])) {
      if (combined[name].indexOf(formats[name]) < 0) {
        acc[name] = combined[name].concat([formats[name]]);
      } else {
        acc[name] = combined[name];
      }
    } else {
      acc[name] = [combined[name], formats[name]];
    }
    return acc;
  }, {});
}

function normalizeDelta(delta) {
  return delta.reduce((normalizedDelta, op) => {
    if (typeof op.insert === 'string') {
      const text = op.insert.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      return normalizedDelta.insert(text, op.attributes);
    }
    return normalizedDelta.push(op);
  }, new Delta());
}

function shiftRange({ index, length }, amount) {
  return new Range(index + amount, length);
}

function splitOpLines(ops) {
  const split = [];
  ops.forEach((op) => {
    if (typeof op.insert === 'string') {
      const lines = op.insert.split('\n');
      lines.forEach((line, index) => {
        if (index) split.push({ insert: '\n', attributes: op.attributes });
        if (line) split.push({ insert: line, attributes: op.attributes });
      });
    } else {
      split.push(op);
    }
  });

  return split;
}

class Editor {
  constructor(scroll) {
    this.scroll = scroll;
    this.delta = this.getDelta();
    this.immediateFormats = new Set();
  }

  addImmediateFormat(name) {
    this.immediateFormats.add(name);
  }

  applyDelta(delta) {
    this.scroll.update();
    let scrollLength = this.scroll.length();
    this.scroll.batchStart();
    const normalizedDelta = normalizeDelta(delta);
    const deleteDelta = new Delta();
    const normalizedOps = splitOpLines(normalizedDelta.ops.slice());
    normalizedOps.reduce((index, op) => {
      const length = Op.length(op);
      let attributes = op.attributes || {};
      let addedNewline = false;
      if (op.insert != null) {
        deleteDelta.retain(length);
        if (typeof op.insert === 'string') {
          const text = op.insert;
          addedNewline = !text.endsWith('\n')
            && (scrollLength <= index
              || this.scroll.descendant(BlockEmbed, index)[0]);
          this.scroll.insertAt(index, text);
          const [line, offset] = this.scroll.line(index);
          let formats = merge({}, bubbleFormats(line));
          if (line instanceof Block) {
            const [leaf] = line.descendant(LeafBlot, offset);
            formats = merge(formats, bubbleFormats(leaf));
          }
          attributes = AttributeMap.diff(formats, attributes) || {};
        } else if (typeof op.insert === 'object') {
          const key = Object.keys(op.insert)[0]; // There should only be one key
          if (key == null) return index;
          addedNewline = this.scroll.query(key, Scope.INLINE) != null
            && (scrollLength <= index
              || this.scroll.descendant(BlockEmbed, index)[0]);
          this.scroll.insertAt(index, key, op.insert[key]);
        }
        scrollLength += length;
      } else {
        deleteDelta.push(op);
      }
      const keys = Object.keys(attributes);
      this.immediateFormats.forEach((format) => {
        if (keys.indexOf(format) > -1) {
          this.scroll.formatAt(index, length, format, attributes[format]);
          delete attributes[format];
        }
      });
      Object.keys(attributes).forEach((name) => {
        this.scroll.formatAt(index, length, name, attributes[name]);
      });
      const addedLength = addedNewline ? 1 : 0;
      scrollLength += addedLength;
      deleteDelta.delete(addedLength);
      return index + length + addedLength;
    }, 0);
    deleteDelta.reduce((index, op) => {
      if (typeof op.delete === 'number') {
        this.scroll.deleteAt(index, op.delete);
        return index;
      }
      return index + Op.length(op);
    }, 0);
    this.scroll.batchEnd();
    this.scroll.optimize();
    return this.update(normalizedDelta);
  }

  deleteText(index, length) {
    this.scroll.deleteAt(index, length);
    return this.update(new Delta().retain(index).delete(length));
  }

  formatLine(index, length, formats = {}) {
    this.scroll.update();
    Object.keys(formats).forEach((format) => {
      this.scroll.lines(index, Math.max(length, 1)).forEach((line) => {
        line.format(format, formats[format]);
      });
    });
    this.scroll.optimize();
    const delta = new Delta().retain(index).retain(length, cloneDeep(formats));
    return this.update(delta);
  }

  formatText(index, length, formats = {}) {
    Object.keys(formats).forEach((format) => {
      this.scroll.formatAt(index, length, format, formats[format]);
    });
    const delta = new Delta().retain(index).retain(length, cloneDeep(formats));
    return this.update(delta);
  }

  getContents(index, length) {
    return this.delta.slice(index, index + length);
  }

  getDelta() {
    return this.scroll.lines().reduce((delta, line) => delta.concat(line.delta()), new Delta());
  }

  getFormat(index, length = 0) {
    let lines = [];
    let leaves = [];
    if (length === 0) {
      this.scroll.path(index).forEach((path) => {
        const [blot] = path;
        if (blot instanceof Block) {
          lines.push(blot);
        } else if (blot instanceof LeafBlot) {
          leaves.push(blot);
        }
      });
    } else {
      lines = this.scroll.lines(index, length);
      leaves = this.scroll.descendants(LeafBlot, index, length);
    }
    [lines, leaves] = [lines, leaves].map((blots) => {
      if (blots.length === 0) return {};
      let formats = bubbleFormats(blots.shift());
      while (Object.keys(formats).length > 0) {
        const blot = blots.shift();
        if (blot == null) return formats;
        formats = combineFormats(bubbleFormats(blot), formats);
      }
      return formats;
    });
    return { ...lines, ...leaves };
  }

  getHTML(index, length) {
    const [line, lineOffset] = this.scroll.line(index);

    if (line.length() > lineOffset + length) {
      return convertHTML(line, lineOffset, length, true);
    }
    return convertHTML(this.scroll, index, length, true);
  }

  getText(index, length) {
    return this.getContents(index, length)
      .filter((op) => typeof op.insert === 'string')
      .map((op) => op.insert)
      .join('');
  }

  insertEmbed(index, embed, value) {
    this.scroll.insertAt(index, embed, value);
    return this.update(new Delta().retain(index).insert({ [embed]: value }));
  }

  insertText(index, textArg, formats = {}) {
    let text = textArg;
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    this.scroll.insertAt(index, text);
    Object.keys(formats).forEach((format) => {
      this.scroll.formatAt(index, text.length, format, formats[format]);
    });
    return this.update(
      new Delta().retain(index).insert(text, cloneDeep(formats)),
    );
  }

  isBlank(isComposing = false) {
    if (this.scroll.children.length === 0) return true;
    if (isComposing) return false;
    if (this.scroll.children.length > 1) return false;
    const block = this.scroll.children.head;
    if (block.statics.blotName !== Block.blotName) return false;
    if (block.children.length > 1) return false;
    return block.children.head instanceof Break;
  }

  removeFormat(index, length) {
    const text = this.getText(index, length);
    const [line, offset] = this.scroll.line(index + length);
    let suffixLength = 0;
    let suffix = new Delta();
    if (line != null) {
      suffixLength = line.length() - offset;
      suffix = line
        .delta()
        .slice(offset, offset + suffixLength - 1)
        .insert('\n');
    }
    const contents = this.getContents(index, length + suffixLength);
    const diff = contents.diff(new Delta().insert(text).concat(suffix));
    const delta = new Delta().retain(index).concat(diff);
    return this.applyDelta(delta);
  }

  update(changeArg, mutations = [], selectionInfo = undefined) {
    let change = changeArg;
    const oldDelta = this.delta;
    if (
      mutations.length === 1
      && mutations[0].type === 'characterData'
      && mutations[0].target.data.match(ASCII)
      && this.scroll.find(mutations[0].target)
    ) {
      // Optimization for character changes
      const textBlot = this.scroll.find(mutations[0].target);
      const formats = bubbleFormats(textBlot);
      const index = textBlot.offset(this.scroll);
      const oldValue = mutations[0].oldValue.replace(CursorBlot.CONTENTS, '');
      const oldText = new Delta().insert(oldValue);
      const newText = new Delta().insert(textBlot.value());
      const relativeSelectionInfo = selectionInfo && {
        oldRange: shiftRange(selectionInfo.oldRange, -index),
        newRange: shiftRange(selectionInfo.newRange, -index),
      };
      const diffDelta = new Delta()
        .retain(index)
        .concat(oldText.diff(newText, relativeSelectionInfo));
      change = diffDelta.reduce((delta, op) => {
        if (op.insert) {
          return delta.insert(op.insert, formats);
        }
        return delta.push(op);
      }, new Delta());
      this.delta = oldDelta.compose(change);
    } else {
      this.delta = this.getDelta();
      if (!change || !isEqual(oldDelta.compose(change), this.delta)) {
        if (!this.deltaContainsRetain(oldDelta)) {
          change = oldDelta.diff(this.delta, selectionInfo);
        }
      }
    }
    return change;
  }

  // T1200561
  deltaContainsRetain(delta) {
    return delta.ops.some((op) => isDefined(op.retain));
  }
}

export default Editor;
