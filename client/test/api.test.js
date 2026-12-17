import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from '../src/api.js';

test('request adds bearer auth and returns JSON', async () => {
  const prior = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, options) => (
    (seen = { url, options }),
    { ok: true, json: async () => ({ items: [] }) }
  );
  try {
    const result = await request('/incidents', { token: 'demo-token' });
    assert.equal(seen.url, '/api/incidents');
    assert.equal(seen.options.headers.Authorization, 'Bearer demo-token');
    assert.deepEqual(result, { items: [] });
  } finally {
    globalThis.fetch = prior;
  }
});

test('request exposes API validation errors', async () => {
  const prior = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 400,
    json: async () => ({ error: 'Title must be at least 5 characters.' }),
  });
  try {
    await assert.rejects(
      () => request('/incidents', { method: 'POST' }),
      /Title must be at least 5 characters/,
    );
  } finally {
    globalThis.fetch = prior;
  }
});

test('request clears an expired authenticated session and notifies the app', async () => {
  const previous = {
    fetch: globalThis.fetch,
    localStorage: globalThis.localStorage,
    window: globalThis.window,
  };
  const removedKeys = [];
  const receivedEvents = [];
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: 'Your session expired. Please sign in again.' }),
  });
  globalThis.localStorage = { removeItem: (key) => removedKeys.push(key) };
  globalThis.window = { dispatchEvent: (event) => receivedEvents.push(event.type) };
  try {
    await assert.rejects(
      () => request('/incidents', { token: 'expired-token' }),
      /session expired/i,
    );
    assert.deepEqual(removedKeys, ['pmh-session']);
    assert.deepEqual(receivedEvents, ['pmh:session-expired']);
  } finally {
    globalThis.fetch = previous.fetch;
    if (previous.localStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous.localStorage;
    if (previous.window === undefined) delete globalThis.window;
    else globalThis.window = previous.window;
  }
});
