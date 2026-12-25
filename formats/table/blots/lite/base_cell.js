import Block from '../../../../blots/block';
import { TABLE_FORMATS } from '../../attributors/table';
import tableId from '../../table_id';
import toggleAttribute from '../../toggle_attribute';

class BaseCell extends Block {
  static create(value) {
    const node = super.create();
    const attrName = this.dataAttribute;
    toggleAttribute(node, attrName, value ?? tableId());
    return node;
  }

  static formats(domNode) {
    const attrName = this.dataAttribute;
    if (domNode.hasAttribute(attrName)) {
      return domNode.getAttribute(attrName);
    }
    return undefined;
  }

  format(name, value) {
    if (TABLE_FORMATS[name]) {
      const attrName = `data-${name.toLowerCase()}`;
      toggleAttribute(this.domNode, attrName, value);
      this.row()?.table()?.format(name, value);
    } else {
      super.format(name, value);
    }
  }

  cellOffset() {
    if (this.parent) {
      return this.parent.children.indexOf(this);
    }
    return -1;
  }

  row() {
    return 'table' in this.parent ? this.parent : null;
  }

  rowOffset() {
    if (this.row()) {
      return this.row().rowOffset();
    }
    return -1;
  }

  table() {
    return this.row()?.table();
  }
}
BaseCell.tagName = ['TD', 'TH'];

export default BaseCell;
