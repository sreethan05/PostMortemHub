import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'postmortem-action-board-test-secret';

const [{ default: app }, { default: Incident }, { default: User }] = await Promise.all([
  import('../src/index.js'),
  import('../src/models/Incident.js'),
  import('../src/models/User.js'),
]);

test('action board filters workspace actions and paginates in MongoDB', async () => {
  const originalUserFindById = User.findById;
  const originalIncidentAggregate = Incident.aggregate;
  let pipeline;
  User.findById = () => ({
    select: async () => ({ _id: 'engineer-123', name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.aggregate = async (value) => {
    pipeline = value;
    return [
      {
        items: [
          {
            _id: 'action-1',
            title: 'Add connection pool alert',
            owner: 'Test Engineer',
            dueDate: '2027-01-10',
            status: 'In Progress',
            incident: { _id: 'incident-1', title: 'Checkout pool timeout' },
          },
        ],
        metadata: [{ total: 4 }],
      },
    ];
  };

  try {
    const token = jwt.sign({ sub: 'engineer-123' }, process.env.JWT_SECRET);
    const response = await request(app)
      .get('/api/actions?status=In%20Progress&due=overdue&q=pool&page=2&limit=3')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.total, 4);
    assert.equal(response.body.page, 2);
    assert.equal(response.body.pages, 2);
    assert.equal(response.body.items[0].owner, 'Test Engineer');
    assert.equal(response.body.items[0].incident.title, 'Checkout pool timeout');
    assert.deepEqual(pipeline[0], { $match: { recordType: 'workspace' } });
    assert.deepEqual(pipeline[1], { $unwind: '$correctiveActions' });
    assert.deepEqual(pipeline[2].$match.$and.slice(0, 2), [
      { 'correctiveActions.status': 'In Progress' },
      { 'correctiveActions.status': { $ne: 'Done' } },
    ]);
    assert.equal(pipeline[3].$facet.items[2].$skip, 3);
    assert.equal(pipeline[3].$facet.items[3].$limit, 3);
  } finally {
    User.findById = originalUserFindById;
    Incident.aggregate = originalIncidentAggregate;
  }
});

test('action board escapes search input and validates filters before querying', async () => {
  const originalUserFindById = User.findById;
  const originalIncidentAggregate = Incident.aggregate;
  let pipeline;
  User.findById = () => ({
    select: async () => ({ _id: 'engineer-123', name: 'Test Engineer', role: 'engineer' }),
  });
  Incident.aggregate = async (value) => {
    pipeline = value;
    return [{ items: [], metadata: [] }];
  };

  try {
    const token = jwt.sign({ sub: 'engineer-123' }, process.env.JWT_SECRET);
    const searched = await request(app)
      .get('/api/actions?q=%2E%2A')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(searched.status, 200);
    const searchCondition = pipeline[2].$match.$and.find((condition) => condition.$or);
    assert.ok(
      searchCondition.$or.every((field) => field[Object.keys(field)[0]].source === '\\.\\*'),
    );

    const invalid = await request(app)
      .get('/api/actions?status=Unknown')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error, 'Choose a valid corrective action status.');
  } finally {
    User.findById = originalUserFindById;
    Incident.aggregate = originalIncidentAggregate;
  }
});

test('action board requires an authenticated workspace session', async () => {
  const originalIncidentAggregate = Incident.aggregate;
  Incident.aggregate = () => assert.fail('unauthenticated requests must not query actions');

  try {
    const response = await request(app).get('/api/actions');
    assert.equal(response.status, 401);
    assert.equal(response.body.error, 'Sign in to continue.');
  } finally {
    Incident.aggregate = originalIncidentAggregate;
  }
});
