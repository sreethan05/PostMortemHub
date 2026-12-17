import test from 'node:test';
import assert from 'node:assert/strict';
import { isGitHubCodeLink } from '../src/services/githubLinks.js';

test('accepts HTTPS GitHub issue and pull request links', () => {
  assert.equal(isGitHubCodeLink('https://github.com/acme/checkout/issues/42'), true);
  assert.equal(isGitHubCodeLink('https://github.com/acme/checkout/pull/108'), true);
});

test('rejects other hosts, insecure URLs, and non-issue paths', () => {
  assert.equal(isGitHubCodeLink('http://github.com/acme/checkout/issues/42'), false);
  assert.equal(isGitHubCodeLink('https://github.com.example.com/acme/checkout/issues/42'), false);
  assert.equal(isGitHubCodeLink('https://github.com:8443/acme/checkout/issues/42'), false);
  assert.equal(isGitHubCodeLink('https://example.com/acme/checkout/issues/42'), false);
  assert.equal(isGitHubCodeLink('https://github.com/acme/checkout/actions'), false);
  assert.equal(isGitHubCodeLink('https://user:secret@github.com/acme/checkout/issues/42'), false);
  assert.equal(isGitHubCodeLink('not a url'), false);
});

test('rejects non-text and overlong values', () => {
  assert.equal(isGitHubCodeLink(42), false);
  assert.equal(isGitHubCodeLink(`https://github.com/acme/checkout/issues/${'1'.repeat(300)}`), false);
});
