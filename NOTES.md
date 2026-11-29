# Notes: Aurora Bank deal review prototype

## The problem

From our conversation: 40 deal managers, about 2,500 deals a year, around 40 fields a deal. The slowest step is reading the pack several times to work out each value (about 180 minutes a deal), because an amendment can override the original agreement. A team lead then checks the terms (about 30 minutes).

So the UI has two jobs: **cut the reading** (every value arrives with the sentence it came from) and **cut the checking** (the team lead sees only what's worth checking).

## Assumptions

- **The agent's output:** each field has one or more candidate values, each with its source (document, page, clause, exact quote), plus a status, a confidence and a plain-language reason. That contract is `src/types.ts`.
- **Documents are already parsed into text.** The viewer shows page-like text, not the PDF.
- **15 of the ~40 fields**, chosen to cover each review moment: a clear value, a conflict the AI gets right, one it gets wrong, a derived date, an ambiguous covenant and a missing field.
- **Two roles,** deal manager (maker) and team lead (checker), switched in the top bar. The brief has the deal manager approve; I added the team lead's existing check as the final sign-off, so the deal manager decides every value and the team lead approves it.
- **All data is invented:** Karoo Solar, every firm, person, number and clause.
- Documents come from Outlook and SharePoint and are bundled for the deal manager. After parsing it shows what it found and what's still open, and why (clickable in the prototype, not connected).
- New fields are added in the extraction schema (backend), not in the UI.
- Only Karoo Solar has full data.

## Key decisions

1. Specifically designed to surface and address where and how AI could go wrong instead of silently assuming.
   1. Example: Tranche B field. The AI picks R50m from Schedule 2 which is an unsigned internal draft, and A + B wouldn't add up to the facility. The deal manager can see this and switch to R40m from the signed Facility Agreement.
   2. Each value shows which document it came from and what kind of document it is.
   3. Overriding needs a reason, which can be used later as eval data.
   4. If something isn't in the documents it says so, points to the clause that refers to it and who to ask, rather than guessing.
2. Every value can be checked against its source. Two panes - fields on the left, document on the right.
   1. Click a field and the document opens on the highlighted sentence.
   2. On a conflict you can switch between the documents.
   3. I tried three columns with a separate detail panel and it was too busy, so the detail opens in the row instead. The open row reads evidence (source, why), then any warning that needs a note, then the action; passed checks and history fold into one line at the bottom.
3. What needs a person comes first.
   1. Each field is needs you / ready / done, and the counts at the top filter the list. The list opens on "need you" (all fields if nothing needs you). A field with a warning (eg facility R150m vs credit approval R140m) needs you even if the AI read it correctly.
   2. Ready fields are confirmed one click per group.
4. Risks are signed off, not just noted.
   1. The credit memo, CIPC record and financials drive checks on the fields.
   2. The team lead sees the 5 fields worth checking plus every warning, signs each warning off by name, and a send back only reopens that field.
5. Actions are blocked until it's safe to do them.
   1. Send for review only unlocks once every field is decided, every warning has a note and outstanding documents are marked as requested. Anything not tied to one field (eg KYC expiry, outstanding documents) comes up in a "Before you send" checklist.
   2. Approve & submit only unlocks once the team lead has agreed each field and signed off each warning.
   3. The deal confirmation email only unlocks after approval, so it never states terms that weren't approved.

## How we'd know it's ready for production

The UI's two biggest bets, "Confirm N ready" in one click and the team lead seeing 5 of 15 fields, are only safe if "resolved" fields really are right. That is something to measure, not assume.

- **Golden set:** 50 to 100 completed deals, with the system of record as the right answer. Accuracy is measured per field, with the strictest bar on amounts and dates. A field group can be batch-confirmed only once it passes its bar. Until then it shows as "needs you".
- **Calibrated confidence:** the raw score (e.g. Tranche B's 58%) is tuned against the golden set before it decides what goes in "ready".
- **Grounding check on every value:** if the quote isn't found word for word in the parsed document, the field drops to "needs review". The quote test in `rules.test.ts` already runs this check on the sample data.
- **Overrides are free labels:** every change and its reason is kept per field (`HistoryEntry`). In production that history is the audit trail and the next eval set. A rising override rate on a field means the agent is drifting, for example on a new law firm's template.
- **Watch for rubber-stamping:** "Confirm ready" clicked seconds after opening, and a monthly spot check of approved deals against the system of record. If a bar breaks, that field group goes back to "needs you".
- **Safe to run:** hosted in Aurora's own cloud (POPIA, South Africa's data-protection law), logins through the bank's single sign-on, read-only access to Outlook and SharePoint, and a server-side audit trail. If the agent or the parser is down, deal managers capture by hand in the same screen.
- **Shadow first:** run on live deals alongside the manual process and compare the results before anyone relies on it.

## What I'd improve with more time

- **Real PDFs** with highlights from bounding boxes (e.g. PDF.js).
- **Real sources and agent:** Outlook and SharePoint through Microsoft Graph; the extraction agent behind `mockApi`.
- **A team-lead queue** across deals, ordered by risk.
- **Usability sessions with 3 to 5 deal managers.** First questions:
  - Do they trust "Confirm N ready", or open every field anyway?
  - Is 5 of 15 the right cut for the team lead?
  - On a conflict, are the quotes enough, or do they want both documents side by side?
- Site navigation: pagination on the deals page, filter by client/urgency, hide when complete, date range search.
- Usage and accuracy dashboard so that they can see their ROI.
