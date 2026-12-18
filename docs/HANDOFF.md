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
- The Render blueprint is deployment configuration only. A hosted application and database must be separately provisioned and verified; do not advertise a live URL until then.

## Known scaling limits

Login throttling uses process-local memory, so multi-instance deployment needs a shared store or gateway policy. Similar-incident candidates are bounded to 500 resolved records, while repeat-cause analytics currently read matching incidents into Node.js memory. Search is keyword-based, and the data model supports one workspace. Local Prometheus alerts have no external notification receiver.

## Latest verification

Verified against public commit `c8e85a7` on 2026-12-18:

- Source test run with MongoDB integration enabled: 53 server tests, 12 client tests, and 3 UI tests passed.
- Production client build passed; `npm audit` reported zero vulnerabilities; the full CI Prettier file list passed.
- A fresh public clone followed the README: `npm ci`, local seed, `npm test`, client build, and audit all completed. The default test run passed 51 server tests and 15 client/UI tests; two server tests skipped as designed because the README flow does not enable the optional Mongo integration and production-asset test.
- GitHub [CI](https://github.com/sreethan05/PostMortemHub/actions/runs/50337760717) and [CodeQL](https://github.com/sreethan05/PostMortemHub/actions/runs/50337760687) passed for this commit.
- No hosted app or managed database is provisioned. Follow the deployment procedure only after Render and MongoDB Atlas are configured.

## Release checklist

- [x] Review changes and the Code0 activity record in [CODE0_WORKLOG.md](CODE0_WORKLOG.md).
- [x] Run the README setup and verification commands from a fresh clone.
- [x] Confirm screenshots/video use only seeded references or clearly simulated incident data.
- [x] Ensure no local .env, credentials, private exports, or user-owned untracked media are committed.
- [x] Confirm GitHub CI and CodeQL runs pass for the release commit.
- [ ] If deploying, verify MongoDB readiness, demo sign-in, incident creation/resolution, and removal of temporary data before publishing the demo link.
