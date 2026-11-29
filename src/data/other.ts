// All names, numbers and documents in this file are invented for the prototype.
import type { DealSummary, ExtractionSummary, MailThread } from '../types';

// Karoo Solar's row is computed from live review state; these are the rest of the deal manager's book.
export const otherDeals: DealSummary[] = [
  { id: 'AUR-2026-0398', name: 'Mopani Wind Farm (RF) Ltd', facility: 'Project finance loan', amount: 'R420m', status: 'Awaiting approval', openItems: 0, nextAction: 'Waiting for S. Pillay', updatedAt: '2026-11-27T16:20:00', hasFullData: false },
  { id: 'AUR-2026-0377', name: 'Indlovu Ports Logistics Group', facility: 'Revolving credit facility', amount: 'R275m', status: 'Returned', openItems: 2, nextAction: 'Fix 2 fields sent back', updatedAt: '2026-11-27T11:05:00', hasFullData: false },
  { id: 'AUR-2026-0421', name: 'Amatola Retail Property Fund', facility: 'Term loan', amount: 'R180m', status: 'Draft', openItems: 9, nextAction: 'Add amendment documents', updatedAt: '2026-11-26T14:48:00', hasFullData: false },
  { id: 'AUR-2026-0350', name: 'Umhlanga Data Centres (Pty) Ltd', facility: 'Capex facility', amount: 'R95m', status: 'Approved', openItems: 0, nextAction: 'Submit to system of record', updatedAt: '2026-11-25T10:12:00', hasFullData: false },
  { id: 'AUR-2026-0331', name: 'Kalahari Cold Chain (Pty) Ltd', facility: 'Term loan', amount: 'R60m', status: 'Submitted', openItems: 0, nextAction: 'Send deal confirmation', updatedAt: '2026-11-21T09:30:00', hasFullData: false },
];

export const mailbox: MailThread[] = [
  {
    id: 't1', subject: 'Thaba Wind: signed facility agreement', from: 'J. Kestrel, Kestrel Dube Inc', email: 'j.kestrel@kestreldube.example', date: '2026-11-24T10:02:00',
    snippet: 'Please find attached the signed agreement and the CP schedule…',
    attachments: [
      { id: 'tw-fa', name: 'Thaba Wind Facility Agreement (signed).pdf', pages: 84 },
      { id: 'tw-cp', name: 'Schedule 1 Conditions Precedent.pdf', pages: 6 },
    ],
  },
  {
    id: 't2', subject: 'RE: Thaba Wind: fee letter', from: 'P. Mahlangu, CFO, Thaba Wind', email: 'p.mahlangu@thabawind.example', date: '2026-11-25T15:41:00',
    snippet: 'Attached is the fee letter. Our signatory is away until Monday…',
    attachments: [{ id: 'tw-fee', name: 'Fee Letter (unsigned).pdf', pages: 3 }],
  },
  {
    id: 't3', subject: 'Thaba Wind FY2025 audited financials', from: 'P. Mahlangu, CFO, Thaba Wind', email: 'p.mahlangu@thabawind.example', date: '2026-11-26T08:15:00',
    snippet: 'As requested, the audited AFS for the year to 30 June 2025.',
    attachments: [{ id: 'tw-afs', name: 'Thaba Wind AFS 2025.pdf', pages: 41 }],
  },
  {
    id: 't4', subject: 'Karoo Solar: Amendment No. 1', from: 'R. Hartley, Hartley Mbeki Attorneys', email: 'r.hartley@hartleymbeki.example', date: '2026-04-16T11:30:00',
    snippet: 'Signed amendment moving the Effective Date attached.',
    attachments: [{ id: 'ks-am1', name: 'Karoo Amendment No. 1 (signed).pdf', pages: 4 }],
  },
];

export const mailSuggestions = ['Thaba Wind', 'p.mahlangu@thabawind.example', 'Kestrel Dube', 'fee letter'];

export const sharepointFiles = [
  { id: 'sp-credit', name: 'Thaba Wind credit approval memo.pdf', folder: 'Credit / 2026 / Thaba Wind', pages: 5 },
  { id: 'sp-model', name: 'Thaba Wind base case model summary.pdf', folder: 'Credit / 2026 / Thaba Wind', pages: 2 },
  { id: 'sp-ks', name: 'Karoo Solar term sheet.pdf', folder: 'Deals / Karoo Solar', pages: 4 },
];

export const thabaSummary: Omit<ExtractionSummary, 'docCount'> = {
  deal: {
    id: 'AUR-2026-0440', name: 'Thaba Wind (RF) Ltd', facility: 'Project finance loan', amount: 'R220m',
    status: 'Draft', openItems: 4, nextAction: 'Review 4 open fields', updatedAt: '', hasFullData: false,
  },
  extracted: [
    { label: 'Borrower', value: 'Thaba Wind (RF) Ltd', source: 'Facility Agreement, parties' },
    { label: 'Facility amount', value: 'R220,000,000', source: 'Facility Agreement, cl 2.1' },
    { label: 'Final maturity', value: '30 Sep 2041', source: 'Facility Agreement, cl 1.1' },
    { label: 'Margin', value: 'JIBAR + 3.10%', source: 'Facility Agreement, cl 8.2' },
    { label: 'Net debt / EBITDA', value: 'Max 4.00x', source: 'Facility Agreement, cl 22.1' },
    { label: 'DSCR', value: 'Min 1.20x', source: 'Facility Agreement, cl 22.2' },
    { label: 'Governing law', value: 'South Africa', source: 'Facility Agreement, cl 41.1' },
  ],
  open: [
    { label: 'Effective date', status: 'needs_review', why: 'The agreement has no fixed date. It starts once the conditions precedent in Schedule 1 are met, and none are marked as met yet.', where: 'Usually confirmed in a CP satisfaction letter from the lender’s counsel. Ask J. Kestrel.' },
    { label: 'First repayment', status: 'needs_review', why: 'Defined as 18 months after the Effective Date, which is not known yet.', where: 'Fills in automatically once the Effective Date is confirmed.' },
    { label: 'Commitment fee', status: 'missing', why: 'Not in the agreement. The fee letter in the selection is unsigned, so it was not used.', where: 'The signed Fee Letter. Ask P. Mahlangu (CFO) for the signed copy.' },
    { label: 'Security', status: 'missing', why: 'The agreement refers to Security Documents, but none were selected.', where: 'Usually a Cession and Pledge Agreement and a mortgage bond. Request them from Kestrel Dube Inc.' },
  ],
};
