# Product and engineering plan

## Product goal

PostMortem Hub helps a software team preserve incident context from report through resolution. Engineers can search prior incidents and use recorded causes, fixes, and follow-up work when investigating a recurrence.

## Primary workflows

1. An engineer reports an incident with impact, affected service, severity, and an optional GitHub issue or pull request.
2. The application searches recent resolved records and displays keyword overlap with the prior cause and fix before the new report is submitted.
3. Responders assign an owner and record investigation events in the incident timeline.
4. A responder supplies a root cause and remediation before marking the incident resolved.
5. The team creates preventive actions, tracks owners and due dates, reviews workspace-only analytics, and exports a Markdown postmortem.

Public source examples are attributed reference material and read-only. Local demo incidents are clearly identified as simulated; they are not presented as customer or production data.

## Application boundaries

- **React + Vite (client/)** renders the dashboard, incident catalog, detail drawer, follow-up board, and sign-in flow.
- **Express + Node.js (server/)** provides JSON APIs, validation, lifecycle rules, authentication, search, similarity evidence, and analytics.
- **MongoDB + Mongoose** stores users and incidents. Each incident contains its investigation timeline and corrective actions.
- **Operations** are described in [operations.md](operations.md); Compose provisions a local app, MongoDB, Prometheus, and Grafana stack. [render.yaml](../render.yaml) is an optional blueprint that requires separately provisioned Atlas and Render accounts.

## Domain rules

- Only workspace records may be changed or deleted; public examples are read-only.
- A resolved incident must have a non-empty root cause and fix.
- Corrective actions belong to a workspace incident and retain timestamped state changes.
- Workspace metrics exclude public reference records.
- Similarity and repeat-cause matching are explainable keyword/text comparisons, not semantic inference.
- Authentication uses signed eight-hour tokens; the login endpoint limits failed attempts.

## Verification gates

Before release, follow the clean setup in [../README.md](../README.md), then run:

    npm ci
    npm test
    npm run build --workspace client
    npm audit

CI additionally tests MongoDB-backed persistence, validates formatting and Compose configuration, builds the production container, and runs CodeQL analysis.

## Next engineering priorities

- Deploy an interview demo only after a managed MongoDB database, restricted network access, bootstrap administrator, and health-check smoke test are in place.
- Use a shared rate-limit store before scaling the API beyond one instance.
- Move similarity scoring and repeat-cause aggregation into database/search infrastructure as the dataset grows.
- Add tenant-scoped data and isolation tests before supporting multiple organizations.
- Configure a secured alert receiver and recovery objectives before treating the local observability stack as production monitoring.
