import { kitchenOf } from '../services/kitchen.js';
import { verifyToken } from '../utils/jwt.js';
import db from '#db';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization header' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
  if (!user) {
    return res.status(401).json({ error: 'User no longer exists' });
  }
  // Sign-ins from before session_version existed have no number.
  if ((payload.v ?? 0) !== user.session_version) {
    return res.status(401).json({ error: 'You were logged out on this device. Log in again.' });
  }

  req.user = user;
  req.kitchen = kitchenOf(user);
  next();
}
