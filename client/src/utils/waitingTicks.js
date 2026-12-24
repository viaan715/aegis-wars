import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';

// What was ticked off and hasn't reached the server yet, for a store without signal: { "items 12": true }
const KEY = 'plately-ticks';
export const waitingTicks = () => (IN_CLAUDE ? {} : JSON.parse(localStorage.getItem(KEY) ?? '{}'));
const write = (ticks) => IN_CLAUDE || localStorage.setItem(KEY, JSON.stringify(ticks));

/** Unless it was changed again in the meantime. */
function forget(key, checked) {
  const { [key]: waiting, ...others } = waitingTicks();
  if (waiting === checked) write(others);
}

function send(key, checked) {
  const [kind, id] = key.split(' ');
  return (kind === 'items' ? api.toggleGroceryItem : api.toggleExtra)(id, checked);
}

/** `kind` is 'items' (from the meal plan) or 'extras'. Fails only if the server says no; without a connection, the tick waits. */
export async function saveTick(kind, id, checked) {
  const key = `${kind} ${id}`;
  write({ ...waitingTicks(), [key]: checked });
  try {
    await send(key, checked);
  } catch (err) {
    if (!err.status) return;
    forget(key, checked);
    throw err;
  }
  forget(key, checked);
}

export async function sendTicks() {
  for (const [key, checked] of Object.entries(waitingTicks())) {
    try {
      await send(key, checked);
    } catch (err) {
      if (err.status !== 404) return; // Try again later. A 404 is no longer on the list, so there is nothing to tick.
    }
    forget(key, checked);
  }
}

export function withTicks(list, ticks) {
  const apply = (kind) => list[kind].map((i) => ({ ...i, checked: ticks[`${kind} ${i.id}`] ?? i.checked }));
  return { ...list, items: apply('items'), extras: apply('extras') };
}
