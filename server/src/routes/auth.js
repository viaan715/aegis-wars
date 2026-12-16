import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryOne } from '../db.js';
import { JWT_SECRET } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { asyncHandler } from '../asyncHandler.js';
import { STARTER_CREDITS } from '../credits.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 60_000, max: 20 });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name, plan: user.plan, credits: user.credits, role: user.role };
}

function issueToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password, name, role } = req.body || {};
    if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await queryOne('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing) return res.status(409).json({ error: 'An account with that email already exists' });

    const passwordHash = bcrypt.hashSync(password, 10);
    const user = await queryOne(
      'INSERT INTO users (email, password_hash, name, plan, credits, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, name, plan, credits, role',
      [normalizedEmail, passwordHash, name.trim(), 'free', STARTER_CREDITS, role === 'teacher' ? 'teacher' : 'standard']
    );

    const token = issueToken(user.id);
    res.status(201).json({ token, user: publicUser(user) });
  })
);

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await queryOne('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }

    const token = issueToken(user.id);
    res.json({ token, user: publicUser(user) });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
