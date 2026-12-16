import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from '../src/api.js';
test('request adds bearer auth and returns JSON',async()=>{const prior=globalThis.fetch;let seen;globalThis.fetch=async(url,options)=>(seen={url,options},{ok:true,json:async()=>({items:[]})});try{const result=await request('/incidents',{token:'demo-token'});assert.equal(seen.url,'/api/incidents');assert.equal(seen.options.headers.Authorization,'Bearer demo-token');assert.deepEqual(result,{items:[]})}finally{globalThis.fetch=prior}});
test('request exposes API validation errors',async()=>{const prior=globalThis.fetch;globalThis.fetch=async()=>({ok:false,json:async()=>({error:'Title must be at least 5 characters.'})});try{await assert.rejects(()=>request('/incidents',{method:'POST'}),/Title must be at least 5 characters/)}finally{globalThis.fetch=prior}});
