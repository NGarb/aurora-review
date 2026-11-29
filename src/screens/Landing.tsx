import { useEffect, useState } from 'react';
import { AppBar } from '../components/AppBar';
import { Button, DealStatusBadge, fmtDateTime, Glyph, Modal, Skeleton } from '../components/ui';
import { getDeals } from '../mockApi';
import type { DealSummary } from '../types';

export function Landing({ onOpen, onNew, onGuide }: { onOpen: (id: string) => void; onNew: () => void; onGuide: () => void }) {
  const [deals, setDeals] = useState<DealSummary[] | null>(null);
  const [notice, setNotice] = useState<DealSummary | null>(null);

  useEffect(() => { getDeals().then(setDeals); }, []);

  const count = (...s: DealSummary['status'][]) => deals?.filter((d) => s.includes(d.status)).length ?? 0;
  const stats: [string, number | null | undefined, string][] = [
    ['Deals in progress', deals && deals.length - count('Submitted'), 'text-zinc-900'],
    ['Open items', deals?.reduce((n, d) => n + d.openItems, 0), 'text-review'],
    ['Awaiting approval', deals && count('Awaiting approval'), 'text-accent'],
    ['Returned to you', deals && count('Returned'), 'text-conflict'],
  ];

  return (
    <div className="min-h-full">
      <AppBar user={{ name: 'T. Nkosi', role: 'Deal manager' }} />
      <div className="mx-auto max-w-7xl px-6 py-8">
        <header className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Corporate and Investment Banking</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">My deals</h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-600">
              The AI reads each deal pack and proposes every field with the sentence it came from. You check and decide; your team lead approves before anything reaches the system of record.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" onClick={onGuide}>How to demo</Button>
            <Button variant="primary" onClick={onNew}><Glyph g="+" />New deal</Button>
          </div>
        </header>

        <dl className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map(([label, value, tone]) => (
            <div key={label} className="rounded-lg bg-white px-4 py-3 shadow-sm ring-1 ring-zinc-200">
              <dt className="text-xs font-medium text-zinc-500">{label}</dt>
              <dd className={`mt-1 text-2xl font-semibold tabular-nums ${tone}`}>{value ?? <Skeleton className="h-8 w-10" />}</dd>
            </div>
          ))}
        </dl>

        <div className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-zinc-200">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium tracking-wide whitespace-nowrap text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">Deal</th><th className="p-3">Facility</th><th className="p-3 text-right">Amount</th>
                <th className="p-3">Status</th><th className="p-3 text-right">Open items</th><th className="p-3">Next action</th><th className="p-3">Updated</th><th className="w-8" />
              </tr>
            </thead>
            <tbody aria-busy={!deals}>
              {!deals && Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-t border-zinc-100">
                  <td className="px-4 py-3.5"><Skeleton className="h-4 w-44" /><Skeleton className="mt-1.5 h-3 w-24" /></td>
                  {Array.from({ length: 6 }, (_, j) => <td key={j} className="p-3"><Skeleton className="h-4" /></td>)}
                  <td />
                </tr>
              ))}
              {deals?.map((d) => (
                <tr key={d.id} className="group cursor-pointer border-t border-zinc-100 transition-colors hover:bg-blue-50/60" onClick={() => (d.hasFullData ? onOpen(d.id) : setNotice(d))}>
                  <td className="px-4 py-3">
                    <button className="text-left font-medium whitespace-nowrap text-accent hover:underline" onClick={(e) => { e.stopPropagation(); if (d.hasFullData) onOpen(d.id); else setNotice(d); }}>{d.name}</button>
                    <div className="text-xs text-zinc-500">{d.id}</div>
                  </td>
                  <td className="p-3 whitespace-nowrap">{d.facility}</td>
                  <td className="p-3 text-right font-medium tabular-nums">{d.amount}</td>
                  <td className="p-3"><DealStatusBadge status={d.status} /></td>
                  <td className="p-3 text-right tabular-nums">{d.openItems || <span className="text-zinc-400">—</span>}</td>
                  <td className="p-3">{d.nextAction}</td>
                  <td className="p-3 whitespace-nowrap text-zinc-600">{d.updatedAt ? fmtDateTime(d.updatedAt) : '—'}</td>
                  <td className="pr-3 text-zinc-300 group-hover:text-accent"><Glyph g="›" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zinc-500">Prototype. All deals, people, firms and documents are invented.</p>
      </div>

      {notice && (
        <Modal title={notice.name} onClose={() => setNotice(null)}>
          <p className="text-sm">This demo has full sample data for <span className="font-semibold">Karoo Solar</span> only. The other rows show what a deal manager’s book looks like.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNotice(null)}>Close</Button>
            <Button variant="primary" onClick={() => onOpen('AUR-2026-0412')}>Open Karoo Solar</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
