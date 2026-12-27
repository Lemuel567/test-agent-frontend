// How SENTINEL did in an exam with public examples whose right answers are known. The README of the backend has the same numbers.
import { Cell, Row, RowName, Table } from './Table.jsx';

const EXAMS = [
  { name: 'Small Java programs', count: '1,354 examples', before: '41%', now: '96%', alarms: '0%, before 23%' },
  { name: 'Small Python programs', count: '600 examples', before: '40%', now: '97%', alarms: '1%, before 22%' },
  { name: 'Real security holes in JavaScript projects', count: '97 holes', before: '27%', now: '40%', alarms: 'Not measured' },
];

export function Training() {
  return (
    <section className="stack">
      <h2>How it was trained</h2>
      <p>In December 2026, SENTINEL got better rules with the help of public examples whose right answers are known. It learned from one half of them. The other half stayed closed until the end and was its exam.</p>
      <Table label="The exam" head={['The exam', 'Flaws found before', 'Flaws found now', 'Safe code called a flaw']}>
        {EXAMS.map((e) => <Row key={e.name}><RowName>{e.name}<div className="soft small">{e.count}</div></RowName><Cell name="Flaws found before">{e.before}</Cell><Cell name="Flaws found now"><strong>{e.now}</strong></Cell><Cell name="Safe code called a flaw">{e.alarms}</Cell></Row>)}
      </Table>
      <p className="soft">The small programs look much alike, so they are easier than real apps. The real holes show better what to expect: SENTINEL still misses more than half of them. The examples come from the <a href="https://owasp.org/www-project-benchmark/">OWASP Benchmark</a> and the <a href="https://github.com/ossf-cve-benchmark/ossf-cve-benchmark">OpenSSF CVE Benchmark</a>.</p>
      <p>After that, SENTINEL checked 66 apps that it had never seen. It found 41% of the flaws that the makers of the practice apps list. In 61 of the apps, its serious warnings were compared with the code: 84% were right in practice apps, but only 33% in real ones.</p>
    </section>
  );
}
