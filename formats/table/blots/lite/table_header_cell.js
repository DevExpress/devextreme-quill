import DATA_PREFIX from './data_prefix';
import BaseCell from './base_cell';

class TableHeaderCell extends BaseCell {
  format(name, value) {
    if (name === TableHeaderCell.blotName && value) {
      this.domNode.setAttribute(TableHeaderCell.dataAttribute, value);
    } else {
      super.format(name, value);
    }
  }
}
TableHeaderCell.tagName = ['TH', 'TD'];
TableHeaderCell.blotName = 'tableHeaderCell';
TableHeaderCell.dataAttribute = `${DATA_PREFIX}header-row`;

export default TableHeaderCell;
