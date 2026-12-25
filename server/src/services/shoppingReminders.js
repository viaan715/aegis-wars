import db from '#db';
import { getMembers } from './kitchen.js';
import { sendPush } from './push.js';

const MAX_TRIES = 5;

/** Reminds every device of everyone in a kitchen on the morning they go shopping. */
export async function sendDueReminders(now = new Date(), send = sendPush) {
  const due = db
    .prepare('SELECT user_id, remind_at, remind_tries FROM shopping_trips WHERE remind_at <= ? AND remind_tries < ?')
    .all(now.toISOString(), MAX_TRIES);

  for (const trip of due) {
    const tries = trip.remind_tries + 1;
    // Claim it first, so a slow send can't go out twice.
    db.prepare('UPDATE shopping_trips SET remind_at = NULL, remind_tries = ? WHERE user_id = ?').run(tries, trip.user_id);
    const devices = getMembers(trip.user_id).flatMap(({ id }) => db.prepare('SELECT endpoint FROM push_devices WHERE user_id = ?').all(id));
    const failed = (await Promise.allSettled(devices.map((d) => send(d.endpoint)))).filter((r) => r.status === 'rejected');
    for (const { reason } of failed) console.error('Failed to send a reminder:', reason.message);
    if (failed.length > 0 && failed.length === devices.length) {
      // Nobody got it, so try again, unless someone has picked a new date meanwhile.
      db.prepare('UPDATE shopping_trips SET remind_at = ? WHERE user_id = ? AND remind_at IS NULL AND remind_tries = ?').run(trip.remind_at, trip.user_id, tries);
    }
  }
}

/** When the next reminder has to go out, or null. */
export function nextReminderAt() {
  const { at } = db.prepare('SELECT min(remind_at) AS at FROM shopping_trips WHERE remind_tries < ?').get(MAX_TRIES);
  return at ? new Date(at) : null;
}

export function startReminders() {
  const run = () => sendDueReminders().catch((err) => console.error(err));
  run();
  setInterval(run, 60 * 1000);
}
