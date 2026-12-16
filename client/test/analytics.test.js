import test from 'node:test';
import assert from 'node:assert/strict';
import { formatElapsed } from '../src/analytics.js';

test('formats a recorded resolution duration in hours and minutes', () => {
  assert.equal(formatElapsed('2026-12-16T08:00:00Z', '2026-12-16T10:35:00Z'), '2h 35m');
});

test('formats longer resolution durations in days and hours', () => {
  assert.equal(formatElapsed('2026-12-14T08:00:00Z', '2026-12-16T10:00:00Z'), '2d 2h');
});

test('uses the supplied current time for unresolved incidents', () => {
  assert.equal(formatElapsed('2026-12-16T08:00:00Z', null, Date.parse('2026-12-16T09:20:00Z')), '1h 20m');
});

test('shows an em dash when the report timestamp is invalid', () => {
  assert.equal(formatElapsed('not-a-date', '2026-12-16T10:00:00Z'), '—');
});
