import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPostmortemReport } from '../src/postmortemReport.js';

const incident = {
  _id: 'incident-123456',
  title: 'Checkout requests time out',
  service: 'Checkout API',
  severity: 'High',
  reportedBy: 'Engineer',
  openedAt: '2026-12-16T10:00:00.000Z',
  resolvedAt: '2026-12-16T11:00:00.000Z',
  description: 'Checkout requests exceeded the configured timeout.',
  rootCause: 'The connection pool was exhausted.',
  fix: 'Increased pool capacity and added saturation alerts.',
  timeline: [
    {
      actor: 'Engineer',
      message: 'Resolved the issue',
      createdAt: '2026-12-16T11:00:00.000Z',
    },
  ],
};

test('postmortem exports assigned corrective actions and completion state', () => {
  const report = buildPostmortemReport({
    ...incident,
    correctiveActions: [
      {
        title: 'Add connection pool alert',
        owner: 'Platform Engineer',
        dueDate: '2026-12-20',
        status: 'Done',
        completedAt: '2026-12-17T09:00:00.000Z',
      },
      {
        title: 'Load test peak checkout traffic',
        owner: 'Checkout Team',
        dueDate: '2026-12-24',
        status: 'In Progress',
        completedAt: null,
      },
    ],
  });

  assert.match(report, /## Corrective actions/);
  assert.match(
    report,
    /\[x\] Add connection pool alert — Owner: Platform Engineer; due: 2026-12-20; status: Done; completed/,
  );
  assert.match(
    report,
    /\[ \] Load test peak checkout traffic — Owner: Checkout Team; due: 2026-12-24; status: In Progress/,
  );
  assert.match(report, /## Investigation timeline[\s\S]*Resolved the issue/);
});

test('postmortem omits the corrective-action section when no actions are recorded', () => {
  const report = buildPostmortemReport(incident);
  assert.doesNotMatch(report, /## Corrective actions/);
  assert.match(report, /## Fix and remediation[\s\S]*Increased pool capacity/);
});
