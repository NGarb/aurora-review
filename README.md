# Aurora Bank: deal review prototype

A clickable prototype where a deal manager reviews AI-extracted loan fields and a team lead approves them. All data is invented.

- **Live demo:** https://ngarb.github.io/aurora-review/ (click **How to demo** on the first screen)
- **Assumptions and decisions:** [NOTES.md](NOTES.md)

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test
```

No backend. Progress is saved in the browser; **Reset demo** clears it.

## How it's built

- **`src/types.ts`** is the contract, shaped like the extraction agent's output: every candidate value carries its source (document, page, clause, exact quote), plus the AI's pick, confidence and reason.
- **`src/mockApi.ts`** is the only data access. Swap it for real API calls and the screens don't change.
- **`src/store.ts`** holds the review rules as pure functions (what's open, when you can send, what the team lead sees), tested in `src/rules.test.ts`. A test also checks every quote appears word for word on its page.

Faked: the agent itself (fields are pre-written in `src/data/`), PDFs (shown as text), Outlook and SharePoint. Only Karoo Solar has full data.
