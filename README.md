# Aurora Bank: deal review prototype

A clickable prototype of the screen a deal manager uses to review and approve the details an AI agent extracted from a loan deal's documents. Built to show deal managers and get feedback on the UI and UX.

All deals, people, firms, figures and documents are invented.

**Live demo:** https://ngarb.github.io/aurora-review/

## Run it

```bash
npm install
npm run dev      # opens on http://localhost:5173
npm test         # rule tests (vitest)
npm run build    # type-check and production build
```

Needs Node 20 or newer. No backend. Changes are saved in the browser (localStorage), so they survive a refresh. **Reset demo** (top bar) restores the sample data.

## 2-minute demo script

**Deal manager (T. Nkosi)**

1. **My deals.** Six deals in different states. Open **Karoo Solar**. (Any other row explains that only Karoo has full sample data.) The deal opens on an overview: 6 fields need you, 9 are ready to confirm.
2. **Effective date** (Dates). Two documents disagree. The viewer jumps to Amendment 1, clause 3.1, with the sentence highlighted. Click **1 Mar 2026**: the viewer flips to the Facility Agreement, clause 2.1. The AI's reason: the amendment is later and replaces clause 2.1. Click **Accept 15 Apr 2026**. The next field that needs you opens by itself.
3. **First repayment** and **DSCR**: the AI is not sure and says why. Accept each.
4. **Security** is missing. The row says why, where it is usually found, and who to ask. **Mark as outstanding**.
5. **Facility amount** carries a warning: "Facility R150m vs credit approval R140m". Type a note for the team lead, e.g. "Credit approved a R10m increase on 3 Apr; memo pending", **Acknowledge**, then **Accept R150,000,000**.
6. **Tranche B.** The AI picked R50m from Schedule 2, at 58%. Note the label under it: *unsigned internal draft*. Click **R40,000,000** (Facility Agreement 2.3, signed). It asks why not the AI pick: "Tranche A R110m + Tranche B must equal the R150m facility". **Use R40,000,000**.
7. Press **Confirm N ready** on each group header. The count line reads 15 done.
8. **Send for review** opens a "Before you send" checklist. Acknowledge the KYC warning with a note, **Mark as requested** on the two documents still to come, then **Send for review**.

**Team lead (S. Pillay)**

9. Click **S. Pillay** in the top bar. Only 5 of 15 fields show: the conflicts, low-confidence and missing ones, and anything the deal manager changed. **Agree** Tranche B, Effective date, First repayment and Security. On **DSCR**, **Send back** with "Capture the 1.10x construction-period level too". **Return to deal manager**.
10. Click **T. Nkosi** (it shows a waiting badge). DSCR carries the comment. **Enter a value manually instead**: "Min 1.25x (1.10x during construction)", with a reason. **Resend for review**.
11. **S. Pillay** again. Earlier agreements still stand; only DSCR is new. **Agree**, then **Approve & submit**. Sign off each warning by name, check the 15 values, and submit. You get a reference number (e.g. SOR-88155).
12. **Draft deal confirmation** (now unlocked). Edit if you like, **Send…**, **Yes, send**. It's logged in **Deal info & timeline**.

**Optional and reset**

13. **My deals → New deal → Connect Outlook**, search "Thaba Wind", tick attachments, **Parse N documents**, and read the extraction summary: what was found, and what is still open, why, and where to find it. **Back to my deals** shows it as a Draft.
14. **Reset demo** (top bar).

## Code map

```
src/
  types.ts          the extraction agent's output contract: every value carries its source
  data/             invented sample data (Karoo Solar documents, fields, checks; other deals; mailbox)
  mockApi.ts        the only way the UI reads or changes data; async, ~300 ms fake latency
  store.ts          review state, pure rules (what's left, what the team lead sees), localStorage
  rules.test.ts     tests for those rules, plus "every quoted sentence really is on its page"
  screens/          Landing, Workspace, NewDeal
  components/       FieldList, DocumentViewer, FieldDetail, CheckRow (in ChecksPanel), EmailDraft, InfoTabs, AppBar, ui
NOTES.md            the submission note
```

Swap `mockApi.ts` for real API calls and the screens don't change.
