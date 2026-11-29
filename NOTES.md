# Notes: Aurora Bank deal review prototype

## The problem

From our conversation: 40 deal managers, about 2,500 deals a year, around 40 fields a deal. The slowest step is reading the pack several times to work out each value (about 180 minutes a deal), because an amendment can override the original agreement. A team lead then checks the terms (about 30 minutes). Estimated saving: about R2,600 a deal, roughly R6.5m a year.

So the UI has two jobs: **cut the reading** (every value arrives with the sentence it came from) and **cut the checking** (the team lead sees only what's worth checking).

## Assumptions

- **The agent's output:** each field has one or more candidate values, each with its source (document, page, clause, exact quote), plus a status, a confidence and a plain-language reason. That contract is `src/types.ts`.
- **Documents are already parsed into text.** The viewer shows page-like text, not the PDF.
- **15 of the ~40 fields**, chosen to cover each review moment: a clear value, a conflict the AI gets right, one it gets wrong, a derived date, an ambiguous covenant and a missing field.
- **Two roles,** deal manager (maker) and team lead (checker), switched in the top bar. The brief has the deal manager approve; I added the team lead's existing check as the final sign-off, so the deal manager decides every value and the team lead approves it.
- **All data is invented:** Karoo Solar, every firm, person, number and clause.

## Key decisions

1. **Evidence beside every value.** Fields on the left, the document large on the right. Opening a field jumps the document to the exact sentence, highlighted. On a conflict, clicking the other value flips to its source. The deal manager checks a sentence instead of re-reading the pack. *(The 180 minutes.)*
2. **Doubts first.** The deal opens on "6 need you, 9 ready". Each doubt sits in the value itself ("R40m or R50m?") with a one-line reason. Ready fields are confirmed with one click per group.
3. **The AI suggests; a person decides.** Nothing counts until someone clicks, and overriding needs a reason. Tranche B shows why: the AI prefers Schedule 2 (R50m), but the candidate shows it is an unsigned draft, and A + B must equal R150m. The right answer is R40m.
4. **Missing means "why, and where to look".** Security points at clause 22.1, says where it's usually found and who to ask, and feeds the outstanding-items email.
5. **Checks against other systems, on the field they affect.** The credit memo, CIPC record and financials drive checks. "Facility R150m vs credit approval R140m" sits on the facility amount row and needs a note before sending.
6. **Maker-checker with a filtered view.** The team lead sees 5 of 15 fields (anything uncertain or changed) plus every warning, and signs each off by name. A send-back reopens just that field; earlier agreements stand. *(The 30 minutes.)*
7. **The client email uses the decided values.** "Outstanding items" works any time. "Deal confirmation" unlocks only after approval, so it never states unapproved terms.
8. **One seam to the backend.** `mockApi.ts` is the only data access, shaped like a real client. Replace that file and the screens don't change. The review rules are pure functions in `store.ts`, with tests.

## Underneath: how we'd know it's ready for production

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
