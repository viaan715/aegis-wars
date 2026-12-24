import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import MealIdeas from '../components/MealIdeas.jsx';
import useKnownIngredients from '../hooks/useKnownIngredients.js';
import useLive from '../hooks/useLive.js';
import { shortDate } from '../utils/week.js';

const PLACES = ['fridge', 'freezer', 'pantry'];

export default function PantryPage() {
  const [{ pantryItems: items, mealIdeas }, setKitchen] = useState({ pantryItems: [] });
  const [status, setStatus] = useState('');
  const [draft, setDraft] = useState({ name: '', quantity: '1', unit: 'each', location: 'fridge' });
  const known = useKnownIngredients();

  const { loading, error, change } = useLive(api.getPantry, setKitchen);

  /** Every change here can also change the meal ideas, so load both again. */
  function attempt(action) {
    setStatus('');
    return change(async () => {
      await action();
      setKitchen(await api.getPantry());
    });
  }

  function handleName(name) {
    const unit = known.get(name.trim().toLowerCase());
    setDraft((prev) => ({ ...prev, name, unit: unit ?? prev.unit }));
  }

  function handleAdd(e) {
    e.preventDefault();
    attempt(async () => {
      const { name, quantity, unit, location } = draft;
      await api.addPantryItem({ ingredientName: name, quantity: Number(quantity), unit, location });
      setDraft((prev) => ({ ...prev, name: '', quantity: '1', unit: 'each' }));
    });
  }

  const patch = (item, changes) => attempt(() => api.updatePantryItem(item.id, changes));

  const drop = (item, call, message) =>
    attempt(async () => {
      await call(item.id);
      setStatus(message);
    });

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Fridge and pantry</h1>
          <p className="mt-1 max-w-prose text-muted">What you have at home comes off your grocery list.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/receipts/new" className="btn-primary">
            Scan a receipt
          </Link>
          {!IN_CLAUDE && (
            <Link to="/pantry/update" className="btn-secondary">
              Update with Gemini
            </Link>
          )}
        </div>
      </div>

      {items.length > 0 && <MealIdeas ideas={mealIdeas} />}

      <form onSubmit={handleAdd} className="panel grid grid-cols-2 items-end gap-3 p-5 sm:flex sm:flex-wrap">
        <label className="label col-span-2 sm:min-w-[12rem] sm:flex-1">
          Item
          <input
            required
            list="known-ingredients"
            value={draft.name}
            onChange={(e) => handleName(e.target.value)}
            placeholder="Eggs"
            className="field mt-1 w-full font-normal"
          />
        </label>
        <datalist id="known-ingredients">
          {[...known.keys()].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <label className="label sm:w-24">
          Amount
          <input
            required
            type="number"
            min={0}
            step="any"
            value={draft.quantity}
            onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
            className="field mt-1 w-full font-normal"
          />
        </label>
        <label className="label sm:w-28">
          Unit
          <input
            required
            value={draft.unit}
            onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
            className="field mt-1 w-full font-normal"
          />
        </label>
        <label className="label sm:w-32">
          Kept in
          <select
            value={draft.location}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            className="field mt-1 w-full font-normal capitalize"
          >
            {PLACES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-secondary">
          Add
        </button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}
      <p role="status" className={status ? 'font-semibold text-link' : 'sr-only'}>
        {status}
      </p>

      {loading ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          {PLACES.map((place, i) => {
            const here = items.filter((i) => i.location === place);
            return (
              <section key={place} data-tone={i + 1} className="panel p-5">
                <h2 className="flex items-baseline justify-between text-2xl font-bold">
                  <span className="capitalize">{place}</span>
                  <span className="font-sans text-base font-normal text-muted">{here.length}</span>
                </h2>
                {here.length === 0 && <p className="mt-2 text-muted">Nothing in the {place}.</p>}
                <ul className="mt-2 divide-y divide-line">
                  {here.map((item) => (
                    <li key={item.id} className="py-3">
                      <div className="flex flex-wrap items-center justify-between gap-x-3">
                        <span className="min-w-0 font-semibold first-letter:uppercase">{item.ingredientName}</span>
                        <label className="flex flex-none items-center gap-2 text-sm">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            key={item.quantity}
                            defaultValue={item.quantity}
                            aria-label={`Amount of ${item.ingredientName}`}
                            onBlur={(e) => {
                              const quantity = Number(e.target.value);
                              if (e.target.value === '' || quantity < 0) e.target.value = item.quantity;
                              else if (quantity !== item.quantity) patch(item, { quantity });
                            }}
                            className="field w-20 text-right"
                          />
                          {item.unit !== 'each' && item.unit}
                        </label>
                      </div>
                      {item.lastPurchase && (
                        <p className="text-sm text-muted">
                          {item.lastPurchase.store}, {shortDate(new Date(`${item.lastPurchase.purchasedOn}T00:00:00`))}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
                        <button
                          type="button"
                          onClick={() => drop(item, api.usedUpPantryItem, `${item.ingredientName} is on your next shopping list.`)}
                          className="link min-h-[36px]"
                        >
                          Used up, buy again
                        </button>
                        <select
                          value={place}
                          aria-label={`Where ${item.ingredientName} is kept`}
                          onChange={(e) => patch(item, { location: e.target.value })}
                          className="min-h-[36px] rounded-lg border border-control bg-panel px-2 capitalize"
                        >
                          {PLACES.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => drop(item, api.deletePantryItem, `${item.ingredientName} removed.`)}
                          aria-label={`Remove ${item.ingredientName}`}
                          className="min-h-[36px] font-semibold text-tomato underline"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
