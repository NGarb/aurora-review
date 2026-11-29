// The ONLY way components get or change data. Replace this file with real API calls and the UI doesn't change.
import { karoo } from './data/karoo';
import { mailbox, otherDeals, thabaSummary } from './data/other';
import {
  ackCheck, append, canSendForReview, clearAll, currentDm, dmCanEdit, loadCreatedDeals, loadReview, openCount, saveCreatedDeal, saveReview,
  tlState, toCheck, validateDecision,
} from './store';
import type { DealData, DealSummary, DmDecision, EmailDraft, EmailTemplate, ExtractionSummary, MailThread, Review, TlDecision } from './types';

const DM = karoo.dealManager;
const TL = karoo.teamLead;
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();

function dealData(id: string): DealData {
  if (id !== karoo.id) throw new Error('This demo has full sample data for Karoo Solar only.');
  return karoo;
}

function mutate(dealId: string, fn: (r: Review, d: DealData) => Review): Review {
  return saveReview(fn(loadReview(dealId), dealData(dealId)));
}

function log(r: Review, text: string): Review {
  return { ...r, timeline: [...r.timeline, { at: now(), text }] };
}

export async function getDeals(): Promise<DealSummary[]> {
  await wait();
  const r = loadReview(karoo.id);
  const left = openCount(karoo.fields, karoo.checks, karoo.outstandingDocs, r);
  const next: Record<string, string> = {
    'In review': left ? `Resolve ${left} open items` : 'Send for review',
    Returned: 'Fix fields sent back',
    'Awaiting approval': `Waiting for ${TL}`,
    Approved: 'Submit to system of record',
    Submitted: 'Send deal confirmation',
    Draft: 'Review extracted fields',
  };
  const lastAt = r.timeline.at(-1)?.at ?? karoo.timeline.at(-1)!.at;
  const karooRow: DealSummary = {
    id: karoo.id, name: karoo.name, facility: karoo.facility, amount: karoo.amount, status: r.status,
    openItems: left, nextAction: next[r.status], updatedAt: lastAt, hasFullData: true,
  };
  return [...loadCreatedDeals(), karooRow, ...otherDeals];
}

export async function getDeal(id: string): Promise<{ deal: DealData; review: Review }> {
  await wait();
  return { deal: dealData(id), review: loadReview(id) };
}

export async function decideField(
  dealId: string, fieldIds: string[], decision: Pick<DmDecision, 'kind' | 'value' | 'reason'>[],
): Promise<Review> {
  await wait();
  return mutate(dealId, (r) => {
    fieldIds.forEach((fid, i) => {
      const d = decision[i];
      const err = validateDecision(d.kind, d.value, d.reason);
      if (err) throw new Error(err);
      r = append(r, fid, { role: 'dm', ...d, by: DM, at: now() });
    });
    return r;
  });
}

export async function acknowledgeCheck(dealId: string, checkId: string, note: string): Promise<Review> {
  await wait();
  if (!note.trim()) throw new Error('Add a short note.');
  return mutate(dealId, (r) => ackCheck(r, checkId, { note, by: DM, at: now() }));
}

export async function requestDocument(dealId: string, docId: string): Promise<Review> {
  await wait();
  return mutate(dealId, (r, d) => {
    const doc = d.outstandingDocs.find((x) => x.id === docId);
    if (!doc) throw new Error('Unknown document.');
    if (!dmCanEdit(r.status)) throw new Error(`Read only while the deal is ${r.status.toLowerCase()}.`);
    return log({ ...r, requests: { ...r.requests, [docId]: { by: DM, at: now() } } }, `${doc.name} requested from the client by ${DM}`);
  });
}

export async function sendForReview(dealId: string): Promise<Review> {
  await wait();
  return mutate(dealId, (r, d) => {
    if (!canSendForReview(d.fields, d.checks, d.outstandingDocs, r)) throw new Error('Resolve every field and warning, and request every outstanding document, first.');
    const n = toCheck(d.fields, r).length;
    return log({ ...r, status: 'Awaiting approval' }, `${r.status === 'Returned' ? 'Resent' : 'Sent'} for review by ${DM} (${n} fields to check)`);
  });
}

export async function teamLeadDecide(dealId: string, fieldId: string, decision: Pick<TlDecision, 'kind' | 'comment'>): Promise<Review> {
  await wait();
  if (decision.kind === 'sent_back' && !decision.comment?.trim()) throw new Error('Say what needs fixing.');
  return mutate(dealId, (r) => {
    if (r.status !== 'Awaiting approval') throw new Error('This deal is not waiting for approval.');
    return append(r, fieldId, { role: 'tl', ...decision, by: TL, at: now() });
  });
}

export async function teamLeadDecideCheck(dealId: string, checkId: string, decision: Pick<TlDecision, 'kind' | 'comment'>): Promise<Review> {
  await wait();
  if (decision.kind === 'sent_back' && !decision.comment?.trim()) throw new Error('Say what needs fixing.');
  return mutate(dealId, (r) => {
    if (r.status !== 'Awaiting approval') throw new Error('This deal is not waiting for approval.');
    if (!r.acks[checkId]) throw new Error('The deal manager has not noted this warning.');
    return { ...r, checkTl: { ...r.checkTl, [checkId]: { ...decision, by: TL, at: now() } } };
  });
}

export async function returnToDealManager(dealId: string): Promise<Review> {
  await wait();
  return mutate(dealId, (r, d) => {
    const { sentBack } = tlState(d.fields, d.checks, r);
    return log({ ...r, status: 'Returned' }, `Returned to ${DM} by ${TL} (${sentBack} item${sentBack === 1 ? '' : 's'} sent back)`);
  });
}

export async function submitToSystemOfRecord(dealId: string): Promise<Review> {
  await wait(900);
  return mutate(dealId, (r, d) => {
    if (r.status !== 'Awaiting approval' || !tlState(d.fields, d.checks, r).allAgreed) throw new Error('Every field and warning to check must be agreed first.');
    const sorRef = `SOR-${88000 + Math.floor(Math.random() * 1000)}`;
    r = log({ ...r, status: 'Approved' }, `Approved by ${TL}`);
    return log({ ...r, status: 'Submitted', sorRef }, `Submitted to system of record (${sorRef})`);
  });
}

export async function searchMailbox(query: string): Promise<MailThread[]> {
  await wait(400);
  const q = query.trim().toLowerCase();
  return mailbox.filter((t) =>
    !q || [t.subject, t.from, t.email, ...t.attachments.map((a) => a.name)].some((s) => s.toLowerCase().includes(q)),
  );
}

export const parseSteps = ['Reading documents', 'Extracting fields', 'Cross-checking credit approval and CIPC', 'Resolving conflicts between documents'];

export async function parseDocuments(ids: string[], onStep?: (i: number) => void): Promise<ExtractionSummary> {
  for (let i = 0; i < parseSteps.length; i++) {
    onStep?.(i);
    await wait(900);
  }
  const summary = { ...thabaSummary, docCount: ids.length, deal: { ...thabaSummary.deal, updatedAt: now() } };
  saveCreatedDeal(summary.deal);
  return summary;
}

export async function draftEmail(template: EmailTemplate, dealId: string): Promise<EmailDraft> {
  await wait();
  const d = dealData(dealId);
  const r = loadReview(dealId);
  const cfo = d.people[0];
  const lawyer = d.people[1];
  const val = (id: string) => currentDm(r, id)?.value ?? '[not decided yet]';

  if (template === 'outstanding') {
    const missing = d.fields
      .filter((f) => f.status === 'missing' && (!currentDm(r, f.id) || currentDm(r, f.id)?.kind === 'outstanding'))
      .map((f) => `- ${f.label}: the documents referred to${f.lookedAt?.clause ? ` in clause ${f.lookedAt.clause} of the Facility Agreement` : ''} (for example a signed Cession and Pledge Agreement)`);
    const items = [...missing, ...d.outstandingDocs.map((x) => `- ${x.name}`)];
    return {
      to: `${cfo.name} <${cfo.email}>; cc ${lawyer.name} <${lawyer.email}>`,
      subject: `${d.name}: outstanding items for the ${d.amount} ${d.facility.toLowerCase()}`,
      body: `Dear ${cfo.name},

Thank you for the documents so far. To finish capturing the facility we still need:

${items.join('\n')}

Could you send these, or let us know when to expect them? R. Hartley is copied for the legal documents.

Kind regards,
${DM}
Deal manager, Aurora Bank Corporate and Investment Banking`,
    };
  }

  if (r.status !== 'Approved' && r.status !== 'Submitted') throw new Error('The deal confirmation uses approved terms. It unlocks once the team lead approves the deal.');
  return {
    to: `${cfo.name} <${cfo.email}>; cc ${lawyer.name} <${lawyer.email}>`,
    subject: `${d.name}: confirmation of facility terms`,
    body: `Dear ${cfo.name},

We confirm the key terms of the facility as captured by Aurora Bank:

- Borrower: ${val('borrower')} (${val('regNo')})
- Facility: ${val('facility')} senior term loan (Tranche A ${val('trancheA')}, Tranche B ${val('trancheB')})
- Effective date: ${val('effectiveDate')}
- First repayment: ${val('firstRepayment')}; final maturity: ${val('maturity')}
- Pricing: ${val('margin')}; commitment fee ${val('commitmentFee')}
- Covenants: Net debt / EBITDA ${val('netDebt')}; DSCR ${val('dscr')}

Drawdown: please send a signed drawdown request at least 5 business days before the drawdown date.

Covenant reporting: a compliance certificate is due within 45 days of each Quarter Date (31 March, 30 June, 30 September, 31 December), starting with the quarter ending 30 June 2027.

Kind regards,
${DM}
Deal manager, Aurora Bank Corporate and Investment Banking`,
  };
}

export async function sendEmail(dealId: string, draft: EmailDraft): Promise<Review> {
  await wait(600);
  return mutate(dealId, (r) => log(r, `Email sent to client: "${draft.subject}"`));
}

export async function resetDemo(): Promise<void> {
  clearAll();
  await wait(100);
}
