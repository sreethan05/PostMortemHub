import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIncidentPrompt } from '../src/search.js';
test('prompt filters status and severity without sending command words to search',()=>{assert.deepEqual(parseIncidentPrompt('Show open critical incidents'),{query:'',severity:'Critical',status:'Open'})});
test('prompt keeps useful incident terms for keyword search',()=>{assert.deepEqual(parseIncidentPrompt('Find previous database connection fixes'),{query:'database connection',severity:'',status:''})});
test('prompt with a status phrase can still search a specific topic',()=>{assert.deepEqual(parseIncidentPrompt('Find resolved database timeout'),{query:'database timeout',severity:'',status:'Resolved'})});
