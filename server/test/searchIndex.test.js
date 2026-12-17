import test from 'node:test';
import assert from 'node:assert/strict';
import {
  incidentSearchIndex,
  incidentSearchIndexOptions,
  previousIncidentSearchIndexName,
} from '../src/services/searchIndex.js';

test('incident text search covers symptoms and resolved knowledge fields', () => {
  for (const field of ['title', 'description', 'service', 'rootCause', 'fix', 'impact', 'contributingFactors']) {
    assert.equal(incidentSearchIndex[field], 'text', `${field} should be searchable`);
  }
});

test('incident text search prioritizes report text and uses a stable migration name', () => {
  assert.equal(incidentSearchIndexOptions.name, 'incident_search_text');
  assert.ok(incidentSearchIndexOptions.weights.title > incidentSearchIndexOptions.weights.fix);
  assert.equal(previousIncidentSearchIndexName, 'title_text_description_text_service_text');
});
