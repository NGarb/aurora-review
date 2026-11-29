import { useState } from 'react';
import { acknowledgeCheck, teamLeadDecideCheck } from '../mockApi';
import { dmCanEdit } from '../store';
import type { Check } from '../types';
import { Badge, Button, fmtDateTime, Glyph } from './ui';
import { useWs } from './workspace';

export function CheckRow({ c }: { c: Check }) {
  const { deal, review, role, run, busy, show } = useWs();
  const ack = review.acks[c.id];
  const tl = review.checkTl[c.id];
  const [note, setNote] = useState('');
  const [comment, setComment] = useState('');
  const [sendingBack, setSendingBack] = useState(false);
  const [error, setError] = useState('');
  const warn = c.result === 'warn';
  const canAck = warn && role === 'dm' && dmCanEdit(review.status) && (!ack || tl?.kind === 'sent_back');
  const canDecide = warn && role === 'tl' && review.status === 'Awaiting approval' && !!ack && !tl;

  async function decide(kind: 'agreed' | 'sent_back') {
    if (kind === 'sent_back' && !comment.trim()) return setError('Say what needs fixing. The deal manager will see this.');
    setError('');
    if (await run(() => teamLeadDecideCheck(deal.id, c.id, { kind, comment: kind === 'sent_back' ? comment : undefined }))) {
      setSendingBack(false); setComment('');
    }
  }

  async function acknowledge() {
    if (!note.trim()) return setError('Add a short note on why this is OK.');
    setError('');
    await run(() => acknowledgeCheck(deal.id, c.id, note));
  }

  return (
    <li className={`rounded-md border p-2.5 text-sm ${c.result === 'warn' && !ack ? 'border-amber-300 bg-amber-50/60' : 'border-zinc-200 bg-white'}`}>
      <div className="flex items-start gap-2">
        {/* An open warning says so with its colour and "!"; a badge only appears once it has a status. */}
        <p className={`min-w-0 flex-1 font-medium ${warn && !ack ? 'text-review' : ''}`}>{warn && !ack && <Glyph g="!" />} {c.label}</p>
        {!warn ? <Badge tone="ok" icon="✓">Pass</Badge>
          : tl?.kind === 'agreed' ? <Badge tone="ok" icon="✓">Signed off</Badge>
          : ack && !tl ? <Badge tone="neutral" icon="✓">Noted</Badge>
          : null}
      </div>
      <p className="mt-0.5 text-xs text-zinc-600">
        {c.detail}{' '}
        {c.source && (
          <button className="text-accent hover:underline" onClick={() => show(c.source!)}>
            {deal.docs.find((d) => d.id === c.source!.docId)!.name} <Glyph g="↗" />
          </button>
        )}
      </p>
      {ack && <p className="mt-1.5 border-t border-zinc-200 pt-1.5 text-xs">“{ack.note}” <span className="text-zinc-500">· {ack.by}, {fmtDateTime(ack.at)}</span></p>}
      {tl && (
        <p className={`mt-1 text-xs ${tl.kind === 'agreed' ? 'text-ok' : 'text-conflict'}`}>
          {tl.kind === 'agreed' ? <><Glyph g="✓" /> Signed off</> : <><Glyph g="↶" /> Sent back: “{tl.comment}”</>} <span className="text-zinc-500">· {tl.by}, {fmtDateTime(tl.at)}</span>
        </p>
      )}
      {canDecide && (
        <div className="mt-2 space-y-1.5 border-t border-zinc-200 pt-2">
          {sendingBack ? (
            <>
              <label className="block text-xs font-medium text-zinc-700">What needs fixing? <span className="text-conflict">(required)</span>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} autoFocus
                  placeholder="e.g. Attach the revised credit approval before I sign off"
                  className="mt-1 w-full rounded-md border border-zinc-300 p-1.5 text-sm font-normal" />
              </label>
              <div className="flex gap-2">
                <Button variant="danger" disabled={busy} onClick={() => decide('sent_back')}><Glyph g="↶" /> Send back</Button>
                <Button variant="ghost" onClick={() => { setSendingBack(false); setError(''); }}>Cancel</Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-zinc-600">Agreeing signs off this risk in your name.</p>
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1" disabled={busy} onClick={() => decide('agreed')}><Glyph g="✓" /> Agree</Button>
                <Button className="flex-1" onClick={() => setSendingBack(true)}><Glyph g="↶" /> Send back</Button>
              </div>
            </>
          )}
          {error && <p className="text-xs text-conflict" role="alert">{error}</p>}
        </div>
      )}
      {canAck && (
        <div className="mt-2 space-y-1.5">
          <label htmlFor={`ack-${c.id}`} className="block text-xs font-medium text-zinc-700">Note for the team lead <span className="text-conflict">(required)</span></label>
          <div className="flex gap-2">
            <input id={`ack-${c.id}`} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && acknowledge()}
              placeholder={c.id === 'creditAmount' ? 'e.g. Credit approved a R10m increase on 3 Apr' : 'e.g. KYC refresh requested; due before drawdown'}
              className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-white p-1.5 text-sm" />
            <Button className="shrink-0" disabled={busy} onClick={acknowledge}>{ack ? 'Update' : 'Acknowledge'}</Button>
          </div>
          {error && <p className="text-xs text-conflict" role="alert">{error}</p>}
        </div>
      )}
    </li>
  );
}
