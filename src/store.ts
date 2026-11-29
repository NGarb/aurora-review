// Review state: pure rule functions plus localStorage persistence.
import type { Ack, Check, DealData, DealStatus, DealSummary, DmDecision, Field, HistoryEntry, OutstandingDoc, Review, TlDecision } from './types';

// ---------- pure rules ----------

export function currentDm(review: Review, fieldId: string): DmDecision | undefined {
  const h = review.history[fieldId] ?? [];
  for (let i = h.length - 1; i >= 0; i--) if (h[i].role === 'dm') return h[i] as DmDecision;
  return undefined;
}

/** The team lead's decision only counts if it came after the deal manager's latest decision. */
export function currentTl(review: Review, fieldId: string): TlDecision | undefined {
  const h = review.history[fieldId] ?? [];
  const last = h[h.length - 1];
  return last?.role === 'tl' ? (last as TlDecision) : undefined;
}

export function dmCanEdit(status: DealStatus) {
  return status === 'Draft' || status === 'In review' || status === 'Returned';
}

/** A field needs the deal manager if it has no decision yet, or the team lead sent it back. */
export function needsDm(review: Review, fieldId: string) {
  return !currentDm(review, fieldId) || currentTl(review, fieldId)?.kind === 'sent_back';
}

/** Warnings the deal manager must note: never noted, or the team lead sent the note back. */
export function openWarnings(checks: Check[], review: Review) {
  return checks.filter((c) => c.result === 'warn' && (!review.acks[c.id] || review.checkTl[c.id]?.kind === 'sent_back'));
}

/** A new note replaces the old one, so any earlier team-lead decision no longer applies. */
export function ackCheck(review: Review, checkId: string, ack: Ack): Review {
  const { [checkId]: _, ...checkTl } = review.checkTl;
  return { ...review, acks: { ...review.acks, [checkId]: ack }, checkTl };
}

/** Outstanding documents nobody has asked the client for yet. Once requested, the deal can go ahead with them pending. */
export function openDocs(docs: OutstandingDoc[], review: Review) {
  return docs.filter((d) => !review.requests[d.id]);
}

/** "N left": fields without a decision (or sent back), unacknowledged warnings, and documents not yet requested. */
/** Documents still to come: the outstanding list plus the documents behind each missing field (e.g. Security). */
export const docsToCome = (deal: DealData) => deal.outstandingDocs.length + deal.fields.filter((f) => f.status === 'missing').length;

export function openCount(fields: Field[], checks: Check[], docs: OutstandingDoc[], review: Review) {
  return fields.filter((f) => needsDm(review, f.id)).length + openWarnings(checks, review).length + openDocs(docs, review).length;
}

export function progress(fields: Field[], checks: Check[], docs: OutstandingDoc[], review: Review) {
  const total = fields.length + checks.filter((c) => c.result === 'warn').length + docs.length;
  return { done: total - openCount(fields, checks, docs, review), total };
}

export function canSendForReview(fields: Field[], checks: Check[], docs: OutstandingDoc[], review: Review) {
  return dmCanEdit(review.status) && openCount(fields, checks, docs, review) === 0;
}

/** Fields worth the team lead's time: anything the AI wasn't sure of, plus anything the deal manager changed. */
export function toCheck(fields: Field[], review: Review) {
  return fields.filter((f) => f.status !== 'resolved' || (currentDm(review, f.id)?.kind ?? 'accepted_ai') !== 'accepted_ai');
}

/** The team lead signs off fields worth checking AND every warning: a noted risk still needs a named approver. */
export function tlState(fields: Field[], checks: Check[], review: Review) {
  const list = toCheck(fields, review);
  const warns = checks.filter((c) => c.result === 'warn');
  const decided = [...list.map((f) => currentTl(review, f.id)), ...warns.map((c) => review.checkTl[c.id])];
  return {
    total: decided.length,
    agreed: decided.filter((d) => d?.kind === 'agreed').length,
    sentBack: decided.filter((d) => d?.kind === 'sent_back').length,
    allAgreed: decided.length > 0 && decided.every((d) => d?.kind === 'agreed'),
  };
}

/** Returns an error message, or null if the decision is valid. */
export function validateDecision(kind: DmDecision['kind'], value: string, reason?: string): string | null {
  if (!value.trim()) return 'Enter a value.';
  if ((kind === 'chose_other' || kind === 'manual') && !reason?.trim()) return 'Give a short reason. The team lead will see it.';
  return null;
}

export function finalValue(field: Field, review: Review) {
  return currentDm(review, field.id)?.value;
}

export function aiValue(field: Field) {
  return field.aiPick !== undefined ? field.candidates[field.aiPick]?.value : undefined;
}

export function decisionLabel(d: DmDecision) {
  return { accepted_ai: 'accepted AI pick', chose_other: 'chose other value', manual: 'entered manually', outstanding: 'marked outstanding' }[d.kind];
}

export function append(review: Review, fieldId: string, entry: HistoryEntry): Review {
  return { ...review, history: { ...review.history, [fieldId]: [...(review.history[fieldId] ?? []), entry] } };
}

// ---------- persistence ----------

const KEY = 'aurora-review-v1';
type Saved = { reviews: Record<string, Review>; createdDeals: DealSummary[] };

export function seedReview(dealId: string): Review {
  return { dealId, status: 'In review', history: {}, acks: {}, checkTl: {}, requests: {}, timeline: [] };
}

function read(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    /* storage blocked or corrupt: fall back to seed */
  }
  return { reviews: {}, createdDeals: [] };
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: the demo still works, it just won't survive a refresh */
  }
}

export function loadReview(dealId: string): Review {
  return { ...seedReview(dealId), ...read().reviews[dealId] }; // older saves lack newer keys
}

export function saveReview(review: Review): Review {
  const saved = { ...review, savedAt: new Date().toISOString() };
  const s = read();
  write({ ...s, reviews: { ...s.reviews, [review.dealId]: saved } });
  return saved;
}

export function loadCreatedDeals(): DealSummary[] {
  return read().createdDeals;
}

export function saveCreatedDeal(d: DealSummary) {
  const s = read();
  write({ ...s, createdDeals: [d, ...s.createdDeals.filter((x) => x.id !== d.id)] });
}

export function clearAll() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
