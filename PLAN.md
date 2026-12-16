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

## Public source record verification
- Public examples are paraphrases with primary-source links, never presented as full copies of the original reports.
- Audit each source for impact, root cause confidence, contributing factors, recovery milestones, and corrective actions before changing seeded records.
- Keep source-reported uncertainty explicit; do not turn a hypothesis into a confirmed cause or invent timeline timestamps.
