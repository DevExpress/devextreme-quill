import Block from '../../../../blots/block';
import { CELL_FORMATS } from '../../attributors/cell';
import { TABLE_FORMATS } from '../../attributors/table';
import getId from '../../get_id';
import tableId from '../../table_id';
import toggleAttribute from '../../toggle_attribute';
import DATA_PREFIX from './data_prefix';

const CELL_IDENTITY_KEYS = ['row', 'cell'];

function cellId() {
  return `cell-${getId()}`;
}

class CellLine extends Block {
  static create(value) {
    const node = super.create(value);
    CELL_IDENTITY_KEYS.forEach((key) => {
      const identityMarker = key === 'row' ? tableId : cellId;
      node.setAttribute(`${DATA_PREFIX}${key}`, value?.[key] ?? identityMarker());
    });

    return node;
  }

  static formats(domNode) {
    return CELL_IDENTITY_KEYS.reduce((acc, attribute) => {
      const attrName = `${DATA_PREFIX}${attribute}`;
      if (domNode.hasAttribute(attrName)) {
        acc[attribute] = domNode.getAttribute(attrName) || undefined;
      }
      return acc;
    }, {});
  }

  optimize(...args) {
    const rowId = this.domNode.getAttribute(`${DATA_PREFIX}row`);
    if (
      this.statics.requiredContainer
      && !(this.parent instanceof this.statics.requiredContainer)
    ) {
      const { domNode } = this;
      const formats = { row: rowId };
      Object.keys(CELL_FORMATS).forEach((format) => {
        const value = domNode.dataset[format.toLowerCase()];
        if (value) {
          formats[format] = value;
        }
      });
      this.wrap(this.statics.requiredContainer.blotName, formats);
    }

    super.optimize(...args);
  }

  format(name, valueArg) {
    let value = valueArg;
    const isCellLine = name === 'tableCellLine';
    if (isCellLine && value === null) {
      value = this.formats().tableCellLine;
    }

    const isCell = CELL_IDENTITY_KEYS.indexOf(name) > -1;
    if (isCell || TABLE_FORMATS[name] || CELL_FORMATS[name]) {
      const attrName = `data-${isCell ? 'table-' : ''}${name.toLowerCase()}`;
      toggleAttribute(this.domNode, attrName, value);

      if (CELL_FORMATS[name]) {
        this.cell()?.format(name, value);
      }

      if (TABLE_FORMATS[name]) {
        this.cell()?.table()?.format(name, value);
      }
    } else {
      super.format(name, value);
    }
  }

  cell() {
    return 'row' in this.parent ? this.parent : null;
  }
}
CellLine.blotName = 'tableCellLine';
CellLine.className = 'ql-table-cell-line';
CellLine.tagName = 'P';

export default CellLine;
