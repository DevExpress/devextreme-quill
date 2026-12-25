import Container from '../../../../blots/container';
import { CELL_FORMATS } from '../../attributors/cell';
import deleteChildrenAt from '../../delete_children_at';
import DATA_PREFIX from './data_prefix';

class BaseCell extends Container {
  static create(value) {
    const node = super.create(value);

    if (value) {
      Object.keys(value).forEach((format) => {
        CELL_FORMATS[format]?.add(node, value[format]);
      });
    }

    return node;
  }

  format(name, value) {
    CELL_FORMATS[name]?.add(this.domNode, value);
  }

  checkMerge() {
    if (super.checkMerge() && this.next.children.head != null) {
      const thisHead = this.children.head.formats()[this.children.head.statics.blotName];
      const thisTail = this.children.tail.formats()[this.children.tail.statics.blotName];
      const nextHead = this.next.children.head.formats()[
        this.next.children.head.statics.blotName
      ];
      const nextTail = this.next.children.tail.formats()[
        this.next.children.tail.statics.blotName
      ];

      return (
        thisHead.cell === thisTail.cell
        && thisHead.cell === nextHead.cell
        && thisHead.cell === nextTail.cell
      );
    }
    return false;
  }

  formats() {
    return BaseCell.cellFormats(this.domNode);
  }

  static cellFormats(domNode) {
    const formats = {};

    if (
      domNode.hasAttribute(`${DATA_PREFIX}row`)
      || domNode.hasAttribute(`${DATA_PREFIX}header-row`)
    ) {
      formats.row = domNode.getAttribute(`${DATA_PREFIX}row`)
        ?? domNode.getAttribute(`${DATA_PREFIX}header-row`);
    }

    Object.keys(CELL_FORMATS).forEach((format) => {
      const cellFormatAttributor = CELL_FORMATS[format];
      const cellValue = cellFormatAttributor?.value(domNode);
      const childValue = domNode.firstElementChild?.dataset[format.toLowerCase()];

      const value = cellValue || childValue;
      if (value) {
        formats[format] = value;
      }
    });

    return formats;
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

  optimize(...args) {
    const rowId = this.domNode.getAttribute(`${DATA_PREFIX}row`)
      ?? this.domNode.getAttribute(`${DATA_PREFIX}header-row`);

    if (
      this.statics.requiredContainer
      && !(this.parent instanceof this.statics.requiredContainer)
    ) {
      this.wrap(this.statics.requiredContainer.blotName, { row: rowId });
    }
    super.optimize(...args);
  }

  deleteAt(index, length) {
    deleteChildrenAt(this.children, index, length);
  }
}
BaseCell.tagName = ['TD', 'TH'];

export default BaseCell;
