import deleteChildrenAt from '../../delete_children_at';
import BaseRow from './base_row';

class TableRow extends BaseRow {
  constructor(scroll, domNode) {
    super(scroll, domNode);

    this.childFormatName = 'table';
  }

  deleteAt(index, length) {
    deleteChildrenAt(this.children, index, length);
  }
}
TableRow.blotName = 'tableRow';

export default TableRow;
