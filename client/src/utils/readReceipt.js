import { api } from '../api/client.js';
import { geminiReadsReceipts, readReceiptWithGemini } from './gemini.js';
import { readPhoto } from './readPhoto.js';

/** Turns a receipt photo into a draft: { store, purchasedOn, total, items }, and a `problem` if Gemini couldn't read it. */
export async function readReceipt(photo, { known, onProgress }) {
  let problem;
  if (geminiReadsReceipts()) {
    onProgress(undefined); // no percentage to show
    try {
      return await readReceiptWithGemini(photo, known);
    } catch (err) {
      problem = err.message;
      onProgress(0);
    }
  }
  return { ...(await api.parseReceipt(await readPhoto(photo, onProgress))), problem };
}
