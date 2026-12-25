// Stands in for src/utils/readReceipt.js: Claude reads the photo instead of the on-device reader.
import { receiptPrompt, toDraft } from '../src/utils/receiptDraft.js';

const PROBLEMS = {
  not_granted: "Claude wasn't allowed to read the photo. Reload the page to be asked again, or type the receipt in.",
  rate_limited: "You've reached your Claude limit for now. Try again later, or type the receipt in.",
  image_rejected: "That picture can't be opened. Use a JPG or PNG, or take a new photo.",
};

export async function readReceipt(photo, { known, onProgress }) {
  onProgress(undefined); // no percentage to show
  const sample = await window.claude.use('sample');
  const canRead = sample && (await sample.limits().catch(() => null))?.images;
  if (!canRead) throw Object.assign(new Error('no image sampling'), { advice: "Photos can't be read here. Type the receipt in instead." });
  const image = photo instanceof HTMLCanvasElement ? await new Promise((resolve) => photo.toBlob(resolve, 'image/jpeg', 0.92)) : photo;
  try {
    return toDraft(await sample.json(receiptPrompt(known), { images: image }));
  } catch (err) {
    throw Object.assign(new Error(err.message), { advice: PROBLEMS[err.code] });
  }
}
