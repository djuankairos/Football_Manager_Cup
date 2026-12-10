<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Football Manager Cup: secrets and private data

- Keep Supabase secret keys, `FMC_PIN_HASH`, `FMC_SESSION_SECRET`, and any future credentials in local environment files such as `.env.local`; never put real values in source code, chat, screenshots, logs, or Git.
- Keep `.env.example` limited to variable names and safe placeholders. `.env.local` and other environment files stay ignored.
- Do not commit private tournament exports, local database state, credential files, backups, or logs unless the user explicitly asks to share a specific artifact.
- Before staging or pushing, check Git status and confirm sensitive files are ignored; inspect filenames and ignore rules without printing secret values.
