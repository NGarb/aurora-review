import type { ReactNode } from 'react';
import { AppBar } from '../components/AppBar';
import { Button, Glyph } from '../components/ui';

const dealManager: ReactNode[] = [
  <>Open <b>Karoo Solar</b>. It opens on an overview: 6 fields need you, 9 are ready to confirm.</>,
  <><b>Effective date.</b> Two documents disagree. The document jumps to Amendment 1, clause 3.1, with the sentence highlighted. Click <b>1 Mar 2026</b> and it flips to the Facility Agreement, clause 2.1. Accept <b>15 Apr 2026</b>. The next field that needs you opens by itself.</>,
  <><b>First repayment</b> and <b>DSCR.</b> The AI isn't sure and says why. Accept each.</>,
  <><b>Security</b> isn't in the documents. The row says why, where it's usually found and who to ask. <b>Mark as outstanding.</b></>,
  <><b>Facility amount</b> has a warning: R150m vs credit approval R140m. Add a note for the team lead, <b>Acknowledge</b>, then accept R150,000,000.</>,
  <><b>Tranche B.</b> The AI picked R50m from Schedule 2, an <i>unsigned internal draft</i>. Choose <b>R40,000,000</b> from the signed Facility Agreement and give a reason, eg "Tranche A R110m + Tranche B must equal the R150m facility".</>,
  <>Press <b>Confirm N ready</b> on each group.</>,
  <><b>Send for review</b> opens a "Before you send" checklist. Note the KYC warning, mark the two outstanding documents as requested, then send.</>,
];

const teamLead: ReactNode[] = [
  <>Click <b>S. Pillay</b> in the top bar. Only 5 of 15 fields show: the conflicts, the low-confidence and missing ones, and anything the deal manager changed. <b>Agree</b> four of them. On <b>DSCR</b>, <b>Send back</b> with a comment, eg "Capture the 1.10x construction-period level too", then <b>Return to deal manager</b>.</>,
  <>Click <b>T. Nkosi</b>. DSCR carries the comment. <b>Enter a value manually instead</b>, eg "Min 1.25x (1.10x during construction)", with a reason, then <b>Resend for review</b>.</>,
  <><b>S. Pillay</b> again. Earlier agreements still stand; only DSCR is new. <b>Agree</b>, then <b>Approve & submit</b>. Sign off each warning by name and submit.</>,
  <><b>Draft deal confirmation</b> is now unlocked. Send it, and it shows up in <b>Deal info & timeline</b>.</>,
];

function Steps({ title, items, start }: { title: string; items: ReactNode[]; start: number }) {
  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase">{title}</h2>
      <ol start={start} className="mt-3 list-decimal space-y-3 pl-6 text-sm leading-6 text-zinc-700 marker:text-zinc-400">
        {items.map((s, i) => <li key={i} className="pl-1">{s}</li>)}
      </ol>
    </section>
  );
}

export function Guide({ onOpenKaroo, onBack }: { onOpenKaroo: () => void; onBack: () => void }) {
  return (
    <div className="min-h-full">
      <AppBar user={{ name: 'T. Nkosi', role: 'Deal manager' }} crumbs={<button className="text-white/70 hover:text-white" onClick={onBack}>My deals</button>} />
      <div className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">How to demo</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          A deal manager reviews the fields an AI agent pulled out of a loan deal's documents, then a team lead approves them before they go into the system of record.
          One deal, Karoo Solar, has full sample data. The run below takes about two minutes. All names, firms and figures are invented.
        </p>
        <Steps title="Deal manager (T. Nkosi)" items={dealManager} start={1} />
        <Steps title="Team lead (S. Pillay)" items={teamLead} start={dealManager.length + 1} />
        <section className="mt-8 text-sm leading-6 text-zinc-600">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase">Also try</h2>
          <p className="mt-3"><b>New deal → Connect Outlook</b>, search "Thaba Wind", tick the attachments and parse them. The summary shows what was found and what's still open, and why.</p>
          <p className="mt-2"><b>Reset demo</b> in the top bar starts everything again.</p>
        </section>
        <div className="mt-10 flex gap-3">
          <Button variant="primary" onClick={onOpenKaroo}>Start with Karoo Solar <Glyph g="›" /></Button>
          <Button variant="ghost" onClick={onBack}>Back to my deals</Button>
        </div>
      </div>
    </div>
  );
}
