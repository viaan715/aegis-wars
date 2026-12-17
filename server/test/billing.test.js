import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { registerUser } from './helpers.js';

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

describe('billing', () => {
  it('lists plans', async () => {
    const res = await request(app).get('/api/billing/plans');
    expect(res.status).toBe(200);
    expect(res.body.plans.map((p) => p.id)).toEqual(['free', 'pro']);
  });

  it('refuses to upgrade unless demo upgrades are enabled on the server', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/billing/upgrade').set(auth(token));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('UPGRADE_UNAVAILABLE');
    const me = await request(app).get('/api/auth/me').set(auth(token));
    expect(me.body.user.plan).toBe('free');
  });

  describe('with ALLOW_DEMO_UPGRADE=true', () => {
    beforeEach(() => {
      process.env.ALLOW_DEMO_UPGRADE = 'true';
    });
    afterEach(() => {
      delete process.env.ALLOW_DEMO_UPGRADE;
    });

    it('upgrades to pro without touching the credit balance', async () => {
      const { token } = await registerUser();
      const res = await request(app).post('/api/billing/upgrade').set(auth(token));
      expect(res.status).toBe(200);
      expect(res.body.user.plan).toBe('pro');
      expect(res.body.user.credits).toBe(100);
    });

    it('downgrades back to free', async () => {
      const { token } = await registerUser();
      await request(app).post('/api/billing/upgrade').set(auth(token));
      const res = await request(app).post('/api/billing/downgrade').set(auth(token));
      expect(res.body.user.plan).toBe('free');
    });
  });
});

describe('rate limiting behind a proxy', () => {
  it('limits each client IP separately once trust proxy is on', async () => {
    app.set('trust proxy', 1);
    try {
      const login = (ip) =>
        request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({ email: 'x@example.com', password: 'whatever1' });
      let last;
      for (let i = 0; i < 21; i += 1) last = await login('9.9.9.9');
      expect(last.status).toBe(429);
      expect((await login('8.8.8.8')).status).not.toBe(429);
    } finally {
      app.set('trust proxy', false);
    }
  });
});
