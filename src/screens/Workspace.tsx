import { useCallback, useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { CheckRow } from '../components/ChecksPanel';
import { DocumentViewer, OutstandingCard } from '../components/DocumentViewer';
import { EmailDraft } from '../components/EmailDraft';
import { FieldList } from '../components/FieldList';
import { DealInfoTab, DocumentsTab } from '../components/InfoTabs';
import { AppBar, initials } from '../components/AppBar';
import { Button, DealStatusBadge, fmtTime, Glyph, Modal, Skeleton } from '../components/ui';
import { Ctx, fieldState, useWs, type Viewer, type WorkspaceCtx } from '../components/workspace';
import { decideField, getDeal, returnToDealManager, sendForReview, submitToSystemOfRecord } from '../mockApi';
import { aiValue, canSendForReview, currentDm, currentTl, dmCanEdit, docsToCome, needsDm, openDocs, openWarnings, tlState, toCheck } from '../store';
import type { DealData, Field, Review, Role, Source } from '../types';

export function Workspace({ dealId, onBack }: { dealId: string; onBack: () => void }) {
  const [data, setData] = useState<{ deal: DealData; review: Review } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDeal(dealId).then(setData).catch((e) => setError(String(e.message ?? e)));
  }, [dealId]);

  if (error) return <div className="p-8"><p>{error}</p><Button className="mt-4" onClick={onBack}><Glyph g="←" /> My deals</Button></div>;
  if (!data) return (
    <div className="flex h-screen min-w-[1024px] flex-col" aria-busy="true" aria-label="Loading deal">
      <div className="h-12 shrink-0 bg-accent-dark" />
      <div className="flex items-center gap-4 border-b border-zinc-300 bg-zinc-50 px-4 py-3">
        <div className="space-y-1.5"><Skeleton className="h-5 w-80" /><Skeleton className="h-3 w-56" /></div>
        <span className="flex-1" /><Skeleton className="h-8 w-56" /><Skeleton className="h-8 w-36" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
        <div className="space-y-4 border-r border-zinc-300 bg-zinc-50 p-4">{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-5" />)}</div>
        <div className="bg-zinc-200/70" />
      </div>
    </div>
  );
  return <Loaded deal={data.deal} initial={data.review} onBack={onBack} />;
}

function sourceFor(f: Field, review: Review, role: Role): Source | undefined {
  const dmValue = currentDm(review, f.id)?.value;
  const byDm = role === 'tl' ? f.candidates.find((c) => c.value === dmValue) : undefined;
  return (byDm ?? f.candidates[f.aiPick ?? 0])?.source ?? f.lookedAt;
}

function Loaded({ deal, initial, onBack }: { deal: DealData; initial: Review; onBack: () => void }) {
  const [review, setReview] = useState(initial);
  const [role, setRole] = useState<Role>('dm');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState<'fields' | 'docs' | 'info'>('fields');
  const [modal, setModal] = useState<'email' | 'submit' | 'send' | null>(null);
  const closeModal = useCallback(() => setModal(null), []);

  const firstFor = (r: Review, ro: Role) =>
    ro === 'tl'
      ? toCheck(deal.fields, r)[0] ?? deal.fields[0]
      : (needsDm(r, 'effectiveDate') ? deal.fields.find((f) => f.id === 'effectiveDate') : undefined) ??
        deal.fields.find((f) => needsDm(r, f.id) && f.status !== 'resolved') ?? deal.fields[0];

  const start = firstFor(initial, 'dm');
  // Opens as an overview: nothing selected until you click a field.
  const [selectedId, setSelectedId] = useState('');
  const [viewer, setViewer] = useState<Viewer>(sourceFor(start, initial, 'dm') ?? { docId: deal.docs[0].id, page: 1 });

  const [idle, setIdle] = useState(true); // show a hint until the viewer is first used
  const show = useCallback((s: Source | Viewer) => { setIdle(false); setViewer({ docId: s.docId, page: s.page, quote: s.quote, clause: s.clause }); }, []);
  const select = useCallback((id: string, r = review, ro = role) => {
    setSelectedId(id);
    if (!id) return; // '' closes the open row
    const f = deal.fields.find((x) => x.id === id);
    const s = f && sourceFor(f, r, ro);
    if (s) show(s);
  }, [deal, review, role, show]);

  const run = useCallback(async (fn: () => Promise<Review>) => {
    setBusy(true);
    try {
      setReview(await fn());
      return true;
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(''), 4000);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  function switchRole(ro: Role) {
    setRole(ro);
    setTab('fields');
    setSelectedId(''); setIdle(true);
  }

  // The next field that still needs this role, after the selected one (wrapping round).
  const nextId = useMemo(() => {
    const pending = (f: Field) => role === 'dm'
      ? fieldState(f, review, 'dm', deal.checks).label === 'Needs you'
      : review.status === 'Awaiting approval' && toCheck(deal.fields, review).includes(f) && !currentTl(review, f.id);
    const i = deal.fields.findIndex((f) => f.id === selectedId);
    return deal.fields.slice(i + 1).find(pending)?.id ?? deal.fields.slice(0, Math.max(i, 0)).find(pending)?.id;
  }, [deal, review, role, selectedId]);
  const next = useMemo(() => {
    if (!nextId) return undefined;
    return { label: deal.fields.find((x) => x.id === nextId)!.label, go: () => select(nextId) };
  }, [deal, nextId, select]);


  const ctx: WorkspaceCtx = useMemo(
    () => ({ deal, review, role, busy, selectedId, select: (id) => select(id), viewer, show, run, next, openEmail: () => setModal('email') }),
    [deal, review, role, busy, selectedId, select, viewer, show, run, next],
  );

  const tls = tlState(deal.fields, deal.checks, review);
  const checksLeft = openWarnings(deal.checks, review).length;
  const fieldsLeft = deal.fields.filter((f) => needsDm(review, f.id)).length;
  // The team lead opens the approve dialog once the fields are agreed; warnings are signed off inside it.
  const tlFieldsLeft = toCheck(deal.fields, review).filter((f) => currentTl(review, f.id)?.kind !== 'agreed').length;

  const tabs = [['fields', 'Review'], ['docs', 'Documents'], ['info', 'Deal info & timeline']] as const;
  // Same count as the field list's "need you": the work waiting on this person.
  const reviewCount = role === 'dm' ? deal.fields.filter((f) => fieldState(f, review, 'dm', deal.checks).label === 'Needs you').length : tlFieldsLeft;
  function onTabKey(e: ReactKeyboardEvent) {
    const i = tabs.findIndex(([k]) => k === tab);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const k = tabs[(j + tabs.length) % tabs.length][0];
    setTab(k);
    document.getElementById(`tab-${k}`)?.focus();
  }
  const docsLeft = openDocs(deal.outstandingDocs, review).length;
  const total = deal.fields.length + deal.checks.filter((c) => c.result === 'warn').length + deal.outstandingDocs.length;
  const prog = { done: total - fieldsLeft - checksLeft - docsLeft, total };
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const left = [fieldsLeft && plural(fieldsLeft, 'field'), checksLeft && plural(checksLeft, 'check'), docsLeft && plural(docsLeft, 'document')].filter(Boolean) as string[];
  const leftCount = fieldsLeft + checksLeft + docsLeft;
  const leftText = left.length > 1 ? `${left.slice(0, -1).join(', ')} and ${left.at(-1)}` : left.join('');

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex h-screen min-w-[1024px] flex-col">
        <AppBar user={role === 'dm' ? { name: deal.dealManager, role: 'Deal manager' } : { name: deal.teamLead, role: 'Team lead' }}
          crumbs={(
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-white/70">
              <button onClick={onBack} className="rounded px-1 hover:bg-white/10 hover:text-white">My deals</button>
              <Glyph g="›" className="text-white/40" />
              <span aria-current="page" className="max-w-56 truncate font-medium text-white">{deal.name}</span>
            </nav>
          )}>
          <span className="flex items-center gap-2 text-xs text-white/70">
            <span className="rounded bg-amber-300 px-1.5 py-px text-[12px] font-semibold uppercase tracking-wide text-zinc-900">Demo</span>
            View as
            <span role="group" aria-label="View as" className="flex gap-0.5 rounded-lg bg-white/10 p-0.5">
              {([
                ['dm', deal.dealManager, 'Deal manager', review.status === 'Returned' ? fieldsLeft : 0],
                ['tl', deal.teamLead, 'Team lead', review.status === 'Awaiting approval' ? tls.total - tls.agreed : 0],
              ] as const).map(([k, name, title, waiting]) => (
                <button key={k} onClick={() => k !== role && switchRole(k)} aria-pressed={role === k}
                  className={`flex items-center gap-2 rounded-md py-0.5 pr-2.5 pl-1 text-left ${role === k ? 'bg-white text-zinc-900 shadow-sm' : 'text-white/80 hover:bg-white/15'}`}>
                  <span aria-hidden="true" className={`grid size-7 place-items-center rounded-full text-[11px] font-semibold ${role === k ? 'bg-accent-dark text-white' : 'bg-white/15'}`}>{initials(name)}</span>
                  <span className="leading-tight">
                    <span className="block font-medium">{name}</span>
                    <span className={`block text-[11px] ${role === k ? 'text-zinc-500' : 'text-white/60'}`}>{title}</span>
                  </span>
                  {/* Points the demo at the other person when the deal is in their hands. */}
                  {role !== k && waiting > 0 && <span className="rounded-full bg-amber-300 px-1.5 py-px text-[11px] font-semibold text-zinc-900">{waiting} waiting</span>}
                </button>
              ))}
            </span>
          </span>
        </AppBar>
        <header className="flex items-center gap-3 bg-zinc-50 px-4 pt-3 pb-1">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold tracking-tight">{deal.name} <span className="font-normal text-zinc-600">· {deal.amount} {deal.facility.toLowerCase()}</span></h1>
            <p className="truncate text-xs text-zinc-500">{deal.id} · Deal manager {deal.dealManager} · Team lead {deal.teamLead}</p>
          </div>
          <DealStatusBadge status={review.status} />
          {role === 'dm' ? (
            <div className="w-72">
              <p className="text-xs font-medium">{leftCount ? `${leftText} left` : 'All done. Ready to send.'}</p>
              <div className="mt-1 h-1.5 rounded bg-zinc-200" role="progressbar" aria-valuenow={prog.done} aria-valuemax={prog.total} aria-label="Review progress">
                <div className="h-full rounded bg-accent transition-all" style={{ width: `${(prog.done / prog.total) * 100}%` }} />
              </div>
            </div>
          ) : (
            <div className="text-xs"><span className="font-medium">{tls.agreed} of {tls.total} agreed</span>{tls.sentBack > 0 && <span className="text-conflict"> · {tls.sentBack} sent back</span>}</div>
          )}
          <span className="text-xs text-zinc-500">{busy ? 'Saving…' : review.savedAt ? `Saved ${fmtTime(review.savedAt)}` : ''}</span>
          {review.status !== 'Submitted' && <Button onClick={() => setModal('email')}><Glyph g="✉" /> Email client</Button>}
          {review.status === 'Submitted' ? (
            <Button variant="primary" onClick={() => setModal('email')}><Glyph g="✉" /> Send deal confirmation <Glyph g="›" /></Button>
          ) : role === 'dm' ? (
            <Button variant="primary" disabled={busy || !dmCanEdit(review.status)} onClick={() => setModal('send')}
              title={leftText ? `${leftText} left` : undefined}>
              {review.status === 'Returned' ? 'Resend for review' : 'Send for review'} <Glyph g="›" />
            </Button>
          ) : tls.sentBack > 0 ? (
            <Button variant="danger" disabled={busy || review.status !== 'Awaiting approval'} onClick={() => run(() => returnToDealManager(deal.id))}><Glyph g="↶" /> Return to deal manager</Button>
          ) : (
            <Button variant="primary" disabled={busy || review.status !== 'Awaiting approval' || tlFieldsLeft > 0} onClick={() => setModal('submit')}
              title={review.status === 'Awaiting approval' && tlFieldsLeft > 0 ? `${tlFieldsLeft} fields to check left` : undefined}>
              Approve & submit <Glyph g="›" />
            </Button>
          )}
        </header>

        {/* The deal's places, always visible: the review, the evidence, the background. Sits on the header's bottom edge. */}
        <nav role="tablist" aria-label="Deal" onKeyDown={onTabKey} className="flex gap-1 border-b border-zinc-300 bg-zinc-50 px-1">
          {tabs.map(([k, label]) => (
            <button key={k} id={`tab-${k}`} role="tab" aria-selected={tab === k} aria-controls={`panel-${k}`} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}
              className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ${tab === k ? 'border-accent text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}>
              {label}
              {k === 'fields' && reviewCount > 0 && <Pill amber>{reviewCount}</Pill>}
              {k === 'docs' && <Pill>{deal.docs.length}</Pill>}
              {k === 'docs' && docsToCome(deal) > 0 && <span className="text-xs font-normal text-review">· {docsToCome(deal)} to come</span>}
            </button>
          ))}
        </nav>

        {tab === 'fields' && <Banner review={review} role={role} deal={deal} />}

        <main id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1">
          {tab === 'fields' && (
            // Two panes: the grouped list (the selected row opens in place to decide) and the document.
            <div className="grid h-full grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
              <aside className="min-h-0 border-r border-zinc-300 bg-zinc-50" aria-label="Fields"><FieldList /></aside>
              <section className="min-h-0" aria-label="Document viewer">{idle ? <Overview onTab={setTab} /> : <DocumentViewer />}</section>
            </div>
          )}
          {tab === 'docs' && <div className="h-full overflow-y-auto"><DocumentsTab onOpen={(id) => { show({ docId: id, page: 1 }); setTab('fields'); }} onOpenField={(id) => { select(id); setTab('fields'); }} /></div>}
          {tab === 'info' && <div className="h-full overflow-y-auto"><DealInfoTab /></div>}
        </main>

        {toast && <div role="alert" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md bg-zinc-900 px-4 py-2 text-sm text-white shadow-lg">{toast}</div>}
        {modal === 'email' && <EmailDraft onClose={() => setModal(null)} />}
        {modal === 'send' && <SendChecklist onClose={closeModal} />}
        {modal === 'submit' && <SubmitDialog deal={deal} review={review} busy={busy} onClose={() => setModal(null)} onEmail={() => setModal('email')} onSubmit={() => run(() => submitToSystemOfRecord(deal.id))} />}
      </div>
    </Ctx.Provider>
  );
}

function SubmitDialog({ deal, review, busy, onClose, onEmail, onSubmit }: {
  deal: DealData; review: Review; busy: boolean; onClose: () => void; onEmail: () => void; onSubmit: () => void;
}) {
    const done = review.status === 'Submitted';
    const warns = deal.checks.filter((c) => c.result === 'warn');
    const outstanding = deal.fields.filter((f) => currentDm(review, f.id)?.kind === 'outstanding');
    const pendingDocs = deal.outstandingDocs.filter((d) => review.requests[d.id]);
    const { allAgreed } = tlState(deal.fields, deal.checks, review);
    return (
      <Modal title={done ? 'Submitted to system of record' : 'Approve and submit'} onClose={onClose} wide>
        {done ? (
          <div className="text-sm">
            <p className="text-ok font-semibold"><Glyph g="✓" /> Captured as {review.sorRef}</p>
            <p className="mt-1">The deal is approved and submitted. You can now send the client a deal confirmation.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button onClick={onClose}>Close</Button>
              <Button variant="primary" onClick={onEmail}><Glyph g="✉" /> Draft deal confirmation</Button>
            </div>
          </div>
        ) : (
          <>
            {warns.length > 0 && (
              <section className="mb-4">
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">Sign off each warning</h3>
                <ul className="space-y-2">{warns.map((c) => <CheckRow key={c.id} c={c} />)}</ul>
              </section>
            )}
            {(outstanding.length > 0 || pendingDocs.length > 0) && (
              <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm" role="note">
                <p className="font-semibold">Still to come from the client</p>
                <ul className="mt-1.5 space-y-1">
                  {outstanding.map((f) => (
                    <li key={f.id}><span className="font-medium text-missing"><Glyph g="◷" /> {f.label} not received.</span> Goes to the system of record as an open item.</li>
                  ))}
                  {pendingDocs.map((d) => (
                    <li key={d.id}><span className="font-medium text-missing"><Glyph g="◷" /> {d.name}.</span> Requested by {review.requests[d.id].by}.</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mb-3 text-sm">These {deal.fields.length} values go to the system of record. Check them once more.</p>
            <table className="w-full text-sm">
              <tbody>
                {deal.fields.map((f) => (
                  <tr key={f.id} className="border-t border-zinc-100">
                    <td className="py-1.5 pr-3 text-zinc-600">{f.label}</td>
                    <td className={`py-1.5 font-medium ${outstanding.includes(f) ? 'text-missing' : ''}`}>{currentDm(review, f.id)?.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={busy || !allAgreed} onClick={onSubmit} title={allAgreed ? undefined : 'Sign off each warning first'}>{busy ? 'Submitting…' : 'Approve & submit'}</Button>
            </div>
          </>
        )}
      </Modal>
    );
}

/** Status changes only (sent, returned, submitted). The how-it-works intro lives in the overview card. */
function Banner({ review, role, deal }: { review: Review; role: Role; deal: DealData }) {
  let msg = '';
  let icon = '';
  let tone = 'bg-blue-50 text-blue-900 border-blue-200';
  if (review.status === 'Submitted') { icon = '✓'; msg = `Approved by ${deal.teamLead} and submitted to the system of record as ${review.sorRef}.`; tone = 'bg-emerald-50 text-emerald-900 border-emerald-200'; }
  else if (role === 'dm' && review.status === 'Awaiting approval') msg = `Sent for review. Waiting for ${deal.teamLead}. (Demo: switch to Team lead in the bar above.)`;
  else if (role === 'dm' && review.status === 'Returned') { icon = '↶'; msg = `${deal.teamLead} sent items back. Fix what's under “Needs you”, then resend.`; tone = 'bg-orange-50 text-orange-900 border-orange-200'; }
  else if (role === 'tl' && review.status === 'Awaiting approval') msg = `Sent by ${deal.dealManager}. You only see what's worth checking: conflicts, low confidence, missing, anything the deal manager changed, and every warning they noted.`;
  else if (role === 'tl' && review.status === 'Returned') msg = `Returned to ${deal.dealManager}. Waiting for them to fix and resend.`;
  else if (role === 'tl') msg = `Nothing to approve yet. ${deal.dealManager} is still reviewing.`;
  if (!msg) return null;
  return (
    <div className={`flex items-center gap-2 border-b px-4 py-1.5 text-sm ${tone}`} role="status">
      {icon && <Glyph g={icon} />}
      <span className="flex-1">{msg}</span>
    </div>
  );
}

/** What the empty viewer shows before you open a field: where the review stands and how it works. */
function Overview({ onTab }: { onTab: (t: 'docs' | 'info') => void }) {
  const { deal, review, role, next, openEmail } = useWs();
  const link = 'font-medium text-accent hover:underline';
  const n = (...labels: string[]) => deal.fields.filter((f) => labels.includes(fieldState(f, review, role, deal.checks).label)).length;
  const stats: [string, number, string][] = role === 'dm'
    ? [['Need you', n('Needs you'), 'text-review'], ['Ready to confirm', n('Ready'), 'text-zinc-900'], ['Done', n('Done', 'Outstanding'), 'text-ok']]
    : [['To check', n('To check'), 'text-accent'], ['Agreed', n('Agreed'), 'text-ok'], ['Sent back', n('Sent back'), 'text-conflict']];
  const steps = role === 'dm'
    ? ['Open a field. The sentence it came from is highlighted in the document.', 'Accept the AI value, pick another source, or type your own with a reason.', `Send it to ${deal.teamLead} for approval once nothing needs you.`]
    : ['You only see conflicts, low-confidence fields, changes and noted warnings.', 'Agree, or send it back with a comment.', 'Approve and submit to the system of record once all are agreed.'];
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-zinc-200/70 p-8">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">{deal.id}</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">{role === 'dm' ? 'Check what the AI extracted' : 'Approve the deal manager’s review'}</h2>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {stats.map(([label, value, tone]) => (
            <div key={label} className="rounded-lg bg-zinc-50 px-3 py-2.5 ring-1 ring-zinc-200">
              <dt className="text-xs text-zinc-500">{label}</dt>
              <dd className={`text-2xl font-semibold tabular-nums ${tone}`}>{value}</dd>
            </div>
          ))}
        </dl>
        <ol className="mt-5 space-y-2.5 text-sm text-zinc-700">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent/10 text-xs font-semibold text-accent">{i + 1}</span>{s}
            </li>
          ))}
        </ol>
        {next && <Button variant="primary" className="mt-6 w-full !py-2" onClick={next.go}>Start with {next.label} <Glyph g="›" /></Button>}
        <p className="mt-4 flex flex-wrap justify-center gap-x-2 text-xs text-zinc-500">
          <button className={link} onClick={() => onTab('docs')}>{deal.docs.length} documents</button>
          {docsToCome(deal) > 0 && <span>· {docsToCome(deal)} to come</span>}
          <span>·</span><button className={link} onClick={() => onTab('info')}>Deal info &amp; timeline</button>
          <span>·</span><button className={link} onClick={openEmail}>Email client</button>
        </p>
      </div>
    </div>
  );
}

/** Everything that belongs to the whole deal rather than one field, checked at the moment of sending. */
function SendChecklist({ onClose }: { onClose: () => void }) {
  const { deal, review, run, busy, next, openEmail } = useWs();
  const state = (label: string) => deal.fields.filter((f) => fieldState(f, review, 'dm', deal.checks).label === label);
  const needs = state('Needs you');
  const ready = state('Ready');
  const warns = deal.checks.filter((c) => c.result === 'warn');
  const canSend = canSendForReview(deal.fields, deal.checks, deal.outstandingDocs, review);
  const confirmReady = () => run(() => decideField(deal.id, ready.map((f) => f.id), ready.map((f) => ({ kind: 'accepted_ai' as const, value: aiValue(f)! }))));
  const send = async () => { if (await run(() => sendForReview(deal.id))) onClose(); };
  return (
    <Modal title="Before you send" onClose={onClose} wide>
      <div className="space-y-5 text-sm">
        <Step done={!needs.length && !ready.length} title="Fields">
          {needs.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              <span>{needs.length} still need you: {needs.map((f) => f.label).join(', ')}.</span>
              {next && <Button className="shrink-0" onClick={() => { onClose(); next.go(); }}>Go to {next.label} <Glyph g="›" /></Button>}
            </div>
          )}
          {ready.length > 0 && (
            <div className="mt-2 flex items-center justify-between gap-3">
              <span>{ready.length} values the AI is sure of are not confirmed yet.</span>
              <Button className="shrink-0" disabled={busy} onClick={confirmReady}><Glyph g="✓" /> Confirm all {ready.length}</Button>
            </div>
          )}
          {!needs.length && !ready.length && <p className="text-zinc-600">All {deal.fields.length} fields decided.</p>}
        </Step>
        {warns.length > 0 && (
          <Step done={!openWarnings(warns, review).length} title="Warnings from other systems">
            <ul className="space-y-2">{warns.map((c) => <CheckRow key={c.id} c={c} />)}</ul>
          </Step>
        )}
        {deal.outstandingDocs.length > 0 && (
          <Step done={!openDocs(deal.outstandingDocs, review).length} title="Documents still to come">
            <ul className="space-y-2">{deal.outstandingDocs.map((d) => <li key={d.id} className="rounded-md border border-zinc-200 p-3"><OutstandingCard d={d} /></li>)}</ul>
          </Step>
        )}
        {deal.outstandingDocs.some((d) => review.requests[d.id]) && (
          <p className="text-zinc-600">Asked for documents? <button className="font-medium text-accent hover:underline" onClick={openEmail}><Glyph g="✉" /> Draft the outstanding items email</button></p>
        )}
      </div>
      <div className="mt-5 flex items-center justify-end gap-2 border-t border-zinc-200 pt-3">
        <span className="mr-auto text-xs text-zinc-500">{canSend ? 'Nothing left. Ready to send.' : 'Finish the items above to send.'}</span>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={busy || !canSend} onClick={send}>{review.status === 'Returned' ? 'Resend' : 'Send'} for review <Glyph g="›" /></Button>
      </div>
    </Modal>
  );
}

function Step({ done, title, children }: { done: boolean; title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
        <Glyph g={done ? '✓' : '●'} className={done ? 'text-ok' : 'text-review'} />{title}
      </h3>
      {children}
    </section>
  );
}

function Pill({ children, amber = false }: { children: ReactNode; amber?: boolean }) {
  return <span className={`rounded-full px-1.5 py-px text-xs font-semibold tabular-nums ${amber ? 'bg-amber-100 text-amber-800' : 'bg-zinc-200/80 text-zinc-600'}`}>{children}</span>;
}
