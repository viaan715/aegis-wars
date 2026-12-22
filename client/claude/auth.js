import db from './db.js';

/** The page is already behind the person's Claude sign-in, so it has one kitchen and no accounts. */
export function requireAuth(req, _res, next) {
  req.user = db.prepare('SELECT * FROM users LIMIT 1').get();
  req.kitchen = req.user;
  next();
}
