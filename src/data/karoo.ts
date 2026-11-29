// All names, numbers and documents in this file are invented for the prototype.
import type { DealData, Doc, Field, Check } from '../types';

const docs: Doc[] = [
  {
    id: 'fa',
    name: 'Facility Agreement',
    short: 'Facility agreement',
    type: 'Agreement',
    from: 'R. Hartley, Hartley Mbeki Attorneys (client’s law firm)',
    via: 'Outlook email',
    receivedAt: '2026-03-02T09:14:00',
    standing: 'Signed agreement, dated 27 Feb 2026',
    pages: [
      `SENIOR TERM LOAN FACILITY AGREEMENT

THIS FACILITY AGREEMENT is dated 27 February 2026 and made between:

(1) KAROO SOLAR (PTY) LTD, a private company incorporated in South Africa with registration number 2019/041122/07 (the "Borrower"); and

(2) AURORA BANK LIMITED, acting through its Corporate and Investment Banking division (the "Lender").

IT IS AGREED as follows.`,
      `1. DEFINITIONS AND INTERPRETATION

1.1 In this Agreement:

"Commercial Operation Date" means the date on which the Project first exports electricity to the grid under the Power Purchase Agreement.

"Construction Period" means the period from the Effective Date to the Commercial Operation Date.

"Final Maturity Date" means 15 April 2033.

"First Repayment Date" means the first Quarter Date falling 12 months after the Effective Date.

"Quarter Date" means each of 31 March, 30 June, 30 September and 31 December.

"Security Documents" means the documents listed in Schedule 5 (Security Documents).`,
      `2. THE FACILITY

2.1 The Effective Date shall be 1 March 2026.

2.2 The Lender makes available to the Borrower a senior term loan facility in an aggregate amount of R150,000,000 (one hundred and fifty million Rand).

2.3 The Facility is made available in two tranches: Tranche A in an amount of R110,000,000 and Tranche B in an amount of R40,000,000.

3. INTEREST

3.1 The rate of interest on each Loan is the aggregate of JIBAR and the Margin.

3.2 The Margin is 2.85 per cent per annum.

4. FEES

4.1 The Borrower shall pay a commitment fee of 0.75 per cent per annum on the undrawn amount of the Facility.`,
      `21. FINANCIAL COVENANTS

21.1 The ratio of Net Debt to EBITDA shall not exceed 3.50:1 on any Test Date.

21.2 The Debt Service Cover Ratio for each Calculation Period shall not be less than 1.25:1, provided that during the Construction Period it shall not be less than 1.10:1.

22. SECURITY

22.1 The obligations of the Borrower shall be secured as set out in the Security Documents.

40. GOVERNING LAW

40.1 This Agreement is governed by the laws of the Republic of South Africa.`,
    ],
  },
  {
    id: 'am1',
    name: 'Amendment Agreement No. 1',
    short: 'Amendment 1',
    type: 'Amendment',
    from: 'R. Hartley, Hartley Mbeki Attorneys (client’s law firm)',
    via: 'Outlook email',
    receivedAt: '2026-04-16T11:30:00',
    standing: 'Signed amendment, dated 14 Apr 2026',
    pages: [
      `AMENDMENT AGREEMENT No. 1

to the Senior Term Loan Facility Agreement dated 27 February 2026 between Karoo Solar (Pty) Ltd and Aurora Bank Limited.

This Amendment is dated 14 April 2026.

1. BACKGROUND

1.1 The grid connection approval for the Project was not obtained by 1 March 2026.

1.2 The parties wish to move the Effective Date so that the Construction Period starts once that approval is in place.

2. DEFINITIONS

2.1 Terms defined in the Facility Agreement have the same meaning in this Amendment.`,
      `3. AMENDMENTS

3.1 With effect from the date of this Amendment, clause 2.1 of the Facility Agreement is replaced as follows: The Effective Date shall be 15 April 2026.

3.2 All other terms of the Facility Agreement remain in full force and effect.

4. COUNTERPARTS

4.1 This Amendment may be signed in any number of counterparts.

Signed for the Borrower: L. Moyo, Chief Financial Officer
Signed for the Lender: authorised signatories, Aurora Bank Limited`,
    ],
  },
  {
    id: 'sch2',
    name: 'Schedule 2 Repayment Profile',
    short: 'Schedule 2',
    type: 'Schedule',
    from: 'T. Nkosi (deal manager)',
    via: 'Upload',
    receivedAt: '2026-04-16T15:02:00',
    standing: 'Unsigned internal draft, dated 30 Jan 2026',
    pages: [
      `SCHEDULE 2
REPAYMENT PROFILE

Prepared by Aurora Debt Structuring. Version 2, 30 January 2026.

1. Tranche A amortises in 24 equal quarterly instalments, the first falling on the First Repayment Date.

2. Tranche B: R50,000,000, repayable in a single bullet on the Final Maturity Date.

3. Indicative instalment table (Tranche A):

   Instalment 1     Q2 2027     R4,583,333
   Instalment 2     Q3 2027     R4,583,333
   Instalment 3     Q4 2027     R4,583,333
   ...
   Instalment 24    Q1 2033     R4,583,341`,
    ],
  },
  {
    id: 'credit',
    name: 'Credit approval memo',
    short: 'Credit memo',
    type: 'Internal',
    from: 'Aurora credit system (N. Botha, credit analyst)',
    via: 'Internal system',
    receivedAt: '2026-02-20T16:40:00',
    standing: 'Internal credit record, dated 20 Feb 2026',
    pages: [
      `AURORA BANK LIMITED
CREDIT APPROVAL MEMO

Reference: CR-2026-0218
Date: 20 February 2026
Borrower: Karoo Solar (Pty) Ltd (2019/041122/07)

1. Approved facility: senior term loan of R140,000,000.

2. Approved margin range: JIBAR plus 2.60% to 3.10%.

3. Covenants: Net Debt to EBITDA not above 3.5x. DSCR not below 1.25x, or 1.10x during construction.

4. Security required: cession and pledge of the Borrower's shares and project accounts.

5. KYC completed 28 December 2025 and valid for 12 months.`,
    ],
  },
  {
    id: 'cipc',
    name: 'CIPC company record',
    short: 'CIPC record',
    type: 'External',
    from: 'CIPC (Companies and Intellectual Property Commission)',
    via: 'External system',
    receivedAt: '2026-11-28T08:05:00',
    standing: 'Official CIPC record, pulled today',
    pages: [
      `COMPANIES AND INTELLECTUAL PROPERTY COMMISSION
Company record (extract)

Enterprise name: KAROO SOLAR (PTY) LTD
Registration number: 2019/041122/07
Enterprise type: Private company
Status: In business
Registration date: 3 May 2019

Directors: A. van Wyk, L. Moyo, M. Dlamini`,
    ],
  },
  {
    id: 'afs',
    name: 'Audited annual financial statements 2025 (extract)',
    short: 'AFS 2025',
    type: 'Financials',
    from: 'L. Moyo, CFO, Karoo Solar',
    via: 'Outlook email',
    receivedAt: '2026-03-05T08:47:00',
    standing: 'Audited statements, year ended 30 Jun 2025',
    pages: [
      `KAROO SOLAR (PTY) LTD
AUDITED ANNUAL FINANCIAL STATEMENTS
for the year ended 30 June 2025 (extract)

Statement of profit or loss
Revenue                          R 31.4m
EBITDA                           R 14.6m
Profit after tax                 R  6.1m`,
      `Statement of financial position (extract)
Interest-bearing borrowings      R 44.0m
Cash and cash equivalents        R  5.8m

Note 14: Net debt at 30 June 2025 was R38.2m, giving Net Debt to EBITDA of 2.6 times.

The auditors expressed an unqualified opinion on these financial statements.`,
    ],
  },
];

const src = (docId: string, page: number, quote: string, clause?: string) => ({ docId, page, quote, clause });

const fields: Field[] = [
  {
    id: 'borrower', label: 'Borrower', group: 'Parties', status: 'resolved', confidence: 0.99,
    candidates: [{ value: 'Karoo Solar (Pty) Ltd', source: src('fa', 1, 'KAROO SOLAR (PTY) LTD, a private company incorporated in South Africa', 'Parties') }],
    aiPick: 0, rationale: 'Named as the Borrower in the parties clause. Matches the CIPC record.',
  },
  {
    id: 'regNo', label: 'Reg. number', group: 'Parties', status: 'resolved', confidence: 0.99,
    candidates: [{ value: '2019/041122/07', source: src('fa', 1, 'with registration number 2019/041122/07', 'Parties') }],
    aiPick: 0, rationale: 'Stated in the parties clause. Matches the CIPC record.',
  },
  {
    id: 'lender', label: 'Lender', group: 'Parties', status: 'resolved', confidence: 0.99,
    candidates: [{ value: 'Aurora Bank Limited', source: src('fa', 1, 'AURORA BANK LIMITED, acting through its Corporate and Investment Banking division', 'Parties') }],
    aiPick: 0, rationale: 'Named as the Lender in the parties clause.',
  },
  {
    id: 'facility', label: 'Facility amount', group: 'Amounts', status: 'resolved', confidence: 0.97,
    candidates: [{ value: 'R150,000,000', source: src('fa', 3, 'a senior term loan facility in an aggregate amount of R150,000,000', '2.2') }],
    aiPick: 0, rationale: 'Stated once in clause 2.2. Not changed by Amendment 1. Note: credit approved R140m (see checks).',
  },
  {
    id: 'trancheA', label: 'Tranche A', group: 'Amounts', status: 'resolved', confidence: 0.95,
    candidates: [{ value: 'R110,000,000', source: src('fa', 3, 'Tranche A in an amount of R110,000,000', '2.3') }],
    aiPick: 0, rationale: 'Stated in clause 2.3. Schedule 2 does not give a Tranche A total.',
  },
  {
    id: 'trancheB', label: 'Tranche B', group: 'Amounts', status: 'conflict', confidence: 0.58,
    candidates: [
      { value: 'R40,000,000', source: src('fa', 3, 'Tranche B in an amount of R40,000,000', '2.3') },
      { value: 'R50,000,000', source: src('sch2', 1, 'Tranche B: R50,000,000, repayable in a single bullet on the Final Maturity Date.', 'item 2') },
    ],
    aiPick: 1,
    rationale: 'Picked Schedule 2 because a repayment schedule usually gives the more detailed tranche split. Low confidence: the two documents disagree, and Tranche A (R110m) plus R50m would be R160m, more than the R150m facility.',
  },
  {
    id: 'effectiveDate', label: 'Effective date', group: 'Dates', status: 'conflict', confidence: 0.91,
    candidates: [
      { value: '1 Mar 2026', source: src('fa', 3, 'The Effective Date shall be 1 March 2026.', '2.1') },
      { value: '15 Apr 2026', source: src('am1', 2, 'clause 2.1 of the Facility Agreement is replaced as follows: The Effective Date shall be 15 April 2026.', '3.1') },
    ],
    aiPick: 1,
    rationale: 'Amendment 1 is later (14 Apr 2026) and expressly replaces clause 2.1 of the Facility Agreement.',
  },
  {
    id: 'maturity', label: 'Final maturity', group: 'Dates', status: 'resolved', confidence: 0.96,
    candidates: [{ value: '15 Apr 2033', source: src('fa', 2, '"Final Maturity Date" means 15 April 2033.', '1.1') }],
    aiPick: 0, rationale: 'Fixed date in the definitions. Not changed by Amendment 1.',
  },
  {
    id: 'firstRepayment', label: 'First repayment', group: 'Dates', status: 'needs_review', confidence: 0.62,
    candidates: [{ value: '30 Jun 2027', source: src('fa', 2, '"First Repayment Date" means the first Quarter Date falling 12 months after the Effective Date.', '1.1') }],
    aiPick: 0,
    rationale: 'Not stated as a date. Worked out as the first Quarter Date after 15 Apr 2027 (12 months after the amended Effective Date). Schedule 2 only says "Q2 2027". If the Effective Date is wrong, this is wrong too.',
  },
  {
    id: 'margin', label: 'Margin', group: 'Pricing', status: 'resolved', confidence: 0.97,
    candidates: [{ value: 'JIBAR + 2.85%', source: src('fa', 3, 'The Margin is 2.85 per cent per annum.', '3.2') }],
    aiPick: 0, rationale: 'Clause 3.1 sets the rate as JIBAR plus the Margin; clause 3.2 sets the Margin.',
  },
  {
    id: 'commitmentFee', label: 'Commitment fee', group: 'Pricing', status: 'resolved', confidence: 0.95,
    candidates: [{ value: '0.75% p.a. on undrawn', source: src('fa', 3, 'a commitment fee of 0.75 per cent per annum on the undrawn amount of the Facility', '4.1') }],
    aiPick: 0, rationale: 'Stated in clause 4.1.',
  },
  {
    id: 'netDebt', label: 'Net debt / EBITDA', group: 'Covenants', status: 'resolved', confidence: 0.94,
    candidates: [{ value: 'Max 3.50x', source: src('fa', 4, 'The ratio of Net Debt to EBITDA shall not exceed 3.50:1 on any Test Date.', '21.1') }],
    aiPick: 0, rationale: 'Stated in clause 21.1. Matches the credit approval.',
  },
  {
    id: 'dscr', label: 'DSCR', group: 'Covenants', status: 'needs_review', confidence: 0.6,
    candidates: [{ value: 'Min 1.25x', source: src('fa', 4, 'The Debt Service Cover Ratio for each Calculation Period shall not be less than 1.25:1, provided that during the Construction Period it shall not be less than 1.10:1.', '21.2') }],
    aiPick: 0,
    rationale: 'Clause 21.2 sets two levels: 1.25x normally and 1.10x during construction. The system of record holds one value, so I picked 1.25x. Check whether the construction level should be captured too.',
  },
  {
    id: 'security', label: 'Security', group: 'Other', status: 'missing', confidence: 0,
    candidates: [],
    rationale: 'Clause 22.1 refers to the Security Documents, but none of the selected files is a security document.',
    lookedAt: src('fa', 4, 'The obligations of the Borrower shall be secured as set out in the Security Documents.', '22.1'),
    missingHint: 'Usually a Cession and Pledge Agreement (the credit memo asks for a cession and pledge of shares and project accounts). Request it from R. Hartley at Hartley Mbeki Attorneys.',
  },
  {
    id: 'governingLaw', label: 'Governing law', group: 'Other', status: 'resolved', confidence: 0.99,
    candidates: [{ value: 'South Africa', source: src('fa', 4, 'This Agreement is governed by the laws of the Republic of South Africa.', '40.1') }],
    aiPick: 0, rationale: 'Stated in clause 40.1.',
  },
];

const checks: Check[] = [
  {
    id: 'cipcName', label: 'Name and reg. number match CIPC record', result: 'pass',
    detail: 'KAROO SOLAR (PTY) LTD, 2019/041122/07, status "In business".',
    fieldIds: ['borrower', 'regNo'], source: src('cipc', 1, 'Registration number: 2019/041122/07'),
  },
  {
    id: 'creditAmount', label: 'Facility R150m vs credit approval R140m', result: 'warn',
    detail: 'The agreement is R10m above the amount credit approved on 20 Feb 2026. Confirm a revised approval exists before sending for review.',
    fieldIds: ['facility'], source: src('credit', 1, 'Approved facility: senior term loan of R140,000,000.'),
  },
  {
    id: 'marginRange', label: 'Margin within approved range', result: 'pass',
    detail: '2.85% is inside the approved 2.60% to 3.10%.',
    fieldIds: ['margin'], source: src('credit', 1, 'Approved margin range: JIBAR plus 2.60% to 3.10%.'),
  },
  {
    id: 'leverage', label: 'Opening leverage inside covenant', result: 'pass',
    detail: 'Audited Net Debt to EBITDA is 2.6x at 30 Jun 2025, below the 3.50x maximum.',
    fieldIds: ['netDebt'], source: src('afs', 2, 'Net debt at 30 June 2025 was R38.2m, giving Net Debt to EBITDA of 2.6 times.'),
  },
  {
    id: 'kyc', label: 'KYC expires in 30 days', result: 'warn',
    detail: 'KYC was completed 28 Dec 2025 and is valid for 12 months, so it expires 28 Dec 2026. Refresh it before first drawdown.',
    fieldIds: [], source: src('credit', 1, 'KYC completed 28 December 2025 and valid for 12 months.'),
  },
];

export const karoo: DealData = {
  id: 'AUR-2026-0412',
  name: 'Karoo Solar (Pty) Ltd',
  facility: 'Senior term loan',
  amount: 'R150m',
  dealManager: 'T. Nkosi',
  teamLead: 'S. Pillay',
  fields,
  docs,
  checks,
  people: [
    { name: 'L. Moyo', role: 'Chief Financial Officer', org: 'Karoo Solar', email: 'l.moyo@karoosolar.example' },
    { name: 'R. Hartley', role: 'Client’s lawyer', org: 'Hartley Mbeki Attorneys', email: 'r.hartley@hartleymbeki.example' },
    { name: 'N. Botha', role: 'Credit analyst', org: 'Aurora Bank' },
    { name: 'T. Nkosi', role: 'Deal manager', org: 'Aurora Bank' },
    { name: 'S. Pillay', role: 'Team lead', org: 'Aurora Bank' },
  ],
  timeline: [
    { at: '2026-02-20T16:40:00', text: 'Credit approved R140m (CR-2026-0218)' },
    { at: '2026-02-27T12:00:00', text: 'Facility Agreement signed' },
    { at: '2026-03-02T09:14:00', text: 'Facility Agreement received from Hartley Mbeki Attorneys' },
    { at: '2026-03-05T08:47:00', text: 'Audited AFS 2025 received from L. Moyo' },
    { at: '2026-04-16T11:30:00', text: 'Amendment No. 1 received (Effective Date moved)' },
    { at: '2026-04-16T15:02:00', text: 'Schedule 2 uploaded by T. Nkosi' },
    { at: '2026-11-28T08:05:00', text: 'AI extraction finished: 15 fields, 2 conflicts, 1 missing' },
  ],
  // The security documents belong to the Security field; the Documents tab lists them from there, so they are not repeated here.
  outstandingDocs: [
    { id: 'boardRes', name: 'Board resolution', why: 'Proof that the borrower’s board approved taking on the facility. The bank needs it before first drawdown.', ask: 'L. Moyo (CFO), Karoo Solar' },
    { id: 'feeLetter', name: 'Signed fee letter', why: 'Sets the fees agreed outside the Facility Agreement. Not in the pack.', ask: 'R. Hartley, Hartley Mbeki Attorneys' },
  ],
  notes: [
    'CFO prefers email over calls. Copy R. Hartley on anything legal.',
    'Quarterly covenant reports come via their auditors, usually in the last week of the 45-day window.',
  ],
};
