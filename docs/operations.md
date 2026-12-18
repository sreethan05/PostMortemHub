# Operations and deployment runbook

This project now includes operational controls for a small assessment deployment. The Render blueprint is configuration only; no cloud service, Atlas cluster, backup plan, or alert destination has been created.

## Runtime signals

| Signal               | Endpoint or location    | Meaning                                                                                                           |
| -------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Liveness             | `GET /api/health/live`  | The Node process can accept HTTP requests; does not depend on MongoDB.                                            |
| Readiness            | `GET /api/health/ready` | Returns `200` only while MongoDB is connected, otherwise `503`.                                                   |
| Compatibility health | `GET /api/health`       | Same database-aware status as readiness.                                                                          |
| Metrics              | `GET /metrics`          | Prometheus text, enabled only when `METRICS_ENABLED=true`. Disabled in the cloud blueprint.                       |
| Request logs         | stdout/stderr           | JSON with timestamp, request ID, normalized route, status, and duration. Query strings and bodies are not logged. |

The Prometheus registry exports request count, request duration histogram, process/runtime metrics, and a MongoDB connection gauge. Route labels use Express route templates; unmatched paths share one label to avoid cardinality growth. Alert rules cover API scrape failure, disconnected MongoDB, sustained 5xx ratio, and p95 latency. The local Grafana dashboard is provisioned from files in `grafana/`.

The health checks are not a service-level objective. A team deploying this beyond a demo should define an availability/error-budget target from real traffic and tune alerts after collecting a representative baseline.

## Local container operations

See the Compose setup in the README. Important behavior:

- MongoDB requires a local root account and stores data in the named `mongo_data` volume.
- The app image runs as the unprivileged `node` user and receives `SIGTERM` through Compose's init process. It stops accepting work, drains active HTTP requests, and closes MongoDB on shutdown.
- The API starts listening before the database is ready. It retries initial MongoDB connections with a bounded exponential delay; readiness remains `503` until the connection succeeds.
- The app has explicit Mongo connection-pool bounds. When a running database becomes temporarily unreachable, API failures return `503` with `Retry-After` rather than looking like application validation errors.
- Prometheus and Grafana ports, MongoDB, and the app bind to `127.0.0.1`; do not change these bindings on a public host without adding authentication, TLS, and firewall rules.
- Compose preserves MongoDB and monitoring data on `docker compose down`. `docker compose down -v` deletes those local volumes.

## First production administrator

Production seeding does not create demo accounts by default. It can create only the public engineer demo account when explicitly run with `SEED_DEMO_USERS=true`; it never creates the fixed local demo admin. Seed the source-linked public examples separately, then create any private administrator from a trusted terminal that can connect to Atlas. The admin script validates its input, hashes the password, and refuses to overwrite an existing account.

For Bash, read secrets without putting them in shell history:

```bash
read -rsp 'MongoDB URI: ' MONGODB_URI; echo
read -rp 'Admin email: ' BOOTSTRAP_ADMIN_EMAIL
read -rp 'Admin name: ' BOOTSTRAP_ADMIN_NAME
read -rsp 'Admin password (16+ characters): ' BOOTSTRAP_ADMIN_PASSWORD; echo
export MONGODB_URI BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_NAME BOOTSTRAP_ADMIN_PASSWORD
npm run create-admin --workspace server
unset MONGODB_URI BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_NAME BOOTSTRAP_ADMIN_PASSWORD
```

The bootstrap password must be at least 16 characters and no more than 72 UTF-8 bytes. Do not paste it into a command argument, commit it, or reuse the local demo password. This one-time script does not implement password rotation or recovery; manage the account through a separate trusted process if those features are needed.

## MongoDB backup and restore

Use Atlas-managed scheduled backups for a hosted database, according to the selected Atlas tier and recovery objectives. The Render blueprint does not configure database backups. Restrict Atlas access to trusted IP addresses or private networking; do not add `0.0.0.0/0`. Render services use regional outbound IP ranges, and Render offers dedicated outbound IPs as a separate paid capability. See [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses), [Render dedicated IPs](https://render.com/docs/dedicated-ips), and [MongoDB Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

For a manual logical backup, install the official MongoDB Database Tools and provide a URI from a secret manager or a hidden terminal prompt. Never check backup archives into Git. The command below writes a compressed archive to a local `backups/` folder:

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$env:MONGODB_URI = Read-Host 'MongoDB connection URI'
$archive = Join-Path backups "postmortem-$(Get-Date -Format yyyyMMdd-HHmmss).archive.gz"
mongodump --uri="$env:MONGODB_URI" --db=postmortem_hub --archive="$archive" --gzip
Remove-Item Env:MONGODB_URI
```

To validate recovery, restore the archive into a separate staging database, start the app against that staging URI, and verify sign-in, incident search, and representative incident details. Do not restore over production until you have an approved recovery window and a current pre-restore backup. MongoDB documents [`mongodump`](https://www.mongodb.com/docs/database-tools/mongodump/) and [`mongorestore`](https://www.mongodb.com/docs/database-tools/mongorestore/) as the logical backup and restore tools.

## Render deployment

1. Create a MongoDB Atlas cluster and a dedicated least-privilege application user. Obtain the SRV URI and restrict the Atlas project IP access list to the Render service's outbound CIDRs or a dedicated egress IP. Do not use `0.0.0.0/0`.
2. In Render, create a Blueprint using the repository's `render.yaml`. Enter the Atlas URI when prompted. Render generates `JWT_SECRET`; the service uses one trusted proxy hop, readiness checks, and keeps `/metrics` disabled.
3. Wait for the first deployment to pass `/api/health/ready`. Render uses this health-check path to gate traffic to a deployment; see [Render health checks](https://render.com/docs/health-checks).
4. Run `npm run seed --workspace server` to upsert the source-linked public examples. To provision the published engineer demo login, run the command once from the Render Shell with `SEED_DEMO_USERS=true`; production seeding creates only that engineer account. Unset the temporary variable after seeding. This operation does not delete workspace data. Create a private administrator separately with the one-time script above if admin-only operations are needed.
5. Use the Render service URL as the assessment demo only after confirming sign-in, one read-only source record, creation/resolution of a temporary workspace incident, and deletion of that temporary record.

The blueprint uses a free web instance to avoid silently provisioning a paid service. Free instances can sleep; the configuration is for an interview demo rather than high availability. For production, choose an always-on service plan, a MongoDB replica set with a tested backup/restore plan, and a notification receiver for alerts. Hosted deployment still requires the owner's Render and Atlas accounts and network configuration.

## Scale-out and known operational limits

- The application holds no user session in process memory; signed bearer tokens let API instances serve requests independently.
- The MongoDB pool size is configurable per instance. Before scaling replicas, budget the total connections as `replicas × MONGO_MAX_POOL_SIZE` and check the Atlas connection limit.
- Login rate limiting currently uses an in-process store. With multiple API instances, a user can receive a separate allowance on each instance; move the limiter to a shared Redis store or enforce the policy at a shared gateway before scale-out.
- Similarity checks a bounded set of up to 500 resolved records, while repeated-cause analytics currently load matching workspace incidents into Node memory. For larger datasets, move matching and aggregation into MongoDB aggregation/search indexes or a dedicated search service.
- The domain model supports one workspace. Multi-tenant deployment requires tenant identifiers on every persisted record, tenant-scoped indexes/queries, and isolation tests before accepting more than one organization.
- Prometheus alert rules evaluate and appear in the local UI, but there is no email, Slack, PagerDuty, or Alertmanager receiver configured. Configure a secured receiver before relying on alerts for a hosted service.

## CI and security automation

Every push and pull request runs tests, the production client build, the full npm audit, Compose configuration validation, and a production Docker build. CodeQL scans JavaScript on pushes, pull requests, and weekly; Dependabot proposes npm, GitHub Actions, and Docker updates. Review and test dependency updates before merging; no workflow automatically deploys a cloud service from this repository.

The CI job starts an isolated MongoDB service and enables the real persistence workflow test. To run that test locally, use a unique disposable database name (the test drops its selected database before and after the run), for example in PowerShell:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/postmortem_hub_ci_local_test'
$env:RUN_MONGO_INTEGRATION = 'true'
npm test
Remove-Item Env:MONGODB_URI, Env:RUN_MONGO_INTEGRATION
```
