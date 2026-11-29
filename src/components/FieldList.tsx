import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { decideField } from '../mockApi';
import { aiValue, currentDm, currentTl, dmCanEdit, openWarnings, toCheck } from '../store';
import type { Field, FieldGroup, Review, Role } from '../types';
import { FieldDecision } from './FieldDetail';
import { Glyph, type Tone } from './ui';
import { fieldState, useWs } from './workspace';

const iconTone: Record<Tone, string> = { ok: 'text-ok', review: 'text-review', missing: 'text-missing', accent: 'text-accent', conflict: 'text-conflict', neutral: 'text-zinc-400' };
const needsYou = (label: string) => label === 'Needs you' || label === 'To check';

const groups: FieldGroup[] = ['Parties', 'Amounts', 'Dates', 'Pricing', 'Covenants', 'Other'];

export function FieldList() {
  const { deal, review, role, selectedId, select, run, busy } = useWs();
  // The count line is the filter: click a count to show only those fields, click it again for all.
  // Opens on the work waiting for you; falls back to all fields when nothing needs you.
  const [filter, setFilter] = useState<'' | 'Needs you' | 'Ready' | 'Done'>(() =>
    deal.fields.some((f) => fieldState(f, review, role, deal.checks).label === 'Needs you') ? 'Needs you' : '');
  const [tlAll, setTlAll] = useState(false);
  const editable = role === 'dm' && dmCanEdit(review.status);

  const checkIds = new Set(toCheck(deal.fields, review).map((f) => f.id));
  const visible = (f: Field) => {
    if (role === 'tl') return tlAll || checkIds.has(f.id);
    return !filter || stateOf(f) === filter;
  };
  const stateOf = (f: Field) => { const l = fieldState(f, review, role, deal.checks).label; return l === 'Outstanding' ? 'Done' : l; };
  const shown = deal.fields.filter(visible);
  const count = (label: string) => deal.fields.filter((f) => stateOf(f) === label).length;

  function onKey(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('input, textarea')) return; // keys belong to the open row's form
    if (e.key === 'Escape' && selectedId) {
      document.getElementById(`field-${selectedId}`)?.focus();
      return select('');
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const i = shown.findIndex((f) => f.id === selectedId);
    const next = shown[Math.max(0, Math.min(shown.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next) {
      select(next.id);
      document.getElementById(`field-${next.id}`)?.focus();
    }
  }

  const confirm = (ids: string[]) =>
    run(() => decideField(deal.id, ids, ids.map((id) => ({ kind: 'accepted_ai', value: aiValue(deal.fields.find((f) => f.id === id)!)! }))));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{role === 'tl' ? `To check (${checkIds.size})` : 'Fields'}</h2>
          {role === 'dm' && (
            <div role="group" aria-label="Filter fields by state" className="-ml-1.5 mt-0.5 flex gap-1 text-xs">
              {chips.map(([label, icon, text, tone]) => {
                const on = filter === label;
                return (
                  <button key={label} onClick={() => setFilter(on ? '' : label)} aria-pressed={on}
                    title={on ? 'Show every field' : `Show only the fields that are ${text}`}
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 ${tone} ${on ? 'bg-white font-semibold shadow-sm ring-1 ring-zinc-300' : 'hover:bg-zinc-200/70'}`}>
                    <Glyph g={icon} /> {count(label)} {text}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {role === 'dm' ? (
          filter && <button className="text-xs font-medium text-accent hover:underline" onClick={() => setFilter('')}>Show all {deal.fields.length}</button>
        ) : (
          <button className="text-xs font-medium text-accent hover:underline" onClick={() => setTlAll(!tlAll)}>
            {tlAll ? `Only to check` : `Show all ${deal.fields.length}`}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pb-4" onKeyDown={onKey}>
        {groups.map((g) => {
          const inGroup = deal.fields.filter((f) => f.group === g);
          const rows = inGroup.filter(visible);
          const ready = inGroup.filter((f) => stateOf(f) === 'Ready');
          const canConfirm = editable && ready.length > 0 && (!filter || filter === 'Ready');
          if (!rows.length && (filter || !canConfirm)) return null; // a filter hides groups with nothing to show
          return (
            <section key={g} aria-label={g}>
              <div className="sticky top-0 z-10 flex items-center justify-between bg-zinc-50/95 px-4 pt-3 pb-1">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{g}</h3>
                {canConfirm && (
                  <button disabled={busy} onClick={() => confirm(ready.map((f) => f.id))}
                    title={`Accept the AI value for ${ready.map((f) => f.label).join(', ')}`}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[12px] font-medium text-ok hover:bg-emerald-100/60 disabled:opacity-50">
                    <Glyph g="✓" />Confirm {ready.length} ready
                  </button>
                )}
              </div>
              <ul>
                {rows.map((f) => <Row key={f.id} f={f} readOnly={role === 'tl' && !checkIds.has(f.id)} />)}
              </ul>
            </section>
          );
        })}
        {shown.length === 0 && (
          <p className="px-4 py-6 text-sm text-zinc-500">
            {filter ? <>No fields are {chips.find((c) => c[0] === filter)![2]}. <button className="font-medium text-accent hover:underline" onClick={() => setFilter('')}>Show all</button></> : 'Nothing left to check here.'}
          </p>
        )}
      </div>
    </div>
  );
}

const chips = [['Needs you', '●', 'need you', 'text-review'], ['Ready', '○', 'ready', 'text-zinc-600'], ['Done', '✓', 'done', 'text-ok']] as const;

function Row({ f, readOnly }: { f: Field; readOnly: boolean }) {
  const { deal, review, role, selectedId, select } = useWs();
  // Checks against other systems sit on the field they affect; warnings show on the row itself.
  const checks = deal.checks.filter((c) => c.fieldIds.includes(f.id));
  const warns = checks.filter((c) => c.result === 'warn');
  const openW = openWarnings(warns, review);
  const st = fieldState(f, review, role, deal.checks);
  const dm = currentDm(review, f.id);
  const needs = needsYou(st.label);
  // The value carries the doubt: "A or B?" for a conflict, "A?" when the AI isn't sure.
  const value = dm?.value ?? (f.status === 'resolved' ? aiValue(f)
    : f.status === 'missing' ? 'Not found'
    : f.status === 'conflict' ? `${f.candidates.map((c) => c.value).join(' or ')}?` : `${aiValue(f)}?`);
  const why = needs ? reason(f, review, role) : '';
  const sel = selectedId === f.id;
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => { if (sel) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [sel]);
  const [flash, setFlash] = useState(false);
  const decidedAt = useRef(dm?.at);
  useEffect(() => {
    if (dm?.at === decidedAt.current) return;
    decidedAt.current = dm?.at;
    if (!dm) return;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1400);
    return () => clearTimeout(t);
  }, [dm]);
  return (
    <li ref={ref} className={sel ? 'border-y border-zinc-200 bg-white' : ''}>
      <button id={`field-${f.id}`} onClick={() => select(sel ? '' : f.id)} aria-current={sel ? 'true' : undefined} aria-expanded={sel}
        className={`${rowCls(sel)} ${readOnly ? 'opacity-70' : ''} ${flash ? 'flash-decided' : ''}`}>
        <Icon label={st.label} tone={st.tone} icon={st.icon} />
        <span className="truncate text-sm text-zinc-600">{f.label}</span>
        <span className="min-w-0">
          <span className={`block truncate text-sm ${needs ? 'font-medium text-zinc-900' : 'text-zinc-900'}`}>{value}</span>
          {why && <span className="block truncate text-xs text-zinc-500">{why}</span>}
          {warns.map((c) => (
            <span key={c.id} className={`block truncate text-xs ${openW.includes(c) ? 'font-medium text-review' : 'text-zinc-500'}`}>
              <Glyph g="!" /> {c.label}{openW.includes(c) ? '' : ' · noted'}
            </span>
          ))}
        </span>
        <Chevron open={sel} always={needs || openW.length > 0} />
      </button>
      {/* The working level: the decision opens in place under its row. One row open at a time. */}
      {sel && (
        <div key={role} className="space-y-3 border-l-[3px] border-accent px-[13px] pt-1 pb-4">
          <FieldDecision field={f} checks={checks} />
        </div>
      )}
    </li>
  );
}

/** "This opens": always on rows that need you, on hover for the rest, ▾ when open. */
function Chevron({ open, always }: { open: boolean; always: boolean }) {
  return <span aria-hidden className={`flex h-5 items-center text-sm text-zinc-400 ${open || always ? '' : 'opacity-0 group-hover:opacity-100'}`}><Glyph g={open ? '▾' : '›'} /></span>;
}

/** The grey line under a field that needs you: why it needs you. */
function reason(f: Field, review: Review, role: Role) {
  const dm = currentDm(review, f.id);
  const tl = currentTl(review, f.id);
  if (role === 'dm' && tl?.kind === 'sent_back') return `Sent back: “${tl.comment}”`;
  if (role === 'tl' && dm && dm.kind !== 'accepted_ai') return dm.kind === 'outstanding' ? 'Marked outstanding' : 'Deal manager changed the AI value';
  return { conflict: `${f.candidates.length} documents disagree`, needs_review: 'The AI is not sure', missing: 'Not found in the documents', resolved: '' }[f.status];
}

const rowCls = (sel: boolean) =>
  `group grid w-full grid-cols-[14px_124px_minmax(0,1fr)_12px] items-start gap-2 border-l-[3px] px-[13px] py-2 text-left ${sel ? 'border-accent bg-blue-50' : 'border-transparent hover:bg-zinc-100'}`;
const Icon = ({ label, tone, icon }: { label: string; tone: Tone; icon: string }) =>
  <span role="img" aria-label={label} title={label} className={`flex h-5 items-center text-xs ${iconTone[tone]}`}><Glyph g={icon} /></span>;

