# Working on Traction

- Start with `BACKLOG.md` for what's next and `docs/product.md` for how the app should behave and why.
- Work on a branch. Before pushing, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`.
- Rules live in `lib/` with tests. Screens in `components/` stay thin.
- Pages are built ahead of time, so don't read the clock or browser storage while rendering. Use the values from `useApp()`.
- Next.js keeps the last screen mounted but hidden when you change pages. Don't style by checking what's on the page.
- This repo is public. Never commit anyone's real to-dos, keys or `.env` files.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
