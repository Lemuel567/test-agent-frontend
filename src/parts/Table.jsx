// A table. On a small screen each row turns into a block of its own, and the cells say what they are about (data-name).
// That changes how the browser sees the parts of a table, so they carry their roles themselves.
export function Table({ label, className = '', head, children }) {
  return (
    <div className="table">
      <table className={className} role="table" aria-label={label}>
        <thead role="rowgroup"><tr role="row">{head.map((name) => <th role="columnheader" scope="col" key={name}>{name}</th>)}</tr></thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}
export const Row = (props) => <tr role="row" {...props} />;
export const RowName = (props) => <th role="rowheader" scope="row" {...props} />;
export const Cell = ({ name, ...props }) => <td role="cell" data-name={name} {...props} />;
