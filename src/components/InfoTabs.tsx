import type { ReactNode } from 'react';
import { aiValue, currentDm, docsToCome } from '../store';
import { Badge, DealStatusBadge, fmtDate, fmtDateTime, type Tone } from './ui';
import { useWs } from './workspace';

export function DocumentsTab({ onOpen, onOpenField }: { onOpen: (docId: string) => void; onOpenField: (fieldId: string) => void }) {
  const { deal, review } = useWs();
  const missing = deal.fields.filter((f) => f.status === 'missing');
  const last = deal.docs.reduce((a, d) => (d.receivedAt > a ? d.receivedAt : a), '');
  const th = 'p-3 font-semibold whitespace-nowrap';
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <p className="text-sm text-zinc-600">
        <span className="font-medium text-zinc-900">{deal.docs.length} received</span>
        {docsToCome(deal) > 0 && <> · <span className="font-medium text-review">{docsToCome(deal)} to come</span></>}
        {last && <> · last received {fmtDate(last)}</>}. Click a document to open it.
      </p>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">In the pack</h2>
        <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm ring-1 ring-zinc-200">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr><th className={th}>Document</th><th className={th}>Status</th><th className={th}>From</th><th className={th}>Received</th><th className={th}>Evidence for</th></tr>
          </thead>
          <tbody>
            {deal.docs.map((d) => {
              const n = deal.fields.filter((f) => f.candidates.some((c) => c.source.docId === d.id)).length;
              const inChecks = deal.checks.some((c) => c.source?.docId === d.id);
              const [status, ...dated] = d.standing.split(', ');
              const who = d.from.split(/[,(]/)[0].trim();
              const rest = d.from.slice(who.length).replace(/^[,\s]+/, '');
              const org = /^\(.*\)$/.test(rest) ? rest.slice(1, -1) : rest; // "(N. Botha, credit analyst)" loses its brackets; "Firm (note)" keeps them
              return (
                <tr key={d.id} className="cursor-pointer border-t border-zinc-100 hover:bg-blue-50" onClick={() => onOpen(d.id)}>
                  <td className="p-3"><button className="text-left font-medium text-accent hover:underline" onClick={() => onOpen(d.id)}>{d.name}</button>
                    <div className="text-xs text-zinc-500">{[...dated, `${d.pages.length} page${d.pages.length > 1 ? 's' : ''}`].join(' · ')}</div></td>
                  <td className="p-3"><Badge tone={standingTone(status)} icon={standingTone(status) === 'review' ? '!' : '✓'}>{status}</Badge></td>
                  <td className="p-3">{who}{org && <div className="text-xs text-zinc-500">{org}</div>}</td>
                  <td className="p-3 whitespace-nowrap">{fmtDateTime(d.receivedAt)}<div className="text-xs text-zinc-500">{d.via}</div></td>
                  <td className="p-3 whitespace-nowrap">{[n ? `${n} field${n > 1 ? 's' : ''}` : '', inChecks ? 'checks' : ''].filter(Boolean).join(' + ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {docsToCome(deal) > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Still to come</h2>
          <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm ring-1 ring-zinc-200">
            <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr><th className={th}>Document</th><th className={th}>Status</th><th className={th}>Why it's needed</th><th className={th}>Ask</th></tr>
            </thead>
            <tbody>
              {missing.map((f) => {
                const req = currentDm(review, f.id)?.kind === 'outstanding' ? currentDm(review, f.id) : undefined;
                return (
                  <tr key={f.id} className="cursor-pointer border-t border-zinc-100 hover:bg-zinc-50" onClick={() => onOpenField(f.id)}>
                    <td className="p-3 whitespace-nowrap"><button className="text-left font-medium text-zinc-800 hover:underline" onClick={() => onOpenField(f.id)}>{f.label} documents</button>
                      <div className="text-xs text-zinc-500">Decided on the {f.label} field</div></td>
                    <td className="p-3">{req ? <Badge tone="missing" icon="◷">Requested</Badge> : <Badge tone="review" icon="●">Not received</Badge>}
                      {req && <div className="mt-0.5 text-xs text-zinc-500">{fmtDate(req.at)}</div>}</td>
                    <td className="p-3 text-zinc-700">{f.rationale}</td>
                    <td className="p-3 text-zinc-700">{f.missingHint}</td>
                  </tr>
                );
              })}
              {deal.outstandingDocs.map((d) => {
                const req = review.requests[d.id];
                return (
                  <tr key={d.id} className="cursor-pointer border-t border-zinc-100 hover:bg-zinc-50" onClick={() => onOpen(d.id)}>
                    <td className="p-3 whitespace-nowrap"><button className="text-left font-medium text-zinc-800 hover:underline" onClick={() => onOpen(d.id)}>{d.name}</button></td>
                    <td className="p-3">{req ? <Badge tone="missing" icon="◷">Requested</Badge> : <Badge tone="review" icon="●">Not received</Badge>}
                      {req && <div className="mt-0.5 text-xs text-zinc-500">{fmtDate(req.at)}</div>}</td>
                    <td className="p-3 text-zinc-700">{d.why}</td>
                    <td className="p-3 text-zinc-700">{d.ask}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

/** The first words of a document's standing, e.g. "Unsigned internal draft", decide how far it can be trusted. */
function standingTone(status: string): Tone {
  if (/unsigned|draft/i.test(status)) return 'review';
  if (/^(signed|official|audited)/i.test(status)) return 'ok';
  return 'neutral';
}

export function DealInfoTab() {
  const { deal, review } = useWs();
  const timeline = [...deal.timeline, ...review.timeline].reverse().sort((a, b) => b.at.localeCompare(a.at)); // stable: same-time entries stay newest first
  const terms = ['facility', 'margin', 'effectiveDate', 'maturity'].map((id) => deal.fields.find((f) => f.id === id)!);
  const sides: [string, typeof deal.people][] = [
    ['Client side', deal.people.filter((p) => p.org !== 'Aurora Bank')],
    ['Aurora Bank', deal.people.filter((p) => p.org === 'Aurora Bank')],
  ];
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">{deal.id}</p>
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight">{deal.name}</h2>
            <p className="text-sm text-zinc-600">{deal.amount} {deal.facility.toLowerCase()} · Deal manager {deal.dealManager} · Team lead {deal.teamLead}</p>
          </div>
          <DealStatusBadge status={review.status} />
        </div>
        <dl className="mt-4 grid grid-cols-4 gap-3">
          {terms.map((f) => {
            const dm = currentDm(review, f.id);
            return (
              <div key={f.id} className="rounded-md bg-zinc-50 px-3 py-2 ring-1 ring-zinc-200">
                <dt className="text-xs text-zinc-500">{f.label}</dt>
                <dd className="truncate text-sm font-semibold">{dm?.value ?? aiValue(f) ?? '—'}</dd>
                <dd className="text-xs text-zinc-500">{dm ? 'Decided' : 'AI value, not confirmed'}</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <div className="grid grid-cols-2 items-start gap-6">
        <Card title="Timeline">
          <ol className="ml-1.5 border-l border-zinc-200">
            {timeline.map((t, i) => (
              <li key={i} className="relative pb-3 pl-4 last:pb-0">
                <span className={`absolute top-1.5 -left-[5px] size-2.5 rounded-full ring-2 ring-white ${i === 0 ? 'bg-accent' : 'bg-zinc-300'}`} />
                <p className="text-xs text-zinc-500">{fmtDateTime(t.at)}</p>
                <p className="text-sm">{t.text}</p>
              </li>
            ))}
          </ol>
        </Card>
        <div className="space-y-6">
          <Card title="People">
            {sides.map(([side, people]) => (
              <div key={side} className="mb-3 last:mb-0">
                <h3 className="mb-1 text-xs font-medium text-zinc-500">{side}</h3>
                <ul className="space-y-1.5 text-sm">
                  {people.map((p) => (
                    <li key={p.name}>
                      <span className="font-medium">{p.name}</span> <span className="text-zinc-600">· {p.role}{p.org !== 'Aurora Bank' ? `, ${p.org}` : ''}</span>
                      {p.email && <div><a href={`mailto:${p.email}`} className="text-xs text-accent hover:underline">{p.email}</a></div>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Card>
          <Card title="Relationship notes">
            <ul className="space-y-2 text-sm text-zinc-700">{deal.notes.map((n) => <li key={n}>“{n}”</li>)}</ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-zinc-200">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</h2>
      {children}
    </section>
  );
}
