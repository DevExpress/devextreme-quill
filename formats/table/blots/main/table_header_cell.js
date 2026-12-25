import DATA_PREFIX from './data_prefix';
import HeaderCellLine from './header_cell_line';
import BaseCell from './base_cell';

class TableHeaderCell extends BaseCell {
  static create(value) {
    const node = super.create(value);
    const attrName = `${DATA_PREFIX}header-row`;
    if (value && value.row) {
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
TableHeaderCell.tagName = ['TH', 'TD'];
TableHeaderCell.className = 'ql-table-header-cell';
TableHeaderCell.blotName = 'tableHeaderCell';
TableHeaderCell.dataAttribute = `${DATA_PREFIX}header-row`;
TableHeaderCell.defaultChild = HeaderCellLine;

export default TableHeaderCell;
