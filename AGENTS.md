# AGENTS.md

## Current state

- Initial Vite + React + TypeScript web/PWA scaffold for Pedimany.
- Entry point: `src/main.tsx`; root component: `src/App.tsx`.
- PWA powered by `vite-plugin-pwa` with manifest, icons in `public/icons/` and generated service worker (`dist/sw.js` on build).
- Brand identity tokens in `src/styles/tokens.css`; brand assets in `public/brand/`.
- Consumes the REST API from the separate repository `kenshimota/api-pedimany` under `/api/v1`.
- API base URL and dev proxy configured via `.env` (`VITE_API_BASE_URL`, `VITE_API_PROXY_TARGET`); `.env.example` documents them.
- CI/CD in `.github/workflows/ci.yml`: tests on PR/push with `npm run verify`; tag deploy builds the `pedimany-web` Docker image with `VITE_API_BASE_URL=/`, recreates the container on `127.0.0.1:3005:80` in network `strixcryptoapp`, and checks `/`. Production domain `pedimany.strixcryptoapp.site` proxies `/api` to the API and other routes to this frontend.
- Commands: `npm install`, `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm run format`, `npm run format:check`, `npm test`, `npm run icons:generate`, `npm run verify`.

## Project conventions

- Stack: Vite, React, TypeScript and PWA (`vite-plugin-pwa`), tested with Vitest and Testing Library.
- No file may exceed 300 lines.
- No function may exceed 100 lines; split its responsibilities if it does.
- Every function and React component must have JSDoc comments (`/** ... */`), except closures.
- Format every edited `*.ts` and `*.tsx` file with Prettier. Only `*.ts`/`*.tsx` files are formatted; do not apply formatting to other file types.
- Document functions reused across multiple project sections in the repository wiki, in addition to their inline JSDoc.
- Keep secrets out of the repository; never commit `.env` files, tokens or credentials. Validate and sanitize input before calling the API, and never log tokens, authorization headers, client data or payment details.
- Do not leave default Vite template assets or copy third-party brand resources; Pedimany brand assets are original and live in `public/brand/`.

## Domain

- Web/PWA app for manicure appointments: schedule appointments, track clients, and track whether a rendered service has been fully paid.
- Multi-store business: each manicurist belongs to one store, one store has many manicurists, and a client user can be a client of multiple stores. Scope operational screens by store; do not assume a single store per user.
- A service that was issued but not fully paid blocks starting an issue until the user confirms it is OK to start.
- The user must read the issues to be implemented before work begins.

## Agents and skills

- Primary agent `product-manager`; subagents `developer`, `refactor`, `security-auditor` (defined in `.opencode/agents/`).
- Skills in `.opencode/skills/`: `create-issue` (local issue history), `upload-issue` (publish with `gh`), `development-flow` (labels and PR lifecycle), `document-reusable-functions` (document widely reused functions in the repository wiki), `deploy-contabo` (X.Y.Z tags 0-99, Docker build and deploy on contabo).

## Issue and development flow

- Create issues in status `to-do`; keep local drafts in `docs/issues/` as web app change history and publish them to GitHub with `gh` so the user can read them.
- Do not delegate an issue to the development flow (do not invoke `developer`, `refactor`, or `security-auditor`, change labels, create branches, or open PRs) until the user confirms they read the issue and explicitly authorize starting. `developer` then moves it to `doing`.
- After `developer`, `refactor` cleans up; then `security-auditor` gives approval or rejection.
- After security approval, open a PR targeting the protected `dev` branch, leave the PR unapproved, and move the issue to `reviewer`.
- Only the user can approve changes and move the issue to `completed`.
