# PostMortem Hub

A blameless incident learning workspace for software teams, presented in the Afteraction operations interface. Report production incidents, coordinate investigation, capture the root cause and remediation, then reuse resolved postmortems when a similar failure returns.

## Features

- Engineer and admin sign-in with role-based incident deletion.
- Incident creation, status lifecycle, assignment, search, severity filters, and timeline updates.
- Resolution requires both root cause and fix.
- Similar resolved incident suggestions use explainable keyword overlap.
- Dashboard metrics for active/critical incidents, affected services, and average time to resolution.
- Responsive, calm operations dashboard with readable incident tables, clear severity cues, and report-ready resolution notes.

## Stack and architecture

React + Vite → Express/Node REST API → MongoDB/Mongoose. The API validates workflow rules and owns auth and role checks; the client is a separate workspace.

```text
client/src/             React UI and API client
server/src/models/      Mongoose schemas and indexes
server/src/routes/      Login and incident REST endpoints
server/src/middleware/  Authentication and error handling
server/src/services/    Similarity matching
server/src/scripts/     Demo data seeding
```

## Requirements

- Node.js 20 or newer and npm.
- MongoDB locally, or a MongoDB Atlas database.

## Setup

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` to your database and replace `JWT_SECRET` with a long random value. Docker users can start the database with `docker compose up -d mongo`.
3. Install dependencies from the project root:

   ```bash
   npm install
   ```

4. Seed demo users and sample incidents:

   ```bash
   npm run seed --workspace server
   ```

5. Run the API and React app together:

   ```bash
   npm run dev
   ```

Open <http://localhost:5173>. The API health endpoint is <http://localhost:4000/api/health>.

## Demo accounts

The seed script creates these local demo accounts:

| Role | Email | Password |
|---|---|---|
| Engineer | `engineer@postmortem.local` | `Engineer123!` |
| Admin | `admin@postmortem.local` | `Admin123!` |

These are for local assessment use only. Do not reuse them in a deployed environment.

## Verification

```bash
npm test
npm run build --workspace client
```

The backend and client test suites cover similarity/tokenization behavior and API-client auth/error handling. The React production build was verified. A live MongoDB API smoke run also verified login, create, resolution validation, similar matches, role-restricted deletion, and admin deletion.

## Code0 development experience

The assessment requires use of the Code0 VS Code extension. This repository is being built with an AI assistant, but no Code0 interaction has been recorded yet. I will not claim Code0 work that did not happen. Before submission, use the Code0 extension on 3–5 tasks, record its suggestion, independently verify the result, and update `CODE0_WORKLOG.md` with accurate details.

## Known limitations

- Similar incidents are matched using shared words rather than semantic meaning.
- There is no automatic monitoring, alerting, or Slack/email integration.
- The current data model supports one workspace.
- The dashboard only shows metrics derived from stored incident records; monitoring integrations and richer service health history are future work.

## Screenshots and demo

Before final assessment submission, capture a dashboard screenshot after starting the app and seeding the database, then add it under `docs/`. A short screen recording should show login, creating an incident, adding a timeline update, and resolving it with cause and fix.
