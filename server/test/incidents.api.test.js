import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'postmortem-api-test-secret';

const [{ default: app }, { default: Incident }, { default: User }] = await Promise.all([
  import('../src/index.js'),
  import('../src/models/Incident.js'),
  import('../src/models/User.js'),
]);

test('login returns a signed session for valid credentials', async () => {
  const passwordHash = await bcrypt.hash('correct-horse-battery', 4);
  const user = {
    id: 'engineer-123',
    name: 'Test Engineer',
    email: 'engineer@example.test',
    role: 'engineer',
    passwordHash,
  };
  const originalFindOne = User.findOne;
  User.findOne = async (filter) => {
    assert.deepEqual(filter, { email: 'engineer@example.test' });
    return user;
  };

  try {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: ' Engineer@Example.Test ', password: 'correct-horse-battery' });

    assert.equal(response.status, 200);
    assert.equal(response.body.user.email, user.email);
    assert.equal(jwt.verify(response.body.token, process.env.JWT_SECRET).sub, user.id);
  } finally {
    User.findOne = originalFindOne;
  }
});

test('login rejects missing credentials without querying users', async () => {
  const originalFindOne = User.findOne;
  User.findOne = () => assert.fail('missing credentials must be rejected before lookup');

  try {
    const response = await request(app).post('/api/auth/login').send({ email: ' ' });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Email and password are required.');
  } finally {
    User.findOne = originalFindOne;
  }
});

test('rejects clearing the root cause of an already resolved incident', async () => {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const user = { _id: userId, name: 'Test Engineer', role: 'engineer' };
  const incident = {
    _id: 'incident-123',
    recordType: 'workspace',
    status: 'Resolved',
    rootCause: 'Expired signing certificate',
    fix: 'Renewed the certificate and automated renewal checks',
    timeline: [],
    save: async () => incident,
  };
  const originalUserFindById = User.findById;
  const originalIncidentFindById = Incident.findById;

  User.findById = () => ({ select: async () => user });
  Incident.findById = async () => incident;

  try {
    const response = await request(app)
      .patch('/api/incidents/incident-123')
      .set('Authorization', `Bearer ${token}`)
      .send({ rootCause: '' });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'A resolved incident needs a root cause and fix.');
    assert.equal(incident.rootCause, 'Expired signing certificate');
  } finally {
    User.findById = originalUserFindById;
    Incident.findById = originalIncidentFindById;
  }
});

test('engineers cannot modify public reference incidents', async () => {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const incident = {
    _id: 'public-incident-1',
    recordType: 'public',
    status: 'Resolved',
    rootCause: 'Known source-backed cause',
    fix: 'Known source-backed fix',
    timeline: [],
    save: async () => assert.fail('public records must never be saved'),
  };
  const originalUserFindById = User.findById;
  const originalIncidentFindById = Incident.findById;
  User.findById = () => ({
    select: async () => ({ _id: userId, name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.findById = async () => incident;

  try {
    const response = await request(app)
      .patch('/api/incidents/public-incident-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ note: 'Attempted edit' });

    assert.equal(response.status, 403);
    assert.equal(response.body.error, 'Public reference records are read-only.');
  } finally {
    User.findById = originalUserFindById;
    Incident.findById = originalIncidentFindById;
  }
});

test('engineers cannot access the admin-only delete route', async () => {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const originalUserFindById = User.findById;
  const originalIncidentFindById = Incident.findById;
  User.findById = () => ({
    select: async () => ({ _id: userId, name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.findById = () => assert.fail('admin check must run before incident lookup');

  try {
    const response = await request(app)
      .delete('/api/incidents/workspace-incident-1')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 403);
    assert.equal(response.body.error, 'Admin access is required.');
  } finally {
    User.findById = originalUserFindById;
    Incident.findById = originalIncidentFindById;
  }
});

test('database failures during authentication reach the server error handler', async () => {
  const token = jwt.sign({ sub: 'engineer-123' }, process.env.JWT_SECRET);
  const originalUserFindById = User.findById;
  User.findById = () => ({
    select: async () => {
      throw new Error('temporary database outage');
    },
  });
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const response = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 500);
    assert.equal(response.body.error, 'Something went wrong. Please try again.');
  } finally {
    User.findById = originalUserFindById;
    console.error = originalConsoleError;
  }
});

test('incident search sorts by text relevance before recency', async () => {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const originalUserFindById = User.findById;
  const originalIncidentFind = Incident.find;
  const originalCountDocuments = Incident.countDocuments;
  let receivedFilter;
  let receivedSort;
  User.findById = () => ({
    select: async () => ({ _id: userId, name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.find = (filter) => {
    receivedFilter = filter;
    return {
      sort(sort) {
        receivedSort = sort;
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      lean: async () => [],
    };
  };
  Incident.countDocuments = async () => 0;

  try {
    const response = await request(app)
      .get('/api/incidents?q=connection%20pool')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.deepEqual(receivedFilter.$text, { $search: 'connection pool' });
    assert.deepEqual(receivedSort, { score: { $meta: 'textScore' }, openedAt: -1 });
  } finally {
    User.findById = originalUserFindById;
    Incident.find = originalIncidentFind;
    Incident.countDocuments = originalCountDocuments;
  }
});

test('CORS exposes the API only to configured local client origins', async () => {
  const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
  const denied = await request(app).get('/api/health').set('Origin', 'https://untrusted.example');

  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
});
