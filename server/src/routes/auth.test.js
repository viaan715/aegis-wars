import { afterAll, beforeAll, expect, it } from 'vitest';
import express from 'express';
import jwt from 'jsonwebtoken';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test';
const { default: auth } = await import('./auth.js');
const { default: profile } = await import('./profile.js');

let server;
beforeAll(async () => {
  const app = express().use(express.json()).use('/auth', auth).use('/profile', profile);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
});
afterAll(() => server.close());

async function call(path, token, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`http://localhost:${server.address().port}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
const works = async (token) => (await call('/profile/me', token)).status === 200;

it('changes a password and logs out the other devices, but only for who knows the old one', async () => {
  const email = 'ana@example.com';
  const { token: phone } = await call('/auth/signup', null, { email, name: 'Ana', password: 'first-password' });
  const { token: laptop } = await call('/auth/login', null, { email, password: 'first-password' });

  const change = (token, currentPassword, password) => call('/auth/change-password', token, { currentPassword, password });
  expect((await change(null, 'first-password', 'second-password')).status).toBe(401);
  expect((await change(laptop, 'guess', 'second-password')).status).toBe(403);
  expect((await change(laptop, 'first-password', 'short')).status).toBe(400);
  expect((await change(laptop, { $ne: '' }, 'second-password')).status).toBe(400);
  expect(await works(phone)).toBe(true);

  const { token } = await change(laptop, 'first-password', 'second-password');
  expect([await works(token), await works(laptop), await works(phone)]).toEqual([true, false, false]);
  expect((await call('/auth/login', null, { email, password: 'first-password' })).status).toBe(401);
  expect((await call('/auth/login', null, { email, password: 'second-password' })).status).toBe(200);
});

it('logs out lost devices, only of that person, and keeps sign-ins from before this existed', async () => {
  const { token, user } = await call('/auth/signup', null, { email: 'bo@example.com', name: 'Bo', password: 'long-enough' });
  const { token: other } = await call('/auth/signup', null, { email: 'cy@example.com', name: 'Cy', password: 'long-enough' });
  const old = jwt.sign({ sub: user.id, email: user.email }, 'test');
  expect(await works(old)).toBe(true);

  const { token: fresh } = await call('/auth/sign-out-others', token, {});
  expect([await works(fresh), await works(token), await works(old), await works(other)]).toEqual([true, false, false, true]);
});

it('keeps a calorie goal per person, and leaves it alone when other settings are saved', async () => {
  const { token, user } = await call('/auth/signup', null, { email: 'di@example.com', name: 'Di', password: 'long-enough' });
  expect(user.calorieGoal).toBe(null);
  const save = (body) => call('/profile/me', token, body, 'PATCH');

  expect((await save({ calorieGoal: 2000 })).user.calorieGoal).toBe(2000);
  expect((await save({ householdSize: 3 })).user).toMatchObject({ calorieGoal: 2000, householdSize: 3 });
  for (const calorieGoal of [799, 6001, 1800.5, '2000', {}]) expect((await save({ calorieGoal })).status).toBe(400);
  expect((await save({ calorieGoal: null })).user.calorieGoal).toBe(null);
});
