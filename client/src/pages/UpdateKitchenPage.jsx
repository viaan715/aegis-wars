import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import ConnectGemini from '../components/ConnectGemini.jsx';
import FoodRow from '../components/FoodRow.jsx';
import PhotoCamera from '../components/PhotoCamera.jsx';
import useKnownIngredients from '../hooks/useKnownIngredients.js';
import { askGemini, forgetGeminiKey, geminiKey } from '../utils/gemini.js';

const PLACES = [
  ['fridge', 'Fridge'],
  ['freezer', 'Freezer'],
  ['pantry', 'Pantry'],
];

/** Gemini suggests the changes, from a photo or a message. Nothing is saved until the person has checked them. */
export default function UpdateKitchenPage() {
  const known = useKnownIngredients();
  const [connected, setConnected] = useState(() => Boolean(geminiKey()));
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function attempt(action) {
    setError('');
    setSaved(false);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
    window.scrollTo(0, 0);
  }

  const ask = (question) =>
    attempt(async () => {
      const { pantryItems: stock } = await api.getPantry();
      const { items, missing } = await askGemini({ ...question, stock, known });
      if (!items.length && !missing.some((m) => m.usedUp)) {
        throw new Error(question.photo ? "Gemini couldn't see any food in that photo. Try again from closer, with more light." : "Gemini didn't find any food in that message. Try saying it another way.");
      }
      setDraft({ items: items.map((item, key) => ({ ...item, key })), missing, fromPhoto: Boolean(question.photo) });
    });

  const setItem = (key, changes) => setDraft((prev) => ({ ...prev, items: prev.items.map((i) => (i.key === key ? { ...i, ...changes } : i)) }));

  function handleSave(e) {
    e.preventDefault();
    attempt(async () => {
      await api.updatePantry(
        draft.items.map(({ name, quantity, unit, location }) => ({ ingredientName: name, quantity: Number(quantity), unit, location })),
        draft.missing.filter((m) => m.usedUp).map((m) => m.id)
      );
      setDraft(null);
      setMessage('');
      setSaved(true);
    });
  }

  if (!connected) return <ConnectGemini onDone={() => setConnected(true)} />;

  if (draft) {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div>
          <h1 className="page-title">Check the list</h1>
          <p className="mt-1 max-w-prose text-muted">Gemini can be wrong. Fix anything that is, then save. Nothing has changed yet.</p>
        </div>

        <datalist id="known-ingredients">
          {[...known.keys()].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {draft.items.length > 0 && (
          <ul className="space-y-3">
            {draft.items.map((item, i) => (
              <li key={item.key} className="panel p-4">
                <FoodRow
                  item={item}
                  number={i + 1}
                  places={PLACES}
                  note={item.before ? `You had ${item.before.quantity}.` : 'New in your kitchen.'}
                  onChange={(changes) => setItem(item.key, changes)}
                  onRemove={() => setDraft({ ...draft, items: draft.items.filter((other) => other !== item) })}
                />
              </li>
            ))}
          </ul>
        )}

        {draft.missing.length > 0 && (
          <fieldset data-tone="3" className="panel p-5">
            <legend className="sr-only">Used up</legend>
            <h2 className="text-xl font-bold">{draft.fromPhoto ? 'Not in the photo' : 'Used up'}</h2>
            <p className="mt-1 max-w-prose text-muted">
              {draft.fromPhoto && 'These stay in your kitchen unless you tick them. '}
              Ticked food comes out of your kitchen and goes on your next shopping list.
            </p>
            <ul className="mt-2">
              {draft.missing.map((food) => (
                <li key={food.id}>
                  <label className="flex min-h-[44px] items-center gap-3">
                    <input
                      type="checkbox"
                      checked={food.usedUp}
                      onChange={(e) =>
                        setDraft({ ...draft, missing: draft.missing.map((m) => (m === food ? { ...m, usedUp: e.target.checked } : m)) })
                      }
                      className="h-5 w-5 flex-none accent-link"
                    />
                    <span className="min-w-0 break-words">
                      <b>
                        {food.quantity} {food.unit !== 'each' && food.unit}
                      </b>{' '}
                      {food.ingredientName}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}

        {error && <p role="alert" className="error">{error}</p>}
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Saving…' : 'Update my kitchen'}
          </button>
          <button type="button" onClick={() => setDraft(null)} className="link min-h-[44px]">
            Start again
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Update with Gemini</h1>
        <p className="mt-1 text-muted">Take a photo, or say what you have. You check the list before anything changes.</p>
      </div>
      <p role="status" className={saved ? 'panel p-4 font-semibold' : 'sr-only'}>
        {saved && (
          <>
            Your kitchen is updated. Take the next photo, or{' '}
            <Link to="/pantry" className="link">
              see your fridge and pantry
            </Link>
            .
          </>
        )}
      </p>
      {error && <p role="alert" className="error">{error}</p>}
      {busy ? (
        <div role="status" className="panel p-6">
          <p className="font-display text-xl font-bold">Gemini is working on it…</p>
          <p className="mt-1 text-muted">This can take up to a minute.</p>
          <progress className="mt-4 h-3 w-full accent-link" />
        </div>
      ) : (
        <>
          <PhotoCamera
            hint="Open the fridge, freezer or pantry and stand back until all the shelves fit."
            note="Take photos of food only. On the free plan, Google can keep them to improve its products, and people there may look at them."
            onPhoto={(photo) => ask({ photo })}
          />
          <form
            data-tone="2"
            onSubmit={(e) => {
              e.preventDefault();
              ask({ message });
            }}
            className="panel space-y-3 p-5"
          >
            <h2 className="text-xl font-bold">Or tell Gemini</h2>
            <label className="label block">
              What do you have, or what did you use up?
              <textarea
                required
                rows={3}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="I bought 12 eggs and a bag of frozen peas. The milk is finished."
                className="field mt-1 w-full font-normal"
              />
            </label>
            <p className="text-sm text-muted">To talk instead of typing, tap the microphone on your phone’s keyboard.</p>
            <button type="submit" className="btn-secondary">
              Send to Gemini
            </button>
          </form>
          <p>
            Do you have menus on paper?{' '}
            <Link to="/plan/menus" className="link">
              Plan a week from them
            </Link>
          </p>
          <button
            type="button"
            onClick={() => {
              forgetGeminiKey();
              setConnected(false);
            }}
            className="link min-h-[44px]"
          >
            Disconnect Gemini
          </button>
        </>
      )}
    </div>
  );
}
