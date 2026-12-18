import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'postmortem-mongodb-integration-test-secret';

const [{ default: app }, { default: mongoose }, { default: Incident }, { default: User }] =
  await Promise.all([
    import('../src/index.js'),
    import('mongoose'),
    import('../src/models/Incident.js'),
    import('../src/models/User.js'),
  ]);

test(
  'real MongoDB persists sign-in, incident lifecycle, text search, and readiness',
  { skip: process.env.RUN_MONGO_INTEGRATION !== 'true' },
  async () => {
    assert.ok(process.env.MONGODB_URI, 'MONGODB_URI is required for the integration test');
    await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5_000,
    });

    try {
      await mongoose.connection.dropDatabase();
      await Promise.all([User.init(), Incident.init()]);
      await User.create({
        name: 'Mongo Integration Engineer',
        email: 'mongo-integration@example.test',
        role: 'engineer',
        passwordHash: await bcrypt.hash('integration-test-password', 4),
      });

      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'mongo-integration@example.test', password: 'integration-test-password' });
      assert.equal(login.status, 200);
      const authorization = `Bearer ${login.body.token}`;

      const ready = await request(app).get('/api/health/ready');
      assert.equal(ready.status, 200);
      assert.deepEqual(ready.body, { status: 'ok', database: 'connected' });

      const created = await request(app)
        .post('/api/incidents')
        .set('Authorization', authorization)
        .send({
          title: 'Database connection pool saturation',
          description: 'API requests timed out when the database connection pool filled up.',
          service: 'Integration API',
          severity: 'High',
        });
      assert.equal(created.status, 201);
      const incidentId = created.body.incident._id;

      const blockedResolution = await request(app)
        .patch(`/api/incidents/${incidentId}`)
        .set('Authorization', authorization)
        .send({ status: 'Resolved' });
      assert.equal(blockedResolution.status, 400);

      const resolved = await request(app)
        .patch(`/api/incidents/${incidentId}`)
        .set('Authorization', authorization)
        .send({
          status: 'Resolved',
          rootCause: 'Pool capacity was too low for peak traffic.',
          fix: 'Raised the pool limit and added saturation alerts.',
        });
      assert.equal(resolved.status, 200);
      assert.ok(resolved.body.incident.resolvedAt);

      const search = await request(app)
        .get('/api/incidents?q=connection%20pool')
        .set('Authorization', authorization);
      assert.equal(search.status, 200);
      assert.equal(search.body.total, 1);
      assert.equal(search.body.items[0]._id, incidentId);

      const persisted = await Incident.findById(incidentId).lean();
      assert.equal(persisted.status, 'Resolved');
      assert.equal(persisted.rootCause, 'Pool capacity was too low for peak traffic.');
      assert.equal(persisted.fix, 'Raised the pool limit and added saturation alerts.');
    } finally {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  },
);
