import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import actionRoutes from './routes/actions.js';
import incidentRoutes from './routes/incidents.js';
import { errorHandler } from './middleware/errors.js';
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
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  }),
);

app.use('/api/auth', authRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/incidents', incidentRoutes);
app.use(errorHandler);

const port = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('Set MONGODB_URI and JWT_SECRET in server/.env');
    process.exit(1);
  }
  mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
      console.log('MongoDB connected');
      app.listen(port, () => console.log(`API listening on ${port}`));
    })
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message);
      process.exit(1);
    });
}
export default app;
