import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { registerUser } from './helpers.js';

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const questions = [
  { type: 'multiple_choice', label: '2 + 2?', options: ['3', '4'], answerKey: '4', points: 2 },
  { type: 'checkboxes', label: 'Even numbers', options: ['1', '2', '4'], answerKey: ['2', '4'], points: 3 },
  { type: 'short_text', label: 'Capital of France', options: [], answerKey: 'Paris', points: 1 },
];

describe('teacher tests', () => {
  it('blocks standard accounts without charging them', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/forms').set(auth(token)).send({ isTest: true });
    expect(res.status).toBe(403);
    const me = await request(app).get('/api/auth/me').set(auth(token));
    expect(me.body.user.credits).toBe(100);
  });

  it('grades a submission and hides the answer key from students', async () => {
    const { token, user } = await registerUser({ role: 'teacher' });
    expect(user.role).toBe('teacher');
    const { form } = (await request(app).post('/api/forms').set(auth(token)).send({ isTest: true })).body;
    await request(app).put(`/api/forms/${form.id}`).set(auth(token)).send({ questions });
    expect((await request(app).post(`/api/forms/${form.id}/publish`).set(auth(token))).status).toBe(200);

    const open = await request(app).get(`/api/public/forms/${form.slug}`);
    expect(JSON.stringify(open.body)).not.toMatch(/answerKey|answer_key|Paris/);

    const [a, b, c] = open.body.questions;
    const res = await request(app)
      .post(`/api/public/forms/${form.slug}/responses`)
      .field('answers', JSON.stringify({ [a.id]: '4', [b.id]: ['4', '2'], [c.id]: 'London' }));
    expect(res.body).toMatchObject({ score: 5, maxScore: 6 });

    const results = await request(app).get(`/api/forms/${form.id}/responses`).set(auth(token));
    expect(results.body.responses[0]).toMatchObject({ score: 5, maxScore: 6 });
  });

  it('will not publish a test with no correct answers', async () => {
    const { token } = await registerUser({ role: 'teacher' });
    const { form } = (await request(app).post('/api/forms').set(auth(token)).send({ isTest: true })).body;
    await request(app)
      .put(`/api/forms/${form.id}`)
      .set(auth(token))
      .send({ questions: [{ type: 'short_text', label: 'Name', options: [] }] });
    expect((await request(app).post(`/api/forms/${form.id}/publish`).set(auth(token))).status).toBe(400);
  });
});
