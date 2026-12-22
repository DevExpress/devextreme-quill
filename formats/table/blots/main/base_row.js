import Container from '../../../../blots/container';
import isDefined from '../../../../utils/is_defined';
import DATA_PREFIX from './data_prefix';

class BaseRow extends Container {
  checkMerge() {
    if (super.checkMerge() && isDefined(this.next.children.head)) {
      const formatName = 'row';

      const thisHead = this.children.head.formats();
      const thisTail = this.children.tail.formats();
      const nextHead = this.next.children.head.formats();
      const nextTail = this.next.children.tail.formats();

      return (
        thisHead[formatName] === thisTail[formatName]
        && thisHead[formatName] === nextHead[formatName]
        && thisHead[formatName] === nextTail[formatName]
      );
    }
    return false;
  }

  optimize(...args) {
    super.optimize(...args);
    const formatName = this.childFormatName;
    this.children.forEach((child) => {
      if (!isDefined(child.next)) {
        return;
      }

      const childFormats = child.formats();
      const nextFormats = child.next.formats();
      if (childFormats[formatName] !== nextFormats[formatName]) {
        const next = this.splitAfter(child);
        if (next) {
          next.optimize();
        }
        if (this.prev) {
          this.prev.optimize();
        }
      }
    });
  }

  rowOffset() {
    if (this.parent) {
      return this.parent.children.indexOf(this);
    }
    return -1;
  }

  table() {
    return this.parent?.parent;
  }

  static create(value) {
    const node = super.create(value);
    if (value?.row) {
      node.setAttribute(`${DATA_PREFIX}row`, value.row);
    }
    return node;
  }

  formats() {
    const formats = {};
    const attrName = `${DATA_PREFIX}row`;

    if (this.domNode.hasAttribute(attrName)) {
      formats[attrName] = this.domNode.getAttribute(attrName);
    }

    return formats;
  }
}
BaseRow.tagName = 'TR';

export default BaseRow;
