import assert from 'node:assert/strict';
import test from 'node:test';
import { redactSensitiveText } from '../src/observability/redact.js';

test('redacts MongoDB URIs and common inline secret assignments from logs', () => {
  const message =
    'connect failed for mongodb+srv://api-user:p%40ss@cluster.example/db and token=super-secret';

  assert.equal(
    redactSensitiveText(message),
    'connect failed for [redacted MongoDB URI] and token=[redacted]',
  );
});

test('bounds error text before it reaches structured logs', () => {
  assert.equal(redactSensitiveText('x'.repeat(2_000)).length, 1_000);
});
