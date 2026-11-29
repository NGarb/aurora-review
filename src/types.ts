// The extraction agent's output contract: every value carries its evidence.

export type Source = { docId: string; page: number; clause?: string; quote: string }; // quote appears verbatim in the page text
export type Candidate = { value: string; source: Source };
export type FieldStatus = 'resolved' | 'conflict' | 'needs_review' | 'missing'; // what the AI concluded
export type FieldGroup = 'Parties' | 'Amounts' | 'Dates' | 'Pricing' | 'Covenants' | 'Other';

export type Field = {
  id: string;
  label: string;
  group: FieldGroup;
  status: FieldStatus;
  candidates: Candidate[]; // 0 if missing, 2+ if conflict
  aiPick?: number; // index into candidates
  confidence: number; // 0..1
  rationale: string; // why the AI picked what it picked, or why it's missing
  missingHint?: string; // for missing fields: where it's usually found, who to ask
  lookedAt?: Source; // for missing fields: the clause that points to the missing document
};

export type DmDecision = {
  kind: 'accepted_ai' | 'chose_other' | 'manual' | 'outstanding';
  value: string;
  reason?: string;
  by: string;
  at: string;
};
export type TlDecision = { kind: 'agreed' | 'sent_back'; comment?: string; by: string; at: string };

// One ordered list per field. Order (not time) decides which decision is current.
export type HistoryEntry = ({ role: 'dm' } & DmDecision) | ({ role: 'tl' } & TlDecision);

export type DocType = 'Agreement' | 'Amendment' | 'Schedule' | 'Internal' | 'External' | 'Financials';
export type Doc = {
  id: string;
  name: string;
  short: string;
  type: DocType;
  from: string;
  via: 'Outlook email' | 'Upload' | 'SharePoint' | 'Internal system' | 'External system';
  receivedAt: string;
  standing: string; // what the document is, e.g. signed agreement vs unsigned draft: decides which source wins
  pages: string[]; // plain text per page, paragraphs split by a blank line
};

/** A document the deal needs that is not in the pack yet. */
export type OutstandingDoc = { id: string; name: string; why: string; ask: string };

export type Check = {
  id: string;
  label: string;
  result: 'pass' | 'warn';
  detail: string;
  fieldIds: string[];
  source?: Source;
};
export type Ack = { note: string; by: string; at: string };

export type DealStatus = 'Draft' | 'In review' | 'Awaiting approval' | 'Returned' | 'Approved' | 'Submitted';

export type Person = { name: string; role: string; org: string; email?: string };
export type TimelineEntry = { at: string; text: string };

export type DealSummary = {
  id: string;
  name: string;
  facility: string;
  amount: string;
  status: DealStatus;
  openItems: number;
  nextAction: string;
  updatedAt: string;
  hasFullData: boolean;
};

export type DealData = {
  id: string;
  name: string;
  facility: string;
  amount: string;
  dealManager: string;
  teamLead: string;
  fields: Field[];
  docs: Doc[];
  checks: Check[];
  people: Person[];
  timeline: TimelineEntry[]; // history before this review
  outstandingDocs: OutstandingDoc[];
  notes: string[];
};

// What the people reviewing have done. This is what gets saved.
export type Review = {
  dealId: string;
  status: DealStatus;
  history: Record<string, HistoryEntry[]>;
  acks: Record<string, Ack>;
  checkTl: Record<string, TlDecision>; // the team lead's sign-off on each noted warning
  requests: Record<string, { by: string; at: string }>; // outstanding documents the deal manager has asked the client for
  timeline: TimelineEntry[];
  sorRef?: string;
  savedAt?: string;
};

export type Role = 'dm' | 'tl';

export type MailThread = {
  id: string;
  subject: string;
  from: string;
  email: string;
  date: string;
  snippet: string;
  attachments: { id: string; name: string; pages: number }[];
};

export type EmailTemplate = 'outstanding' | 'confirmation';
export type EmailDraft = { to: string; subject: string; body: string };

export type ExtractionSummary = {
  deal: DealSummary;
  docCount: number;
  extracted: { label: string; value: string; source: string }[];
  open: { label: string; status: 'missing' | 'needs_review'; why: string; where: string }[];
};
