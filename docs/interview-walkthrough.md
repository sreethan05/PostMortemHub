# Interview walkthrough and change exercise

Use this outline to rehearse a ten-minute explanation. Keep the app open and explain each screen while you perform the matching step. The goal is to describe the design and its limits in your own words rather than recite this document.

## Ten-minute walkthrough

### 0:00–1:00 — The problem

Incident details often remain in chat or in one engineer's memory. PostMortem Hub gives the report, response timeline, cause, remediation, and prevention work one durable home. GitHub remains the place for code review and issue tracking; the incident record links to that work but does not create or synchronize GitHub issues.

### 1:00–2:00 — The architecture

The React/Vite client uses a small API module to call Express routes. Express owns authentication, validation, role checks, and incident lifecycle rules. Mongoose stores users and incidents in MongoDB. Investigation timeline events and corrective actions are embedded in their parent incident so the incident can be read as one response history.

### 2:00–3:30 — Data provenance

The public catalog contains attributed, paraphrased summaries of published Cloudflare and GitHub postmortems. Open a source record and show the publisher link. Public examples are read-only and do not contribute to workspace analytics. The demo workspace report is clearly labelled SIMULATED; its hypothetical cause and fix are not presented as part of the published report.

### 3:30–4:30 — Prior-incident suggestions

Start a report with the Cloudflare control-plane service and power-loss symptoms. The app sends a read-only draft lookup to the similar-incidents endpoint. Explain the displayed score and shared-term evidence, then open the source-linked cause and recovery actions. The score is keyword overlap, not an AI claim or semantic search.

### 4:30–6:00 — Investigation and resolution

Create the simulated report, assign an owner, move it to Investigating, and add a timestamped note. Show that the API requires a non-empty root cause and fix before resolution. The route validates the effective status, updates resolvedAt, and appends the lifecycle event to the timeline. Reopening clears resolvedAt.

### 6:00–7:00 — Follow-up and analytics

Show the per-incident elapsed time, timeline count, and related matches. Workspace metrics exclude public examples and define repeat causes as the same normalized cause text on the same service. A prevention action carries an owner, due date, status history, and completion event.

### 7:00–8:00 — Security and access

Passwords are hashed with bcrypt, sessions are signed bearer tokens, and expired or invalid sessions are cleared by the client. The login route limits failed attempts. Engineers can update workspace incidents; public source records are read-only and deletion is administrator-only. CORS is restricted to configured frontend origins.

### 8:00–9:00 — Verification and operations

Show the Supertest API coverage, React interaction tests, and the real-MongoDB lifecycle integration test. CI checks formatting, tests, the production build, dependency audit, Docker/Compose configuration, and CodeQL. Liveness and database-readiness are separate endpoints; the local Compose stack provisions Prometheus and Grafana.

### 9:00–10:00 — Trade-offs

Keyword matching and repeat-cause grouping are explainable but do not understand meaning. Similarity checks a bounded recent history, analytics aggregate matching workspace records in Node.js memory, login limiting is process-local, and the domain model supports one workspace. Explain which limits fit a small assessment demo and what you would move to a search index, aggregation pipeline, shared rate-limit store, or tenant-scoped data model at larger scale.

## Live code-change exercise: add a Monitoring status

If asked to add a status, first agree on its meaning: Monitoring is an active response state, so it still counts as open; only Resolved is terminal.

1. Add Monitoring to the incident status enum in server/src/models/Incident.js and the accepted PATCH values in server/src/routes/incidents.js.
2. Add it to the JSON importer allow-list in server/src/services/importValidation.js so imports and live edits accept the same status.
3. Add it to the incident detail status controls in client/src/components/IncidentModals.jsx and the dashboard status filters in client/src/components/DashboardView.jsx. Confirm the existing generated status class has a readable style.
4. Add API tests for updating/filtering the new state and importer validation. Add a metric assertion that Monitoring remains open.
5. Run npm test and npm run build --workspace client; explain the behavior change and any migration needs before merging.

The corrective-action state machine is separate: Open, In Progress, and Done belong to prevention actions and should not be changed for this exercise.

## Questions to expect

- Why keep timeline entries embedded in the incident document?
- How does the app prevent workspace analytics from counting public examples?
- What does the similarity score actually measure?
- What is the effect of the process-local rate-limit store when more than one API replica is running?
- Which API and UI checks prove a resolved incident cannot lose its cause and fix?
- What would have to change before supporting multiple organizations?
