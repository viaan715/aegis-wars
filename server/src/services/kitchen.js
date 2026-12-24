import db from '#db';

const INVITE_DAYS = 7;
const fail = (status, message) => Object.assign(new Error(message), { status });

/** The user whose plan, food, lists, receipts and settings this person sees: their own, or the one they joined. */
export function kitchenOf(user) {
  if (!user.kitchen_id) return user;
  return db.prepare('SELECT * FROM users WHERE id = ?').get(user.kitchen_id);
}

export function getMembers(kitchenId) {
  return db.prepare('SELECT id, name, email FROM users WHERE id = ? OR kitchen_id = ? ORDER BY id').all(kitchenId, kitchenId);
}

/** A link works for one person, once, so a forwarded or leaked one can't let more people in. */
export function createInvite(kitchenId) {
  const code = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('DELETE FROM kitchen_invites WHERE expires_at < ?').run(new Date().toISOString());
  db.prepare('INSERT INTO kitchen_invites (code, kitchen_id, expires_at) VALUES (?, ?, ?)').run(code, kitchenId, expiresAt);
  return code;
}

/** The owner of the kitchen an invite is for. */
export function getInvite(code) {
  const owner = db
    .prepare(
      `SELECT u.* FROM kitchen_invites i JOIN users u ON u.id = i.kitchen_id
       WHERE i.code = ? AND i.expires_at > ?`
    )
    .get(code, new Date().toISOString());
  if (!owner) throw fail(404, 'This invite link was already used or has expired. Ask for a new one.');
  return owner;
}

export function joinKitchen(user, code) {
  const owner = getInvite(code);
  if (kitchenOf(user).id === owner.id) throw fail(409, 'You already share this kitchen.');
  if (!user.kitchen_id && getMembers(user.id).length > 1) {
    throw fail(409, 'Other people share your kitchen. Remove them in Profile first, then open this link again.');
  }
  // Someone's allergy must not get lost when they join, so the kitchen keeps everyone's diets.
  const diets = [...new Set([...JSON.parse(owner.diet_restrictions), ...JSON.parse(kitchenOf(user).diet_restrictions)])];
  db.transaction(() => {
    db.prepare('UPDATE users SET diet_restrictions = ? WHERE id = ?').run(JSON.stringify(diets), owner.id);
    db.prepare('UPDATE users SET kitchen_id = ? WHERE id = ?').run(owner.id, user.id);
    // Also the links to their own kitchen: they would let someone in there unseen.
    db.prepare('DELETE FROM kitchen_invites WHERE code = ? OR kitchen_id = ?').run(code, user.id);
  })();
}

/** Takes someone out of a kitchen they joined. They go back to their own, as they left it. */
export function removeMember(kitchenId, memberId) {
  const result = db.prepare('UPDATE users SET kitchen_id = NULL WHERE id = ? AND kitchen_id = ?').run(memberId, kitchenId);
  if (result.changes === 0) throw fail(404, "That person doesn't share this kitchen.");
  db.prepare('DELETE FROM kitchen_invites WHERE kitchen_id = ?').run(kitchenId); // they may still have a link
}
