import { useState, type ReactNode } from 'react';
import { decideField, teamLeadDecide } from '../mockApi';
import { aiValue, currentDm, currentTl, decisionLabel, dmCanEdit, toCheck, validateDecision } from '../store';
import type { Candidate, Check, DmDecision, Field, HistoryEntry } from '../types';
import { CheckRow } from './ChecksPanel';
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

/**
 * The decision part of a field, opened inside its row. Reading order: the evidence (source, why),
 * then any warning that needs a note, then the action. Passed checks and history fold into one
 * quiet line at the bottom, so the row only shows what needs a decision.
 */
export function FieldDecision({ field, checks = [] }: { field: Field; checks?: Check[] }) {
  const { role, review } = useWs();
  const warns = checks.filter((c) => c.result === 'warn');
  const risks = warns.length > 0 && <ul className="space-y-2">{warns.map((c) => <CheckRow key={c.id} c={c} />)}</ul>;
  return (
    <>
      {role === 'dm' ? <DmPanel field={field} risks={risks} /> : <TlPanel field={field} risks={risks} />}
      <More passes={checks.filter((c) => c.result === 'pass')} history={review.history[field.id] ?? []} />
    </>
  );
}

function Candidates({ field, chosen, onChoose, dmValue }: { field: Field; chosen?: number; onChoose?: (i: number) => void; dmValue?: string }) {
  const { deal, show } = useWs();
  if (!field.candidates.length) return null;
  const standing = (c: Candidate) => deal.docs.find((d) => d.id === c.source.docId)!.standing;
  const link = (c: Candidate) => (
    <button type="button" onClick={(e) => { e.preventDefault(); show(c.source); }} className="text-left text-accent hover:underline">
      {docLabel(deal, c.source)} <Glyph g="↗" />
    </button>
  );
  // One value: nothing to choose, and the value is already on the row and the button. Just say where it's from.
  if (field.candidates.length === 1) {
    const c = field.candidates[0];
    return <p className="text-xs text-zinc-600">{link(c)} <span className="text-zinc-400">·</span> {standing(c)}</p>;
  }
  return (
    <fieldset className="space-y-1.5">
      <legend className="sr-only">{field.candidates.length} values found</legend>
      {field.candidates.map((c, i) => {
        const on = chosen === i || (dmValue !== undefined && dmValue === c.value);
        return (
          <label key={i} className={`block cursor-pointer rounded-md border px-2.5 py-2 ${on ? 'border-accent bg-blue-50 ring-1 ring-accent' : 'border-zinc-200 bg-white hover:border-zinc-400'}`}>
            <div className="flex items-start gap-2">
              {onChoose && (
                <input type="radio" name={`cand-${field.id}`} className="mt-1 accent-[var(--color-accent)]" checked={on}
                  onChange={() => { onChoose(i); show(c.source); }} />
              )}
              <div className="min-w-0 flex-1 text-xs" onClick={() => !onChoose && show(c.source)}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold">{c.value}</span>
                  {field.aiPick === i && <Badge tone="accent" icon="★">AI pick</Badge>}
                  {dmValue === c.value && <Badge tone="neutral" icon="✓">DM chose</Badge>}
                </div>
                <p className="mt-0.5">{link(c)}</p>
                <p className="text-zinc-500">{standing(c)}</p>
              </div>
            </div>
          </label>
        );
      })}
    </fieldset>
  );
}

function Why({ field, folded }: { field: Field; folded?: boolean }) {
  // Only shorten the reason when the AI is confident; when it isn't, the reason is the clue.
  // The team lead judges the deal manager's reason, so for them the AI's reason always starts folded.
  const [more, setMore] = useState(!folded && field.confidence < 0.8);
  return (
    <div className="space-y-1 text-[13px] leading-snug text-zinc-600">
      <p className={more ? '' : 'line-clamp-2 cursor-pointer'} onClick={() => setMore(true)} title={more ? undefined : 'Show the full reason'}>
        <span className="font-semibold text-zinc-800">{field.status === 'missing' ? 'Why it’s missing: ' : 'Why: '}</span>{field.rationale}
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

function DmPanel({ field, risks }: { field: Field; risks: ReactNode }) {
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
      {risks}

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

function TlPanel({ field, risks }: { field: Field; risks: ReactNode }) {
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
      {/* One sentence for the deal manager's call; the value cards below carry the comparison. */}
      <div className="text-sm">
        {!dm ? <p className="text-zinc-600">Not decided yet.</p> : (
          <>
            <p className="leading-relaxed">
              <span className="font-medium">{dm.by}</span>{' '}
              {{ accepted_ai: 'accepted the AI value', chose_other: 'chose', manual: 'entered', outstanding: 'marked it' }[dm.kind]}{' '}
              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-base font-semibold text-zinc-900">{dm.value}</span>
              {(dm.kind === 'chose_other' || dm.kind === 'manual') && ai && <> instead of the AI’s {ai}</>}
            </p>
            {dm.reason && <p className="mt-1 border-l-2 border-zinc-300 pl-2 text-zinc-700">“{dm.reason}”</p>}
            <p className="mt-0.5 text-xs text-zinc-500">{fmtDateTime(dm.at)}</p>
          </>
        )}
      </div>

      <Candidates field={field} dmValue={dm?.value} />
      <Why field={field} folded />
      {risks}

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
              <Button disabled={busy} onClick={() => setSendingBack(true)}><Glyph g="↶" /> Send back</Button>
            </div>
          )}
          {error && <p className="text-sm text-conflict" role="alert">{error}</p>}
        </div>
      )}
      {dmCanEdit(review.status) && <p className="text-xs text-zinc-500">The deal is {review.status.toLowerCase()}. Team lead actions open when it is sent for review.</p>}
    </>
  );
}

/** One quiet line under the decision: passed checks and history, each opened on demand. */
function More({ passes, history }: { passes: Check[]; history: HistoryEntry[] }) {
  const { deal, show } = useWs();
  const [open, setOpen] = useState<'' | 'checks' | 'history'>('');
  if (!passes.length && !history.length) return null;
  const toggle = (k: 'checks' | 'history', label: ReactNode) => (
    <button aria-expanded={open === k} onClick={() => setOpen(open === k ? '' : k)} className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800">
      {label} <Glyph g={open === k ? '▾' : '›'} />
    </button>
  );
  return (
    <div className="border-t border-zinc-200 pt-2 text-xs">
      <div className="flex gap-4">
        {passes.length > 0 && toggle('checks', <><Glyph g="✓" className="text-ok" /> {passes.length} {passes.length === 1 ? 'check' : 'checks'} passed</>)}
        {history.length > 0 && toggle('history', `History (${history.length})`)}
      </div>
      {open === 'checks' && (
        <ul className="mt-1.5 space-y-1 text-zinc-700">
          {passes.map((c) => (
            <li key={c.id}>
              <span className="font-medium">{c.label}.</span> {c.detail}{' '}
              {c.source && <button className="text-accent hover:underline" onClick={() => show(c.source!)}>{deal.docs.find((d) => d.id === c.source!.docId)!.name} <Glyph g="↗" /></button>}
            </li>
          ))}
        </ul>
      )}
      {open === 'history' && <History entries={history} />}
    </div>
  );
}

function History({ entries }: { entries: HistoryEntry[] }) {
  return (
    <>
      <ol className="mt-1.5 space-y-1 text-zinc-700">
        {[...entries].reverse().map((e, i) => (
          <li key={i}>
            <span className="text-zinc-500">{fmtDateTime(e.at)}</span> · <span className="font-medium">{e.by}</span>{' '}
            {e.role === 'dm'
              ? <>{decisionLabel(e)}: {e.value}{e.reason ? ` (“${e.reason}”)` : ''}</>
              : e.kind === 'agreed' ? 'agreed' : <>sent back: “{e.comment}”</>}
          </li>
        ))}
      </ol>
    </>
  );
}
