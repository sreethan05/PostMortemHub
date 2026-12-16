# PostMortem Hub

PostMortem Hub is a blameless incident-learning workspace. Search incident history, coordinate investigations, record causes and fixes, and compare team issues with attributed public postmortems.

## Features

- Engineer and admin sign-in with role-based access.
- Report incidents, assign owners, update statuses, and record timestamped investigation notes.
- Require a root cause and fix before resolving a workspace incident.
- Search/filter by words, status, severity, service, and record source.
- Ask-style search prompts map to transparent filters and keyword search over saved records.
- Similar incidents show the source record and explain keyword overlap.
- Incident details summarize elapsed resolution/open time, timeline entries, and related resolved keyword matches.
- Public postmortems are attributed and read-only; workspace incidents remain separate and editable.
- Workspace dashboard metrics exclude public examples.
- Export resolved workspace incidents as Markdown postmortems.

## Stack and architecture

React + Vite → Express/Node REST API → MongoDB/Mongoose. The backend owns validation, lifecycle rules, authentication, and role checks.

```text
client/src/             React interface, prompt parser, and API client
server/src/models/      Mongoose schemas and indexes
server/src/routes/      Login and incident REST endpoints
server/src/middleware/  Authentication and error handling
server/src/services/    Similarity matching
server/src/scripts/     Public case seeding and local workspace JSON import
```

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

The local importer accepts a JSON array, or an object with an `incidents` array. Each record requires `title`, `description`, and `service`. Optional fields are `severity`, `status`, `assignee`, `reportedBy`, `rootCause`, `impact`, `contributingFactors`, `fix`, `openedAt`, `resolvedAt`, and `timeline`.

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

The test suites cover duration analytics, prompt parsing, API-client auth/error handling, and keyword similarity (including generic-word false positives). Live MongoDB workflows have checked login, incident creation and text search, resolution validation, similar matches, role-restricted deletion, source-linked public records, and workspace-only metrics.

## Code0 development experience

The assessment requires Code0 usage. The current `CODE0_WORKLOG.md` explicitly marks Code0 activities as pending; only real extension use should be added there. Before submission, record 3–5 tasks, what Code0 contributed, what you independently verified, and the final outcome.

## Known limitations

- Similar-incident suggestions use keyword overlap, not semantic meaning.
- There is no automatic monitoring, alerting, or Slack/email integration.
- The data model supports a single workspace.
- The import command currently accepts JSON; map CSV exports to the JSON fields first.

## Screenshots and demo

Add a screenshot and a short walkthrough before final assessment submission. The walkthrough should show prompt search, a cited public case, reporting a workspace incident, adding a timeline update, and resolving it with a cause and fix.
