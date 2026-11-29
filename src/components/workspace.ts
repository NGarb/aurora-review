import { createContext, useContext } from 'react';
import { currentDm, currentTl, openWarnings } from '../store';
import type { Check, DealData, Field, Review, Role, Source } from '../types';
import type { Tone } from './ui';

export type Viewer = { docId: string; page: number; quote?: string; clause?: string };

export type WorkspaceCtx = {
  deal: DealData;
  review: Review;
  role: Role;
  busy: boolean;
  selectedId: string;
  select: (fieldId: string) => void;
  viewer: Viewer;
  show: (s: Source | Viewer) => void;
  /** Runs a mockApi mutation, stores the new review, shows errors. Resolves true on success. */
  run: (fn: () => Promise<Review>) => Promise<boolean>;
  /** The next field that still needs the current role, if any. */
  next?: { label: string; go: () => void };
  /** Opens the client email; it picks the right template for the deal's status. */
  openEmail: () => void;
};

export const Ctx = createContext<WorkspaceCtx | null>(null);
export const useWs = () => useContext(Ctx)!;

export function docLabel(deal: DealData, s: Pick<Source, 'docId' | 'page' | 'clause'>) {
  const doc = deal.docs.find((d) => d.id === s.docId)!;
  return `${doc.short === 'Amend 1' ? 'Amendment 1' : doc.name}${s.clause ? `, ${/^\d/.test(s.clause) ? 'clause ' : ''}${s.clause}` : ''}, page ${s.page}`;
}

/** What a field row shows: icon + label + tone. Three states per role, no more.
 *  For the deal manager, an open warning on the field means it still needs them, whatever its value. */
export function fieldState(f: Field, review: Review, role: Role, checks: Check[]): { icon: string; label: string; tone: Tone } {
  const tl = currentTl(review, f.id);
  const dm = currentDm(review, f.id);
  if (role === 'tl') {
    if (tl?.kind === 'sent_back') return { icon: '↶', label: 'Sent back', tone: 'conflict' };
    if (tl?.kind === 'agreed') return { icon: '✓', label: 'Agreed', tone: 'ok' };
    if (f.status !== 'resolved' || (dm && dm.kind !== 'accepted_ai')) return { icon: '●', label: 'To check', tone: 'accent' };
    return { icon: '–', label: 'No check', tone: 'neutral' };
  }
  const warned = openWarnings(checks.filter((c) => c.fieldIds.includes(f.id)), review).length > 0;
  if (tl?.kind === 'sent_back' || warned || (!dm && f.status !== 'resolved')) return { icon: '●', label: 'Needs you', tone: 'review' };
  if (!dm) return { icon: '○', label: 'Ready', tone: 'neutral' }; // the AI is sure; one click to confirm
  if (dm.kind === 'outstanding') return { icon: '◷', label: 'Outstanding', tone: 'missing' };
  return { icon: '✓', label: 'Done', tone: 'ok' };
}
