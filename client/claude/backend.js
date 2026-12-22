// NutriMetric's API without a server: the real routes run in the page, and what they
// change is saved to the page's own database, where every device sees it.
import express from 'express';
import { requireAuth } from './auth.js';
import { dump, init, load } from './db.js';
import emailList from './emailList.js';
import favorites from '../../server/src/routes/favorites.js';
import grocery from '../../server/src/routes/grocery.js';
import mealplans from '../../server/src/routes/mealplans.js';
import pantry from '../../server/src/routes/pantry.js';
import profile from '../../server/src/routes/profile.js';
import ratings from '../../server/src/routes/ratings.js';
import receipts from '../../server/src/routes/receipts.js';
import recipes from '../../server/src/routes/recipes.js';

const email = express.Router();
email.post('/', requireAuth, emailList);
const ROUTES = { email, favorites, grocery, mealplans, pantry, profile, ratings, receipts, recipes };

/** Last known saved state: document id -> { at, json }. `at` rises with every save of that document. */
const saved = new Map();
let store;
// shortcut: a change from another device shows on the next page or tap, not live. Re-render on it if two people shop at once.
let changedElsewhere = false;
let lastSaveFailed = false;

function take(snapshot) {
  for (const doc of snapshot.docs) {
    const { at, rows } = doc.data();
    if (at <= (saved.get(doc.id)?.at ?? 0)) continue; // an echo of our own save, or older
    saved.set(doc.id, { at, json: JSON.stringify(rows) });
    changedElsewhere = true;
  }
}

function reload() {
  load(new Map([...saved].map(([id, { json }]) => [id, JSON.parse(json)])));
  // Compare later changes with what was loaded: the store may order fields differently,
  // and a blank starting profile isn't worth saving until someone changes it.
  for (const [id, rows] of dump()) saved.set(id, { at: saved.get(id)?.at ?? 0, json: JSON.stringify(rows) });
  changedElsewhere = false;
}

/** After a failed save, go back to what is really stored, so nothing on screen is gone tomorrow. */
async function recover() {
  const snapshot = await store.get();
  if (snapshot.metadata.fromCache) throw new Error('offline');
  saved.clear();
  take(snapshot);
  reload();
  lastSaveFailed = false;
}

async function put(id, json) {
  const at = Math.max(Date.now(), (saved.get(id)?.at ?? 0) + 1);
  saved.set(id, { at, json });
  const write = () => store.doc(id).set({ at, rows: JSON.parse(json) });
  await write().catch((err) => {
    if (err.code !== 'unavailable') throw err;
    return new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 500)).then(write);
  });
}

async function save() {
  const now = dump();
  for (const id of saved.keys()) if (!now.has(id)) now.set(id, []);
  const changed = [...now].map(([id, rows]) => [id, JSON.stringify(rows)]).filter(([id, json]) => saved.get(id)?.json !== json);
  // The items of a plan or receipt go first, so a save that is cut off never leaves an empty one behind.
  await Promise.all(changed.filter(([id]) => id.includes(':')).map(([id, json]) => put(id, json)));
  await Promise.all(changed.filter(([id]) => !id.includes(':')).map(([id, json]) => put(id, json)));
}

async function answer(url, { method = 'GET', body } = {}) {
  if (lastSaveFailed) await recover();
  if (changedElsewhere) reload();
  const { pathname, searchParams } = new URL(url, 'https://plately.invalid');
  const [, , area, ...rest] = pathname.split('/');
  const res = await ROUTES[area].handle({
    method,
    path: rest.length ? `/${rest.join('/')}` : '',
    query: Object.fromEntries(searchParams),
    body: body ? JSON.parse(body) : {},
  });
  try {
    await save();
  } catch (err) {
    console.error('Saving failed:', err);
    lastSaveFailed = true;
    if (method !== 'GET') {
      const full = err.code === 'quota_exceeded';
      return Response.json(
        { error: full ? "NutriMetric's storage is full, so that wasn't saved." : "That didn't save. Check your connection and try again." },
        { status: 503 }
      );
    }
  }
  return res.code === 204 ? new Response(null, { status: 204 }) : Response.json(res.body, { status: res.code });
}

/** Loads what was saved and starts answering /api calls. Resolves true for a kitchen that has never been used. */
export async function startBackend(db) {
  await init();
  store = db.collection('plately'); // the app's first name; people's saved data is under it, so it stays
  await new Promise((resolve, reject) => {
    store.onSnapshot((snapshot) => {
      if (snapshot.metadata.fromCache) return; // may be older than what another device saved
      take(snapshot);
      resolve();
    }, reject);
  });
  const isNew = saved.size === 0;
  reload();

  const realFetch = window.fetch;
  let queue = Promise.resolve();
  window.fetch = (url, options) => {
    if (typeof url !== 'string' || !url.startsWith('/api/')) return realFetch(url, options);
    // One at a time, as each answer may depend on the save before it.
    const result = queue.then(() => answer(url, options));
    queue = result.catch(() => {});
    return result;
  };
  return isNew;
}
