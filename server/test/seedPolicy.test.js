import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldSeedDemoUsers } from '../src/scripts/seedPolicy.js';

test('demo accounts are available for local setup by default', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'development' }), true);
  assert.equal(shouldSeedDemoUsers({}), true);
});

test('production seeding never creates fixed demo credentials', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'production' }), false);
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'production', SEED_DEMO_USERS: 'true' }), false);
});

test('local demo accounts can be disabled explicitly', () => {
  assert.equal(shouldSeedDemoUsers({ NODE_ENV: 'development', SEED_DEMO_USERS: 'false' }), false);
});
