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
  const allowed = await request(app).get('/api/health/live').set('Origin', 'http://localhost:5173');
  const denied = await request(app)
    .get('/api/health/live')
    .set('Origin', 'https://untrusted.example');

  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
});

test('corrective actions can only be added after a workspace incident is resolved', async () => {
  const originalIncidentFindById = Incident.findById;
  let saves = 0;
  const incident = {
    _id: 'incident-resolved-1',
    recordType: 'workspace',
    status: 'Resolved',
    rootCause: 'Connection pool was exhausted',
    fix: 'Raised pool capacity and added saturation alerts',
    correctiveActions: [],
    timeline: [],
    save: async () => {
      saves += 1;
    },
  };
  Incident.findById = async () => incident;

  try {
    await withEngineerSession(async ({ token }) => {
      const response = await request(app)
        .post('/api/incidents/incident-resolved-1/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Add pool saturation alert',
          owner: 'Test Engineer',
          dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.action.title, 'Add pool saturation alert');
      assert.equal(response.body.action.owner, 'Test Engineer');
      assert.match(response.body.action.dueDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(response.body.action.status, 'Open');
      assert.equal(response.body.action.createdBy, 'Test Engineer');
      assert.equal(incident.timeline[0].kind, 'action');
      assert.equal(saves, 1);
    });
  } finally {
    Incident.findById = originalIncidentFindById;
  }
});

test('corrective action creation rejects unresolved, public, and invalid records', async () => {
  const originalIncidentFindById = Incident.findById;
  const incident = {
    recordType: 'workspace',
    status: 'Investigating',
    rootCause: '',
    fix: '',
    correctiveActions: [],
    timeline: [],
    save: async () => assert.fail('invalid corrective action must not save'),
  };
  Incident.findById = async () => incident;

  try {
    await withEngineerSession(async ({ token }) => {
      const unresolved = await request(app)
        .post('/api/incidents/action-test/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Add prevention alert', owner: 'Engineer', dueDate: '2027-01-01' });
      assert.equal(unresolved.status, 400);

      incident.status = 'Resolved';
      incident.rootCause = 'A clear cause';
      incident.fix = 'A verified fix';
      const invalidTitle = await request(app)
        .post('/api/incidents/action-test/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'tiny', owner: 'Engineer', dueDate: '2027-01-01' });
      assert.equal(invalidTitle.status, 400);
      assert.match(invalidTitle.body.error, /title/i);

      const invalidOwner = await request(app)
        .post('/api/incidents/action-test/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Add prevention alert', owner: ' ', dueDate: '2027-01-01' });
      assert.equal(invalidOwner.status, 400);
      assert.match(invalidOwner.body.error, /owner/i);

      const invalidDate = await request(app)
        .post('/api/incidents/action-test/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Add prevention alert', owner: 'Engineer', dueDate: '2027-02-31' });
      assert.equal(invalidDate.status, 400);
      assert.match(invalidDate.body.error, /due date/i);
      assert.equal(incident.correctiveActions.length, 0);

      incident.recordType = 'public';
      const publicRecord = await request(app)
        .post('/api/incidents/action-test/actions')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Add prevention alert', owner: 'Engineer', dueDate: '2027-01-01' });
      assert.equal(publicRecord.status, 403);
      assert.equal(publicRecord.body.error, 'Public reference records are read-only.');
    });
  } finally {
    Incident.findById = originalIncidentFindById;
  }
});

test('corrective action status updates record completion and reopening in the timeline', async () => {
  const originalIncidentFindById = Incident.findById;
  const action = {
    _id: 'action-123',
    title: 'Add prevention alert',
    owner: 'Test Engineer',
    status: 'Open',
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    completedAt: null,
  };
  const actions = [action];
  actions.id = (id) => actions.find((row) => row._id === id) || null;
  const incident = {
    _id: 'incident-action-1',
    recordType: 'workspace',
    correctiveActions: actions,
    timeline: [],
    save: async () => {},
  };
  Incident.findById = async () => incident;

  try {
    await withEngineerSession(async ({ token }) => {
      const completed = await request(app)
        .patch('/api/incidents/incident-action-1/actions/action-123')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'Done' });
      assert.equal(completed.status, 200);
      assert.equal(action.status, 'Done');
      assert.ok(action.completedAt instanceof Date);
      assert.match(incident.timeline[0].message, /Completed corrective action/);

      const reopened = await request(app)
        .patch('/api/incidents/incident-action-1/actions/action-123')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'In Progress' });
      assert.equal(reopened.status, 200);
      assert.equal(action.status, 'In Progress');
      assert.equal(action.completedAt, null);
      assert.equal(incident.timeline.length, 2);
    });
  } finally {
    Incident.findById = originalIncidentFindById;
  }
});

test('workspace metrics count only open and overdue workspace corrective actions', async () => {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const originals = {
    userFindById: User.findById,
    incidentCountDocuments: Incident.countDocuments,
    incidentAggregate: Incident.aggregate,
    incidentFind: Incident.find,
  };
  User.findById = () => ({
    select: async () => ({ _id: userId, name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.countDocuments = async () => 0;
  Incident.aggregate = async () => [];
  Incident.find = () => ({
    select() {
      return {
        lean: async () => [
          {
            correctiveActions: [
              {
                status: 'Open',
                dueDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
              },
              {
                status: 'In Progress',
                dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
              },
              {
                status: 'Done',
                dueDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
              },
            ],
          },
        ],
      };
    },
  });

  try {
    const response = await request(app)
      .get('/api/incidents/metrics')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.openActions, 2);
    assert.equal(response.body.overdueActions, 1);
  } finally {
    User.findById = originals.userFindById;
    Incident.countDocuments = originals.incidentCountDocuments;
    Incident.aggregate = originals.incidentAggregate;
    Incident.find = originals.incidentFind;
  }
});

test('draft similarity returns bounded resolved history with transparent match reasons', async () => {
  const originalIncidentFind = Incident.find;
  let receivedFilter;
  let receivedSort;
  let receivedLimit;
  const priorIncident = {
    _id: 'resolved-database-incident',
    title: 'Database connection timeout during checkout',
    description: 'Checkout requests stalled after database connections were saturated.',
    service: 'Checkout API',
    status: 'Resolved',
    rootCause: 'The database connection pool was exhausted.',
    fix: 'Raised the pool capacity and added saturation alerts.',
  };
  Incident.find = (filter) => {
    receivedFilter = filter;
    return {
      sort(sort) {
        receivedSort = sort;
        return this;
      },
      limit(limit) {
        receivedLimit = limit;
        return this;
      },
      lean: async () => [priorIncident],
    };
  };

  try {
    await withEngineerSession(async ({ token }) => {
      const response = await request(app)
        .post('/api/incidents/similar')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Checkout database connection timeout',
          description: 'Checkout requests are timing out when connections saturate.',
          service: 'Checkout API',
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.suggestions.length, 1);
      assert.equal(response.body.suggestions[0].incident._id, priorIncident._id);
      assert.ok(response.body.suggestions[0].score >= 0.08);
      assert.ok(
        response.body.suggestions[0].reasons.some((reason) => reason.startsWith('Same service:')),
      );
      assert.ok(
        response.body.suggestions[0].reasons.some((reason) =>
          reason.startsWith('Shared symptoms:'),
        ),
      );
      assert.deepEqual(receivedFilter, { status: 'Resolved' });
      assert.deepEqual(receivedSort, { resolvedAt: -1 });
      assert.equal(receivedLimit, 500);
    });
  } finally {
    Incident.find = originalIncidentFind;
  }
});

test('draft similarity validates input before searching history', async () => {
  const originalIncidentFind = Incident.find;
  Incident.find = () => assert.fail('invalid draft text must not query history');

  try {
    await withEngineerSession(async ({ token }) => {
      const response = await request(app)
        .post('/api/incidents/similar')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'bad', description: 'Too short', service: 'Checkout API' });

      assert.equal(response.status, 400);
      assert.match(response.body.error, /title/i);
    });
  } finally {
    Incident.find = originalIncidentFind;
  }
});

async function withEngineerSession(run) {
  const userId = 'engineer-123';
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const originalFindById = User.findById;
  User.findById = () => ({
    select: async () => ({ _id: userId, name: 'Test Engineer', role: 'engineer' }),
  });
  try {
    await run({ token, userId });
  } finally {
    User.findById = originalFindById;
  }
}
