# PostMortem Hub

PostMortem Hub is a blameless incident-learning workspace. Search incident history, coordinate investigations, record causes and fixes, and compare team issues with attributed public postmortems.

## Features

- Engineer and admin sign-in with role-based access.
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

## Stack and architecture

React + Vite → Express/Node REST API → MongoDB/Mongoose. The backend owns validation, lifecycle rules, authentication, and role checks; incidents embed their attributed timeline and corrective actions.

```text
client/src/             React interface, prompt parser, and API client
server/src/models/      Mongoose schemas and indexes
server/src/routes/      Authentication, incident, and corrective-action endpoints
server/src/middleware/  Authentication and error handling
server/src/services/    Similarity evidence, GitHub-link validation, and analytics
server/src/scripts/     Public case seeding, text-index migration, and local workspace JSON import
```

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

- Node.js 20 or newer and npm.
- MongoDB locally or MongoDB Atlas.

## Setup and run

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` and a long random `JWT_SECRET` in `server/.env`.
3. Start MongoDB. With Docker, run `docker compose up -d mongo`.
4. From the project root, install dependencies and seed public reference cases plus demo accounts:

   ```bash
   npm install
   npm run seed --workspace server
   ```

For an existing database that still has the previous text index, migrate it before starting the API:

```bash
npm run migrate:search-index --workspace server
```

This replaces only the known previous incident text index; incident documents are preserved. New databases receive the current index from the Mongoose schema during seeding.

5. Run the API and web app:

   ```bash
   npm run dev
   ```

Open <http://localhost:5173>. The API health endpoint is <http://localhost:4000/api/health>.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Engineer | `engineer@postmortem.local` | `Engineer123!` |
| Admin | `admin@postmortem.local` | `Admin123!` |

These accounts are for local assessment use only. Do not use them in a deployed environment.

## Public postmortem examples

The seed script loads source-linked summaries of impact, cause, contributing factors, recovery timeline, and follow-up actions. They are paraphrased reference records, not full reproductions; the linked reports remain authoritative for the complete original details:

- [Cloudflare outage on June 21, 2022](https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022)
- [GitHub October 21 post-incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/)
- [Cloudflare control plane and analytics outage postmortem](https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/)

See [`PUBLIC_POSTMORTEM_AUDIT.md`](PUBLIC_POSTMORTEM_AUDIT.md) for the fact-by-fact source audit, timeline basis, and qualifications recorded for each example.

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
npm audit --omit=dev
```

The test suites cover workspace-only analytics, timestamp edge cases, repeated-cause grouping, GitHub URL validation, searchable fields, prompt parsing, API-client auth/error handling, importer resolution validation, and similarity evidence (including generic-word and same-service false positives). Supertest exercises login, role/read-only permissions, expired-token/database-error handling, incident search relevance, action board filters/pagination/auth, CORS, the resolved-incident invariant, and bounded draft-history lookup. React interaction tests verify that draft history shows prior causes/fixes without creating a report, remains usable when lookup fails, and that the Follow-ups board loads, searches, filters, and opens the complete parent incident. Client tests also cover corrective-action Markdown export. The assessment walkthrough covers search through root cause/fix, draft history matches, GitHub link validation, prevention metrics and board, public-record exclusion, resolution/reopen behavior, and postmortem export.

## Code0 development experience

The assessment requires Code0 usage. See [`CODE0_WORKLOG.md`](CODE0_WORKLOG.md) for the 3–5 actual extension-assisted activities, the independent verification performed, and their outcomes. Do not submit planned or unverified activity as completed.

## Known limitations

- Similar-incident suggestions use transparent keyword overlap, not semantic meaning; repeated-root-cause analytics require matching normalized cause text.
- GitHub references are manual links; there is no OAuth, issue creation, or status synchronization.
- There is no automatic monitoring, alerting, or Slack/email integration.
- The data model supports a single workspace.
- The import command currently accepts JSON; map CSV exports to the JSON fields first.
- Similarity suggestions read up to the 500 most recently resolved incidents into Node.js memory. Dashboard repeat-cause analytics read all matching workspace incidents into memory. These limits fit the assessment dataset; larger deployments should move scoring and aggregation into MongoDB or a search service.

## Security configuration

The API accepts browser requests from `CLIENT_ORIGIN` (default `http://localhost:5173`). Use `CLIENT_ORIGINS` with comma-separated origins when the frontend has multiple deployments. Login attempts are limited to 10 per 15-minute window per client IP; successful logins do not count toward the limit. The app uses eight-hour bearer tokens and clears the local session when the API reports an expired or invalid token.

## Assessment demo

Follow [`docs/demo-walkthrough.md`](docs/demo-walkthrough.md) for a reproducible five-minute local demonstration using the sourced public examples and a clearly labeled temporary workspace incident. It walks through incident search, matching evidence, investigation, resolution analytics, and Markdown export, then cleans up the temporary record.
