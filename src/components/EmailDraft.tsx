import { useEffect, useState } from 'react';
import { draftEmail, sendEmail } from '../mockApi';
import type { EmailDraft as Draft, EmailTemplate } from '../types';
import { Button, Modal } from './ui';
import { useWs } from './workspace';

const templates: { id: EmailTemplate; name: string; blurb: string }[] = [
  { id: 'outstanding', name: 'Outstanding items', blurb: 'Ask the client for missing fields and documents. Use any time.' },
  { id: 'confirmation', name: 'Deal confirmation', blurb: 'Key terms, drawdown note and covenant reporting dates.' },
];

export function EmailDraft({ onClose }: { onClose: () => void }) {
  const { deal, review, run, busy } = useWs();
  const approved = review.status === 'Approved' || review.status === 'Submitted';
  const [tpl, setTpl] = useState<EmailTemplate>(approved ? 'confirmation' : 'outstanding');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let live = true;
    setDraft(null);
    draftEmail(tpl, deal.id).then((d) => live && setDraft(d)).catch(() => live && setDraft(null));
    return () => { live = false; };
  }, [tpl, deal.id]);

  async function send() {
    if (draft && (await run(() => sendEmail(deal.id, draft)))) setSent(true);
  }

  if (sent) {
    return (
      <Modal title="Email sent" onClose={onClose}>
        <p className="text-sm">“{draft!.subject}” is logged in the deal timeline.</p>
        <p className="mt-2 text-xs text-zinc-500">Prototype: nothing was really sent.</p>
        <div className="mt-4 text-right"><Button variant="primary" onClick={onClose}>Done</Button></div>
      </Modal>
    );
  }

  return (
    <Modal title="Draft client email" onClose={onClose} wide>
      <div role="radiogroup" aria-label="Template" className="mb-4 grid grid-cols-2 gap-2">
        {templates.map((t) => {
          const disabled = t.id === 'confirmation' && !approved;
          return (
            <button key={t.id} role="radio" aria-checked={tpl === t.id} disabled={disabled} onClick={() => setTpl(t.id)}
              className={`rounded-md border p-3 text-left text-sm ${tpl === t.id ? 'border-accent bg-blue-50 ring-1 ring-accent' : 'border-zinc-300 hover:border-zinc-400'} disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400`}>
              <span className="font-semibold">{t.name}</span>
              <span className="mt-0.5 block text-xs">{disabled ? 'Unlocks once the team lead approves, so the email only states approved terms.' : t.blurb}</span>
            </button>
          );
        })}
      </div>

      {!draft ? <p className="py-8 text-center text-sm text-zinc-500">Drafting from the deal…</p> : (
        <div className="space-y-2 text-sm">
          <label className="block text-xs font-medium text-zinc-600">To
            <input value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
          </label>
          <label className="block text-xs font-medium text-zinc-600">Subject
            <input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="mt-1 w-full rounded-md border border-zinc-300 p-2 text-sm font-normal" />
          </label>
          <label className="block text-xs font-medium text-zinc-600">Message
            <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={14} className="mt-1 w-full rounded-md border border-zinc-300 p-2 font-mono text-[13px] font-normal leading-5" />
          </label>
          <p className="text-xs text-zinc-500">Filled from the deal’s decided values. Edit anything before sending.</p>
          {confirming ? (
            <div className="flex items-center justify-between gap-2 rounded-md bg-amber-50 p-3">
              <span>Send to {draft.to.split('<')[0].trim()}? It will be logged on the deal.</span>
              <span className="flex gap-2"><Button variant="ghost" onClick={() => setConfirming(false)}>Back</Button><Button variant="primary" disabled={busy} onClick={send}>Yes, send</Button></span>
            </div>
          ) : (
            <div className="flex justify-end gap-2 pt-1"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => setConfirming(true)}>Send…</Button></div>
          )}
        </div>
      )}
    </Modal>
  );
}
