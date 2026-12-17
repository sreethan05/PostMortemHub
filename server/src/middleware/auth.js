import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }

  if (typeof payload.sub !== 'string' || !payload.sub) {
    return res.status(401).json({ error: 'Your session is invalid. Please sign in again.' });
  }

  let user;
  try {
    user = await User.findById(payload.sub).select('_id name email role');
  } catch (error) {
    return next(error);
  }

  if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
  req.user = user;
  return next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access is required.' });
  }
  return next();
}
