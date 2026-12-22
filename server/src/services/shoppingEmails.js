import db from '#db';
import { getMembers } from './kitchen.js';
import { getShoppingList } from './shoppingList.js';
import { isEmailConfigured, sendEmail } from './emailService.js';

const MAX_ATTEMPTS = 5;
const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function shoppingEmailHtml(name, { items, extras }) {
  const line = (label, last) =>
    `<li>${escapeHtml(label)}${last ? ` <span style="color:#53614D">(last bought at ${escapeHtml(last.store)})</span>` : ''}</li>`;
  const toBuy = [
    ...items.filter((i) => !i.checked).map((i) => line(`${i.name}: ${i.quantity}${i.unit === 'each' ? '' : ` ${i.unit}`}`, i.lastPurchase)),
    ...extras.filter((e) => !e.checked).map((e) => line(e.name, e.lastPurchase)),
  ];
  const body = toBuy.length ? `<p>Here's what to buy today:</p><ul>${toBuy.join('')}</ul>` : '<p>Your shopping list is empty, so there is nothing to buy today.</p>';
  return `<p>Hi ${escapeHtml(name)},</p>${body}`;
}

/** Sends every list that has come due to everyone in that kitchen. Also catches up after the server has been asleep. */
export async function sendDueShoppingEmails(now = new Date(), send = sendEmail) {
  const due = db
    .prepare('SELECT user_id, email_at FROM shopping_trips WHERE emailed = 0 AND attempts < ? AND email_at <= ?')
    .all(MAX_ATTEMPTS, now.toISOString());

  for (const trip of due) {
    // Claim it first, so a slow send can't go out twice.
    db.prepare('UPDATE shopping_trips SET emailed = 1, attempts = attempts + 1 WHERE user_id = ?').run(trip.user_id);
    try {
      const list = getShoppingList(trip.user_id);
      const results = await Promise.allSettled(
        getMembers(trip.user_id).map(({ email, name }) =>
          send({ to: email, subject: 'Your shopping list for today', html: shoppingEmailHtml(name, list) })
        )
      );
      const failed = results.filter((r) => r.status === 'rejected');
      for (const { reason } of failed) console.error('Failed to send shopping email:', reason.message);
      // Trying again would send it twice to whoever did get it.
      if (failed.length === results.length) throw new Error('nobody got it');
    } catch (err) {
      console.error('Failed to send shopping email:', err.message);
      // Only release it if the person hasn't picked a new date meanwhile.
      db.prepare('UPDATE shopping_trips SET emailed = 0 WHERE user_id = ? AND email_at = ?').run(trip.user_id, trip.email_at);
    }
  }
}

/** When the next list has to go out, or null. */
export function nextShoppingEmailAt() {
  const { at } = db.prepare('SELECT min(email_at) AS at FROM shopping_trips WHERE emailed = 0 AND attempts < ?').get(MAX_ATTEMPTS);
  return at && isEmailConfigured() ? new Date(at) : null;
}

export function startShoppingEmails() {
  if (!isEmailConfigured()) return;
  const run = () => sendDueShoppingEmails().catch((err) => console.error(err));
  run();
  setInterval(run, 60 * 1000);
}
