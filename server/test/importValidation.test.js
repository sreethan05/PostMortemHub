import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeImportedResolution } from '../src/services/importValidation.js';

test('rejects imported incidents that default to Resolved without a root cause and fix', () => {
  assert.throws(
    () => normalizeImportedResolution({}, 3),
    /Record 3 is resolved and needs a root cause and fix\./,
  );
});

test('rejects an explicitly resolved incident with either resolution field missing', () => {
  assert.throws(
    () =>
      normalizeImportedResolution(
        { status: 'Resolved', rootCause: 'Connection pool exhausted' },
        2,
      ),
    /Record 2 is resolved and needs a root cause and fix\./,
  );
});

test('trims valid resolution fields and allows unresolved imports without them', () => {
  assert.deepEqual(
    normalizeImportedResolution({
      status: 'Resolved',
      rootCause: ' Cache saturation ',
      fix: ' Increased capacity ',
    }),
    { status: 'Resolved', rootCause: 'Cache saturation', fix: 'Increased capacity' },
  );
  assert.deepEqual(normalizeImportedResolution({ status: 'Investigating' }), {
    status: 'Investigating',
    rootCause: '',
    fix: '',
  });
});
