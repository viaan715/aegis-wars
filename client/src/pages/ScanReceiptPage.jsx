import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import FoodRow from '../components/FoodRow.jsx';
import PhotoCamera from '../components/PhotoCamera.jsx';
import useKnownIngredients from '../hooks/useKnownIngredients.js';
import { geminiKey, geminiReadsReceipts, letGeminiReadReceipts } from '../utils/gemini.js';
import { readReceipt } from '../utils/readReceipt.js';

const PLACES = [
  ['fridge', 'Fridge'],
  ['freezer', 'Freezer'],
  ['pantry', 'Pantry'],
  ['', "Don't track"],
];

let nextKey = 0;
const emptyItem = () => ({ key: (nextKey += 1), name: '', quantity: 1, unit: 'each', price: '', location: 'fridge' });
const today = () => new Date().toLocaleDateString('en-CA'); // en-CA formats as YYYY-MM-DD

export default function ScanReceiptPage() {
  const navigate = useNavigate();
  const known = useKnownIngredients();
  const [progress, setProgress] = useState(null);
  const [withGemini, setWithGemini] = useState(geminiReadsReceipts);
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function review(parsed) {
    setDraft({
      store: parsed.store,
      purchasedOn: parsed.purchasedOn ?? today(),
      total: parsed.total ?? '',
      items: parsed.items.length ? parsed.items.map((i) => ({ ...i, key: (nextKey += 1) })) : [emptyItem()],
    });
  }

  async function handlePhoto(photo) {
    setError('');
    setProgress(0);
    try {
      const parsed = await readReceipt(photo, { known, onProgress: setProgress });
      setNotice(
        parsed.items.length
          ? 'Photos can be misread, so check each line before you save.'
          : "No items could be read from that photo. Type them in, or start again with a sharper photo."
      );
      if (parsed.problem) setNotice((notice) => `${parsed.problem} This was read on your device instead. ${notice}`);
      review(parsed);
    } catch (err) {
      console.error(err);
      setError(err.advice ?? "That photo couldn't be read. Check your connection and try again, or use a JPG or PNG.");
    }
    setProgress(null);
  }

  const setField = (field, value) => setDraft((prev) => ({ ...prev, [field]: value }));
  const setItem = (key, changes) =>
    setDraft((prev) => ({ ...prev, items: prev.items.map((i) => (i.key === key ? { ...i, ...changes } : i)) }));

  const toNumber = (value) => (value === '' || value == null ? null : Number(value));

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.saveReceipt({
        store: draft.store,
        purchasedOn: draft.purchasedOn,
        total: toNumber(draft.total),
        items: draft.items.map(({ name, quantity, unit, price, location }) => ({
          name,
          quantity: Number(quantity),
          unit,
          price: toNumber(price),
          location: location || null,
        })),
      });
      navigate('/receipts');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (!draft) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="page-title">Scan a receipt</h1>
        {error && <p role="alert" className="error">{error}</p>}
        {progress === null ? (
          <>
            <PhotoCamera
              hint="Lay the receipt flat in good light and fill the frame with it."
              note={
                IN_CLAUDE
                  ? 'Claude reads the photo. NutriMetric doesn’t save it.'
                  : withGemini
                    ? 'The photo goes to Google, which can keep it to improve its products. Cover names and card numbers. NutriMetric doesn’t save it.'
                    : 'The photo is read on your device and isn’t saved.'
              }
              onPhoto={handlePhoto}
              onSkip={() => review({ store: '', items: [] })}
            />
            {!IN_CLAUDE && geminiKey() && (
              <label className="flex min-h-[44px] items-center gap-3">
                <input
                  type="checkbox"
                  checked={withGemini}
                  onChange={(e) => {
                    letGeminiReadReceipts(e.target.checked);
                    setWithGemini(e.target.checked);
                  }}
                  className="h-5 w-5 flex-none accent-link"
                />
                Let Gemini read my receipts
              </label>
            )}
          </>
        ) : (
          <div role="status" className="panel p-6">
            <p className="font-display text-xl font-bold">Reading your receipt…</p>
            <p className="mt-1 text-muted">{progress === undefined ? `${IN_CLAUDE ? 'Claude' : 'Gemini'} is reading it. This can take up to a minute.` : 'The first time takes longer.'}</p>
            <progress value={progress} max={1} className="mt-4 h-3 w-full accent-link" />
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h1 className="page-title">Check your receipt</h1>
        {notice && <p className="mt-1 text-muted">{notice}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <label className="label">
          Store
          <input required value={draft.store} onChange={(e) => setField('store', e.target.value)} className="field mt-1 w-full font-normal" />
        </label>
        <label className="label">
          Date
          <input type="date" required value={draft.purchasedOn} onChange={(e) => setField('purchasedOn', e.target.value)} className="field mt-1 w-full font-normal" />
        </label>
        <label className="label">
          Total ($)
          <input type="number" min={0} step="0.01" value={draft.total} onChange={(e) => setField('total', e.target.value)} className="field mt-1 w-full font-normal" />
        </label>
      </div>

      <datalist id="known-ingredients">
        {[...known.keys()].map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <ul className="space-y-3">
        {draft.items.map((item, i) => (
          <li key={item.key} className="panel p-4">
            <FoodRow
              item={item}
              number={i + 1}
              places={PLACES}
              hasPrice
              note={item.printedAs && item.printedAs !== item.name && `Read as “${item.printedAs}”`}
              onChange={(changes) => setItem(item.key, changes)}
              onRemove={draft.items.length > 1 ? () => setField('items', draft.items.filter((other) => other.key !== item.key)) : null}
            />
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setField('items', [...draft.items, emptyItem()])} className="btn-secondary">
        Add an item
      </button>

      {error && <p role="alert" className="error">{error}</p>}
      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save receipt'}
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            setNotice('');
            setError('');
          }}
          className="link min-h-[44px]"
        >
          Start again
        </button>
      </div>
    </form>
  );
}
