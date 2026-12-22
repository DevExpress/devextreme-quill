import DATA_PREFIX from './data_prefix';
import CellLine from './cell_line';
import BaseCell from './base_cell';

class TableCell extends BaseCell {
  static create(value) {
    const node = super.create(value);
    const attrName = `${DATA_PREFIX}row`;
    if (value?.row) {
      node.setAttribute(attrName, value.row);
    }
    return node;
  }

  format(name, value) {
    if (name === 'row') {
      this.domNode.setAttribute(`${DATA_PREFIX}${name}`, value);
      this.children.forEach((child) => {
        child.format(name, value);
      });
    } else {
      super.format(name, value);
    }
  }
}
TableCell.blotName = 'tableCell';
TableCell.className = 'ql-table-data-cell';
TableCell.dataAttribute = `${DATA_PREFIX}row`;
TableCell.defaultChild = CellLine;

export default TableCell;
