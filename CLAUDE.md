# Aurora review prototype

React + Vite + TypeScript + Tailwind. No backend. A deal manager reviews AI-extracted loan fields, and a team lead approves them. All data is invented.

## Commands

- `npm run dev`: dev server on :5173
- `npm test`: vitest, `src/rules.test.ts`
- `npm run build`: `tsc -b` plus the Vite build. Run it before calling anything done.

## Where things are

- `src/types.ts`: the extraction agent's output contract. Start here.
- `src/mockApi.ts`: the only data access for components. Keep it that way, so a real API can replace this one file.
- `src/store.ts`: pure review rules and localStorage. New rules go here, with a test in `rules.test.ts`, not in components.
- `src/data/karoo.ts`: the one fully worked deal. Every `quote` must appear word for word in its page text. A test enforces this.
- `src/screens/`, `src/components/`: UI. `components/workspace.ts` holds the shared workspace state.
- `NOTES.md`: assumptions and key decisions. If a change alters behaviour described there, update it.

## Rules

- The AI proposes; a person decides. Nothing is approved without an explicit click, and overrides need a reason.
- Keep the two-pane layout (field list, document). Field detail opens inside the row.
- Every number, name and firm in sample data is invented. Don't use real firms.
