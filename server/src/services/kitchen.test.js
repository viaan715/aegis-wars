import { describe, it, expect, vi, beforeEach } from 'vitest';

process.env.DB_PATH = ':memory:';
const { default: db } = await import('#db');
const { createInvite, getInvite, getMembers, joinKitchen, kitchenOf, removeMember } = await import('./kitchen.js');
const { sendDueShoppingEmails } = await import('./shoppingEmails.js');

const user = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

beforeEach(() => {
  db.exec('DELETE FROM users');
  const add = db.prepare('INSERT INTO users (id, email, name, diet_restrictions) VALUES (?, ?, ?, ?)');
  add.run(1, 'ana@example.com', 'Ana', '["vegetarian"]');
  add.run(2, 'bo@example.com', 'Bo', '["nut-free"]');
  add.run(3, 'cy@example.com', 'Cy', '[]');
});

describe('sharing a kitchen', () => {
  it("lets one person in per invite, and keeps everyone's diets", () => {
    const code = createInvite(1);
    joinKitchen(user(2), code);
    expect(kitchenOf(user(2)).id).toBe(1);
    expect(JSON.parse(user(1).diet_restrictions)).toEqual(['vegetarian', 'nut-free']);
    expect(() => joinKitchen(user(3), code)).toThrow('already used');
  });

  it('refuses expired invites', () => {
    const code = createInvite(1);
    db.prepare("UPDATE kitchen_invites SET expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect(() => getInvite(code)).toThrow('expired');
  });

  it("doesn't strand people who share the joining person's kitchen", () => {
    joinKitchen(user(2), createInvite(1));
    expect(() => joinKitchen(user(1), createInvite(3))).toThrow('Other people share your kitchen');
  });

  it('stops the links to the own kitchen of someone who joins another', () => {
    const own = createInvite(2);
    joinKitchen(user(2), createInvite(1));
    expect(() => getInvite(own)).toThrow('already used');
  });

  it('sends people back to their own kitchen, and stops links they may still have', () => {
    joinKitchen(user(2), createInvite(1));
    const left = createInvite(1);
    removeMember(1, 2);
    expect(kitchenOf(user(2)).id).toBe(2);
    expect(() => getInvite(left)).toThrow();
    expect(() => removeMember(1, 3)).toThrow("doesn't share");
  });

  it('emails the list to everyone, and not again when only one address fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    joinKitchen(user(2), createInvite(1));
    db.prepare("INSERT INTO shopping_trips (user_id, shop_on, email_at) VALUES (1, '2026-12-26', '2026-12-26T14:00:00.000Z')").run();
    const send = vi.fn(async ({ to }) => {
      if (to === 'bo@example.com') throw new Error('refused');
    });
    await sendDueShoppingEmails(new Date('2026-12-26T14:01:00Z'), send);
    await sendDueShoppingEmails(new Date('2026-12-26T14:02:00Z'), send);
    expect(send.mock.calls.map(([m]) => m.to)).toEqual(['ana@example.com', 'bo@example.com']);
    expect(getMembers(1)).toHaveLength(2);
  });
});
