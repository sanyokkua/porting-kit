// SPDX-License-Identifier: MIT
import type { ReactNode } from 'react';

interface Props {
  /** The id of the element that is the table's name. */
  labelledBy: string;
  head: string[];
  /** One cell for each word of the head; the first one names the row. */
  rows: { key: string; cells: ReactNode[] }[];
}

/**
 * A table that becomes a list of blocks on phones (guide.css): only screen readers get the head,
 * and each cell shows its word. The roles are written out because Safari forgets them when CSS
 * changes the display of a table.
 */
export function DataTable({ labelledBy, head, rows }: Props) {
  return (
    <table className="stack" role="table" aria-labelledby={labelledBy}>
      <thead role="rowgroup">
        <tr role="row">
          {head.map((word) => (
            <th key={word} scope="col" role="columnheader">
              {word}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(({ key, cells }) => (
          <tr key={key} role="row">
            {cells.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row" role="rowheader" data-l={head[i]}>
                  <div>{cell}</div>
                </th>
              ) : (
                <td key={i} role="cell" data-l={head[i]}>
                  <div>{cell}</div>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
