import test from 'node:test';
import assert from 'node:assert/strict';
import { similarityScore, tokenize } from '../src/services/similarity.js';
test('tokenize ignores short words and punctuation',()=>{assert.deepEqual([...tokenize('API: timeout! at db')].sort(),['api','timeout']);});
test('similarity is symmetric and rewards shared incident terms',()=>{const a={title:'Database connection timeout',description:'Billing requests fail',service:'Billing Engine'};const b={title:'Connection timeout in database',description:'Billing queue affected',service:'Billing Engine'};assert.equal(similarityScore(a,b),similarityScore(b,a));assert.ok(similarityScore(a,b)>0.4);});
test('unrelated incidents have no keyword overlap',()=>{assert.equal(similarityScore({title:'Cache eviction',description:'Memory pressure',service:'Search'},{title:'TLS certificate rotation',description:'Handshake errors',service:'Identity'}),0);});
test('generic incident wording and one shared term do not create a false similar match',()=>{assert.equal(similarityScore({title:'Incident report on database pool saturation',description:'A service issue affected customers',service:'API Gateway'},{title:'Database service outage',description:'A critical issue affected requests',service:'Billing Engine'}),0);});

