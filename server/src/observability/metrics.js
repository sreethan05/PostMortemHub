import mongoose from 'mongoose';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from '@prometheus-io/client';

export const registry = new Registry();

collectDefaultMetrics({ register: registry });

export const httpRequests = new Counter({
  name: 'postmortem_http_requests_total',
  help: 'Completed HTTP requests handled by the API.',
  labelNames: ['method', 'route', 'status_code'],
  registers: [registry],
});

export const httpRequestDuration = new Histogram({
  name: 'postmortem_http_request_duration_seconds',
  help: 'HTTP request duration in seconds.',
  labelNames: ['method', 'route'],
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [registry],
});

new Gauge({
  name: 'postmortem_mongodb_connected',
  help: 'Whether this process currently has an active MongoDB connection.',
  registers: [registry],
  collect() {
    this.set(mongoose.connection.readyState === 1 ? 1 : 0);
  },
});

export function routeLabel(req) {
  if (!req.route) return 'unmatched';
  return `${req.baseUrl}${req.route.path}` || '/';
}
