# Notes: Aurora Bank deal review prototype

## The problem

From our conversation: 40 deal managers, about 2,500 deals a year, around 40 fields a deal. The slowest step is reading the pack several times to work out each value (about 180 minutes a deal), because an amendment can override the original agreement. A team lead then checks the terms (about 30 minutes).

So the UI has two jobs:

- **Faster.** Every value arrives with the sentence it came from, so nobody rereads the pack, and the team lead checks only what's worth checking.
- **Safer.** The expensive failure is a wrong value in the system of record. A mis-captured date, margin or covenant means wrong billing, a missed covenant breach or an audit finding. The AI itself can also be wrong. So the UI surfaces conflicts and mismatches instead of hiding them, and nothing is captured without a person deciding. We didn't cover error rates in our conversation. The first things I'd ask for are today's error rate and what one mis-capture costs.

## Assumptions

- **Scope: the deal manager's experience.** The brief asks for the UI that helps the deal manager perform the review, so most of the time went into the deal workspace. The backend is mocked behind one file (`src/mockApi.ts`), so a real API replaces that file and nothing else. The team lead's sign-off is in, but a team-lead queue across deals is not.
- **The process:**

  ```
  My deals ─► New deal: connect Outlook / SharePoint (or upload)
                 ─► search by person, email or subject ─► tick the attachments ─► Parse
           ─► Deal workspace: resolve every field against its source ─► Send for review
           ─► Team lead approves ─► Submit to system of record ─► Draft client email
  ```

  A deal manager sees all their deals on the landing page and works each one from its own workspace.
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

## What the UI relies on

"Confirm N ready" in one click and the team lead seeing 5 of 15 fields are only safe if "ready" really means right. So that gets measured, not assumed: per-field accuracy against a golden set of past deals before a field group can be batch-confirmed, and every quote checked word for word against its document (`rules.test.ts` runs this on the sample data). Every override and its reason is kept, and in production that history becomes both the audit trail and the next eval set.

## What I'd improve with more time

- **Real PDFs** with highlights from bounding boxes (e.g. PDF.js).
- **Real sources and agent:** Outlook and SharePoint through Microsoft Graph; the extraction agent behind `mockApi`.
- **A team-lead queue** across deals, ordered by risk.
- **Usability sessions with 3 to 5 deal managers.** First questions:
  - Do they trust "Confirm N ready", or open every field anyway?
  - Is 5 of 15 the right cut for the team lead?
  - On a conflict, are the quotes enough, or do they want both documents side by side?
- Site navigation: pagination on the deals page, filter by client/urgency, hide when complete, date range search.
- **Insights, cut by who acts on them:**
  - **Deal manager:** my deals, my time per deal against the 180-minute baseline, and what I'm waiting on.
  - **Team lead:** send-back rate by field group, approvals given within seconds of opening (worth a second look), and deals waiting for me.
  - **Head of operations:** value by lever. Mistakes caught come first, then growth without hiring, cycle time and time saved, each in rand with the working shown and the running cost taken off.
  - **AI platform** (IT, risk and the Wonderful team): which model runs each step, tokens and cost per deal, response time, accuracy per field group against its bar, and each prompt or model change with its eval results before it ships. That's the model governance a bank's risk team will ask for, and it gives the running cost that comes off the value figure.
