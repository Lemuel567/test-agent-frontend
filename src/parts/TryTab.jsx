// What only a person can find out, chosen to fit this app.
import { useTicks } from '../lib/ticks.js';

export function TryTab({ report, id }) {
  const [ticks, tick] = useTicks(id);
  const { tryouts } = report;
  const parts = [...new Set(tryouts.map((t) => t.part))];
  const done = tryouts.filter((t) => ticks.includes(t.id)).length;
  return (
    <div className="wrap section stack" style={{ gap: 32 }}>
      <div className="stack tight text">
        <h2>Things only you can try</h2>
        <p>Some flaws only show up when a person uses the app. These tests fit yours. Use a copy with made-up accounts, not the one your customers use.</p>
        <div className="stack tight narrow">
          <p role="status" className="soft small">{done} of {tryouts.length} done. Your ticks stay in this browser.</p>
          <div className="progress slim-progress"><i style={{ width: `${(done / tryouts.length) * 100}%` }} /></div>
        </div>
      </div>
      {parts.map((part) => (
        <section key={part} className="stack">
          <h3 className="big">{part}</h3>
          <ul className="tries">
            {tryouts.filter((t) => t.part === part).map((t) => (
              <li key={t.id}>
                <label className="tick"><input type="checkbox" checked={ticks.includes(t.id)} onChange={(e) => tick(t.id, e.target.checked)} /><strong>{t.title}</strong></label>
                <div className="stack tight">
                  <ol>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                  <p><strong>This should happen:</strong> {t.good}</p>
                  {t.places.length > 0 && <p className="soft small">Start with {t.places.map((p, i) => <span key={p.address}>{i > 0 && ', '}<code>{p.address}</code></span>)}.</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
