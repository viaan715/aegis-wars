import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

process.env.DB_PATH = ':memory:';
const { default: db } = await import('#db');
const { getPublicKey, isPushAddress, saveDevice, sendPush } = await import('./push.js');
const { nextReminderAt, sendDueReminders } = await import('./shoppingReminders.js');

const FCM = 'https://fcm.googleapis.com/fcm/send/';
const at = new Date('2026-12-26T14:00:00Z');
const devices = () => db.prepare('SELECT endpoint FROM push_devices ORDER BY id').all().map((d) => d.endpoint);

beforeEach(() => {
  db.exec('DELETE FROM users');
  const add = db.prepare('INSERT INTO users (id, email, name, kitchen_id) VALUES (?, ?, ?, ?)');
  add.run(1, 'ana@example.com', 'Ana', null);
  add.run(2, 'bo@example.com', 'Bo', 1);
  add.run(3, 'cy@example.com', 'Cy', null);
  saveDevice(1, `${FCM}ana`);
  saveDevice(2, `${FCM}bo`);
  saveDevice(3, `${FCM}cy`);
  db.prepare("INSERT INTO shopping_trips (user_id, shop_on, remind_at) VALUES (1, '2026-12-26', ?)").run(at.toISOString());
});

describe('shopping reminders', () => {
  it('reach every device in the kitchen once, when due, and no other kitchen', async () => {
    const send = vi.fn().mockResolvedValue();
    expect(nextReminderAt()).toEqual(at);
    await sendDueReminders(new Date(at - 1000), send);
    expect(send).not.toHaveBeenCalled();
    await sendDueReminders(at, send);
    await sendDueReminders(at, send);
    expect(send.mock.calls.map(([endpoint]) => endpoint)).toEqual([`${FCM}ana`, `${FCM}bo`]);
    expect(nextReminderAt()).toBeNull();
  });

  it('try again when nobody got it, then give up', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const send = vi.fn().mockRejectedValue(new Error('down'));
    for (let i = 0; i < 8; i += 1) await sendDueReminders(at, send);
    expect(send).toHaveBeenCalledTimes(5 * 2);
  });
});

describe('push', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('signs each request with the key the browsers know, and sends no text', async () => {
    const key = await getPublicKey();
    expect(await getPublicKey()).toBe(key);
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    await sendPush(`${FCM}ana`);

    const [, { headers, body }] = fetch.mock.calls[0];
    expect(body).toBeUndefined();
    const [, token, k] = headers.Authorization.match(/^vapid t=(.+), k=(.+)$/);
    expect(k).toBe(key);
    const [head, claims, signature] = token.split('.');
    expect(JSON.parse(Buffer.from(claims, 'base64url')).aud).toBe('https://fcm.googleapis.com');
    const verifier = await crypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const signed = Buffer.from(`${head}.${claims}`);
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, verifier, Buffer.from(signature, 'base64url'), signed)).toBe(true);
  });

  it('forgets devices that are gone, but not when the service is only down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(null, { status: 410 })).mockResolvedValueOnce(new Response('busy', { status: 503 })));
    await sendPush(`${FCM}ana`);
    await expect(sendPush(`${FCM}bo`)).rejects.toThrow('503');
    expect(devices()).toEqual([`${FCM}bo`, `${FCM}cy`]);
  });

  it('only writes to push services, and keeps a limited number of devices', () => {
    expect(isPushAddress('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true);
    for (const bad of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.test/x', 'https://evilgoogle.com/x', 'https://localhost/x', 'nope']) {
      expect(isPushAddress(bad)).toBe(false);
    }
    for (let i = 0; i < 12; i += 1) saveDevice(3, `${FCM}cy${i}`);
    expect(devices().filter((e) => e.includes('cy'))).toHaveLength(10);
    saveDevice(3, `${FCM}ana`); // someone else logs in on that phone
    expect(db.prepare('SELECT user_id FROM push_devices WHERE endpoint = ?').get(`${FCM}ana`).user_id).toBe(3);
  });
});
