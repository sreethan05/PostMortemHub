import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isEligibleRelatedMatch,
  minimumRelatedScore,
  similarityEvidence,
  similarityScore,
  tokenize,
} from '../src/services/similarity.js';

test('tokenize ignores short words and punctuation', () => {
  assert.deepEqual([...tokenize('API: timeout! at db')].sort(), ['api', 'timeout']);
});

test('similarity is symmetric and rewards shared incident terms', () => {
  const a = {
    title: 'Database connection timeout',
    description: 'Billing requests fail',
    service: 'Billing Engine',
  };
  const b = {
    title: 'Connection timeout in database',
    description: 'Billing queue affected',
    service: 'Billing Engine',
  };

  assert.equal(similarityScore(a, b), similarityScore(b, a));
  assert.ok(similarityScore(a, b) > 0.4);
});

test('unrelated incidents have no keyword overlap', () => {
  const a = { title: 'Cache eviction', description: 'Memory pressure', service: 'Search' };
  const b = { title: 'TLS certificate rotation', description: 'Handshake errors', service: 'Identity' };

  assert.equal(similarityScore(a, b), 0);
});

test('generic incident wording and one shared term do not create a false match', () => {
  const a = {
    title: 'Incident report on database pool saturation',
    description: 'A service issue affected customers',
    service: 'API Gateway',
  };
  const b = {
    title: 'Database service outage',
    description: 'A critical issue affected requests',
    service: 'Billing Engine',
  };

  assert.equal(similarityScore(a, b), 0);
});

test('related matches explain the shared service and symptom terms', () => {
  const current = {
    title: 'Checkout database timeout',
    description: 'Checkout requests stalled after deploy',
    service: 'Checkout API',
  };
  const previous = {
    title: 'Database connections timed out',
    description: 'Checkout traffic was affected',
    service: 'Checkout API',
    rootCause: 'A connection pool was exhausted',
    fix: 'Raised pool limit to prevent checkout timeouts and restarted workers',
  };
  const evidence = similarityEvidence(current, previous);

  assert.equal(evidence.sameService, true);
  assert.ok(evidence.reasons.includes('Same service: Checkout API'));
  assert.ok(evidence.reasons.some((reason) => reason.startsWith('Shared symptoms:')));
  assert.ok(evidence.reasons.some((reason) => reason.startsWith('Past cause or fix mentions:')));
});

test('same service alone is insufficient evidence for a related match', () => {
  const a = { title: 'Cache eviction storm', description: 'Memory pressure in search', service: 'Search API' };
  const b = { title: 'TLS certificate expiry', description: 'Handshake errors in auth', service: 'Search API' };

  assert.equal(similarityScore(a, b), 0);
});

test('weak cross-service keyword overlap falls below the suggestion threshold', () => {
  assert.equal(minimumRelatedScore, 0.08);
  assert.equal(isEligibleRelatedMatch({ score: 0.03 }), false);
  assert.equal(isEligibleRelatedMatch({ score: 0.08 }), true);
  assert.equal(isEligibleRelatedMatch({ score: 0.21 }), true);
});
