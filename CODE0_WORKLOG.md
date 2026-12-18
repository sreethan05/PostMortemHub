# Code0 development experience

This file records five selected Code0 activities. The newest task includes the exact prompt, the review mistake, and the independent verification. Code0 did not run the commands listed below.

## 1. Login rate-limit API regression test

**Initial prompt sent to Code0 (verbatim):**

> Add a new isolated Supertest API test file for POST /api/auth/login that proves the limiter accepts ten failed attempts in a 15-minute window and rejects attempt eleven with 429, the expected error message, and rate-limit headers. Stub User.findOne to return null and restore it in finally. Keep production code unchanged, edit only the new test file, and do not run commands; I will independently run the tests. If implementation assumptions are wrong, explain them instead of changing production code.

Code0 first replied that it could not access the repository through its index and had not changed any files. I checked the working tree and confirmed the test file did not exist yet. I then supplied the route and nearby Supertest setup.

**Follow-up context sent (verbatim):**

> Context from this repository: the login limiter is express-rate-limit 8.x in server/src/routes/auth.js. It is configured with windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: true, and message { error: 'Too many sign-in attempts. Try again in 15 minutes.' }. With these settings, assert the standard RateLimit and RateLimit-Policy headers (not X-RateLimit-*). A nearby test in server/test/incidents.api.test.js imports node:assert/strict, node:test, bcryptjs, jsonwebtoken, and supertest; sets process.env.NODE_ENV='test' and process.env.JWT_SECRET='postmortem-api-test-secret'; dynamically imports default app from ../src/index.js and default User from ../src/models/User.js; and stubs User.findOne, restoring it in finally. Now add only server/test/auth-rate-limit.api.test.js. Write one sequential test: stub User.findOne to async () => null, make ten POST /api/auth/login requests with a valid-looking email and wrong password and assert each is 401, then assert request eleven is 429 with the exact configured error and both standard headers. Restore User.findOne in finally. Keep production code unchanged. Do not run commands; I will verify independently.

**What went wrong and how I caught it:** My follow-up incorrectly said the combined RateLimit header would be present. Code0 followed that instruction and its first test draft failed on that missing header. I traced the installed express-rate-limit source: standardHeaders: true maps to draft-6, which emits RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, and RateLimit-Policy. I sent a correction; Code0 changed only the test to assert the actual draft-6 fields.

**Correction prompt sent (verbatim):**

> Correction: my previous context contained a wrong header assumption. I checked the installed express-rate-limit source: standardHeaders: true maps to draft-6 and emits RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, and RateLimit-Policy; it does not emit a combined RateLimit header. Update only server/test/auth-rate-limit.api.test.js to assert the real draft-6 names, specifically limit, remaining, and policy. Do not edit production files or run commands; I will rerun the test.

**Independent verification:** I reviewed server/test/auth-rate-limit.api.test.js and ran node --test server/test/auth-rate-limit.api.test.js. It passed 1/1, including ten 401 responses, the eleventh 429, the configured message, limit 10, remaining 0, and the policy header. Code0 did not run this test.

**Outcome:** The login throttle now has a direct Supertest regression test for its request threshold and actual response headers.

## 2. Incident detail copy control

Asked Code0 to add an accessible button beside the shortened incident number in client/src/components/IncidentModals.jsx. The button copies the full ID and reports success or failure without changing the displayed number or read-only behavior. Code0 added the control and refined its feedback after reviewing the first edit.

**Independent verification:** Reviewed the diff, ran the test suite and client production build, and browser-tested that the copied value was the full 24-character MongoDB ID. A temporary local test incident and account were removed afterward.

## 3. Resolved-incident PATCH validation

Task summary (not a quotation): update the incident PATCH rule to derive the effective status from the request plus the saved record, and reject blank root cause or fix whenever that effective status is Resolved. Code0 edited server/src/routes/incidents.js to enforce that invariant.

**Independent verification:** Added a Supertest regression first and observed HTTP 200 before the fix; after Code0's edit, the same request returned HTTP 400 and the record was not persisted. The route now protects resolved incidents even when a patch omits status.

## 4. Password visibility control

Asked Code0 to add a masked-by-default show/hide control to client/src/components/LoginPage.jsx, with an accessible label and pressed state while keeping form submission unchanged. Code0 added local visibility state and the toggle.

**Independent verification:** Reviewed the default masking, accessible state, and unchanged login request; ran the project tests and client build.

## 5. Search clear action

Asked Code0 to add a conditional clear control in client/src/components/CatalogView.jsx that appears for a non-empty query and calls onQueryChange with an empty string. Code0 added the control and its accessible name.

**Independent verification:** Reviewed the diff to confirm the record-source filter and other filters were retained; ran the project tests and client build.
