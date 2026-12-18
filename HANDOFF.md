# Handoff Ledger

## Project status

PostMortem Hub is a MERN incident-learning workspace for engineers and admins. The local API, React client, and MongoDB run on ports 4000, 5173, and 27017. The public repository is `https://github.com/sreethan05/PostMortemHub`.

## Current task

Completed the current assessment-strengthening iterations: reporters can review similar resolved incidents before submission, and the Follow-ups workspace lists assigned prevention work across incidents with search, status/overdue filters, and pagination. Engineers open the parent report to change action status; workspace metrics and the queue refresh afterward.

## Implemented workflows

- JWT sign-in with Engineer and Admin roles.
- Create, search, filter, assign, investigate, resolve, reopen, and admin-delete workspace incidents.
- Require root cause and fix before resolving; record investigation and status changes in a timestamped timeline.
- Link an incident to a valid HTTPS GitHub issue or pull request; audit link changes and include the URL in Markdown postmortems.
- Search report fields, symptoms, root cause, fix, impact, and contributing factors through the MongoDB text index.
- Recommend resolved incidents using explainable keyword overlap, a same-service boost, and an 8% minimum score to suppress weak cross-service matches.
- Show resolution time, timeline entries, and related evidence for each incident.
- Show workspace-only metrics for open incidents, critical incidents, affected services, average resolution duration, and repeated normalized root causes.
- Turn resolved incidents into assigned corrective actions with due dates, Open/In Progress/Done status, completion timestamps, timeline audit events, and open/overdue workspace metrics.
- Check for relevant resolved workspace or public incidents while drafting a report; return recorded causes/fixes and transparent keyword match evidence before the report is created.
- Review all workspace corrective actions in a searchable, paginated queue; filter by status or overdue date and open the complete parent incident.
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

## Remediation completed on 2026-12-17

- A resolved workspace incident can no longer have its cause or fix cleared by a PATCH that omits `status`; the route validates the resulting status.
- The JSON importer rejects resolved records without both fields, trims valid values, and performs validation before connecting to MongoDB.
- Failed investigation-note saves preserve the typed note for retry.
- Incidents and public reports now use server-side search, text-score relevance, pagination, and a service-facets endpoint that is independent of the current page.
- Expired authenticated requests clear the local session and return the user to sign-in. JWT verification errors return 401; user database failures reach the server error handler.
- Login attempts are limited to 10 failures per 15-minute window. CORS allows the configured `CLIENT_ORIGIN` or comma-separated `CLIENT_ORIGINS`; the default is the local Vite origin.
- Added Supertest coverage for successful and invalid login input, permissions, resolution validation, search ranking, CORS, and auth database failures; added importer and client session-expiry tests.
- Added Prettier configuration and a `npm run format` script for the modified application modules.

## Remediation verification on 2026-12-17

- `npm test`: 26 server tests and 10 client tests passed.
- `npm run build --workspace client`: passed; Vite built the production assets.
- `npm audit --omit=dev`: zero vulnerabilities.
- Live API/MongoDB workflow: signed in as the seeded Engineer/Admin, created 11 temporary incidents, confirmed text search returned 10 items on page one and 1 on page two, confirmed the service facet included a page-two service, observed HTTP 400 for an incomplete resolution, saved a complete resolution, then deleted all 11 temporary records as Admin.
- `git diff --check`: passed before the final documentation update; rerun before commit.

## Corrective-action verification on 2026-12-17

- `npm test`: 30 server tests and 12 client tests passed, including action creation/validation, public-record protection, completion/reopen timestamps, workspace open/overdue metrics, and Markdown export content.
- `npm run build --workspace client`: passed; Vite built the production assets.
- `npm audit --omit=dev`: zero vulnerabilities.
- Live local API/MongoDB workflow: created a temporary resolved workspace incident, added a past-due action, confirmed open and overdue metrics increased, marked it Done, confirmed `completedAt` and the timeline event, and confirmed both metrics returned to baseline. A public-record write returned HTTP 403. The temporary incident was deleted.
- Vite served the updated detail drawer and dashboard modules over the local client. The production React build also passed.
- This feature slice was edited directly and independently checked; it is not claimed as a Code0-assisted activity. Existing Code0 notes remain limited to actual extension interactions.
- `git diff --check` passed after code and docs changes.

## Pre-submission history verification on 2026-12-17

- `npm test`: 32 server tests and 12 client tests passed, including input validation, bounded resolved-record lookup, and match evidence.
- `npm run build --workspace client`: passed; Vite built the production assets.
- `npm audit --omit=dev`: zero vulnerabilities.
- Prettier checks for modified JavaScript modules and `git diff --check` passed.
- Live local API/MongoDB workflow: signed in as the seeded Engineer, created a temporary resolved workspace record, submitted draft text to `/api/incidents/similar`, and confirmed the record was returned with same-service/shared-symptom evidence and its cause/fix. The incident count did not change during lookup; the temporary record was deleted.
- Vite served the updated incident form and draft-match styles. No full browser automation was run for this iteration.
- The candidate set is bounded to the 500 most recently resolved records; matching remains keyword-based.

## Workspace prevention-board verification on 2026-12-17

- `npm test`: 35 server tests and 12 client tests passed, including workspace scope, regex-safe search, status/due filters, pagination, authentication, and the earlier corrective-action lifecycle.
- `npm run build --workspace client`: passed; Vite built the production assets.
- `npm audit --omit=dev`: zero vulnerabilities.
- Prettier checks for the modified JavaScript modules and `git diff --check` passed.
- Live local workflow: created and resolved a temporary incident, added 11 owned follow-up actions, verified action search/status/overdue filtering and pagination (10 records then 1), marked the overdue action Done, confirmed it left the overdue list, opened the parent incident detail, and deleted the test incident as Admin.
- Vite served the new action-board view and sidebar; the view shows only workspace actions and loads complete incident details when an action's parent is opened.

## React interaction-test verification on 2026-12-18

- Added Vitest/JSDOM and Testing Library to the normal client test command, so CI exercises real React interactions alongside the existing Node tests.
- Incident-report UI tests verify matching history causes/fixes and evidence render before submission, draft lookup does not create an incident, and a failed lookup leaves the form usable.
- Follow-ups UI test verifies the queue loads, search/status/overdue filters reach the API, and opening a row fetches and selects its full parent incident.
- `npm test`: 35 server tests, 12 client Node tests, and 3 React interaction tests passed.
- `npm run build --workspace client`: production build passed.
- `npm audit` and `npm audit --omit=dev`: zero vulnerabilities.
- `git diff --check`: passed; Git emitted only line-ending normalization notices.
- Focused UI test run passed after aligning assertions with the UI's accessible summary region and generic history-failure message.

## Verification completed on 2026-12-17

- `npm test`: 15 server tests and 9 client tests passed.
- `npm run build --workspace client`: production build passed.
- `npm audit --omit=dev`: zero vulnerabilities.
- `git diff --check`: passed; Git reported only line-ending normalization notices.
- Live MongoDB/API workflows passed for public read-only rules, malformed-body and field validation, incident creation, GitHub link audit, similarity filtering, root-cause/fix search, resolution guard and reopen behavior, repeat-cause metrics, and cleanup. Workspace metrics returned to baseline after test records were deleted.
- Browser workflow verified incident creation, similar-source evidence, status changes, investigation timeline, resolution guard, resolution analytics, root-cause/fix search, Markdown export, and cleanup. Narrow viewport check confirmed no page-level horizontal scrollbar; the incident table remains internally scrollable.
- The text-index migration was run against the local MongoDB instance and created `incident_search_text` without changing documents.

## Tool notes and limitations

- Code0's earlier non-default-port patch request was blocked; its later resolved-incident route edit was applied and independently verified. The analytics and URL-validation interactions are recorded in `CODE0_WORKLOG.md`; other fixes in this pass were implemented directly and are not claimed as Code0 work.
- The prescribed Codex CLI review could not run in this machine context because the executable path from `AGENTS.md` is unavailable. A prior CLI attempt was also blocked by its configured `gpt-5.6-sol` model not being supported by the account. The changes were reviewed manually and checked with the tests, build, audit, and live workflows above.
- Similarity is keyword-based, not semantic. GitHub links are manual references; there is no OAuth, issue creation, or synchronization. The app has no monitoring/alerting integration and supports a single workspace.
- The README links to a local demo walkthrough; no hosted live demo is configured.
- A temporary screenshot-capture helper and failed local image were not committed. The environment policy blocked their deletion; they remain local only and are excluded from the submission commit.

## Repository

Public repository: https://github.com/sreethan05/PostMortemHub

## Reliability and DevOps hardening — 2026-12-18

- Added process liveness and MongoDB readiness endpoints, startup retry with capped backoff, bounded pool/connect settings, request IDs and structured logs, redaction of common secrets, low-cardinality Prometheus metrics, graceful shutdown, and retryable 503 responses for transient Mongo failures.
- Added production `helmet` headers, required a 32-byte JWT secret, kept cloud metrics disabled by default, and retained explicit CORS origins and proxy-hop configuration.
- Made seeding non-destructive and safe for production demo credentials; added an initial-admin bootstrap command. Documented backup/restore, network restrictions, recovery, and current scale limits.
- Added non-root multi-stage Docker packaging, MongoDB-authenticated local Compose, loopback-only ports, Prometheus/Grafana provisioning and alert rules, a Render Blueprint, CI integration/Docker/Compose checks, CodeQL, and Dependabot.
- Added API tests for probes, metrics gating, error behavior, retry logic, log redaction, and seed policy, plus a real MongoDB workflow test in CI.

### Verification observed locally

- `npm test` with `RUN_MONGO_INTEGRATION=true` and a disposable, uniquely named local database: all 52 server tests passed, including the real-Mongo persistence workflow; all 12 client Node tests and 3 React interaction tests passed.
- `npm run build --workspace client`: passed.
- `npm audit`: zero vulnerabilities.
- Prettier check for changed source, docs, and infrastructure files: passed.
- Live production-mode API smoke on an isolated port/database: liveness, readiness, and React HTML returned 200; `/metrics` and an unknown API path returned 404; request ID header was present; SIGINT completed with `shutdown_complete` and exit code 0. The temporary database was dropped.
- `git diff --check`: passed; Git reported only expected LF-to-CRLF normalization notices.

### Checks requiring GitHub Actions or cloud credentials

- Docker is not installed in this local environment. The pushed GitHub Actions run [50325226128](https://github.com/sreethan05/PostMortemHub/actions/runs/50325226128) passed the Docker image build, container shutdown smoke, authenticated Compose startup, Prometheus scrape, and Grafana health checks. The matching [CodeQL run 50325226135](https://github.com/sreethan05/PostMortemHub/actions/runs/50325226135) also passed.
- No Render/Atlas account was provisioned and no hosted service was deployed. `render.yaml` is a demo deployment blueprint; Atlas credentials, IP allowlisting, admin bootstrap, and any paid always-on service remain owner-configured.
- Prometheus alert rules have no external notification receiver. The API supports one workspace; rate limiting is process-local; similarity and repeat-cause analytics have documented memory bounds/scale limits.
