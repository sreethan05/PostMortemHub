import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'postmortem-api-test-secret';

const { default: app } = await import('../src/index.js');
const { default: User } = await import('../src/models/User.js');

test('login accepts ten failed attempts and rate limits the eleventh', async () => {
  const originalFindOne = User.findOne;

  try {
    User.findOne = async () => null;

    for (let attempt = 1; attempt <= 10; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'rate-limit@example.com', password: 'wrong-password' });

      assert.equal(response.status, 401, `failed login attempt ${attempt} should be accepted`);
    }

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rate-limit@example.com', password: 'wrong-password' });

    assert.equal(response.status, 429);
    assert.equal(response.body.error, 'Too many sign-in attempts. Try again in 15 minutes.');
    assert.equal(response.headers['ratelimit-limit'], '10');
    assert.equal(response.headers['ratelimit-remaining'], '0');
    assert.ok(response.headers['ratelimit-policy'], 'RateLimit-Policy header should be present');
  } finally {
    User.findOne = originalFindOne;
  }
});
