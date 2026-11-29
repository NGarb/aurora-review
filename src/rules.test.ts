import { describe, expect, it } from 'vitest';
import { karoo } from './data/karoo';
import { pageMarks } from './components/DocumentViewer';
import { ackCheck, append, canSendForReview, currentTl, needsDm, openCount, openDocs, openWarnings, progress, seedReview, tlState, toCheck, validateDecision } from './store';
import type { Review } from './types';

const { fields, checks, docs, outstandingDocs: outDocs } = karoo;
const at = '2026-11-28T10:00:00';
const dm = (kind: 'accepted_ai' | 'chose_other' | 'manual' | 'outstanding', value = 'x', reason?: string) =>
  ({ role: 'dm' as const, kind, value, reason, by: 'T. Nkosi', at });
const tl = (kind: 'agreed' | 'sent_back', comment?: string) => ({ role: 'tl' as const, kind, comment, by: 'S. Pillay', at });

function allDecided(): Review {
  let r = seedReview(karoo.id);
  for (const f of fields) r = append(r, f.id, f.id === 'trancheB' ? dm('chose_other', 'R40,000,000', 'A + B must equal R150m') : dm('accepted_ai'));
  for (const c of checks) if (c.result === 'warn') r.acks[c.id] = { note: 'ok', by: 'T. Nkosi', at };
  for (const d of outDocs) r.requests[d.id] = { by: 'T. Nkosi', at };
  return r;
}

describe('sample data', () => {
  it('every quote appears word for word in its page', () => {
    const sources = [...fields.flatMap((f) => [...f.candidates.map((c) => c.source), ...(f.lookedAt ? [f.lookedAt] : [])]), ...checks.flatMap((c) => (c.source ? [c.source] : []))];
    for (const s of sources) {
      const doc = docs.find((d) => d.id === s.docId);
      expect(doc, s.docId).toBeDefined();
      expect(doc!.pages[s.page - 1], `${s.docId} p${s.page}: ${s.quote}`).toContain(s.quote);
    }
  });

  it('field shapes match their status', () => {
    expect(fields).toHaveLength(15);
    for (const f of fields) {
      if (f.status === 'missing') expect(f.candidates).toHaveLength(0);
      if (f.status === 'conflict') expect(f.candidates.length).toBeGreaterThanOrEqual(2);
      if (f.aiPick !== undefined) expect(f.candidates[f.aiPick]).toBeDefined();
    }
  });
});

describe('deal manager rules', () => {
  it('counts undecided fields, unacknowledged warnings and unrequested documents', () => {
    const r = seedReview(karoo.id);
    expect(openCount(fields, checks, outDocs, r)).toBe(15 + 2 + 2);
    expect(progress(fields, checks, outDocs, r)).toEqual({ done: 0, total: 19 });
    expect(canSendForReview(fields, checks, outDocs, r)).toBe(false);
  });

  it('lets the deal go ahead with documents pending, once each is requested', () => {
    const r = allDecided();
    expect(openDocs(outDocs, r)).toEqual([]);
    const { feeLetter: _, ...requests } = r.requests;
    expect(openDocs(outDocs, { ...r, requests }).map((d) => d.id)).toEqual(['feeLetter']);
    expect(canSendForReview(fields, checks, outDocs, { ...r, requests })).toBe(false);
  });

  it('allows send for review only when nothing is left', () => {
    const r = allDecided();
    expect(openCount(fields, checks, outDocs, r)).toBe(0);
    expect(canSendForReview(fields, checks, outDocs, r)).toBe(true);
    expect(canSendForReview(fields, checks, outDocs, { ...r, status: 'Awaiting approval' })).toBe(false);
    const { kyc: _, ...acks } = r.acks;
    expect(canSendForReview(fields, checks, outDocs, { ...r, acks })).toBe(false);
  });

  it('requires a reason for overrides and manual entries', () => {
    expect(validateDecision('accepted_ai', 'R50m')).toBeNull();
    expect(validateDecision('chose_other', 'R40m')).not.toBeNull();
    expect(validateDecision('chose_other', 'R40m', 'A + B = 150')).toBeNull();
    expect(validateDecision('manual', 'R40m', '  ')).not.toBeNull();
    expect(validateDecision('manual', '', 'reason')).not.toBeNull();
  });
});

describe('team lead rules', () => {
  it('shows only fields worth checking', () => {
    const ids = toCheck(fields, allDecided()).map((f) => f.id);
    expect(ids).toEqual(['trancheB', 'effectiveDate', 'firstRepayment', 'dscr', 'security']);
  });

  it('adds a resolved field when the deal manager did not accept the AI pick', () => {
    const r = append(allDecided(), 'margin', dm('manual', 'JIBAR + 2.80%', 'side letter'));
    expect(toCheck(fields, r).map((f) => f.id)).toContain('margin');
  });

  it('a send-back reopens the field for the deal manager until they decide again', () => {
    let r: Review = { ...allDecided(), status: 'Awaiting approval' };
    for (const f of toCheck(fields, r)) r = append(r, f.id, tl('agreed'));
    for (const c of checks) if (c.result === 'warn') r.checkTl[c.id] = { kind: 'agreed', by: 'S. Pillay', at };
    expect(tlState(fields, checks, r).allAgreed).toBe(true);

    r = append(r, 'dscr', tl('sent_back', 'Capture 1.10x too'));
    expect(tlState(fields, checks, r)).toMatchObject({ allAgreed: false, sentBack: 1 });
    expect(needsDm(r, 'dscr')).toBe(true);
    expect(openCount(fields, checks, outDocs, r)).toBe(1);

    r = append(r, 'dscr', dm('manual', 'Min 1.25x (1.10x in construction)', 'per TL'));
    expect(needsDm(r, 'dscr')).toBe(false);
    expect(currentTl(r, 'dscr')).toBeUndefined(); // the TL must look again
    expect(currentTl(r, 'trancheB')?.kind).toBe('agreed'); // earlier agreements stand
  });

  it('a noted warning still needs the team lead to sign it off', () => {
    let r: Review = { ...allDecided(), status: 'Awaiting approval' };
    for (const f of toCheck(fields, r)) r = append(r, f.id, tl('agreed'));
    expect(tlState(fields, checks, r)).toMatchObject({ allAgreed: false, total: 5 + 2, agreed: 5 });
  });

  it('a sent-back warning reopens for the deal manager; a new note needs a fresh sign-off', () => {
    let r: Review = { ...allDecided(), status: 'Awaiting approval' };
    r.checkTl = { creditAmount: { kind: 'sent_back', comment: 'Attach the revised approval', by: 'S. Pillay', at } };
    expect(openWarnings(checks, r).map((c) => c.id)).toEqual(['creditAmount']);
    expect(canSendForReview(fields, checks, outDocs, { ...r, status: 'Returned' })).toBe(false);

    r = ackCheck(r, 'creditAmount', { note: 'Revised approval CR-2026-0241 attached', by: 'T. Nkosi', at });
    expect(openWarnings(checks, r)).toEqual([]);
    expect(r.checkTl.creditAmount).toBeUndefined(); // the TL must look again
  });
});

describe('document marks', () => {
  it('marks the open sentence and decided sources, skipping overlaps', () => {
    const text = 'A one. B two. C three.';
    const out = pageMarks(text, { quote: 'B two.' }, text.indexOf('B two.'), [
      { quote: 'A one.', fieldId: 'a', label: 'A' },
      { quote: 'two. C', fieldId: 'x', label: 'X' }, // overlaps the open sentence: dropped
      { quote: 'C three.', fieldId: 'c', label: 'C' },
    ]);
    expect(out).toEqual([
      { text: 'A one.', fieldId: 'a', label: 'A' }, ' ',
      { text: 'B two.', fieldId: null, label: '' }, ' ',
      { text: 'C three.', fieldId: 'c', label: 'C' },
    ]);
  });
});
