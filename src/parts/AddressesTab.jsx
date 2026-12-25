// Every address the server answers, as far as the code shows, and whether a login is needed.
import { useState } from 'react';
import { plural } from '../lib/format.js';
import { LevelIcon } from './Marks.jsx';
import { Cell, Row, Table } from './Table.jsx';

// The first number only decides which sign is shown.
const LOGIN = { yes: [100, 'Yes'], no: [50, 'No'], public: [null, 'No, meant to be public'], unknown: [null, 'Not clear'] };

export function AddressesTab({ report }) {
  const [onlyOpen, setOnlyOpen] = useState(false);
  const { endpoints, endpointsTotal } = report;
  const open = endpoints.filter((e) => e.login === 'no');
  const shown = onlyOpen ? open : endpoints;
  return (
    <div className="wrap section stack">
      <h2>Addresses your server answers</h2>
      <p>This is what the code shows. Look at every “No” and ask yourself whether anyone on the internet may use that address.</p>
      {open.length > 0 && <label className="tick"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />Only show the {plural(open.length, 'address', 'addresses')} without a login</label>}
      <Table label="Addresses" className="addresses" head={['Method', 'Address', 'Login needed', 'Where in the code']}>
        {shown.map((e) => {
          const [score, text] = LOGIN[e.login] ?? LOGIN.unknown;
          return (
            <Row key={`${e.method} ${e.path} ${e.file} ${e.line}`}>
              <Cell className="method">{e.method}</Cell>
              <Cell className="path"><code>{e.path}</code></Cell>
              <Cell name="Login needed"><span className="mark"><LevelIcon score={score} size={16} />{text}</span></Cell>
              <Cell className="where"><code>{e.file}</code>, line {e.line}</Cell>
            </Row>
          );
        })}
      </Table>
      {endpointsTotal > endpoints.length && <p className="soft">The first {endpoints.length} of {endpointsTotal} addresses are shown.</p>}
    </div>
  );
}
