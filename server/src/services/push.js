// Notifications on people's devices (Web Push), without a server of our own and for free. They carry no text, so nothing
// about the list reaches Google, Apple or Mozilla: the words are in client/public/sw.js.
import db from '#db';

const PUSH_SERVICES = /(^|\.)(googleapis|google|mozilla|windows|apple)\.com$/;
const DEVICES_PER_PERSON = 10;
const TTL = 12 * 60 * 60; // seconds to keep trying a phone that is off
const CURVE = { name: 'ECDSA', namedCurve: 'P-256' };
const encode = (data) => Buffer.from(data).toString('base64url');

/** What proves that a notification comes from this site. Devices only accept the one they signed up with, so it is made once. */
async function getKey() {
  const read = () => db.prepare("SELECT value FROM settings WHERE name = 'push-key'").get();
  if (!read()) {
    const { privateKey } = await crypto.subtle.generateKey(CURVE, true, ['sign', 'verify']);
    const value = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));
    db.prepare("INSERT OR IGNORE INTO settings (name, value) VALUES ('push-key', ?)").run(value);
  }
  return JSON.parse(read().value);
}

const publicPart = ({ x, y }) => encode(Buffer.concat([Buffer.of(4), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]));

/** What a browser needs to sign up for notifications. */
export const getPublicKey = async () => publicPart(await getKey());

/** Whether this is an address at a browser's push service, so nobody can point our requests elsewhere. */
export function isPushAddress(endpoint) {
  try {
    const { protocol, hostname } = new URL(endpoint);
    return protocol === 'https:' && PUSH_SERVICES.test(hostname) && endpoint.length < 1000;
  } catch {
    return false;
  }
}

export function saveDevice(userId, endpoint) {
  db.prepare('INSERT OR REPLACE INTO push_devices (endpoint, user_id) VALUES (?, ?)').run(endpoint, userId); // again, so it counts as the newest
  db.prepare(
    'DELETE FROM push_devices WHERE user_id = ? AND id NOT IN (SELECT id FROM push_devices WHERE user_id = ? ORDER BY id DESC LIMIT ?)'
  ).run(userId, userId, DEVICES_PER_PERSON);
}

export async function sendPush(endpoint) {
  const key = await getKey();
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + TTL, sub: 'https://example.com' }; // a contact is expected, but we have none to give
  const unsigned = `${encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${encode(JSON.stringify(claims))}`;
  const signer = await crypto.subtle.importKey('jwk', key, CURVE, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, Buffer.from(unsigned));
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${unsigned}.${encode(signature)}, k=${publicPart(key)}`, TTL: String(TTL), Urgency: 'high' },
  });
  if (res.status === 404 || res.status === 410) {
    db.prepare('DELETE FROM push_devices WHERE endpoint = ?').run(endpoint); // switched off, or the app is gone
  } else if (!res.ok) {
    throw new Error(`push service answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
}
