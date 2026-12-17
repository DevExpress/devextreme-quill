import Delta from 'quill-delta';
import Quill from '../../../core/quill';
import TableLite from '../../../modules/table/lite';
import TableMain from '../../../modules/table';
import capitalize from '../../../utils/capitalize';
import {
  CELL_STYLE_TESTS_PRESET,
  TABLE_STYLE_TESTS_PRESET,
} from '../../helpers/table_format_presets';
import { container, initialize } from '../../helpers/unit';

describe('Table Module', function () {
  beforeAll(function () {
    Quill.register({ 'modules/table': TableLite }, true);
  });
  afterAll(function () {
    Quill.register({ 'modules/table': TableMain }, true);
  });

  describe('clipboard integration', function () {
    it('formatted table', function () {
      const quill = initialize(Quill, '<p><br></p>', container, {
        modules: {
          table: true,
        },
      });
      const markup = `
      <table style='border: 2px dashed green; background-color: azure;' width='800px' height='600px'>
        <tbody>
          <tr><td style='border: 2px solid red; text-align: center; vertical-align: bottom; background-color: aliceblue; padding-top: 10px;'>a1</td><td width='100px' height='100px' style='padding: 20px;'>a2</td><td>a3</td></tr>
        </tbody>
      </table>
      `;
      const delta = quill.clipboard.convert({ html: markup });
      const tableAttrs = {
        table: 1,
        tableBackgroundColor: 'azure',
        tableBorder: '2px dashed green',
        tableHeight: '600px',
        tableWidth: '800px',
      };
      expect(delta).toStrictEqual(
        new Delta()
          .insert('a1\n', {
            cellBackgroundColor: 'aliceblue',
            cellBorder: '2px solid red',
            cellPaddingTop: '10px',
            cellTextAlign: 'center',
            cellVerticalAlign: 'bottom',
            ...tableAttrs,
          })
          .insert('a2\n', {
            cellHeight: '100px',
            cellPadding: '20px',
            cellWidth: '100px',
            ...tableAttrs,
          })
          .insert('a3\n', tableAttrs),
      );
    });
  });

  describe('insert table', function () {
    it('empty', function () {
      const quill = initialize(Quill, '<p><br></p>', container, {
        modules: {
          table: true,
        },
      });
      const table = quill.getModule('table');
      quill.setSelection(0);
      table.insertTable(2, 3);
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td><br></td><td><br></td><td><br></td></tr>
            <tr><td><br></td><td><br></td><td><br></td></tr>
          </tbody>
        </table>
        <p><br></p>
      `);
    });

    it('initial markup with formatting', function () {
      const markup = `
      <table style='background-color: azure;'>
        <tbody>
          <tr>
            <td style='background-color: aliceblue;'>a1</td>
            <td style='padding: 20px;'>a2</td>
            <td>a3</td></tr>
        </tbody>
      </table>
      `;
      const quill = initialize(Quill, markup, container, {
        modules: {
          table: true,
        },
      });
      expect(quill.root).toEqualHTML(markup);
    });

    it('head', function () {
      const quill = initialize(
        Quill,
        `
        <table>
          <thead>
            <tr>
              <th data-tablelite-header-row='1'>H1</th>
              <th data-tablelite-header-row='1'>H2</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-tablelite-row='a'>A1</td>
              <td data-tablelite-row='a'>A2</td>
            </tr>
          </tbody>
        </table>`,
        container,
        {
          modules: {
            table: true,
          },
        },
      );

      expect(quill.root).toEqualHTML(`
      <table>
        <thead>
          <tr>
            <th data-tablelite-header-row='1'>H1</th>
            <th data-tablelite-header-row='1'>H2</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-tablelite-row='a'>A1</td>
            <td data-tablelite-row='a'>A2</td>
          </tr>
        </tbody>
      </table>`);
    });

    it('initial markup with thead and formatting', function () {
      const markup = `
      <table style='background-color: azure;'>
        <thead>
          <tr>
            <th>h1</th>
            <th>h2</th>
            <th>h3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style='background-color: aliceblue;'>a1</td>
            <td style='padding: 20px;'>a2</td>
            <td>a3</td>
          </tr>
        </tbody>
      </table>
      `;
      const quill = initialize(Quill, markup, container, {
        modules: {
          table: true,
        },
      });
      expect(quill.root).toEqualHTML(markup);
    });

    it('split', function () {
      const quill = initialize(Quill, '<p>0123</p>', container, {
        modules: {
          table: true,
        },
      });
      const table = quill.getModule('table');
      quill.setSelection(2);
      table.insertTable(2, 3);
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>01</td><td><br></td><td><br></td></tr>
            <tr><td><br></td><td><br></td><td><br></td></tr>
          </tbody>
        </table>
        <p>23</p>
      `);
    });

    it('initial balancing', function () {
      const quill = initialize(
        Quill,
        `
        <table>
          <thead>
            <tr><th>h1</th></tr>
          </thead>
          <tbody>
            <tr><td>b1</td><td>b2</td></tr>
          </tbody>
        </table>
      `,
        container,
        {
          modules: {
            table: true,
          },
        },
      );

      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th>h1</th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td>b1</td><td>b2</td></tr>
          </tbody>
        </table>
      `);
    });

    it('old table module markup', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr>
            <td data-row='1'>1</td>
            <td data-row='2'>2</td>
          </tr>
        </table>`,
        container,
        {
          modules: {
            table: true,
          },
        },
      );

      expect(quill.root).toEqualHTML(
        `
          <table>
          <tbody>
            <tr>
              <td>1</td>
              <td>2</td>
            </tr>
          </tbody>
        </table>
      `,
        true,
      );
    });

    it('initial markup with cell color', function () {
      const markup = `
      <table>
        <thead>
          <tr>
            <th style='color: red'>
              <p>h1</p>
            </th>
            <th style='color: red'>
              <p>h2</p>
            </th>
            <th style='color: blue'>
              <p>h3</p>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style='color: red'>
              <p>a1</p>
            </td>
            <td style='color: red'>
              <p>a2</p>
            </td>
            <td style='color: blue'>
              <p>a3</p>
            </td>
          </tr>
          <tr>
            <td style='color: green'>
              <p>b1</p>
            </td>
            <td style='color: yellow'>
              <p>b2</p>
            </td>
            <td style='color: purple'>
              <p>b3</p>
            </td>
          </tr>
        </tbody>
      </table>
      `;

      const expectedHtml = `
      <table>
        <thead>
          <tr data-table-row='1'>
            <th>
              <span style='color: red;'>h1</span>
            </th>
            <th>
              <span style='color: red;'>h2</span>
            </th>
            <th>
              <span style='color: blue;'>h3</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <span style='color: red;'>a1</span>
            </td>
            <td>
              <span style='color: red;'>a2</span>
            </td>
            <td>
              <span style='color: blue;'>a3</span>
            </td>
          </tr>
          <tr>
            <td>
              <span style='color: green;'>b1</span>
            </td>
            <td>
              <span style='color: yellow;'>b2</span>
            </td>
            <td>
              <span style='color: purple;'>b3</span>
            </td>
          </tr>
        </tbody>
      </table>`;

      const quill = initialize(Quill, markup, container, {
        modules: {
          table: true,
        },
      });
      expect(quill.root).toEqualHTML(expectedHtml, true);
    });

    it('initial markup with row styles', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr style='text-align: right; background-color: #ff0000'>
            <td>1</td>
            <td>2</td>
          </tr>
        </table>`,
        container,
        { modules: { table: true } },
      );

      expect(quill.root.innerHTML).toEqualHTML(`
      <table>
        <tbody>
        <tr>
          <td style='background-color: rgb(255, 0, 0); text-align: right;'>
            1
          </td>
          <td style='background-color: rgb(255, 0, 0); text-align: right;'>
            2
          </td>
        </tr>
        </tbody>
      </table>
      `);
    });

    it('initial markup with row and cell styles that intersect', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr style='text-align: right; background-color: #ff0000;'>
            <td>1</td>
            <td style='text-align: center; background-color: #00ff00'>2</td>
          </tr>
        </table>`,
        container,
        { modules: { table: true } },
      );

      expect(quill.root).toEqualHTML(`
      <table>
        <tbody>
        <tr data-table-row='1'>
          <td style='background-color: rgb(255, 0, 0); text-align: right;'>
            1
          </td>
          <td style='background-color: rgb(0, 255, 0); text-align: center; '>
            2
          </td>
        </tr>
        </tbody>
      </table>
      `);
    });

    it('initial markup with row and cell styles that dont intersect', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr style='text-align: right; background-color: #3e3e3e;'>
            <td>1</td>
            <td style='color: #fff'>2</td>
          </tr>
          </table>`,
        container,
        { modules: { table: true } },
      );

      expect(quill.root).toEqualHTML(`
      <table>
        <tbody>
        <tr data-table-row='1'>
          <td style='background-color: rgb(62, 62, 62); text-align: right;'>
            1
          </td>
          <td style='background-color: rgb(62, 62, 62); text-align: right;'>
            <span style='color: rgb(255, 255, 255);'>2</span>
          </td>
        </tr>
        </tbody>
      </table>
      `);
    });

    it('initial markup with row and header cells styles that intersect', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr style='text-align: right; color: #ff0000;'>
            <th>1</th>
            <th style='text-align: center; color: #00ff00'>2</th>
          </tr>
        </table>`,
        container,
        { modules: { table: true } },
      );

      expect(quill.root).toEqualHTML(`
      <table>
        <tbody>
        <tr data-table-row='1'>
          <td style='text-align: right;'>
            <span style='color: rgb(255, 0, 0);'>1</span>
          </td>
          <td style='text-align: center;'>
            <span style='color: rgb(0, 255, 0);'>2</span>
          </td>
        </tr>
        </tbody>
      </table>
      `);
    });

    it('initial markup with row and header cells styles that dont intersect', function () {
      const quill = initialize(
        Quill,
        `<table>
          <tr style='text-align: right; background-color: #3e3e3e;'>
            <th>1</th>
            <th style='color: #fff'>2</th>
          </tr>
        </table>`,
        container,
        { modules: { table: true } },
      );

      expect(quill.root).toEqualHTML(`
      <table>
        <tbody>
        <tr data-table-row='1'>
          <td style='background-color: rgb(62, 62, 62); text-align: right; '>
            1
          </td>
          <td style='background-color: rgb(62, 62, 62); text-align: right; '>
            <span style='color: rgb(255, 255, 255);'>2</span>
          </td>
        </tr>
        </tbody>
      </table>
      `);
    });
  });

  describe('modify table', function () {
    let quill;
    let table;

    beforeEach(function () {
      const tableHTML = `
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `;
      quill = initialize(Quill, tableHTML, container, {
        modules: {
          table: true,
        },
      });
      table = quill.getModule('table');
    });

    it('insertHeaderRow', function () {
      quill.setSelection(0);
      table.insertHeaderRow();

      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertRowAbove', function () {
      quill.setSelection(0);
      table.insertRowAbove();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td><br></td><td><br></td><td><br></td></tr>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertRowAbove, selection at header', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.insertRowAbove();
      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td><br></td><td><br></td><td><br></td></tr>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertRowBelow', function () {
      quill.setSelection(0);
      table.insertRowBelow();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td><br></td><td><br></td><td><br></td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertRowBelow, selection at header', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.insertRowBelow();
      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td><br></td><td><br></td><td><br></td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertColumnLeft', function () {
      quill.setSelection(0);
      table.insertColumnLeft();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td><br></td><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td><br></td><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertColumnLeft, selection at header', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.insertColumnLeft();
      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td><br></td><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td><br></td><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertColumnRight', function () {
      quill.setSelection(0);
      table.insertColumnRight();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>a1</td><td><br></td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td><br></td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertColumnRight, selection at header', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.insertColumnRight();
      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td>a1</td><td><br></td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td><br></td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('deleteRow', function () {
      quill.setSelection(0);
      table.deleteRow();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('delete header row', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.deleteRow();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('deleteColumn', function () {
      quill.setSelection(0);
      table.deleteColumn();
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>a2</td><td>a3</td></tr>
            <tr><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('deleteColumn with header', function () {
      quill.setSelection(0);
      table.insertHeaderRow();
      quill.setSelection(0);
      table.deleteColumn();
      expect(quill.root).toEqualHTML(`
        <table>
          <thead>
            <tr><th><br></th><th><br></th></tr>
          </thead>
          <tbody>
            <tr><td>a2</td><td>a3</td></tr>
            <tr><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertText before', function () {
      quill.updateContents(new Delta().insert('\n'));
      expect(quill.root).toEqualHTML(`
        <p><br></p>
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
      `);
    });

    it('insertText after', function () {
      quill.updateContents(new Delta().retain(18).insert('\n'));
      expect(quill.root).toEqualHTML(`
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td><td>a3</td></tr>
            <tr><td>b1</td><td>b2</td><td>b3</td></tr>
          </tbody>
        </table>
        <p><br></p>
      `);
    });
  });

  describe('customize table', function () {
    let quill;

    beforeEach(function () {
      const tableHTML = `
        <table>
          <tbody>
            <tr><td>a1</td><td>a2</td></tr>
          </tbody>
        </table>
      `;
      quill = initialize(Quill, tableHTML, container, {
        modules: {
          table: true,
        },
      });
    });

    TABLE_STYLE_TESTS_PRESET.forEach(({ formatName, styleName, value }) => {
      it(`${formatName} table style`, function () {
        quill.setSelection(1, 0);
        quill.format(`table${capitalize(formatName)}`, value);
        expect(quill.root).toEqualHTML(
          `
            <table style='${styleName}: ${value};'>
              <tbody>
                <tr>
                  <td>a1</td>
                  <td>a2</td>
                </tr>
              </tbody>
            </table>
          `,
          true,
        );
      });
    });

    CELL_STYLE_TESTS_PRESET.forEach(({ formatName, styleName, value }) => {
      it(`${formatName} cell style`, function () {
        quill.setSelection(1, 0);
        quill.format(`cell${capitalize(formatName)}`, value);
        expect(quill.root).toEqualHTML(
          `
            <table>
              <tbody>
                <tr>
                  <td style='${styleName}: ${value};'>a1</td>
                  <td>a2</td>
                </tr>
              </tbody>
            </table>
          `,
          true,
        );
      });
    });

    it('get table formats after formatting', function () {
      quill.setSelection(4, 0);
      const formats = quill.getFormat();

      quill.format('tableBorderColor', 'red');
      formats.tableBorderColor = 'red';

      expect(quill.getFormat()).toStrictEqual(formats);
    });
  });

  describe('customize table with headers', function () {
    let quill;

    beforeEach(function () {
      const tableHTML = `
        <table>
          <thead>
            <tr><th>h1</th><th>h2</th></tr>
          </thead>
          <tbody>
            <tr><td>a1</td><td>a2</td></tr>
          </tbody>
        </table>
      `;
      quill = initialize(Quill, tableHTML, container, {
        modules: {
          table: true,
        },
      });
    });

    TABLE_STYLE_TESTS_PRESET.forEach(({ formatName, styleName, value }) => {
      it(`${formatName} table style`, function () {
        quill.setSelection(1, 0);
        quill.format(`table${capitalize(formatName)}`, value);
        expect(quill.root).toEqualHTML(
          `
            <table style='${styleName}: ${value};'>
              <thead>
                <tr><th>h1</th><th>h2</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>a1</td>
                  <td>a2</td>
                </tr>
              </tbody>
            </table>
          `,
          true,
        );
      });
    });

    CELL_STYLE_TESTS_PRESET.forEach(({ formatName, styleName, value }) => {
      it(`${formatName} cell style`, function () {
        quill.setSelection(1, 0);
        quill.format(`cell${capitalize(formatName)}`, value);
        expect(quill.root).toEqualHTML(
          `
            <table>
              <thead>
                <tr>
                  <th style='${styleName}: ${value};'>h1</th>
                  <th>h2</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>a1</td><td>a2</td></tr>
              </tbody>
            </table>
          `,
          true,
        );
      });
    });
  });
});
