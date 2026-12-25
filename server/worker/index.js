// NutriMetric on Cloudflare: client/dist is served as files, and /api runs the routes in ../src
// inside one Durable Object, whose SQLite storage outlives restarts and new versions.
import { DurableObject } from 'cloudflare:workers';
import { open } from './db.js';
import { networkOf } from './network.js';
import auth from '../src/routes/auth.js';
import favorites from '../src/routes/favorites.js';
import grocery from '../src/routes/grocery.js';
import instacart from '../src/routes/instacart.js';
import kitchen from '../src/routes/kitchen.js';
import mealplans from '../src/routes/mealplans.js';
import pantry from '../src/routes/pantry.js';
import profile from '../src/routes/profile.js';
import ratings from '../src/routes/ratings.js';
import receipts from '../src/routes/receipts.js';
import recipes from '../src/routes/recipes.js';
import { nextShoppingEmailAt, sendDueShoppingEmails } from '../src/services/shoppingEmails.js';
import { nextReminderAt, sendDueReminders } from '../src/services/shoppingReminders.js';

const ROUTES = { auth, favorites, grocery, instacart, kitchen, mealplans, pantry, profile, ratings, receipts, recipes };
const MAX_BODY = 100 * 1024; // Express's own limit

const error = (status, message) => Response.json({ error: message }, { status });

async function tooManyTries(env, key) {
  const { success } = await env.SIGN_IN_LIMIT.limit({ key });
  return success ? null : error(429, 'Too many tries. Wait a minute, then try again.');
}

async function readBody(request) {
  const text = await request.text();
  if (!text) return {};
  if (text.length > MAX_BODY) return null;
  try {
    const body = JSON.parse(text);
    return typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

/** Renaming this class, or taking it out of wrangler.jsonc, would delete everyone's data. */
export class Kitchens extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      open(ctx.storage);
      let secret = await ctx.storage.get('jwt-secret');
      if (!secret) {
        secret = crypto.randomUUID() + crypto.randomUUID();
        await ctx.storage.put('jwt-secret', secret);
      }
      process.env.JWT_SECRET = secret;
    });
  }

  async fetch(request) {
    const { origin, pathname, searchParams } = new URL(request.url);
    process.env.CLIENT_ORIGIN = origin;
    const [, , area, ...rest] = pathname.split('/');
    if (!Object.hasOwn(ROUTES, area)) return error(404, 'Not found');
    const body = await readBody(request);
    if (!body) return error(400, "That request couldn't be read.");
    // Also per account, for someone who guesses from many places at once.
    if (area === 'auth' && typeof body.email === 'string') {
      const refusal = await tooManyTries(this.env, `email:${body.email.toLowerCase()}`);
      if (refusal) return refusal;
    }
    try {
      const res = await ROUTES[area].handle({
        method: request.method,
        path: rest.length ? `/${rest.join('/')}` : '',
        query: Object.fromEntries(searchParams),
        headers: { authorization: request.headers.get('Authorization') },
        body,
      });
      if (area === 'grocery' && request.method !== 'GET') await this.planAlarm();
      return res.code === 204 ? new Response(null, { status: 204 }) : Response.json(res.body, { status: res.code });
    } catch (err) {
      console.error(err);
      return error(500, 'Internal server error');
    }
  }

  /** There is one alarm for the whole object, so set it for whatever comes first, but not before `earliest`. */
  async planAlarm(earliest = Date.now()) {
    const times = [nextShoppingEmailAt(), nextReminderAt()].filter(Boolean).map((at) => at.getTime());
    if (times.length) await this.ctx.storage.setAlarm(Math.max(Math.min(...times), earliest));
  }

  async alarm() {
    await Promise.all([sendDueShoppingEmails(), sendDueReminders()]);
    await this.planAlarm(Date.now() + 60 * 1000); // time to recover, for what couldn't be sent
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/auth/')) {
      const refusal = await tooManyTries(env, networkOf(request.headers.get('CF-Connecting-IP') ?? ''));
      if (refusal) return refusal;
    }
    // shortcut: every kitchen shares one object and its 1 GB on the free plan. Give each its own if this ever gets thousands of users.
    return env.KITCHENS.getByName('all').fetch(request);
  },
};
