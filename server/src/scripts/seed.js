import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Incident from '../models/Incident.js';
import { getDemoUsers, shouldSeedDemoUsers } from './seedPolicy.js';

dotenv.config();
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env first.');

const publicCases = [
  {
    title: 'Cloudflare route policy change withdrew critical prefixes',
    description:
      'On June 21, 2022, a network configuration rollout took 19 Cloudflare Multi-Colo PoP (MCP) data centers offline. The incident began at 06:27 UTC. Cloudflare reported that the outage impacted 50% of total requests, although the affected locations represented 4% of its network. This record is a source-linked summary of Cloudflare’s postmortem.',
    service: 'Cloudflare network',
    severity: 'Critical',
    status: 'Resolved',
    assignee: 'Public report',
    reportedBy: 'Cloudflare postmortem',
    rootCause:
      'While standardizing BGP communities on site-local prefixes, policy terms were reordered so REJECT-THE-REST ran before the site-local advertisement terms. The routers therefore withdrew critical site-local prefixes. Cloudflare lost direct access to affected locations and origin servers; its Multimog load balancer could no longer forward traffic between MCP servers, overloading smaller compute clusters.',
    impact:
      'Nineteen MCP locations went offline. Although these locations represented 4% of Cloudflare’s network, the outage impacted 50% of total requests. Users in affected regions could not reach websites and services relying on Cloudflare; other regions continued to operate normally.',
    contributingFactors:
      'Cloudflare created a change request, dry-ran and peer-reviewed the change, but the rollout steps were not small enough to catch the error before it reached all spines. The stagger did not include an MCP site until its final step. During recovery, engineers accidentally reverted one another’s changes, causing sporadic recurrence.',
    fix: 'Cloudflare began reverting the policy after identifying the cause at 06:58 UTC. All affected data centers were online and working by 07:42 UTC; the incident was closed at 08:00 UTC. Follow-up actions: add MCP-specific testing and deployment procedures, redesign the policy statement to prevent unsafe term ordering, improve rollout staggering, and add automated commit-confirm rollback.',
    recordType: 'public',
    sourceLabel: 'Cloudflare · 21 Jun 2022',
    sourceUrl: 'https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022',
    openedAt: new Date('2022-06-21T06:27:00Z'),
    resolvedAt: new Date('2022-06-21T07:42:00Z'),
    timeline: [
      {
        kind: 'note',
        message: 'Change deployed to the first, older-architecture location; no impact reported',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T03:56:00Z'),
      },
      {
        kind: 'note',
        message: 'Change reached busiest locations, but not MCP locations',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T06:17:00Z'),
      },
      {
        kind: 'created',
        message: 'Change reached MCP spines; 19 locations went offline',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T06:27:00Z'),
      },
      {
        kind: 'note',
        message: 'Internal incident declared',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T06:32:00Z'),
      },
      {
        kind: 'note',
        message: 'Router change used to verify root cause',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T06:51:00Z'),
      },
      {
        kind: 'note',
        message: 'Root cause understood; policy rollback began and first data center returned',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T06:58:00Z'),
      },
      {
        kind: 'resolved',
        message: 'All affected data centers restored',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T07:42:00Z'),
      },
      {
        kind: 'note',
        message:
          'Incident formally closed after intermittent recurrence during conflicting reverts',
        actor: 'Cloudflare report',
        createdAt: new Date('2022-06-21T08:00:00Z'),
      },
    ],
  },
  {
    title: 'GitHub metadata services degraded after regional database failover',
    description:
      'On October 21, 2018, routine replacement of failing 100G optical equipment caused a 43-second loss of connectivity between GitHub’s US East Coast network hub and primary data center. Automated MySQL topology changes then left the service degraded for 24 hours and 11 minutes, until October 22 at 23:03 UTC.',
    service: 'GitHub metadata platform',
    severity: 'Critical',
    status: 'Resolved',
    assignee: 'Public report',
    reportedBy: 'GitHub post-incident analysis',
    rootCause:
      'The brief network partition triggered Orchestrator’s Raft leadership deselection. West Coast and US East Coast public-cloud nodes formed a quorum and promoted West Coast MySQL primaries. East Coast databases held several seconds of writes that had not replicated west, while West Coast primaries accepted application writes for nearly 40 minutes. The regions diverged, so a safe failback was not possible. Applications in the East Coast also could not handle the cross-country latency to West Coast primaries.',
    impact:
      'Users saw stale or inconsistent information and slow or unavailable operations; webhook delivery and GitHub Pages builds were paused to protect data integrity. GitHub said no user data was lost, while manual reconciliation of a few seconds of unreplicated writes was still in progress when the report was published. Recovery queued more than five million webhook events and 80,000 Pages builds; about 200,000 webhook payloads expired and were dropped during processing.',
    contributingFactors:
      'Orchestrator was configured to promote primaries across regional boundaries even though the application tier could not support the resulting topology and latency. Replicas remained hours behind after primaries returned East; rising daytime write load slowed catch-up. Backups were taken every four hours and tested daily, but a full multi-terabyte cluster rebuild had not previously been needed; remote transfer plus decompression, checksumming, preparation, and loading took hours. GitHub had not previously seen an internal network partition of this magnitude.',
    fix: 'Recovery restored affected MySQL clusters from backups, synchronized replicas, returned to the original stable topology, then processed queued jobs. Primaries were back in the East Coast at 11:12 UTC; replicas were synchronized and the original topology restored at 16:24 UTC; queued webhooks and Pages builds were fully processed and status returned to green at 23:03 UTC. Planned follow-ups included preventing cross-region primary promotion, progressing toward active/active/active N+1 data-center redundancy, clearer component-level status reporting, proactive failure testing with fault injection and chaos engineering, and more accurate recovery estimates.',
    recordType: 'public',
    sourceLabel: 'GitHub · 21 Oct 2018',
    sourceUrl: 'https://github.blog/news-insights/company-news/oct21-post-incident-analysis/',
    openedAt: new Date('2018-10-21T22:52:00Z'),
    resolvedAt: new Date('2018-10-22T23:03:00Z'),
    timeline: [
      {
        kind: 'created',
        message: 'Network connectivity lost during optical equipment maintenance',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T22:52:00Z'),
      },
      {
        kind: 'note',
        message: 'Monitoring alerts began; responders later found unexpected database topologies',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T22:54:00Z'),
      },
      {
        kind: 'note',
        message: 'Responders determined that numerous database topologies were unexpected',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T23:02:00Z'),
      },
      {
        kind: 'note',
        message: 'Deployment tooling locked to prevent further topology changes',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T23:07:00Z'),
      },
      {
        kind: 'status',
        message: 'Incident coordinator escalated status to red',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T23:13:00Z'),
      },
      {
        kind: 'note',
        message: 'Webhook and Pages processing paused to protect data integrity',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-21T23:19:00Z'),
      },
      {
        kind: 'note',
        message: 'Controlled database recovery plan started',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T00:05:00Z'),
      },
      {
        kind: 'note',
        message: 'Backup restoration underway for all affected MySQL clusters',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T00:41:00Z'),
      },
      {
        kind: 'note',
        message:
          'Several clusters restored in the East Coast and began replicating newer West Coast writes',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T06:51:00Z'),
      },
      {
        kind: 'note',
        message:
          'All database primaries established in the East Coast; replica lag still caused inconsistent reads',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T11:12:00Z'),
      },
      {
        kind: 'note',
        message: 'Additional read replicas reduced load so replication could catch up',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T13:15:00Z'),
      },
      {
        kind: 'note',
        message: 'Replicas synchronized and original topology restored',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T16:24:00Z'),
      },
      {
        kind: 'note',
        message:
          'Backlog processing began: over 5 million webhook events and 80,000 Pages builds were queued',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T16:45:00Z'),
      },
      {
        kind: 'resolved',
        message:
          'Pending webhooks and Pages builds processed; systems confirmed healthy and status returned to green',
        actor: 'GitHub report',
        createdAt: new Date('2018-10-22T23:03:00Z'),
      },
    ],
  },
  {
    title: 'Cloudflare control plane and analytics outage after data-center power loss',
    description:
      'From November 2 to November 4, 2023, a power failure at Cloudflare’s PDX-04 facility affected control-plane services and analytics. Raw log services were unavailable for most customers. Cloudflare reported that network traffic and security services continued to work, although customers sometimes could not change settings through the dashboard or API.',
    service: 'Cloudflare control plane',
    severity: 'Critical',
    status: 'Resolved',
    assignee: 'Public report',
    reportedBy: 'Cloudflare postmortem',
    rootCause:
      'Cloudflare’s report said a ground fault occurred on a PGE transformer at about 11:40 UTC and that protective systems shut down the facility’s generators. Cloudflare believed the transformer was on the remaining utility feed and that the fault may have been related to earlier unplanned maintenance, but said neither point was confirmed by PGE or Flexential. UPS batteries began failing after about four minutes, before generator power was restored. Separately, services expected to be protected by the high-availability cluster depended on Kafka and ClickHouse systems located only in PDX-04.',
    impact:
      'PDX-04 was Cloudflare’s largest of three Oregon facilities and housed its largest analytics cluster, more than one-third of its high-availability cluster machines, and services not yet onboarded to that cluster; Cloudflare used about 10% of the facility’s capacity. Most control-plane services moved to European disaster recovery and stabilized by November 2 at 17:57 UTC. Customers could still have intermittent dashboard/API modification errors, while raw logs and some services stayed unavailable longer. Cloudflare’s network traffic and security services continued to work. Most dashboard/API analytics had no loss because of EU replicas, but some non-EU datasets had persistent gaps; most Logpush logs from the event were not processed and were not recoverable.',
    contributingFactors:
      'Flexential did not notify Cloudflare when it switched the facility to generators; Cloudflare did not receive its first facility-issue notice until 12:28 UTC. Cloudflare could not confirm with PGE or Flexential which transformer had the fault or whether earlier utility maintenance caused it. It also had no confirmed explanation for running generators alongside the remaining feed. Cloudflare said, based on employee accounts not officially confirmed by the provider, that restart required manual generator access after circuits tripped, the access-control system lacked battery backup, and overnight staffing had no experienced operations/electrical expert. Some high-availability services depended on Kafka and ClickHouse available only in PDX-04; the entire facility had never been taken offline in disaster-recovery testing, and GA products were not required to use the high-availability cluster. Failed breakers and the need to bootstrap the facility further delayed restoration.',
    fix: 'Cloudflare started services at its European disaster-recovery site from 13:43 UTC on November 2; after rate-limiting a thundering herd of API calls, the migrated services were stable by 17:57 UTC. The facility’s feeds were reported clean at 22:48 UTC. Cloudflare chose to resume the PDX-04 move the next morning to reduce the risk of mistakes after a day of emergency work. Restoration began November 3 with a full facility bootstrap; configuration-management servers took three hours to rebuild and individual servers took 10 minutes to two hours. All services were restored by November 4 at 04:25 UTC. Planned “Code Orange” work included removing core-facility dependencies from control-plane configuration, requiring GA products to have tested disaster-recovery plans and HA-cluster compliance, full-facility chaos tests, data-center audits, blast-radius reduction, and a logging/analytics DR plan to prevent dropped logs.',
    recordType: 'public',
    sourceLabel: 'Cloudflare · 2 Nov 2023',
    sourceUrl:
      'https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/',
    openedAt: new Date('2023-11-02T11:44:00Z'),
    resolvedAt: new Date('2023-11-04T04:25:00Z'),
    timeline: [
      {
        kind: 'note',
        message:
          'Unplanned utility maintenance affected the first power feed; facility switched to generators without notifying Cloudflare',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T08:50:00Z'),
      },
      {
        kind: 'note',
        message: 'Ground fault reported on a utility transformer; its exact cause was unconfirmed',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T11:40:00Z'),
      },
      {
        kind: 'created',
        message: 'Routers went offline; facility UPS batteries ran out between 11:44 and 12:01 UTC',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T11:44:00Z'),
      },
      {
        kind: 'note',
        message: 'Flexential sent its first notice of a facility power issue',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T12:28:00Z'),
      },
      {
        kind: 'note',
        message:
          'Generators restarted with partial facility power; failed circuit breakers blocked restoration',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T12:48:00Z'),
      },
      {
        kind: 'status',
        message: 'Decision made to fail over services to European disaster recovery',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T13:40:00Z'),
      },
      {
        kind: 'note',
        message:
          'First services started at the disaster-recovery site; API rate limits added after a thundering herd',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T13:43:00Z'),
      },
      {
        kind: 'status',
        message: 'Most control-plane services restored at disaster-recovery facility',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T17:57:00Z'),
      },
      {
        kind: 'note',
        message: 'Facility power feeds reported restored; clean power confirmed',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-02T22:48:00Z'),
      },
      {
        kind: 'resolved',
        message: 'All services restored',
        actor: 'Cloudflare report',
        createdAt: new Date('2023-11-04T04:25:00Z'),
      },
    ],
  },
];

await mongoose.connect(process.env.MONGODB_URI);
try {
  if (shouldSeedDemoUsers()) {
    for (const [email, name, role, password] of getDemoUsers()) {
      const userFields = { name, email, role, passwordHash: await bcrypt.hash(password, 12) };
      const update =
        process.env.NODE_ENV === 'production' ? { $setOnInsert: userFields } : userFields;

      await User.findOneAndUpdate({ email }, update, {
        upsert: true,
        returnDocument: 'after',
        setDefaultsOnInsert: true,
      });
    }
  }

  for (const record of publicCases) {
    await Incident.findOneAndUpdate({ sourceUrl: record.sourceUrl }, record, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(
    `Seeded ${publicCases.length} cited public postmortems${
      shouldSeedDemoUsers() ? ' and local demo users' : '; demo users were not created'
    }.`,
  );
} finally {
  await mongoose.disconnect();
}
