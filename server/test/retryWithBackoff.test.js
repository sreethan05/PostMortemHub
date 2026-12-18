import assert from 'node:assert/strict';
import test from 'node:test';
import { retryWithBackoff } from '../src/services/retryWithBackoff.js';

test('retries a temporary failure with capped exponential delays', async () => {
  let calls = 0;
  const delays = [];
  const result = await retryWithBackoff(
    async () => {
      calls += 1;
      if (calls < 4) throw new Error('temporary outage');
      return 'connected';
    },
    {
      maxAttempts: 5,
      initialDelayMs: 100,
      maxDelayMs: 250,
      sleep: async (delay) => delays.push(delay),
    },
  );

  assert.deepEqual(result, { value: 'connected', attempts: 4 });
  assert.deepEqual(delays, [100, 200, 250]);
});

test('stops after the configured number of failed attempts', async () => {
  let calls = 0;
  const delays = [];

  await assert.rejects(
    retryWithBackoff(
      async () => {
        calls += 1;
        throw new Error('database is unavailable');
      },
      { maxAttempts: 3, initialDelayMs: 50, sleep: async (delay) => delays.push(delay) },
    ),
    /database is unavailable/,
  );

  assert.equal(calls, 3);
  assert.deepEqual(delays, [50, 100]);
});

test('respects a shutdown request during a retry delay', async () => {
  let calls = 0;
  let stopping = false;
  const result = await retryWithBackoff(
    async () => {
      calls += 1;
      throw new Error('temporary outage');
    },
    {
      maxAttempts: 5,
      shouldStop: () => stopping,
      sleep: async () => {
        stopping = true;
      },
    },
  );

  assert.equal(calls, 1);
  assert.equal(result, null);
});
