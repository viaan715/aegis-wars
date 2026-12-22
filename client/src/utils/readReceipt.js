import { api } from '../api/client.js';
import { readPhoto } from './readPhoto.js';

/** Turns a receipt photo into a draft: { store, purchasedOn, total, items }. */
export async function readReceipt(photo, onProgress) {
  return api.parseReceipt(await readPhoto(photo, onProgress));
}
