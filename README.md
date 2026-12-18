# PostMortem Hub

PostMortem Hub is a MERN incident-learning workspace for software teams. Incident context often gets scattered across chat or people’s memory, so a recurring production issue gets investigated from scratch. This app keeps each report with its timeline, root cause, fix, and prevention work so teams can reuse what they learned. Public reference incidents link to their original postmortems; workspace demo records are clearly marked as simulated.

**Public repository:** [github.com/sreethan05/PostMortemHub](https://github.com/sreethan05/PostMortemHub)

[![CI](https://github.com/sreethan05/PostMortemHub/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/sreethan05/PostMortemHub/actions/workflows/ci.yml) [![CodeQL](https://github.com/sreethan05/PostMortemHub/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/sreethan05/PostMortemHub/actions/workflows/codeql.yml)

## Demo

**Live app:** [postmortem-hub.onrender.com](https://postmortem-hub.onrender.com) · The free Render instance may take up to a minute to wake after inactivity.

**Live walkthrough (27 seconds):** [Play the live demo recording](https://raw.githubusercontent.com/sreethan05/PostMortemHub/main/docs/media/PostMortemHub-live-demo.webm) · [Open the video file in the repository](https://github.com/sreethan05/PostMortemHub/blob/main/docs/media/PostMortemHub-live-demo.webm).

**Live demo login:** Engineer: `engineer@postmortem.local` / `Engineer123!`. This is a shared public sandbox: changes are visible to other visitors, and no real or sensitive incident details should be entered. The live login does not expose an admin account, and production seeding never creates one. Local development also seeds an admin account for testing role-based access.

**Data note:** The three public examples are attributed, paraphrased source summaries. The screenshots depict a disposable local sample. The live shared workspace also contains one clearly labelled `SIMULATED` demo incident and one prevention action created while verifying the workflow; these use hypothetical data. Changes made with the public demo login are visible to other visitors. Do not enter real incident details.

### Screenshots

<table>
  <tr>
    <th>Workspace dashboard</th>
    <th>Draft report with a prior fix</th>
  </tr>
  <tr>
    <td><img src="docs/media/dashboard.png" alt="Workspace dashboard with analytics and source-linked incident records" width="560"></td>
    <td><img src="docs/media/draft-match.png" alt="Simulated incident draft with a source-linked Cloudflare fix" width="560"></td>
  </tr>
  <tr>
    <th>Investigation timeline</th>
    <th>Resolved postmortem</th>
  </tr>
  <tr>
    <td><img src="docs/media/investigation.png" alt="Simulated incident investigation with assignment and timeline updates" width="560"></td>
    <td><img src="docs/media/resolved-postmortem.png" alt="Resolved simulated incident with analytics, cause, and fix" width="560"></td>
  </tr>
</table>

See the [10-minute interview walkthrough and live code-change exercise](docs/interview-walkthrough.md) before presenting the project.

### Demo workflow

1. Start an incident report for a service and severity.
2. Review related resolved reports and their source-linked fixes before submitting.
3. Assign an owner, move the incident to investigation, and add timeline updates.
4. Enter the root cause and remediation; the API rejects resolution without both.
5. Review incident analytics and export the resolved postmortem as Markdown.

## Features

- Engineer and admin sign-in with role-based access.
- Express API validation, consistent errors, permission checks, and incident lifecycle rules.
- Report incidents, assign owners, update statuses, and record timestamped investigation notes.
- Require a root cause and fix before resolving a workspace incident.
- Check for related resolved incidents while drafting a report, with match evidence and recorded causes/fixes available before submission.
- Convert resolved incidents into assigned, due-dated corrective actions; track open, overdue, and completed work in the timeline and dashboard.
- Review workspace follow-ups in a dedicated action board with owner/service search, status and overdue filters, pagination, and direct links to full incident details.
- Search/filter by symptoms, service, root cause, fix, status, severity, and record source.
- Ask-style search prompts map to transparent filters and keyword search over saved records.
- Similar incidents explain matching service and symptom terms, show historical cause/fix evidence, and link to a cited source report when available. Suggestions below an 8% match score are hidden; the score includes a 15-point same-service boost.
- Draft lookups are read-only and use the 500 most recently resolved records as bounded candidates; matching is keyword-based.
- Attach a valid GitHub issue or pull request URL to a workspace incident; it appears in its timeline and exported postmortem.
- Incident details summarize elapsed resolution/open time, timeline entries, and related resolved keyword matches.
- Public postmortems are attributed and read-only; workspace incidents remain separate and editable.
- Workspace dashboard metrics exclude public examples and report repeated causes only when resolved workspace incidents share a service and normalized cause text.
- Export resolved workspace incidents as Markdown postmortems.
- Separate liveness and MongoDB readiness probes, request IDs, structured logs, graceful shutdown, and optional Prometheus metrics.
- Reproducible non-root Docker image, health-checked Compose services, a provisioned Grafana dashboard, and Prometheus alert rules.

## Technologies and architecture

**MERN stack:** MongoDB, Express.js, React.js, and Node.js. The client uses Vite and the server uses Mongoose. The Express API owns validation, lifecycle rules, authentication, and role checks; incident documents embed their timeline and corrective actions.

```text
client/src/             React interface, prompt parser, and API client
server/src/models/      Mongoose schemas and indexes
server/src/routes/      Authentication, incident, and corrective-action endpoints
server/src/middleware/  Authentication and error handling
server/src/services/    Similarity evidence, GitHub-link validation, and analytics
server/src/observability/  Prometheus HTTP, process, and database metrics
server/src/scripts/       Public case seeding, safe admin bootstrap, migrations, and JSON import
prometheus/               Scrape configuration and availability/latency alert rules
grafana/                  Provisioned Prometheus datasource and operations dashboard
.github/workflows/        Test/build/container CI and scheduled CodeQL analysis
render.yaml               Optional Render deployment blueprint (MongoDB Atlas URI required)
```

## Project documentation

- [Engineering plan and roadmap](docs/PLAN.md)
- [Maintainer handoff and latest verification](docs/HANDOFF.md)
- [Public incident source audit](docs/PUBLIC_POSTMORTEM_AUDIT.md)
- [Code0 activity log](docs/CODE0_WORKLOG.md)

## How this complements GitHub

GitHub remains where engineers review code and manage issues or pull requests. PostMortem Hub records the incident response around that work: impact, severity, owner, timeline, root cause, and fix. Each workspace incident can link to its related GitHub issue or pull request, and the URL is included in the exported postmortem. The link is a user-provided reference; this demo does not authenticate with GitHub, create issues, or synchronize status.

## Analytics definitions

Dashboard metrics use workspace records only:

- **Open incidents**: records whose current status is not `Resolved`.
- **Critical**: open workspace incidents marked `Critical`.
- **Affected services**: distinct services with at least one open workspace incident.
- **Average resolution time**: arithmetic mean of non-negative `resolvedAt - openedAt` durations for currently resolved workspace incidents with valid timestamps, rounded to one decimal hour. Reopened incidents are excluded until resolved again.
- **Repeated root causes**: groups with two or more currently resolved workspace incidents on the same service and the same normalized cause text. Normalization ignores case, accents, whitespace, and punctuation; it does not infer semantic equivalence.
- **Open prevention actions**: corrective actions on workspace incidents whose status is not `Done`.
- **Overdue prevention actions**: open corrective actions whose due date is before the current UTC calendar date. Public examples are excluded.

## Requirements

- Node.js 22 or newer and npm.
- MongoDB locally or MongoDB Atlas.

## Setup and run

1. Copy `server/.env.example` to `server/.env` (PowerShell: `Copy-Item server/.env.example server/.env`; macOS/Linux: `cp server/.env.example server/.env`).
2. Set `MONGODB_URI` to your local MongoDB or Atlas connection string. Replace `JWT_SECRET` with a random secret of at least 32 bytes; generate one with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Start MongoDB locally or use the complete Docker Compose stack below. From the project root, install dependencies and seed the public reference cases plus local demo accounts:

   ```bash
   npm ci
   npm run seed --workspace server
   ```

If you run MongoDB from the Compose stack but run the app with `npm run dev`, set `server/.env` to the Compose application-user URI with `mongo:27017` replaced by `127.0.0.1:27017` and `authSource=postmortem_hub` retained. For example: `mongodb://postmortem_app:<your-app-password>@127.0.0.1:27017/postmortem_hub?authSource=postmortem_hub`. Use the full Compose stack below to avoid manually coordinating the local services.

For an existing database that still has the previous text index, migrate it before starting the API:

```bash
npm run migrate:search-index --workspace server
```

This replaces only the known previous incident text index; incident documents are preserved. New databases receive the current index from the Mongoose schema during seeding.

4. Run the API and web app:

   ```bash
   npm run dev
   ```

Open <http://localhost:5173>. The liveness and readiness endpoints are <http://localhost:4000/api/health/live> and <http://localhost:4000/api/health/ready>.

### Run the complete container stack

The Compose stack builds the React/API image, runs MongoDB on a persistent volume, and starts a local Prometheus/Grafana dashboard. The database, app, and observability ports bind to loopback only.

1. Copy `.env.compose.example` to `.env` and replace both MongoDB passwords, `JWT_SECRET`, and the Grafana password. Generate a separate URL-safe hex value for each MongoDB password and the JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`; choose a separate long Grafana password. The MongoDB URI already uses `MONGO_APP_PASSWORD`, so keep those values in sync if you change the app username.
2. Start the stack and wait for the app health check:

   ```bash
   docker compose up --build -d
   docker compose ps
   ```

3. Seed the cited public examples and local demo accounts, then open <http://localhost:8080>:

   ```bash
   docker compose exec app node src/scripts/seed.js
   ```

Prometheus is available at <http://localhost:9090>; Grafana is at <http://localhost:3000> (user `admin`, password from `.env`). The **PostMortem Hub Operations** dashboard is provisioned automatically. Local metrics are enabled for Prometheus; the cloud blueprint disables the metrics endpoint by default.

To stop the stack while retaining its data, run `docker compose down`. To remove MongoDB and observability data volumes, use `docker compose down -v` only when you intentionally want to erase the local demo database and metrics history.

## Public postmortem examples

The seed script loads source-linked summaries of impact, cause, contributing factors, recovery timeline, and follow-up actions. They are paraphrased reference records, not full reproductions; the linked reports remain authoritative for the complete original details:

- [Cloudflare outage on June 21, 2022](https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022)
- [GitHub October 21 post-incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/)
- [Cloudflare control plane and analytics outage postmortem](https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/)

See [`docs/PUBLIC_POSTMORTEM_AUDIT.md`](docs/PUBLIC_POSTMORTEM_AUDIT.md) for the fact-by-fact source audit, timeline basis, and qualifications recorded for each example.

## Import sanitized workspace data

The local importer accepts a JSON array, or an object with an `incidents` array. Each record requires `title`, `description`, and `service`. Optional fields are `severity`, `status`, `assignee`, `reportedBy`, `rootCause`, `impact`, `contributingFactors`, `fix`, `codeLinkUrl`, `openedAt`, `resolvedAt`, and `timeline`.

```bash
npm run import --workspace server -- ../path/to/sanitized-incidents.json
```

The path is resolved from the `server/` directory. Imported records are marked as workspace incidents and written only to the configured MongoDB database. Keep private exports out of Git. If an export uses a different shape, map the sanitized sample before importing it. Remove customer identifiers, credentials, and secrets before sharing a sample.

## Tests and verification

```bash
npm test
npm run build --workspace client
npm audit
```

The suites cover the main incident workflow, login throttling, role/read-only access, resolution validation, search and similarity, CORS, session expiry, analytics, and corrective actions. Supertest validates API behavior; client unit and interaction tests cover session handling, report history, follow-ups, and Markdown export. CI runs the real-MongoDB persistence workflow, production build, dependency audit, container smoke tests, Compose/Prometheus checks, and CodeQL.

## Code0 development experience

Code0 assisted with five specific changes. I independently reviewed each diff and ran the relevant tests/builds; Code0 did not run the verification commands. During the login rate-limit task, I caught an incorrect header assumption in my follow-up context, checked the installed library, and corrected the assertion before the test passed.

1. Added a Supertest regression test for the login request limit; verified ten failed attempts return 401, the eleventh returns 429, and the standard headers match the installed `express-rate-limit` version.
2. Added a copy control for the full incident ID; verified the copied value and feedback states.
3. Fixed PATCH validation so an already-resolved incident cannot lose its root cause or fix; reproduced the failing case before the change and verified the rejection afterward.
4. Added a masked-by-default password visibility control; checked its accessible state and that form submission remained unchanged.
5. Added a clear-search control; verified other catalog filters remained intact.

See [`docs/CODE0_WORKLOG.md`](docs/CODE0_WORKLOG.md) for the exact new prompt, the mistaken assumption, correction, independent checks, and outcomes.

## Known limitations

- Similar-incident suggestions use transparent keyword overlap, not semantic meaning; repeated-root-cause analytics require matching normalized cause text.
- GitHub references are manual links; there is no OAuth, issue creation, or status synchronization.
- Local Compose provides Prometheus metrics, a Grafana dashboard, and firing alert rules; no external alert receiver or managed cloud monitoring is configured.
- The data model supports a single workspace.
- Login rate limiting uses per-process memory; a multi-replica production deployment should use a shared rate-limit store or gateway policy.
- The import command currently accepts JSON; map CSV exports to the JSON fields first.
- Similarity suggestions read up to the 500 most recently resolved incidents into Node.js memory. Dashboard repeat-cause analytics read all matching workspace incidents into memory. These limits fit the assessment dataset; larger deployments should move scoring and aggregation into MongoDB or a search service.

## Reliability and deployment

The repository includes a Render Blueprint for a single-instance assessment deployment backed by MongoDB Atlas. The live service is [postmortem-hub.onrender.com](https://postmortem-hub.onrender.com). It generates the JWT secret, reads the Atlas URI as a secret, checks database readiness before routing requests, and disables the public metrics endpoint. See [`docs/operations.md`](docs/operations.md) for IP allowlisting, admin bootstrap, backups, rollback, and scale-out notes.

The Render free tier is for an interview demo; it can sleep and is not a high-availability production target. For production, choose always-on application capacity, a managed MongoDB replica set with backups, restricted network access, and an external alert receiver. The app is stateless between requests and uses MongoDB-backed pagination; process-local login rate limiting and in-memory analytics/similarity are documented scale limits.

## Security configuration

The API accepts browser requests from `CLIENT_ORIGIN` (default `http://localhost:5173`). Use `CLIENT_ORIGINS` with comma-separated origins when the frontend has multiple deployments. Login attempts are limited to 10 per 15-minute window per client IP; successful logins do not count toward the limit. When deployed behind one trusted proxy, set `TRUST_PROXY_HOPS=1` so the limit uses the visitor IP. The app uses eight-hour bearer tokens, requires a 32-byte JWT secret, and clears the local session when the API reports an expired or invalid token. Never commit `.env` files or production data.

The automatic security checks are CI, full `npm audit`, CodeQL analysis, and weekly Dependabot updates. See [`docs/operations.md`](docs/operations.md) for operational procedures and the limits that still require a managed cloud service.

## Assessment demo

Follow [`docs/demo-walkthrough.md`](docs/demo-walkthrough.md) for a reproducible five-minute local demonstration using the sourced public examples and a clearly labeled temporary workspace incident. It walks through incident search, matching evidence, investigation, resolution analytics, and Markdown export, then cleans up the temporary record.
