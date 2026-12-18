import 'express-async-errors';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import actionRoutes from './routes/actions.js';
import incidentRoutes from './routes/incidents.js';
import { errorHandler } from './middleware/errors.js';
import {
  httpRequestDuration,
  httpRequests,
  registry,
  routeLabel,
} from './observability/metrics.js';
import { redactSensitiveText } from './observability/redact.js';
import { retryWithBackoff } from './services/retryWithBackoff.js';

dotenv.config();

const app = express();
const configuredOrigins =
  process.env.CLIENT_ORIGINS || process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const allowedOrigins = new Set(
  configuredOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 0));
app.use((req, res, next) => {
  const requestId = randomUUID();
  const startedAt = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.once('finish', () => {
    const route = routeLabel(req);
    const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
    const statusCode = String(res.statusCode);
    httpRequests.inc({ method: req.method, route, status_code: statusCode });
    httpRequestDuration.observe({ method: req.method, route }, durationSeconds);

    if (process.env.NODE_ENV !== 'test') {
      log(res.statusCode >= 500 ? 'error' : 'info', 'http_request', {
        requestId,
        method: req.method,
        route,
        statusCode: res.statusCode,
        durationMs: Math.round(durationSeconds * 1000),
      });
    }
  });

  next();
});
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health/live', (_req, res) => res.json({ status: 'ok' }));

function readinessHandler(_req, res) {
  const connected = mongoose.connection.readyState === 1;
  return res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'not_ready',
    database: connected ? 'connected' : 'disconnected',
  });
}

app.get('/api/health/ready', readinessHandler);
app.get('/api/health', readinessHandler);
app.get('/metrics', async (_req, res, next) => {
  if (process.env.METRICS_ENABLED !== 'true') {
    return res.status(404).json({ error: 'The requested resource was not found.' });
  }
  try {
    res.type(registry.contentType).send(await registry.metrics());
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/incidents', incidentRoutes);

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientBuildDir = path.resolve(currentDir, '../../client/dist');
if (existsSync(path.join(clientBuildDir, 'index.html'))) {
  app.use(express.static(clientBuildDir, { maxAge: '1y', immutable: true, index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(path.join(clientBuildDir, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: 'The requested resource was not found.' });
});
app.use(errorHandler);

function log(level, event, fields = {}) {
  process.stdout.write(
    `${JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...fields })}\n`,
  );
}

function getPositiveInteger(name, fallback, maximum) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new Error(`${name} must be an integer between 1 and ${maximum}.`);
  }
  return value;
}

function getNonNegativeInteger(name, fallback, maximum) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 0 || value > maximum) {
    throw new Error(`${name} must be an integer between 0 and ${maximum}.`);
  }
  return value;
}

export async function startServer() {
  const jwtSecret = process.env.JWT_SECRET;
  if (Buffer.byteLength(jwtSecret || '', 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');

  const port = getNonNegativeInteger('PORT', 4000, 65535);
  const trustProxyHops = getNonNegativeInteger('TRUST_PROXY_HOPS', 0, 10);
  app.set('trust proxy', trustProxyHops);

  const maxPoolSize = getPositiveInteger('MONGO_MAX_POOL_SIZE', 20, 100);
  const minPoolSize = getNonNegativeInteger('MONGO_MIN_POOL_SIZE', 0, maxPoolSize);
  const maxAttempts = getPositiveInteger('MONGODB_CONNECT_MAX_ATTEMPTS', 8, 20);
  const server = createServer(app);
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  server.maxRequestsPerSocket = 1_000;

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', resolve);
  });
  log('info', 'server_listening', { port: server.address().port });

  let stopping = false;
  let retryWakeup;
  let shutdownPromise;
  const shutdown = (signal, exitCode = 0) => {
    if (shutdownPromise) return shutdownPromise;
    stopping = true;
    retryWakeup?.();
    log('info', 'shutdown_started', { signal });

    shutdownPromise = (async () => {
      const forceClose = setTimeout(() => {
        log('error', 'shutdown_timeout', { signal });
        server.closeAllConnections?.();
        process.exit(1);
      }, 10_000);
      forceClose.unref();

      await new Promise((resolve) => {
        server.close(() => resolve());
        server.closeIdleConnections?.();
      });

      await mongoose.disconnect().catch((error) => {
        log('error', 'mongodb_disconnect_failed', {
          message: redactSensitiveText(error.message),
        });
        exitCode = 1;
      });
      clearTimeout(forceClose);
      process.exitCode = exitCode;
      log('info', 'shutdown_complete', { signal, exitCode });
    })();

    return shutdownPromise;
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  mongoose.connection.on('connected', () => log('info', 'mongodb_connected'));
  mongoose.connection.on('disconnected', () => log('warn', 'mongodb_disconnected'));
  mongoose.connection.on('error', (error) =>
    log('error', 'mongodb_connection_error', {
      message: redactSensitiveText(error.message),
    }),
  );

  try {
    const connection = await retryWithBackoff(
      () =>
        mongoose.connect(process.env.MONGODB_URI, {
          maxPoolSize,
          minPoolSize,
          serverSelectionTimeoutMS: 5_000,
          connectTimeoutMS: 10_000,
          socketTimeoutMS: 45_000,
        }),
      {
        maxAttempts,
        shouldStop: () => stopping,
        onFailure(error, attempt) {
          log('error', 'mongodb_initial_connect_failed', {
            attempt,
            maxAttempts,
            message: redactSensitiveText(error.message),
          });
        },
        sleep(delayMs) {
          return new Promise((resolve) => {
            const timer = setTimeout(() => {
              retryWakeup = null;
              resolve();
            }, delayMs);
            retryWakeup = () => {
              clearTimeout(timer);
              retryWakeup = null;
              resolve();
            };
          });
        },
      },
    );

    if (!connection) return server;
    log('info', 'mongodb_ready', {
      attempt: connection.attempts,
      maxPoolSize,
      minPoolSize,
    });
    return server;
  } catch (error) {
    log('error', 'mongodb_startup_exhausted', {
      maxAttempts,
      message: redactSensitiveText(error.message),
    });
    await shutdown('startup-failed', 1);
    return server;
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((error) => {
    log('error', 'startup_failed', { message: redactSensitiveText(error.message) });
    process.exit(1);
  });
}

export default app;
