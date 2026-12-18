export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: Object.values(err.errors)
        .map((error) => error.message)
        .join(' '),
    });
  }
  if (err.name === 'CastError')
    return res.status(400).json({ error: 'Invalid record identifier.' });
  if (err.code === 11000) return res.status(409).json({ error: 'That record already exists.' });

  const transientDatabaseFailure = [
    'MongooseServerSelectionError',
    'MongoServerSelectionError',
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
  ].includes(err.name);
  const status = transientDatabaseFailure ? 503 : err.status || 500;
  const message = transientDatabaseFailure
    ? 'The database is temporarily unavailable. Retry shortly.'
    : status < 500
      ? err.message
      : 'Something went wrong. Please try again.';

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    process.stderr.write(
      `${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: transientDatabaseFailure ? 'warn' : 'error',
        event: 'request_failed',
        requestId: req.requestId,
        errorName: err.name,
        message: redactSensitiveText(err.message),
      })}\n`,
    );
  }

  if (transientDatabaseFailure) res.setHeader('Retry-After', '2');
  return res
    .status(status)
    .json({ error: message, ...(req.requestId ? { requestId: req.requestId } : {}) });
}
import { redactSensitiveText } from '../observability/redact.js';
