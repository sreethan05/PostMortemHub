import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.METRICS_ENABLED = 'true';

const { default: app } = await import('../src/index.js');

test('liveness is independent of MongoDB readiness and includes a request ID', async () => {
  const response = await request(app).get('/api/health/live');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
  assert.match(response.headers['x-request-id'], /^[0-9a-f-]{36}$/i);
});

test(
  'production server returns the frontend with security headers and immutable assets',
  { skip: !existsSync(new URL('../../client/dist/index.html', import.meta.url)) },
  async () => {
    const page = await request(app).get('/');

    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /text\/html/);
    assert.equal(page.headers['cache-control'], 'no-cache');
    assert.match(page.headers['content-security-policy'], /default-src 'self'/);
    assert.equal(page.headers['x-content-type-options'], 'nosniff');
    assert.equal(page.headers['x-frame-options'], 'SAMEORIGIN');

    const scriptPath = page.text.match(/src="([^"]+\.js)"/)?.[1];
    assert.ok(scriptPath, 'built Vite entry point should be present in the page');
    const script = await request(app).get(scriptPath);
    assert.equal(script.status, 200);
    assert.match(script.headers['cache-control'], /immutable/);
  },
);

test('readiness reports MongoDB disconnection as HTTP 503', async () => {
  await mongoose.disconnect();

  const response = await request(app).get('/api/health/ready');

  assert.equal(response.status, 503);
  assert.deepEqual(response.body, { status: 'not_ready', database: 'disconnected' });
});

test('metrics are Prometheus text and include request, latency, process, and database metrics', async () => {
  await request(app).get('/api/health/live');
  const response = await request(app).get('/metrics');

  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /text\/plain/);
  assert.match(response.text, /postmortem_http_requests_total/);
  assert.match(response.text, /postmortem_http_request_duration_seconds/);
  assert.match(response.text, /postmortem_mongodb_connected 0/);
  assert.match(response.text, /process_resident_memory_bytes/);
});

test('metrics are hidden unless explicitly enabled', async () => {
  process.env.METRICS_ENABLED = 'false';
  const response = await request(app).get('/metrics');

  assert.equal(response.status, 404);
  process.env.METRICS_ENABLED = 'true';
});
