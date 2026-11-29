import { useEffect, useState, type ReactNode } from 'react';
import { AppBar } from '../components/AppBar';
import { Badge, Button, fmtDateTime, Glyph } from '../components/ui';
import { mailSuggestions, sharepointFiles } from '../data/other';
import { parseDocuments, parseSteps, searchMailbox } from '../mockApi';
import type { ExtractionSummary, MailThread } from '../types';

type Picked = Record<string, string>; // id -> file name

export function NewDeal({ onDone }: { onDone: () => void }) {
  const [picked, setPicked] = useState<Picked>({});
  const [step, setStep] = useState<number | null>(null);
  const [summary, setSummary] = useState<ExtractionSummary | null>(null);
  const [source, setSource] = useState<'outlook' | 'sharepoint' | 'upload'>('outlook');
  const count = Object.keys(picked).length;

  const toggle = (id: string, name: string) =>
    setPicked((p) => { const n = { ...p }; if (n[id]) delete n[id]; else n[id] = name; return n; });

  async function parse() {
    setStep(0);
    setSummary(await parseDocuments(Object.keys(picked), setStep));
  }

  if (summary) return <Summary s={summary} onDone={onDone} />;

  if (step !== null) {
    return (
      <Shell onBack={onDone} title="Reading the documents">
        <ol className="max-w-md space-y-3 rounded-lg bg-white p-6 shadow-sm ring-1 ring-zinc-200" aria-live="polite">
          {parseSteps.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-sm ${i > step ? 'text-zinc-400' : ''}`}>
              <span className={`flex w-5 justify-center ${i < step ? 'text-ok' : i === step ? 'text-accent' : ''}`}><Glyph g={i < step ? '✓' : i === step ? '◌' : '○'} className={i === step ? 'animate-spin' : ''} /></span>
              {s}{i < step && <span className="sr-only"> (done)</span>}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-zinc-500">Prototype: no real parsing happens. The result is sample data.</p>
      </Shell>
    );
  }

  return (
    <Shell onBack={onDone} title="New deal: choose the documents">
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="rounded-lg bg-white shadow-sm ring-1 ring-zinc-200">
          <div role="tablist" className="flex border-b border-zinc-200 px-2">
            {([['outlook', 'Outlook'], ['sharepoint', 'SharePoint'], ['upload', 'Upload']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={source === k} onClick={() => setSource(k)}
                className={`border-b-2 px-4 py-2.5 text-sm font-medium ${source === k ? 'border-accent text-accent' : 'border-transparent text-zinc-600'}`}>{l}</button>
            ))}
          </div>
          <div className="p-4">
            {source === 'outlook' && <Outlook picked={picked} toggle={toggle} />}
            {source === 'sharepoint' && (
              <ul className="space-y-1">
                {sharepointFiles.map((f) => (
                  <li key={f.id}><label className="flex items-center gap-2 rounded p-2 text-sm hover:bg-zinc-50">
                    <input type="checkbox" checked={!!picked[f.id]} onChange={() => toggle(f.id, f.name)} />
                    <span className="flex-1">{f.name}<span className="block text-xs text-zinc-500">{f.folder} · {f.pages} pages</span></span>
                  </label></li>
                ))}
              </ul>
            )}
            {source === 'upload' && <Upload onAdd={(name) => toggle(`up-${name}`, name)} />}
          </div>
        </div>

        <aside className="h-fit rounded-lg bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <h2 className="text-sm font-semibold">Selected ({count})</h2>
          {count === 0 ? <p className="mt-1 text-sm text-zinc-500">Tick the attachments that belong to this deal.</p> : (
            <ul className="mt-2 space-y-1 text-sm">
              {Object.entries(picked).map(([id, name]) => (
                <li key={id} className="flex items-start justify-between gap-2"><span className="break-all">{name}</span>
                  <button className="text-xs text-zinc-500 hover:text-zinc-900" aria-label={`Remove ${name}`} onClick={() => toggle(id, name)}><Glyph g="×" /></button></li>
              ))}
            </ul>
          )}
          <Button variant="primary" className="mt-4 w-full" disabled={!count} onClick={parse}>Parse {count || ''} document{count === 1 ? '' : 's'}</Button>
        </aside>
      </div>
    </Shell>
  );
}

function Outlook({ picked, toggle }: { picked: Picked; toggle: (id: string, name: string) => void }) {
  const [state, setState] = useState<'idle' | 'connecting' | 'ready'>('idle');
  const [query, setQuery] = useState('');
  const [threads, setThreads] = useState<MailThread[] | null>(null);

  useEffect(() => {
    if (state !== 'ready') return;
    let live = true;
    setThreads(null);
    const t = setTimeout(() => searchMailbox(query).then((r) => live && setThreads(r)), 200);
    return () => { live = false; clearTimeout(t); };
  }, [query, state]);

  if (state !== 'ready') {
    return (
      <div className="py-10 text-center">
        <p className="mb-3 text-sm text-zinc-600">Pull the deal documents straight from your mailbox.</p>
        <Button variant="primary" disabled={state === 'connecting'} onClick={() => { setState('connecting'); setTimeout(() => setState('ready'), 1000); }}>
          {state === 'connecting' ? 'Connecting to Outlook…' : 'Connect Outlook'}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs text-ok"><Glyph g="✓" /> Connected as t.nkosi@aurorabank.example</p>
      <label className="block text-xs font-medium text-zinc-600">Search by person, email or subject
        <input value={query} onChange={(e) => setQuery(e.target.value)} autoFocus placeholder="e.g. Thaba Wind"
          className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {mailSuggestions.map((s) => (
          <button key={s} onClick={() => setQuery(s)} className="rounded-full border border-zinc-300 px-2.5 py-0.5 text-xs text-zinc-700 hover:bg-zinc-100">{s}</button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {!threads && <p className="text-sm text-zinc-500">Searching…</p>}
        {threads?.length === 0 && <p className="text-sm text-zinc-500">No emails match “{query}”.</p>}
        {threads?.map((t) => (
          <article key={t.id} className="rounded-md border border-zinc-200 p-3">
            <div className="flex justify-between gap-2 text-sm"><span className="font-medium">{t.subject}</span><span className="shrink-0 text-xs text-zinc-500">{fmtDateTime(t.date)}</span></div>
            <p className="text-xs text-zinc-600">{t.from} &lt;{t.email}&gt;</p>
            <p className="mt-1 text-xs text-zinc-500">{t.snippet}</p>
            <ul className="mt-2 space-y-1">
              {t.attachments.map((a) => (
                <li key={a.id}><label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!picked[a.id]} onChange={() => toggle(a.id, a.name)} />
                  <Glyph g="📎" /> {a.name} <span className="text-xs text-zinc-500">{a.pages} pages</span>
                </label></li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}

function Upload({ onAdd }: { onAdd: (name: string) => void }) {
  const [over, setOver] = useState(false);
  const add = (files: FileList | null) => Array.from(files ?? []).forEach((f) => onAdd(f.name));
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
      className={`flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed px-6 py-12 text-center text-sm ${over ? 'border-accent bg-blue-50' : 'border-zinc-300'}`}>
      <span className="font-medium">Drop PDFs here, or click to choose</span>
      <span className="mt-1 text-xs text-zinc-500">Prototype: only the file name is added. Nothing is uploaded.</span>
      <input type="file" multiple accept=".pdf" className="sr-only" onChange={(e) => add(e.target.files)} />
    </label>
  );
}

function Summary({ s, onDone }: { s: ExtractionSummary; onDone: () => void }) {
  return (
    <Shell onBack={onDone} title={`Extraction summary: ${s.deal.name}`}>
      <p className="mb-4 text-sm text-zinc-600">
        Read {s.docCount} document{s.docCount === 1 ? '' : 's'}. {s.extracted.length} fields found with a source; {s.open.length} still open. Each open field says why, and where it is usually found.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <h2 className="mb-2 text-sm font-semibold">Still open ({s.open.length})</h2>
          <ul className="space-y-3">
            {s.open.map((o) => (
              <li key={o.label} className="rounded-md border border-zinc-200 p-3 text-sm">
                <div className="flex items-center justify-between"><span className="font-medium">{o.label}</span>
                  {o.status === 'missing' ? <Badge tone="missing" icon="○">Missing</Badge> : <Badge tone="review" icon="?">Needs review</Badge>}</div>
                <p className="mt-1"><span className="font-medium">Why: </span>{o.why}</p>
                <p className="mt-0.5 text-zinc-700"><span className="font-medium">Where to find it: </span>{o.where}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <h2 className="mb-2 text-sm font-semibold">Extracted ({s.extracted.length})</h2>
          <table className="w-full text-sm">
            <tbody>
              {s.extracted.map((e) => (
                <tr key={e.label} className="border-t border-zinc-100"><td className="py-1.5 pr-2 text-zinc-600">{e.label}</td><td className="py-1.5 font-medium">{e.value}</td><td className="py-1.5 text-xs text-zinc-500">{e.source}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <div className="mt-6 flex justify-end"><Button variant="primary" onClick={onDone}>Back to my deals</Button></div>
      <p className="mt-2 text-right text-xs text-zinc-500">The new deal appears as a Draft. Full review data exists for Karoo Solar only.</p>
    </Shell>
  );
}

function Shell({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="min-h-full">
      <AppBar user={{ name: 'T. Nkosi', role: 'Deal manager' }} />
      <div className="mx-auto max-w-6xl px-6 py-8">
        <button onClick={onBack} className="mb-3 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-sm text-zinc-600 hover:bg-zinc-100"><Glyph g="←" />My deals</button>
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </div>
  );
}
