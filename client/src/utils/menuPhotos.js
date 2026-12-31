// Keeps the photos of a family's own menus on this device, for planning the next week. They aren't sent to NutriMetric's server.
const STORE = 'nutrimetric-menus';

export async function savedMenus() {
  const saved = await (await caches.open(STORE)).match('/menus');
  return saved ? saved.json() : [];
}

/** `photos` are base64 JPEGs, and replace the ones from before. */
export async function saveMenus(photos) {
  if (photos.length) navigator.storage?.persist?.(); // so the browser doesn't clear them when space runs low
  await (await caches.open(STORE)).put('/menus', new Response(JSON.stringify(photos)));
}

export const forgetMenus = () => window.caches?.delete(STORE);
