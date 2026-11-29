import { useState } from 'react';
import { decideField, teamLeadDecide } from '../mockApi';
import { aiValue, currentDm, currentTl, decisionLabel, dmCanEdit, toCheck, validateDecision } from '../store';
import type { DmDecision, Field, HistoryEntry } from '../types';
import { Badge, Button, fmtDateTime, Glyph, type Tone } from './ui';
import { docLabel, useWs } from './workspace';

const aiStatus: Record<Field['status'], [Tone, string, string]> = {
  resolved: ['ok', '✓', 'Resolved'],
  conflict: ['conflict', '⇄', 'Conflict'],
  needs_review: ['review', '?', 'Needs review'],
  missing: ['missing', '○', 'Missing'],
};

export function FieldDetail({ field }: { field: Field }) {
  const [tone, icon, label] = aiStatus[field.status];
  return (
    <div className="space-y-4 p-4">
      <header>
        <p className="text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{field.group}</p>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{field.label}</h2>
          <Badge tone={tone} icon={icon}>{label}</Badge>
        </div>
      </header>
      <FieldDecision field={field} />
    </div>
  );
}

/** The decision part of a field (no header), shared by the panel and the term sheet. */
export function FieldDecision({ field }: { field: Field }) {
  const { role, review } = useWs();
  return (
    <>
      {role === 'dm' ? <DmPanel field={field} /> : <TlPanel field={field} />}
      <History entries={review.history[field.id] ?? []} />
    </>
  );
}

function Candidates({ field, chosen, onChoose, dmValue }: { field: Field; chosen?: number; onChoose?: (i: number) => void; dmValue?: string }) {
  const { deal, show } = useWs();
  if (!field.candidates.length) return null;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs font-medium text-zinc-500">
        {field.candidates.length > 1 ? `${field.candidates.length} values found. Click one to see its source.` : 'Value found'}
      </legend>
      {field.candidates.map((c, i) => {
        const on = chosen === i;
        return (
          <label key={i} className={`block cursor-pointer rounded-md border p-2.5 ${on ? 'border-accent bg-blue-50 ring-1 ring-accent' : 'border-zinc-300 bg-white hover:border-zinc-400'}`}>
            <div className="flex items-start gap-2">
              {onChoose && (
                <input type="radio" name={`cand-${field.id}`} className="mt-1 accent-[var(--color-accent)]" checked={on}
                  onChange={() => { onChoose(i); show(c.source); }} />
              )}
              <div className="min-w-0 flex-1" onClick={() => !onChoose && show(c.source)}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{c.value}</span>
                  {field.aiPick === i && <Badge tone="accent" icon="★">AI pick</Badge>}
                  {dmValue === c.value && <Badge tone="neutral" icon="✓">DM chose</Badge>}
                </div>
                <button type="button" onClick={(e) => { e.preventDefault(); show(c.source); }} className="mt-0.5 text-left text-xs text-accent hover:underline">
                  {docLabel(deal, c.source)} <Glyph g="↗" />
                </button>
                <p className="text-xs text-zinc-600">{deal.docs.find((d) => d.id === c.source.docId)!.standing}</p>
              </div>
            </div>
          </label>
        );
      })}
    </fieldset>
  );
}

function Why({ field }: { field: Field }) {
  // Only shorten the reason when the AI is confident; when it isn't, the reason is the clue.
  const [more, setMore] = useState(field.confidence < 0.8);
  return (
    <div className="space-y-1 text-sm text-zinc-700">
      <p className={more ? '' : 'line-clamp-2 cursor-pointer'} onClick={() => setMore(true)} title={more ? undefined : 'Show the full reason'}>
        <span className="font-semibold text-zinc-900">{field.status === 'missing' ? 'Why it’s missing: ' : 'Why: '}</span>{field.rationale}
        {field.status !== 'missing' && <span className="text-zinc-500"> (AI {Math.round(field.confidence * 100)}% sure)</span>}
      </p>
      {field.lookedAt && <LookedAt field={field} />}
      {field.missingHint && <p><span className="font-semibold text-zinc-900">Where to find it: </span>{field.missingHint}</p>}
    </div>
  );
}

export function NextButton() {
  const { next } = useWs();
  return next ? <Button variant="primary" className="shrink-0 !py-1 text-xs" onClick={next.go}>Next: {next.label} <Glyph g="›" /></Button> : null;
}

function LookedAt({ field }: { field: Field }) {
  const { deal, show } = useWs();
  return <button className="text-xs text-accent hover:underline" onClick={() => show(field.lookedAt!)}>{docLabel(deal, field.lookedAt!)} <Glyph g="↗" /></button>;
}

function DmPanel({ field }: { field: Field }) {
  const { deal, review, run, busy, next, openEmail } = useWs();
  const dm = currentDm(review, field.id);
  const tl = currentTl(review, field.id);
  const editable = dmCanEdit(review.status);
  const [changing, setChanging] = useState(false);
  const [chosen, setChosen] = useState(field.aiPick);
  const [manual, setManual] = useState(false);
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const open = editable && (!dm || changing || tl?.kind === 'sent_back');

  async function decide(d: Pick<DmDecision, 'kind' | 'value' | 'reason'>) {
    const err = validateDecision(d.kind, d.value, d.reason);
    if (err) return setError(err);
    setError('');
    if (await run(() => decideField(deal.id, [field.id], [d]))) {
      setChanging(false); setManual(false); setReason(''); setValue('');
      next?.go(); // decided: move straight to the next to-do
    }
  }

  const otherChosen = chosen !== undefined && chosen !== field.aiPick;

  return (
    <>
      {tl?.kind === 'sent_back' && (
        <div className="rounded-md border border-orange-300 bg-orange-50 p-3 text-sm" role="alert">
          <p className="font-semibold text-conflict"><Glyph g="↶" /> Sent back by {tl.by}</p>
          <p className="mt-0.5">“{tl.comment}”</p>
        </div>
      )}

      {dm && (
        <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm">
          <p><span className="font-semibold">{dm.value}</span> <span className="text-zinc-600">· {decisionLabel(dm)}</span></p>
          {dm.reason && <p className="mt-0.5 text-zinc-700">Reason: {dm.reason}</p>}
          <p className="mt-0.5 text-xs text-zinc-500">{dm.by}, {fmtDateTime(dm.at)}</p>
          {editable && !changing && tl?.kind !== 'sent_back' && (
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button className="text-xs font-medium text-accent hover:underline" onClick={() => setChanging(true)}>Change decision</button>
              <NextButton />
            </div>
          )}
        </div>
      )}

      <Candidates field={field} chosen={open ? chosen : undefined} onChoose={open ? (i) => { setChosen(i); setManual(false); setError(''); } : undefined} />
      <Why field={field} />
      {field.status === 'missing' && (
        <button className="text-xs font-medium text-accent hover:underline" onClick={openEmail}><Glyph g="✉" /> Ask the client by email</button>
      )}

      {open && (
        <div className="space-y-2 border-t border-zinc-200 pt-3">
          {manual ? (
            <div className="space-y-2 rounded-md border border-zinc-300 p-3">
              <label className="block text-xs font-medium text-zinc-700">Value
                <input value={value} onChange={(e) => setValue(e.target.value)} autoFocus
                  className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
              </label>
              <label className="block text-xs font-medium text-zinc-700">Reason <span className="text-conflict">(required)</span>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
                  placeholder="Where did this value come from?"
                  className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
              </label>
              <div className="flex gap-2">
                <Button variant="primary" disabled={busy} onClick={() => decide({ kind: 'manual', value, reason })}>Save value</Button>
                <Button variant="ghost" onClick={() => { setManual(false); setChosen(field.aiPick); setError(''); }}>Cancel</Button>
              </div>
            </div>
          ) : otherChosen ? (
            <>
              <label className="block text-xs font-medium text-zinc-700">
                Why not the AI pick? <span className="text-conflict">(required)</span>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
                  placeholder="e.g. Tranche A R110m + Tranche B must equal the R150m facility"
                  className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
              </label>
              <Button variant="primary" className="w-full" disabled={busy}
                onClick={() => decide({ kind: 'chose_other', value: field.candidates[chosen!].value, reason })}>
                Use {field.candidates[chosen!].value}
              </Button>
            </>
          ) : field.status === 'missing' ? (
            <Button variant="primary" className="w-full" disabled={busy} title="It goes into the “Outstanding items” client email."
              onClick={() => decide({ kind: 'outstanding', value: 'Outstanding: requested from client' })}>
              <Glyph g="◷" /> Mark as outstanding
            </Button>
          ) : (
            <Button variant="primary" className="w-full" disabled={busy}
              onClick={() => decide({ kind: 'accepted_ai', value: aiValue(field)! })}>
              <Glyph g="✓" /> Accept {aiValue(field)}
            </Button>
          )}
          {error && <p className="text-sm text-conflict" role="alert">{error}</p>}
          <div className="flex justify-between gap-2 text-xs">
            {!manual && <button className="text-zinc-600 hover:underline" onClick={() => { setManual(true); setChosen(undefined); setError(''); }}>Enter a value manually instead</button>}
            {changing && <button className="ml-auto text-zinc-600 hover:underline" onClick={() => setChanging(false)}>Keep current decision</button>}
          </div>
        </div>
      )}
      {!editable && <p className="text-xs text-zinc-500">Read only while the deal is {review.status.toLowerCase()}.</p>}
    </>
  );
}

function TlPanel({ field }: { field: Field }) {
  const { deal, review, run, busy, next } = useWs();
  const dm = currentDm(review, field.id);
  const tl = currentTl(review, field.id);
  const inScope = toCheck(deal.fields, review).some((f) => f.id === field.id);
  const editable = review.status === 'Awaiting approval' && inScope;
  const [sendingBack, setSendingBack] = useState(false);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const ai = aiValue(field);

  async function decide(kind: 'agreed' | 'sent_back') {
    if (kind === 'sent_back' && !comment.trim()) return setError('Say what needs fixing. The deal manager will see this.');
    setError('');
    if (await run(() => teamLeadDecide(deal.id, field.id, { kind, comment: kind === 'sent_back' ? comment : undefined }))) {
      setSendingBack(false); setComment('');
      next?.go();
    }
  }

  return (
    <>
      <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Deal manager’s decision</p>
        {dm ? (
          <>
            <p className="mt-1"><span className="font-semibold">{dm.value}</span> <span className="text-zinc-600">· {decisionLabel(dm)}</span></p>
            {dm.kind !== 'accepted_ai' && ai && <p className="text-zinc-700">AI suggested {ai}</p>}
            {dm.reason && <p className="text-zinc-700">Reason: “{dm.reason}”</p>}
            <p className="text-xs text-zinc-500">{dm.by}, {fmtDateTime(dm.at)}</p>
          </>
        ) : <p className="mt-1 text-zinc-600">Not decided yet.</p>}
      </div>

      <Candidates field={field} dmValue={dm?.value} />
      <Why field={field} />

      {!inScope && <p className="text-xs text-zinc-500">Not on your list: high-confidence, single source, and the deal manager accepted the AI value.</p>}

      {editable && (
        <div className="space-y-2 border-t border-zinc-200 pt-3">
          {tl && !sendingBack && (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>{tl.kind === 'agreed' ? <><Glyph g="✓" /> You agreed.</> : <><Glyph g="↶" /> You sent this back: “{tl.comment}”</>}</span>
              <NextButton />
            </div>
          )}
          {sendingBack ? (
            <>
              <label className="block text-xs font-medium text-zinc-700">What needs fixing? <span className="text-conflict">(required)</span>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} autoFocus
                  placeholder="e.g. Capture the 1.10x construction-period level too"
                  className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
              </label>
              <div className="flex gap-2">
                <Button variant="danger" disabled={busy} onClick={() => decide('sent_back')}><Glyph g="↶" /> Send back</Button>
                <Button variant="ghost" onClick={() => { setSendingBack(false); setError(''); }}>Cancel</Button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Button variant="primary" className="flex-1" disabled={busy || tl?.kind === 'agreed'} onClick={() => decide('agreed')}><Glyph g="✓" /> Agree</Button>
              <Button variant="danger" className="flex-1" disabled={busy} onClick={() => setSendingBack(true)}><Glyph g="↶" /> Send back</Button>
            </div>
          )}
          {error && <p className="text-sm text-conflict" role="alert">{error}</p>}
        </div>
      )}
      {dmCanEdit(review.status) && <p className="text-xs text-zinc-500">The deal is {review.status.toLowerCase()}. Team lead actions open when it is sent for review.</p>}
    </>
  );
}

function History({ entries }: { entries: HistoryEntry[] }) {
  if (!entries.length) return null;
  return (
    <details className="border-t border-zinc-200 pt-3">
      <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-zinc-500">History ({entries.length})</summary>
      <ol className="mt-1 space-y-1 text-xs text-zinc-700">
        {[...entries].reverse().map((e, i) => (
          <li key={i}>
            <span className="text-zinc-500">{fmtDateTime(e.at)}</span> · <span className="font-medium">{e.by}</span>{' '}
            {e.role === 'dm'
              ? <>{decisionLabel(e)}: {e.value}{e.reason ? ` (“${e.reason}”)` : ''}</>
              : e.kind === 'agreed' ? 'agreed' : <>sent back: “{e.comment}”</>}
          </li>
        ))}
      </ol>
    </details>
  );
}
