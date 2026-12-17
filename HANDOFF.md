# Handoff Ledger

## Project status

PostMortem Hub is a MERN incident-learning workspace for engineers and admins. The local API, React client, and MongoDB run on ports 4000, 5173, and 27017. The public repository is `https://github.com/sreethan05/PostMortemHub`.

## Implemented workflows

- JWT sign-in with Engineer and Admin roles.
- Create, search, filter, assign, investigate, resolve, reopen, and admin-delete workspace incidents.
- Require root cause and fix before resolving; record investigation and status changes in a timestamped timeline.
- Link an incident to a valid HTTPS GitHub issue or pull request; audit link changes and include the URL in Markdown postmortems.
- Search report fields, symptoms, root cause, fix, impact, and contributing factors through the MongoDB text index.
- Recommend resolved incidents using explainable keyword overlap, a same-service boost, and an 8% minimum score to suppress weak cross-service matches.
- Show resolution time, timeline entries, and related evidence for each incident.
- Show workspace-only metrics for open incidents, critical incidents, affected services, average resolution duration, and repeated normalized root causes.
- Keep three source-linked, read-only public case summaries separate from workspace records and metrics.
- Import sanitized local workspace records from JSON. Private records are not part of the public seed data.

## Latest iteration

- Added transparent similarity evidence and reduced incidental low-score suggestions.
- Added the optional GitHub code-work link with URL validation, timeline audit, and postmortem export.
- Added repeat-cause analytics and guards for invalid resolution durations and reopened incidents.
- Added explicit type/length validation for resolution notes, owner names, investigation updates, and JSON request bodies; the form uses matching character limits.
- Expanded the weighted MongoDB text index to include root cause, fix, impact, and contributing factors; added a careful index migration script.
- Fixed page-level horizontal scrolling on narrow screens while preserving the table's own horizontal scroll area.
- Added a repeatable local assessment demo in `docs/demo-walkthrough.md` and accurate Code0 activity notes in `CODE0_WORKLOG.md`.

## Verification completed on 2026-12-17

- `npm test`: 15 server tests and 9 client tests passed.
- `npm run build --workspace client`: production build passed.
- `npm audit --omit=dev`: zero vulnerabilities.
- `git diff --check`: passed; Git reported only line-ending normalization notices.
- Live MongoDB/API workflows passed for public read-only rules, malformed-body and field validation, incident creation, GitHub link audit, similarity filtering, root-cause/fix search, resolution guard and reopen behavior, repeat-cause metrics, and cleanup. Workspace metrics returned to baseline after test records were deleted.
- Browser workflow verified incident creation, similar-source evidence, status changes, investigation timeline, resolution guard, resolution analytics, root-cause/fix search, Markdown export, and cleanup. Narrow viewport check confirmed no page-level horizontal scrollbar; the incident table remains internally scrollable.
- The text-index migration was run against the local MongoDB instance and created `incident_search_text` without changing documents.

## Tool notes and limitations

- Code0 was used for two implementation reviews and a bounded patch request. Its approval/provider flow blocked file application; OpenCode applied the proposed validator/test change in an isolated worktree. `CODE0_WORKLOG.md` records this without claiming Code0 edited files.
- The requested Codex CLI review was attempted, but this account's CLI is configured to `gpt-5.6-sol`, which the ChatGPT account does not support. The code was reviewed manually and checked with the tests, build, and live workflows above.
- Similarity is keyword-based, not semantic. GitHub links are manual references; there is no OAuth, issue creation, or synchronization. The app has no monitoring/alerting integration and supports a single workspace.
- The README links to a local demo walkthrough; no hosted live demo is configured.
- A temporary screenshot-capture helper and failed local image were not committed. The environment policy blocked their deletion; they remain local only and are excluded from the submission commit.

## Repository

Public repository: https://github.com/sreethan05/PostMortemHub
