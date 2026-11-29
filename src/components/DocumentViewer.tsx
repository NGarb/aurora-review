import { useEffect, useRef } from 'react';
import { requestDocument } from '../mockApi';
import { dmCanEdit } from '../store';
import type { OutstandingDoc } from '../types';
import { Button, fmtDateTime, Glyph } from './ui';
import { useWs } from './workspace';

export function DocumentViewer() {
  const { deal, review, viewer, show } = useWs();
  const doc = deal.docs.find((d) => d.id === viewer.docId);
  const missing = deal.outstandingDocs.find((d) => d.id === viewer.docId);
  const text = doc?.pages[viewer.page - 1] ?? '';
  const at = viewer.quote ? text.indexOf(viewer.quote) : -1;
  const markRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (markRef.current) markRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else sheetRef.current?.scrollTo({ top: 0 });
  }, [viewer]);

  const go = (page: number) => show({ docId: viewer.docId, page });

  const tabs = (
    <div role="tablist" aria-label="Documents" className="flex gap-1 overflow-x-auto border-b border-zinc-300 bg-zinc-100 px-2 pt-2">
      {deal.docs.map((d) => (
        <button key={d.id} role="tab" aria-selected={d.id === viewer.docId} onClick={() => show({ docId: d.id, page: 1 })}
          className={`shrink-0 rounded-t-md border border-b-0 px-2.5 py-1.5 text-xs font-medium ${d.id === viewer.docId ? 'border-zinc-300 bg-white text-zinc-900' : 'border-transparent text-zinc-600 hover:bg-zinc-200'}`}>
          {d.short}
        </button>
      ))}
      {/* Ghost tabs: documents the deal needs that are not in the pack yet. */}
      {deal.outstandingDocs.map((d) => (
        <button key={d.id} role="tab" aria-selected={d.id === viewer.docId} onClick={() => show({ docId: d.id, page: 1 })}
          title={review.requests[d.id] ? 'Requested from the client' : 'Not received'}
          className={`inline-flex shrink-0 items-center gap-1 rounded-t-md border border-b-0 border-dashed px-2.5 py-1.5 text-xs font-medium ${d.id === viewer.docId ? 'border-zinc-400 bg-white text-zinc-900' : 'border-zinc-300 text-zinc-500 hover:bg-zinc-200'}`}>
          <Glyph g={review.requests[d.id] ? '◷' : '○'} />{d.name}
        </button>
      ))}
    </div>
  );

  if (!doc) return (
    <div className="flex h-full flex-col bg-zinc-200/70">
      {tabs}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-[640px] rounded border-2 border-dashed border-zinc-300 bg-white/70 px-10 py-10">
          {missing && <OutstandingCard d={missing} />}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-zinc-200/70">
      {tabs}

      <div className={`flex items-center justify-between gap-2 border-b border-zinc-300 bg-white px-3 text-xs text-zinc-600 py-1.5`}>
        <span className="truncate"><span className="font-medium text-zinc-800">{doc.name}</span> · from {doc.from.split(',')[0]} · {doc.via} · {fmtDateTime(doc.receivedAt)}</span>
        {viewer.quote && at < 0 && <span className="shrink-0 text-conflict">Source sentence not found on this page</span>}
      </div>

      <div ref={sheetRef} className="flex-1 overflow-y-auto px-4 py-5">
        <article aria-label={`${doc.name}, page ${viewer.page}`}
          className="mx-auto min-h-[640px] max-w-[640px] bg-white px-10 py-10 font-doc text-[15px] leading-7 text-zinc-900 shadow-md ring-1 ring-zinc-300">
          <div className="whitespace-pre-wrap">
            {at < 0 ? text : (
              <>
                {text.slice(0, at)}
                <mark ref={markRef} className="src-hl" aria-label="Source sentence">{viewer.quote}</mark>
                {text.slice(at + viewer.quote!.length)}
              </>
            )}
          </div>
          <p className="mt-10 text-center text-xs text-zinc-400">— page {viewer.page} of {doc.pages.length} —</p>
        </article>
      </div>

      <div className="flex items-center justify-center gap-3 border-t border-zinc-300 bg-white py-1.5 text-sm">
        <button className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-zinc-100 disabled:text-zinc-300" disabled={viewer.page <= 1} onClick={() => go(viewer.page - 1)}><Glyph g="‹" />Prev</button>
        <span className="text-xs text-zinc-600">Page {viewer.page} of {doc.pages.length}</span>
        <button className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-zinc-100 disabled:text-zinc-300" disabled={viewer.page >= doc.pages.length} onClick={() => go(viewer.page + 1)}>Next <Glyph g="›" /></button>
      </div>
    </div>
  );
}

/** An outstanding document: why it's needed, who to ask, and the request. Shown on its ghost tab and in the send checklist. */
export function OutstandingCard({ d }: { d: OutstandingDoc }) {
  const { deal, review, role, run, busy, openEmail } = useWs();
  const req = review.requests[d.id];
  const editable = role === 'dm' && dmCanEdit(review.status);
  return (
    <div className="space-y-2 text-sm text-zinc-700">
      <p className="flex items-center gap-2 font-semibold text-zinc-900">
        <Glyph g={req ? '◷' : '○'} className={req ? 'text-missing' : 'text-review'} />{d.name}
        <span className="font-normal text-zinc-500">· {req ? 'requested from the client' : 'not received'}</span>
      </p>
      <p>{d.why}</p>
      <p><span className="font-semibold text-zinc-900">Ask: </span>{d.ask}</p>
      {req && <p className="text-xs text-zinc-500">Requested by {req.by}, {fmtDateTime(req.at)}. It is listed in the “Outstanding items” email.</p>}
      {role === 'dm' && (
        <div className="flex flex-wrap gap-2">
          {!req && editable && <Button variant="primary" disabled={busy} onClick={() => run(() => requestDocument(deal.id, d.id))}><Glyph g="◷" /> Mark as requested</Button>}
          <Button onClick={openEmail}><Glyph g="✉" /> Ask for it by email</Button>
        </div>
      )}
    </div>
  );
}
