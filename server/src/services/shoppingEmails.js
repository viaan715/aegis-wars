import db from '../db/index.js';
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

/** Sends every list that has come due. Also catches up after the server has been asleep. */
export async function sendDueShoppingEmails(now = new Date(), send = sendEmail) {
  const due = db
    .prepare(
      `SELECT t.user_id, t.email_at, u.email, u.name FROM shopping_trips t JOIN users u ON u.id = t.user_id
       WHERE t.emailed = 0 AND t.attempts < ? AND t.email_at <= ?`
    )
    .all(MAX_ATTEMPTS, now.toISOString());

  for (const trip of due) {
    // Claim it first, so a slow send can't go out twice.
    db.prepare('UPDATE shopping_trips SET emailed = 1, attempts = attempts + 1 WHERE user_id = ?').run(trip.user_id);
    try {
      await send({
        to: trip.email,
        subject: 'Your shopping list for today',
        html: shoppingEmailHtml(trip.name, getShoppingList(trip.user_id)),
      });
    } catch (err) {
      console.error('Failed to send shopping email:', err.message);
      // Only release it if the person hasn't picked a new date meanwhile.
      db.prepare('UPDATE shopping_trips SET emailed = 0 WHERE user_id = ? AND email_at = ?').run(trip.user_id, trip.email_at);
    }
  }
}

export function startShoppingEmails() {
  if (!isEmailConfigured()) return;
  const run = () => sendDueShoppingEmails().catch((err) => console.error(err));
  run();
  setInterval(run, 60 * 1000);
}
