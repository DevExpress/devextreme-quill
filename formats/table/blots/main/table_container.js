import Break from '../../../../blots/break';
import Container from '../../../../blots/container';
import isDefined from '../../../../utils/is_defined';
import { TABLE_FORMATS } from '../../attributors/table';
import tableId from '../../table_id';
import toggleAttribute from '../../toggle_attribute';
import CellLine from './cell_line';
import HeaderCellLine from './header_cell_line';
import TableCell from './table_cell';
import TableHeaderCell from './table_header_cell';
import TableRow from './table_row';
import TableHeaderRow from './table_header_row';
import TableBody from './table_body';
import TableHeader from './table_header';

class TableContainer extends Container {
  static create(value) {
    const node = super.create(value);

    if (value) {
      Object.keys(value).forEach((format) => {
        TABLE_FORMATS[format]?.add(node, value[format]);
      });
    }
    return node;
  }

  balanceCells() {
    const headerRows = this.descendants(TableHeaderRow);
    const bodyRows = this.descendants(TableRow);
    const maxColCount = this.getMaxTableColCount(headerRows, bodyRows);

    this.balanceRows(maxColCount, headerRows, TableHeaderCell);
    this.balanceRows(maxColCount, bodyRows, TableCell);
  }

  getMaxTableColCount(headerRows, bodyRows) {
    return Math.max(
      this.getMaxRowColCount(headerRows),
      this.getMaxRowColCount(bodyRows),
    );
  }

  getMaxRowColCount(rows) {
    return Math.max(...rows.map((row) => row.children.length));
  }

  balanceRows(maxColCount, rows, CellClass) {
    rows.forEach((row) => {
      new Array(maxColCount - row.children.length).fill(0).forEach(() => {
        let value;
        if (isDefined(row.children.head)) {
          value = CellClass.cellFormats(row.children.head.domNode);
        }
        const blot = this.scroll.create(CellClass.blotName, value);
        const cellLine = this.scroll.create(
          CellClass.allowedChildren[0].blotName,
          value,
        );
        blot.appendChild(cellLine);
        row.appendChild(blot);
        blot.optimize(); // Add break blot
      });
    });
  }

  cells(column) {
    return this.rows().map((row) => row.children.at(column));
  }

  deleteColumn(index) {
    [TableHeader, TableBody].forEach((blot) => {
      const [tablePart] = this.descendants(blot);
      if (!isDefined(tablePart) || !isDefined(tablePart.children.head)) {
        return;
      }
      tablePart.children.forEach((row) => {
        const cell = row.children.at(index);
        if (isDefined(cell)) {
          cell.remove();
        }
      });
    });
  }

  insertColumn(index) {
    [TableHeader, TableBody].forEach((blot) => {
      const [tablePart] = this.descendants(blot);
      if (!isDefined(tablePart) || !isDefined(tablePart.children.head)) {
        return;
      }

      const CellBlot = blot === TableHeader ? TableHeaderCell : TableCell;
      const CellLineBlot = blot === TableHeader ? HeaderCellLine : CellLine;

      tablePart.children.forEach((row) => {
        const ref = row.children.at(index);
        const value = CellLineBlot.formats(
          row.children.head.children.head.domNode,
        );
        const cell = this.scroll.create(CellBlot.blotName, { row: value.row });
        const cellLine = this.scroll.create(CellLineBlot.blotName, {
          row: value.row,
        });
        const emptyLine = this.scroll.create(Break.blotName);

        cellLine.appendChild(emptyLine);
        cell.appendChild(cellLine);
        row.insertBefore(cell, ref);
      });
    });
  }

  insertRow(index) {
    const [body] = this.descendants(TableBody);
    if (!isDefined(body) || !isDefined(body.children.head)) {
      return;
    }

    const id = tableId();
    const row = this.scroll.create(TableRow.blotName, { row: id });
    body.children.head.children.forEach(() => {
      const cell = this.scroll.create(TableCell.blotName, { row: id });
      const cellLine = this.scroll.create(CellLine.blotName, { row: id });
      const emptyLine = this.scroll.create(Break.blotName);

      cellLine.appendChild(emptyLine);
      cell.appendChild(cellLine);
      row.appendChild(cell);
    });
    const ref = body.children.at(index);
    body.insertBefore(row, ref);
  }

  insertHeaderRow() {
    const [header] = this.descendants(TableHeader);
    const [body] = this.descendants(TableBody);

    if (
      isDefined(header)
      || !isDefined(body)
      || !isDefined(body.children.head)
    ) {
      return;
    }

    const id = tableId();
    const newHeader = this.scroll.create(TableHeader.blotName);
    const row = this.scroll.create(TableHeaderRow.blotName);
    const ref = this.children.at(0);
    newHeader.appendChild(row);
    body.children.head.children.forEach(() => {
      const cell = this.scroll.create(TableHeaderCell.blotName, { row: id });
      const cellLine = this.scroll.create(HeaderCellLine.blotName, { row: id });
      const emptyLine = this.scroll.create(Break.blotName);

      cellLine.appendChild(emptyLine);
      cell.appendChild(cellLine);
      row.appendChild(cell);
      cell.optimize();
    });
    this.insertBefore(newHeader, ref);
  }

  rows() {
    const body = this.children.head;
    return isDefined(body) ? body.children.map((row) => row) : [];
  }

  formats() {
    const formats = {};
    const childElem = this.cells()[0].domNode.firstElementChild;
    Object.keys(TABLE_FORMATS).forEach((format) => {
      const value = childElem?.dataset[format.toLowerCase()];
      if (value) {
        formats[format] = value;
      }
    });
    return formats;
  }

  format(name, value) {
    const tableFormat = TABLE_FORMATS[name];
    if (tableFormat) {
      const attrName = `data-${name.toLowerCase()}`;
      this.cells().forEach((cell) => {
        toggleAttribute(cell.children.head.domNode, attrName, value);
      });

      tableFormat.add(this.domNode, value);
    }
  }
}
TableContainer.blotName = 'tableContainer';
TableContainer.tagName = 'TABLE';

export default TableContainer;
