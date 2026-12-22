import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { formatAmount } from '../utils/grocery.js';
import { tone } from '../theme/colors.js';

const money = (n) => `$${n.toFixed(2)}`;
const receiptTotal = (r) => r.total ?? r.items.reduce((sum, i) => sum + (i.price ?? 0), 0);

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getReceipts()
      .then((data) => setReceipts(data.receipts))
      .catch((err) => setError(err.message));
  }, []);

  async function handleDelete(id) {
    setError('');
    try {
      await api.deleteReceipt(id);
      setReceipts((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const byStore = new Map();
  for (const r of receipts ?? []) {
    const key = r.store.toLowerCase();
    const entry = byStore.get(key) ?? { store: r.store, trips: 0, spent: 0 };
    byStore.set(key, { ...entry, trips: entry.trips + 1, spent: entry.spent + receiptTotal(r) });
  }
  const stores = [...byStore.values()].sort((a, b) => b.spent - a.spent);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Receipts</h1>
          <p className="mt-1 text-muted">What you bought, where, and what it cost.</p>
        </div>
        <Link to="/receipts/new" className="btn-primary">
          Scan a receipt
        </Link>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {!receipts && !error && <p className="text-muted">Loading…</p>}
      {receipts?.length === 0 && (
        <p className="max-w-prose text-lg">
          Take a photo of a receipt after you shop. The items go into your fridge, freezer or pantry, and NutriMetric remembers which
          store they came from.
        </p>
      )}

      {receipts?.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
          <ul className="space-y-3">
            {receipts.map((r, n) => (
              <li key={r.id} data-tone={tone(n)}>
                <details className="panel group">
                  <summary className="flex min-h-[64px] cursor-pointer items-center justify-between gap-3 px-5 py-3">
                    <span>
                      <span className="toned block font-display text-xl font-bold">{r.store}</span>
                      <span className="text-sm text-muted">
                        {new Date(`${r.purchasedOn}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })},{' '}
                        {r.items.length} {r.items.length === 1 ? 'item' : 'items'}
                      </span>
                    </span>
                    <span className="font-display text-xl font-bold">{money(receiptTotal(r))}</span>
                  </summary>
                  <div className="px-5 pb-4">
                    <ul className="divide-y divide-line border-t border-line">
                      {r.items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-3 py-2">
                          <span className="first-letter:uppercase">
                            {i.name} <span className="text-muted">({formatAmount(i.quantity, i.unit)})</span>
                          </span>
                          <span>{i.price != null && money(i.price)}</span>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => handleDelete(r.id)} className="mt-2 min-h-[44px] text-sm font-semibold text-tomato underline">
                      Delete receipt
                    </button>
                    <span className="ml-3 text-sm text-muted">Items stay in your fridge and pantry.</span>
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <section className="panel p-5">
            <h2 className="text-xl font-bold">Where you shop</h2>
            <ul className="mt-2 divide-y divide-line">
              {stores.map((s) => (
                <li key={s.store} className="flex justify-between gap-3 py-2">
                  <span>
                    {s.store}
                    <span className="block text-sm text-muted">
                      {s.trips} {s.trips === 1 ? 'trip' : 'trips'}
                    </span>
                  </span>
                  <span className="font-semibold">{money(s.spent)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
