// Every address the server answers, as far as the code shows, and whether a login is needed.
import { useState } from 'react';
import { plural } from '../lib/format.js';
import { Table } from './Table.jsx';

const LOGIN = { yes: 'Yes', no: 'No', public: 'No, meant to be public', unknown: 'Not clear' };

export function AddressesTab({ report }) {
  const [onlyOpen, setOnlyOpen] = useState(false);
  const { endpoints, endpointsTotal } = report;
  const open = endpoints.filter((e) => e.login === 'no');
  const shown = onlyOpen ? open : endpoints;
  return (
    <div className="wrap section stack">
      <h2>Addresses your server answers</h2>
      <p>This is what the code shows. Look at every “No” and ask yourself whether anyone on the internet may use that address.</p>
      <label className="tick"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />Only show the {plural(open.length, 'address', 'addresses')} without a login</label>
      <Table label="Addresses">
        <thead><tr><th scope="col">Method</th><th scope="col">Address</th><th scope="col">Login needed</th><th scope="col">Where in the code</th></tr></thead>
        <tbody>{shown.map((e) => <tr key={`${e.method} ${e.path} ${e.file} ${e.line}`}><td>{e.method}</td><td><code>{e.path}</code></td><td>{LOGIN[e.login] ?? LOGIN.unknown}</td><td><code>{e.file}</code>, line {e.line}</td></tr>)}</tbody>
      </Table>
      {endpointsTotal > endpoints.length && <p className="soft">The first {endpoints.length} of {endpointsTotal} addresses are shown.</p>}
    </div>
  );
}
