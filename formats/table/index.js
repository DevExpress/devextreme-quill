import CellLine from './blots/main/cell_line';
import HeaderCellLine from './blots/main/header_cell_line';
import TableCell from './blots/main/table_cell';
import TableHeaderCell from './blots/main/table_header_cell';
import TableRow from './blots/main/table_row';
import TableHeaderRow from './blots/main/table_header_row';
import TableBody from './blots/main/table_body';
import TableHeader from './blots/main/table_header';
import TableContainer from './blots/main/table_container';
import tableId from './table_id';

const TABLE_TAGS = ['TD', 'TH', 'TR', 'TBODY', 'THEAD', 'TABLE'];

TableContainer.allowedChildren = [TableHeader, TableBody];
TableBody.requiredContainer = TableContainer;
TableHeader.requiredContainer = TableContainer;

TableBody.allowedChildren = [TableRow];
TableRow.requiredContainer = TableBody;

TableRow.allowedChildren = [TableCell];
TableCell.requiredContainer = TableRow;

CellLine.requiredContainer = TableCell;
TableCell.allowedChildren = [CellLine];

TableHeader.allowedChildren = [TableHeaderRow];
TableHeaderRow.requiredContainer = TableHeader;

HeaderCellLine.requiredContainer = TableHeaderCell;
TableHeaderCell.allowedChildren = [HeaderCellLine];

TableHeaderRow.allowedChildren = [TableHeaderCell];
TableHeaderCell.requiredContainer = TableHeaderRow;

export {
  CellLine,
  HeaderCellLine,
  TableCell,
  TableHeaderCell,
  TableRow,
  TableHeaderRow,
  TableBody,
  TableHeader,
  TableContainer,
  tableId,
  TABLE_TAGS,
};
