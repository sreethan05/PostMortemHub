import jwt from 'jsonwebtoken';
import User from '../models/User.js';
export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  try { const payload = jwt.verify(token, process.env.JWT_SECRET); req.user = await User.findById(payload.sub).select('_id name email role'); if (!req.user) return res.status(401).json({ error: 'Account no longer exists.' }); next(); }
  catch { return res.status(401).json({ error: 'Your session expired. Please sign in again.' }); }
}
export function requireAdmin(req, res, next) { if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access is required.' }); next(); }
