import test from 'node:test';
import assert from 'node:assert/strict';
import { averageResolutionHours, repeatedRootCauseSummary } from '../src/services/analytics.js';

test('averages valid resolved workspace durations and ignores invalid ranges', () => {
  const records = [
    { recordType: 'workspace', status: 'Resolved', openedAt: '2026-12-16T08:00:00Z', resolvedAt: '2026-12-16T10:00:00Z' },
    { recordType: 'workspace', status: 'Resolved', openedAt: '2026-12-16T08:00:00Z', resolvedAt: '2026-12-16T12:00:00Z' },
    { recordType: 'workspace', status: 'Investigating', openedAt: '2026-12-16T08:00:00Z', resolvedAt: '2026-12-16T16:00:00Z' },
    { recordType: 'workspace', status: 'Resolved', openedAt: '2026-12-16T12:00:00Z', resolvedAt: '2026-12-16T11:00:00Z' },
    { recordType: 'workspace', status: 'Resolved', openedAt: 'invalid', resolvedAt: '2026-12-16T13:00:00Z' },
    { recordType: 'public', status: 'Resolved', openedAt: '2026-12-16T00:00:00Z', resolvedAt: '2026-12-17T00:00:00Z' },
  ];

  assert.equal(averageResolutionHours(records), 3);
});

test('counts repeated resolved causes only for the same workspace service', () => {
  const records = [
    { recordType: 'workspace', status: 'Resolved', service: 'API Gateway', rootCause: 'Database Pool Exhaustion!' },
    { recordType: 'workspace', status: 'Resolved', service: 'api gateway', rootCause: 'database pool exhaustion' },
    { recordType: 'workspace', status: 'Resolved', service: 'Billing API', rootCause: 'database pool exhaustion' },
    { recordType: 'workspace', status: 'Investigating', service: 'API Gateway', rootCause: 'database pool exhaustion' },
    { recordType: 'public', status: 'Resolved', service: 'API Gateway', rootCause: 'database pool exhaustion' },
  ];

  assert.deepEqual(repeatedRootCauseSummary(records), {
    repeatRootCauses: 1,
    incidentsWithRepeatRootCause: 2,
  });
});

test('returns zero repeated causes for empty data', () => {
  assert.deepEqual(repeatedRootCauseSummary([]), {
    repeatRootCauses: 0,
    incidentsWithRepeatRootCause: 0,
  });
});
