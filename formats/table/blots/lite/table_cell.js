import DATA_PREFIX from './data_prefix';
import BaseCell from './base_cell';

class TableCell extends BaseCell {
  format(name, value) {
    if (name === TableCell.blotName && value) {
      this.domNode.setAttribute(TableCell.dataAttribute, value);
    } else {
      super.format(name, value);
    }
  }
}
TableCell.blotName = 'table';
TableCell.dataAttribute = `${DATA_PREFIX}row`;

export default TableCell;
