# Maintainer handoff

## Repository

- Project: PostMortem Hub, a single-workspace incident response and learning app.
- Stack: React/Vite, Express/Node.js, MongoDB/Mongoose.
- Main setup and demo guide: [../README.md](../README.md).
- Operational deployment, backup, and scale notes: [operations.md](operations.md).
- Public incident provenance: [PUBLIC_POSTMORTEM_AUDIT.md](PUBLIC_POSTMORTEM_AUDIT.md).

## Local development

Requirements: Node.js 22+ (the repository pins a compatible major in .nvmrc), npm 10+, and MongoDB 7 or a MongoDB Atlas URI.

1. Copy server/.env.example to server/.env.
2. Configure a local MongoDB URI and a random JWT secret of at least 32 bytes.
3. From the repository root, run npm ci and npm run seed --workspace server.
4. Run npm run dev; open http://localhost:5173.

The seed command creates local engineer/admin demo users and source-linked public reference cases. Fixed demo credentials are not created in production.

## Verification commands

    npm test
    npm run build --workspace client
    npm audit

The test suite includes Supertest API coverage, client interaction and helper tests, and an opt-in real MongoDB persistence workflow. CI enables the MongoDB workflow against an isolated service database.

## Operational readiness

- Liveness: GET /api/health/live
- Database readiness: GET /api/health/ready
- Prometheus metrics: GET /metrics only when explicitly enabled
- Structured request logs include request IDs and route templates; they omit request bodies and query values.
- Docker Compose starts MongoDB, the application, Prometheus, and Grafana on loopback addresses.
- The free Render service is live at https://postmortem-hub.onrender.com and uses MongoDB Atlas. It can sleep while inactive; the first request may take up to a minute to wake it.
- Production seeding creates only the public engineer demo account and source-linked reference reports. It never bootstraps an admin account or overwrites an existing account.

## Known scaling limits

Login throttling uses process-local memory, so multi-instance deployment needs a shared store or gateway policy. Similar-incident candidates are bounded to 500 resolved records, while repeat-cause analytics currently read matching incidents into Node.js memory. Search is keyword-based, and the data model supports one workspace. Local Prometheus alerts have no external notification receiver.

## Latest verification

Verified against public commit `8032805` on 2026-12-19:

- `npm test`: 54 server tests, 12 Node client tests, and 3 Vitest UI tests passed; one optional real-Mongo persistence test was skipped because no disposable MongoDB URI was configured locally.
- The production client build passed and `git diff --check` was clean. GitHub [CI](https://github.com/sreethan05/PostMortemHub/actions/runs/50358749883) and [CodeQL](https://github.com/sreethan05/PostMortemHub/actions/runs/50358749908) passed.
- Render deployed commit `8032805` on the free service. Live readiness returned `status: ok` and `database: connected`; engineer demo sign-in succeeded.
- Live API workflow verified incident create, investigation status, assignment, timeline update, resolution with cause/fix, keyword search, prevention action creation, and workspace metrics. The test record is explicitly labelled `DEMO` and synthetic.
- The 27-second live report-match and resolved-postmortem recording is served from [`client/public/PostMortemHub-live-demo.webm`](../client/public/PostMortemHub-live-demo.webm). It shows a source-linked cause/fix match, the resolved synthetic record, its timeline, prevention action, and report export.
- The free Render instance can sleep and is not an HA production target. MongoDB-backed readiness and the live workflow were verified after deployment.

## Release checklist

- [x] Review changes and the Code0 activity record in [CODE0_WORKLOG.md](CODE0_WORKLOG.md).
- [x] Run the README setup and verification commands from a fresh clone.
- [x] Confirm screenshots/video use only seeded references or clearly simulated incident data.
- [x] Ensure no local .env, credentials, private exports, or user-owned untracked media are committed.
- [x] Confirm GitHub CI and CodeQL runs pass for the release commit.
- [x] Verify live MongoDB readiness, public engineer sign-in, incident creation/resolution, source search, and prevention-action workflow before publishing the demo links.
