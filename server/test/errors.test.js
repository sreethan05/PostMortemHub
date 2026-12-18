import assert from 'node:assert/strict';
import test from 'node:test';
import { errorHandler } from '../src/middleware/errors.js';

process.env.NODE_ENV = 'test';

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('transient MongoDB failures return a retryable 503 with the request ID', () => {
  const response = createResponse();
  errorHandler(
    { name: 'MongooseServerSelectionError', message: 'connection refused' },
    { requestId: 'request-123' },
    response,
    assert.fail,
  );

  assert.equal(response.statusCode, 503);
  assert.equal(response.headers['Retry-After'], '2');
  assert.deepEqual(response.body, {
    error: 'The database is temporarily unavailable. Retry shortly.',
    requestId: 'request-123',
  });
});

test('unexpected server errors hide details from clients', () => {
  const response = createResponse();
  errorHandler(
    { name: 'Error', message: 'private connection string leaked here' },
    { requestId: 'request-456' },
    response,
    assert.fail,
  );

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    error: 'Something went wrong. Please try again.',
    requestId: 'request-456',
  });
});

test('errors after headers are sent are passed to Express', () => {
  const error = new Error('stream failed');
  let forwarded;

  errorHandler(error, {}, { headersSent: true }, (value) => {
    forwarded = value;
  });

  assert.equal(forwarded, error);
});
