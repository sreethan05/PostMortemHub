# Handoff Ledger

## Project status
PostMortem Hub is a MERN incident tracking MVP. The local development servers run on ports 4000 (API) and 5173 (client), with MongoDB on 27017.

## Public source audit completed
- Checked all three seeded examples against their linked primary postmortems and recorded factual coverage, UTC milestones, analytics duration basis, and source caveats in `PUBLIC_POSTMORTEM_AUDIT.md`.
- Public incident records now carry impact and contributing-factor fields in addition to the description, cause, recovery/follow-up, timeline, and source URL.
- Summaries preserve uncertainty in Cloudflare's 2023 explanation of the utility-transformer fault and distinguish service restoration from formal closure where the source provides both.
- Re-seeded MongoDB; authenticated API checks confirmed all three records expose impact, contributing factors, source links, and detailed timelines.
- `npm test`: all 13 tests pass. `npm run build --workspace client`: production build passes. `git diff --check`: clean.
- Codex CLI review was attempted, but the local review subprocess could not run Git commands under its command policy; the changed files were reviewed manually and verified by the test/build/API checks above.

## Implemented
- JWT login with engineer/admin roles, validation, incident CRUD, timeline updates, resolution cause/fix requirements, and similar-incident keyword matching.
- Three source-linked, read-only public postmortem examples from Cloudflare and GitHub. Workspace metrics exclude these public references.
- Search and filters, responsive dashboard, incident detail drawer, and Markdown postmortem export.
- Local JSON importer for optional private workspace data. The user asked to seed only public examples; no private records were supplied or fabricated.
- Docker Compose for MongoDB, setup documentation, and GitHub Actions checks.

## Verification completed
- `npm test`: 13 passing tests (4 similarity tests and 9 client/API/search/analytics tests).
- `npm run build --workspace client`: production build passes.
- `npm audit --omit=dev`: zero vulnerabilities.
- MongoDB/API workflow smoke: health and auth, invalid input, public source and read-only rules, pagination, create/assignment/timeline, resolution guard and success, similarity endpoint, engineer/admin delete permissions, and workspace-only metrics all passed. Temporary test incidents were deleted.
- Browser workflow verified incident creation, keyword search, opening a public report, and displaying per-incident analytics.
- Similarity matching now ignores generic incident terms and requires at least two shared meaningful keywords, reducing false related-report counts.
- Client loaded at `http://localhost:5173` and displayed three public reports.

## Current UI direction
The dashboard follows the supplied Meta developer portal visual reference: dark masthead, white workspace, gray search panel, blue actions, and simple metric cards. The screen was trimmed to one search field, three metrics, and the incident table. Incident details include elapsed time, timeline-entry count, and up to three related resolved keyword matches. Product branding and content remain original to PostMortem Hub.

## Outstanding assessment requirement
Code0 use has not been recorded. Do not claim Code0 activities until the extension has actually been used and independently verified. Add 3–5 real activities to `CODE0_WORKLOG.md` before submission.

## Repository
Public repository: https://github.com/sreethan05/PostMortemHub
