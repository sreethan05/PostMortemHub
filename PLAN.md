# PostMortem Hub — Plan

## Problem and outcome

Incident knowledge gets lost across chats and memory. PostMortem Hub keeps reports, investigation updates, causes, and fixes together so teams can learn from repeat failures.

## MVP workflows

- Sign in as seeded Engineer or Admin demo user.
- Create and browse incidents; search and filter by status, service, and severity.
- Assign incidents, change status, and add timestamped investigation updates.
- Require root cause and remediation before resolution.
- Suggest resolved incidents using transparent keyword overlap.
- Show operational dashboard metrics and a generated postmortem report.
- Restrict incident deletion to admins and retain timeline context for edits.

## Architecture

- `client/`: React + Vite single-page application; API calls go through a small client module.
- `server/`: Node.js + Express REST API, validation, auth middleware, business rules, and Mongoose models.
- MongoDB stores users, services, incidents, and each incident's embedded timeline and corrective actions.
- JWT auth; passwords hashed with bcrypt; secrets are environment variables.

## Delivery slices

1. Plan, repo skeleton, server configuration, data models, validation and auth.
2. Incident REST API, lifecycle rules, timeline, dashboard and similarity service.
3. React sign-in, dashboard, incident list/detail, forms, filters, and responsive styling.
4. Seed/demo setup, automated API/UI tests, Docker/CI, README and screenshots.

## File ownership

Single lead implementation; no concurrent file edits. Backend lives in `server/`, frontend in `client/`, documentation/config at root.

## Verification commands

- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run build --workspace client`
- `npm run dev` from root

## Deployment target

Local Docker Compose runs the API, React build, MongoDB, Prometheus, and Grafana with loopback-only ports and persistent named volumes. A Render Blueprint is included as an optional interview demo path backed by an externally managed Atlas database; it is configuration only until the repository owner supplies cloud accounts and database access.

## Constraints

Code0 usage notes must document only real extension interactions and independently verified outcomes. Similarity is keyword-based, single-organization, and there is no monitoring/alerting integration.

## Assessment-strengthening iteration (ordered)

1. Explain related incident matches with shared terms and same-service evidence; keep matching deterministic and labeled as keyword-based.
2. Add a validated optional GitHub issue/pull-request URL to workspace incidents, show a direct link in details and generated postmortems, and keep public source links separate.
3. Extend workspace-only analytics with explicitly defined repeat-service counts; validate resolution-duration calculations and ensure public examples never affect team metrics.
4. Update README with the demo workflow, verified screenshots/demo steps, integration limits, and test evidence; keep real public case provenance and seed/workspace separation clear.
5. Complete a small genuine Code0-assisted task in the existing VS Code session, independently verify it, and update CODE0_WORKLOG.md with only observed activity.

## Iteration verification

- Re-run the existing server/client suites and client production build after each implementation slice.
- Run live API and browser workflows for similar-match explanations, GitHub link validation/persistence, workspace-only analytics, and postmortem export before final handoff.
- Preserve the public repo data and remove only temporary records created for verification.

## Assessment iteration status

- Similarity evidence and the weak-match cutoff are implemented and covered by tests.
- GitHub issue/PR linking is validated, audited in the timeline, and included in Markdown export.
- Workspace analytics definitions and root-cause grouping are implemented and covered by tests.
- README setup and the five-minute local demo walkthrough are complete; no hosted demo is configured.
- Code0 activities and independent verification are recorded in `CODE0_WORKLOG.md`.
- Live API, browser, build, dependency audit, and working-tree checks have been run; see `HANDOFF.md` for the observed results.

## Reliability and DevOps hardening

- Add independent liveness/readiness probes, bounded MongoDB startup retries, safe error responses, request IDs, low-cardinality logs/metrics, pool limits, and graceful HTTP/database shutdown.
- Make local and production seeding safe, document admin bootstrap, and keep credentials and backup archives out of Git.
- Provide a non-root production container and a local Compose stack with MongoDB auth, loopback-only services, Prometheus/Grafana, and alert rules.
- Run unit/API/client tests, real MongoDB integration, audits, formatting, container build/smoke, Compose service checks, CodeQL, and dependency update checks through GitHub Actions.
- Document operational limits honestly: single workspace, per-process login limit, in-memory incident analytics/similarity, no external alert receiver, and no managed production service configured.

## Public source record verification

- Public examples are paraphrases with primary-source links, never presented as full copies of the original reports.
- Audit each source for impact, root cause confidence, contributing factors, recovery milestones, and corrective actions before changing seeded records.
- Keep source-reported uncertainty explicit; do not turn a hypothesis into a confirmed cause or invent timeline timestamps.

## Current Remediation Pass

1. Keep the root cause and fix required for incidents that remain resolved; cover the PATCH route with a regression test before accepting the route change.
2. Apply the same resolved-record rule to the JSON importer and preserve failed investigation notes in the UI.
3. Add server-backed incident catalogue pagination and search relevance; load service filter options independently of the current page.
4. Add Supertest route coverage for login, authorization, and resolution validation.
5. Sign out clients on expired sessions, distinguish database failures from invalid tokens, constrain CORS, and rate-limit login attempts.
6. Format compressed entry/auth/API modules, document in-memory analytics/similarity limits, and update this handoff only with observed checks.

Verification for this pass: focused server tests, the full `npm test` suite, `npm run build --workspace client`, and `npm audit --omit=dev`.

## Remediation status — 2026-12-17

- Fixed the resolved-incident PATCH guard and added a Supertest regression case.
- The JSON importer now validates resolution data and trims cause/fix fields before connecting to MongoDB.
- Investigation notes remain in the editor when the save request fails.
- The incident catalogue now uses API-backed search, relevance ranking, pagination, and a separate service-facets endpoint.
- Expired tokens clear the browser session; database lookup failures reach the normal server error handler.
- Login attempts are rate-limited; CORS accepts only configured frontend origins.
- Added API-route and importer tests, formatted the touched application modules, and documented process-memory scaling limits.
- Full test/build/audit checks and live pagination, facet, resolution, and cleanup workflows passed; exact output is in `HANDOFF.md`.

## Incident-to-prevention iteration — corrective actions

### Outcome

Make a resolved incident lead to owned, due-dated prevention work that is visible until completed. A corrective action is a tracked follow-up attached to its incident, with a title, owner, due date, status, creator, and completion timestamp.

### Rules and architecture

- Store actions as embedded, validated Incident subdocuments; their lifecycle belongs to the incident and they can be fetched with incident details.
- Only resolved workspace incidents with a root cause and fix can receive new actions. Public postmortems remain read-only.
- Authenticated workspace engineers and admins can create and update actions. Status is `Open`, `In Progress`, or `Done`; completing or reopening an action updates its completion timestamp and the parent incident timeline.
- Extend workspace-only metrics with open and overdue action counts. Public records must never affect these counts.
- The detail drawer owns action creation and status updates. Dashboard metrics make unfinished follow-ups visible at a glance.

### File slices (single lead; no concurrent edits)

1. Backend model, validation, nested action API, audit events, and metrics: `server/src/models/Incident.js`, `server/src/routes/incidents.js`.
2. Backend regression coverage: `server/test/incidents.api.test.js`.
3. Detail and dashboard UI: `client/src/components/IncidentModals.jsx`, `client/src/components/DashboardView.jsx`.
4. Assessment docs and verified handoff: `README.md`, `docs/demo-walkthrough.md`, `HANDOFF.md`.

### Verification

- `npm test`
- `npm run build --workspace client`
- `npm audit --omit=dev`
- Live local workflow: resolve a temporary workspace incident, create/assign an action, mark it done, verify the audit trail and workspace-only metrics, confirm public records reject writes, then remove test records.
- Review every staged path; leave existing untracked files untouched.

### Deployment target

Local app and local MongoDB only; no production writes or deployment.

## Corrective-action iteration status — 2026-12-17

- Embedded corrective-action subdocuments and authenticated create/update endpoints are implemented with title, owner, ISO calendar due date, status, creator, and completion timestamp validation.
- New actions require a resolved workspace incident with a recorded root cause and fix. Public records reject action writes; action lifecycle changes are attributed in the parent incident timeline.
- The incident detail drawer creates actions and tracks status. Dashboard metrics count open/overdue workspace actions, and Markdown postmortems export the assigned actions and their completion state.
- Supertest and client utility tests cover the lifecycle, permissions, metrics, and export content. Full test, production build, dependency audit, and local MongoDB/API smoke checks passed; observed details are in `HANDOFF.md`.
- The metric calculation reads workspace incidents into application memory, consistent with the existing documented assessment-scale limitation.

## Next iteration — knowledge before incident submission

### Outcome

Show a short list of matching resolved incidents while an engineer drafts a new report. Display why each record matched and its recorded cause/fix/source, so the reporter can try a known remediation before opening another ticket.

### Rules and architecture

- Reuse the existing deterministic keyword matcher and its minimum match threshold. Label matching as keyword-based; do not claim AI/semantic understanding.
- Add an authenticated draft-similarity endpoint. Accept only validated title, description, and service text; return a small bounded result set with existing evidence explanations.
- Search resolved workspace and attributed public records, but do not write to any incident during draft lookup. Similarity lookup is read-only.
- Debounce draft requests in the create form, cancel/ignore stale responses, and hide the panel until the user has entered enough meaningful text.
- Keep the existing post-create similar-incident detail workflow intact.

### File slices (single lead; no concurrent edits)

1. Similarity service and bounded candidate query: `server/src/services/similarity.js`.
2. Authenticated draft endpoint and route tests: `server/src/routes/incidents.js`, `server/test/incidents.api.test.js`.
3. Debounced report-form panel: `client/src/components/IncidentModals.jsx`, `client/src/styles.css`.
4. Demo/architecture notes and observed verification: `README.md`, `docs/demo-walkthrough.md`, `HANDOFF.md`.

### Verification

- `npm test`
- `npm run build --workspace client`
- `npm audit --omit=dev`
- Live local workflow: enter draft incident terms; verify matching resolved history is returned with evidence; confirm draft lookup does not create or alter a record; verify public records remain read-only.
- Leave existing untracked user folders untouched.

## Draft-history iteration status — 2026-12-17

- Added a validated authenticated endpoint for draft lookup. It checks up to the 500 most recently resolved workspace/public incidents and returns up to three keyword matches with reasons.
- The report form waits for a useful title/description, debounces lookups, aborts stale requests, and displays prior causes/fixes and source links without persisting the draft.
- Added route coverage for validation, relevance evidence, and the bounded search; the live local lookup returned the expected temporary resolved record without changing the record count.
- Full server/client tests, client production build, production dependency audit, formatting, and whitespace checks passed; see `HANDOFF.md` for observed output.

## Next iteration — workspace prevention board

### Outcome

Give engineers one place to review and manage follow-up work across incidents, rather than opening each postmortem individually.

### Rules and architecture

- Add an authenticated, workspace-only API that unwinds embedded corrective actions, filters by status/due/search, and paginates in MongoDB.
- Keep public source records out of the board. Return only the action fields and parent incident ID needed to render rows; fetch the full incident only when the user opens it.
- Add a dedicated Follow-ups navigation view with open/overdue context, server-backed search, status and overdue filters, and pagination.
- Refresh the board after action status changes and retain the incident detail drawer as the single edit workflow.

### File slices (single lead; no concurrent edits)

1. Authenticated paginated action endpoint: `server/src/routes/actions.js`, `server/src/index.js`, `server/test/actions.api.test.js`.
2. Action board view and navigation wiring: `client/src/components/ActionsView.jsx`, `client/src/components/Sidebar.jsx`, `client/src/App.jsx`, `client/src/styles.css`.
3. README/demo and measured verification: `README.md`, `docs/demo-walkthrough.md`, `HANDOFF.md`.

### Verification

- `npm test`
- `npm run build --workspace client`
- `npm audit --omit=dev`
- Live local test: create workspace action, verify board filters/pagination/owner and due date, open parent incident, change action status, then verify refresh and clean up temporary data.
- Preserve existing untracked user folders; commit only named application and documentation files.

## Prevention-board iteration status — 2026-12-17

- Added authenticated `GET /api/actions` using a MongoDB aggregation pipeline that limits results to workspace incidents, filters nested action status/due/search fields, and paginates in MongoDB.
- Added an accessible Follow-ups sidebar view with server-backed search, status/overdue filters, open/overdue summaries, pagination, and a fetch of full incident details when opening a parent record.
- Action changes in the existing incident drawer refresh both workspace metrics and the action board.
- Added Supertest coverage for workspace scoping, escaped search input, status/overdue filtering, pagination, invalid filters, and authentication. Full automated and live workflow results are recorded in `HANDOFF.md`.

## Final assessment hardening — React interaction tests

### Outcome

Exercise high-value React workflows in a DOM test runner, so verification covers what users see and do as well as API contracts and build output.

### Test scope

- In the incident-report dialog, enter a draft title/description; assert the resolved-history cause/fix and match evidence appear before submission and that draft lookup does not post an incident.
- In the Follow-ups view, assert server-backed search/filters, loading records, and opening a parent incident via its detail endpoint.
- Keep tests deterministic by mocking fetch; keep the existing Node built-in tests and use the same `npm test` CI entry point.

### File slices (single lead; no concurrent edits)

1. Vitest/JSDOM and Testing Library setup: `client/package.json`, `client/vite.config.js`, `package-lock.json`.
2. React workflow tests: `client/ui-tests/IncidentModal.test.jsx`, `client/ui-tests/ActionsView.test.jsx`, `client/ui-tests/setup.js`.
3. Assessment test notes and final handoff: `README.md`, `HANDOFF.md`.

### Verification

- `npm test`
- `npm run build --workspace client`
- `npm audit --omit=dev`
- Push to default `main` and confirm GitHub Actions completes without runtime deprecation annotations.

## Reliability and DevOps hardening

### Outcome

Make the assessment app reproducible as a container, observable while running, safer to expose through a cloud ingress, and resilient to database restarts. Keep the local npm workflow intact and do not claim an actual hosted deployment without configured cloud credentials.

### Runtime and reliability

- Separate liveness from readiness; readiness reflects MongoDB connectivity and returns `503` until the API can serve data.
- Listen while MongoDB is temporarily unavailable, retry with bounded exponential backoff, and let readiness prevent traffic during recovery.
- Drain HTTP requests and close MongoDB cleanly on `SIGTERM`/`SIGINT`; log request IDs, route templates, status and duration without logging query strings or request bodies.
- Expose low-cardinality Prometheus HTTP/process/database metrics only when explicitly enabled; avoid making a metrics path public in the cloud blueprint.
- Configure MongoDB pool and server-selection limits explicitly, trust only the configured reverse-proxy hop, map transient database errors to retryable `503`, and enforce a strong production JWT secret.
- Make local seeding idempotent and safe: production seeds cited public examples only; demo accounts and any legacy demo cleanup remain local-only. Add an explicit admin bootstrap script.

### Delivery and operations

- Build one production Node image with a Vite-built React app, production-only dependencies, non-root execution, a Docker health check, and a small build context.
- Extend Compose with the app, Mongo health checks/persistence, and an optional local Prometheus stack; bind exposed ports to loopback by default.
- Add an IaC cloud blueprint with a generated JWT secret, an externally supplied MongoDB URI, readiness-gated releases, and proxy settings. Prepare the deployment path but do not provision a paid service without credentials and user approval.
- Extend CI with full dependency audit, Docker build/config validation, and static security analysis; add Dependabot configuration for npm, GitHub Actions, and Docker.
- Document backup/restore, secret rotation, deploy/rollback, scale limits, and the exact manual steps needed to publish a live demo.

### File slices (single lead; no concurrent edits)

1. API startup, probes, metrics, structured logs, graceful shutdown and tests: `server/src/index.js`, `server/src/middleware/errors.js`, `server/test/health.api.test.js`, `server/package.json`.
2. Safe seed/bootstrap scripts and tests: `server/src/scripts/seed.js`, `server/src/scripts/createAdmin.js`, targeted tests.
3. Container/runtime topology: `Dockerfile`, `.dockerignore`, `compose.yaml`, `prometheus/`, `render.yaml`.
4. CI and supply-chain automation: `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`.
5. Runbook and verified handoff: `README.md`, `docs/operations.md`, `HANDOFF.md`.

### Verification

- `npm test`, production client build, full `npm audit`, and `git diff --check`.
- Validate Render Blueprint YAML and Compose config; build the actual Docker image and run container health probes if Docker is available.
- Exercise health/readiness and database failure behavior in automated API tests.
- Push to `main`, wait for CI and CodeQL, and report any environment-blocked container/cloud checks explicitly.
