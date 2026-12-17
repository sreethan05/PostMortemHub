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
- MongoDB stores users, services, incidents, and embedded timeline events.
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
Local Docker Compose for reproducible review; hosted deployment can be added after MVP verification.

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

## Public source record verification
- Public examples are paraphrases with primary-source links, never presented as full copies of the original reports.
- Audit each source for impact, root cause confidence, contributing factors, recovery milestones, and corrective actions before changing seeded records.
- Keep source-reported uncertainty explicit; do not turn a hypothesis into a confirmed cause or invent timeline timestamps.
