/** Reads the text in a photo, on this device. The reader (a few MB) only downloads on first use. */
export async function readPhoto(photo, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m) => m.status === 'recognizing text' && onProgress(m.progress),
  });
  try {
    // Mode 6 reads the page as one block, which keeps each price on the same line as its item.
    await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' });
    const { data } = await worker.recognize(photo);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
