import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Incident from '../models/Incident.js';

dotenv.config();
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env first.');
await mongoose.connect(process.env.MONGODB_URI);

const publicCases = [
  {
    title: 'Cloudflare route policy change withdrew critical prefixes',
    description: 'On June 21, 2022, a BGP prefix-advertisement policy change took 19 Cloudflare MCP data centers offline. The outage began at 06:27 UTC and affected about 50% of global requests at peak. This record summarizes Cloudflare’s public postmortem.',
    service: 'Cloudflare network', severity: 'Critical', status: 'Resolved', assignee: 'Public report', reportedBy: 'Cloudflare postmortem',
    rootCause: 'During a change to prefix-advertisement policy, reordered terms caused a critical subset of prefixes to be withdrawn.',
    fix: 'Cloudflare reverted the change; all affected data centers were online by 07:42 UTC. Follow-up work included safer MCP rollout procedures, redesigning the policy statement, and automated staggered deployment with commit-confirm rollback.',
    recordType: 'public', sourceLabel: 'Cloudflare · 21 Jun 2022', sourceUrl: 'https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022',
    openedAt: new Date('2022-06-21T06:27:00Z'), resolvedAt: new Date('2022-06-21T07:42:00Z'),
    timeline: [
      { kind: 'created', message: 'Outage began as the rollout reached MCP-enabled locations', actor: 'Cloudflare report', createdAt: new Date('2022-06-21T06:27:00Z') },
      { kind: 'note', message: 'Internal incident declared', actor: 'Cloudflare report', createdAt: new Date('2022-06-21T06:32:00Z') },
      { kind: 'note', message: 'Root cause identified; revert began', actor: 'Cloudflare report', createdAt: new Date('2022-06-21T06:58:00Z') },
      { kind: 'resolved', message: 'All affected data centers restored', actor: 'Cloudflare report', createdAt: new Date('2022-06-21T07:42:00Z') },
    ],
  },
  {
    title: 'GitHub metadata services degraded after regional database failover',
    description: 'A 43-second connectivity loss during maintenance on October 21, 2018 triggered MySQL failovers across regions. GitHub showed stale or inconsistent data and paused webhook delivery and GitHub Pages builds while restoring database consistency. The service degradation lasted 24 hours and 11 minutes.',
    service: 'GitHub metadata platform', severity: 'Critical', status: 'Resolved', assignee: 'Public report', reportedBy: 'GitHub post-incident analysis',
    rootCause: 'Loss of connectivity between the US East Coast network hub and primary data center led Orchestrator to promote West Coast primaries. Divergent writes and cross-region latency left the application tier unable to serve consistently.',
    fix: 'GitHub restored database backups, synchronized replicas, returned to a stable topology, and processed queued webhooks and Pages builds. Follow-up included preventing cross-region primary promotion and testing failure assumptions.',
    recordType: 'public', sourceLabel: 'GitHub · 21 Oct 2018', sourceUrl: 'https://github.blog/news-insights/company-news/oct21-post-incident-analysis/',
    openedAt: new Date('2018-10-21T22:52:00Z'), resolvedAt: new Date('2018-10-22T23:03:00Z'),
    timeline: [
      { kind: 'created', message: 'Network connectivity lost during optical equipment maintenance', actor: 'GitHub report', createdAt: new Date('2018-10-21T22:52:00Z') },
      { kind: 'note', message: 'Monitoring alerts showed database topology faults', actor: 'GitHub report', createdAt: new Date('2018-10-21T22:54:00Z') },
      { kind: 'note', message: 'Webhook and Pages processing paused to protect data integrity', actor: 'GitHub report', createdAt: new Date('2018-10-21T23:19:00Z') },
      { kind: 'note', message: 'Controlled database recovery plan started', actor: 'GitHub report', createdAt: new Date('2018-10-22T00:05:00Z') },
      { kind: 'note', message: 'Replicas synchronized and original topology restored', actor: 'GitHub report', createdAt: new Date('2018-10-22T16:24:00Z') },
      { kind: 'resolved', message: 'Backlog processed; all systems confirmed healthy', actor: 'GitHub report', createdAt: new Date('2018-10-22T23:03:00Z') },
    ],
  },
  {
    title: 'Cloudflare control plane and analytics outage after data-center power loss',
    description: 'From November 2 to November 4, 2023, a power failure at Cloudflare’s PDX-04 facility affected the control plane and analytics. Raw logs were unavailable for most customers. Cloudflare’s traffic and security network continued to operate; some control-plane services had hidden dependencies on the affected facility.',
    service: 'Cloudflare control plane', severity: 'Critical', status: 'Resolved', assignee: 'Public report', reportedBy: 'Cloudflare postmortem',
    rootCause: 'A ground fault at a utility transformer shut down the data center’s generators; UPS batteries ran out before power was restored. Some services assumed to be protected by the high-availability cluster still depended on PDX-04.',
    fix: 'Cloudflare restored most control-plane services through its disaster-recovery facility on November 2 and restored all services by November 4 at 04:25 UTC. Follow-up work focused on identifying hidden facility dependencies and testing a complete data-center failure.',
    recordType: 'public', sourceLabel: 'Cloudflare · 2 Nov 2023', sourceUrl: 'https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/',
    openedAt: new Date('2023-11-02T11:43:00Z'), resolvedAt: new Date('2023-11-04T04:25:00Z'),
    timeline: [
      { kind: 'created', message: 'Control plane and analytics outage began', actor: 'Cloudflare report', createdAt: new Date('2023-11-02T11:43:00Z') },
      { kind: 'note', message: 'Data-center routers became unreachable; response teams engaged', actor: 'Cloudflare report', createdAt: new Date('2023-11-02T11:44:00Z') },
      { kind: 'status', message: 'Most control-plane services restored at disaster-recovery facility', actor: 'Cloudflare report', createdAt: new Date('2023-11-02T17:57:00Z') },
      { kind: 'resolved', message: 'All services restored', actor: 'Cloudflare report', createdAt: new Date('2023-11-04T04:25:00Z') },
    ],
  },
];

for (const [email, name, role, password] of [
  ['engineer@postmortem.local', 'Maya Chen', 'engineer', 'Engineer123!'],
  ['admin@postmortem.local', 'Alex Morgan', 'admin', 'Admin123!'],
]) {
  await User.findOneAndUpdate({ email }, { name, email, role, passwordHash: await bcrypt.hash(password, 12) }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
}

await Incident.deleteMany({ title: { $in: [
  'Elevated API Gateway latency',
  'Billing database connection pool exhausted',
  'Scheduled jobs delayed in queue',
  'Database connection timeout after deploy',
] } });
for (const record of publicCases) {
  await Incident.findOneAndUpdate({ sourceUrl: record.sourceUrl }, record, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
}
console.log(`Seeded demo users and ${publicCases.length} cited public postmortems.`);
await mongoose.disconnect();
