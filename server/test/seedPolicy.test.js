import assert from 'node:assert/strict';
import test from 'node:test';
import { getDemoUsers, shouldSeedDemoUsers } from '../src/scripts/seedPolicy.js';

test('demo accounts are available for local setup by default', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'development' }), true);
  assert.equal(shouldSeedDemoUsers({}), true);
});

test('production seeding is opt-in', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'production' }), false);
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'production', SEED_DEMO_USERS: 'true' }), true);
});

test('production demo seeding never creates a public admin account', () => {
  assert.deepEqual(getDemoUsers({ NODE_ENV: 'production' }), [
    ['engineer@postmortem.local', 'Maya Chen', 'engineer', 'Engineer123!'],
  ]);
});

test('local setup includes engineer and admin demo accounts', () => {
  assert.equal(getDemoUsers({ NODE_ENV: 'development' }).length, 2);
});

test('local demo accounts can be disabled explicitly', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'development', SEED_DEMO_USERS: 'false' }), false);
});
