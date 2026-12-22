import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import NextTrip from '../components/NextTrip.jsx';
import useShoppingList from '../hooks/useShoppingList.js';
import { formatAmount, groupByCategory } from '../utils/grocery.js';
import { categoryColor } from '../theme/colors.js';

function Row({ name, amount, checked, notes, onToggle, onRemove }) {
  return (
    <li className="flex items-start border-t border-line first:border-0">
      <label className="flex min-h-[44px] flex-1 cursor-pointer items-start gap-3 py-2.5">
        <input type="checkbox" checked={checked} onChange={onToggle} className="mt-0.5 h-5 w-5 flex-none accent-brand-700" />
        <span className="flex-1">
          <span className={`block first-letter:uppercase ${checked ? 'text-muted line-through' : ''}`}>{name}</span>
          {!checked && notes.map((note) => <span key={note} className="block text-sm text-muted">{note}</span>)}
        </span>
        <span className={checked ? 'text-muted line-through' : 'font-semibold'}>{amount}</span>
      </label>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="ml-1 h-11 w-9 text-xl text-muted hover:text-ink">
          &times;
        </button>
      )}
    </li>
  );
}

function boughtNote(last) {
  if (!last) return [];
  return [`Last bought at ${last.store}${last.price != null ? ` for $${last.price.toFixed(2)}` : ''}`];
}

export default function GroceryListPage() {
  const { hasPlan, items, extras, estimatedCost, trip, setList, loading, error, setError, toggle } = useShoppingList();
  const [newItem, setNewItem] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [instacartUrl, setInstacartUrl] = useState('');

  const all = [...items, ...extras];
  const left = all.filter((i) => !i.checked).length;

  async function attempt(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleAdd(e) {
    e.preventDefault();
    attempt(async () => {
      const data = await api.addExtra(newItem);
      setList((prev) => ({ ...prev, ...data }));
      setNewItem('');
    });
  }

  const handleRemove = (extra) =>
    attempt(async () => {
      await api.deleteExtra(extra.id);
      setList((prev) => ({ ...prev, extras: prev.extras.filter((e) => e.id !== extra.id) }));
    });

  const handleCopy = () =>
    attempt(async () => {
      const lines = [
        ...items.filter((i) => !i.checked).map((i) => `${i.name}: ${formatAmount(i.quantity, i.unit)}`),
        ...extras.filter((e) => !e.checked).map((e) => e.name),
      ];
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
      } catch {
        throw new Error("Your browser didn't allow copying. Allow clipboard access and try again.");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });

  async function handleInstacart() {
    setSending(true);
    setInstacartUrl('');
    await attempt(async () => setInstacartUrl((await api.sendToInstacart()).url));
    setSending(false);
  }

  if (loading) return <p className="text-muted">Loading your list…</p>;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Groceries</h1>
          <p className="mt-1 text-muted">
            {all.length === 0 ? 'Nothing to buy yet.' : left === 0 ? 'All done.' : `${left} left to buy.`}
            {estimatedCost?.total > 0 && ` Rough cost of the week's meals: $${Math.round(estimatedCost.total)}, based on typical prices.`}
          </p>
        </div>
        {all.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Link to="/shopping" className="btn-primary">
              Start shopping
            </Link>
            <button type="button" onClick={handleCopy} className="btn-secondary">
              {copied ? 'Copied' : 'Copy list'}
            </button>
            {!IN_CLAUDE && (
              <button type="button" onClick={handleInstacart} disabled={sending} className="btn-secondary">
                {sending ? 'Sending…' : 'Send to Instacart'}
              </button>
            )}
          </div>
        )}
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {instacartUrl && (
        <p role="status" className="panel p-4">
          Your list is on Instacart.{' '}
          <a href={instacartUrl} target="_blank" rel="noreferrer" className="link">
            Open it
          </a>
        </p>
      )}

      {trip && <NextTrip trip={trip} count={left} onChange={(next) => setList((prev) => ({ ...prev, trip: next }))} />}

      <div className="gap-5 sm:columns-2 lg:columns-3">
        <section className="panel mb-5 break-inside-avoid p-5">
          <h2 className="text-xl font-bold">Also buy</h2>
          <p className="text-sm text-muted">Things you add or use up at home.</p>
          <form onSubmit={handleAdd} className="mb-1 mt-3 flex gap-2">
            <input
              required
              maxLength={100}
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              aria-label="Add something to buy"
              placeholder="Dish soap"
              className="field w-full min-w-0"
            />
            <button type="submit" className="btn-secondary">
              Add
            </button>
          </form>
          <ul>
            {extras.map((extra) => (
              <Row
                key={extra.id}
                name={extra.name}
                checked={extra.checked}
                notes={boughtNote(extra.lastPurchase)}
                onToggle={() => toggle('extras', extra)}
                onRemove={() => handleRemove(extra)}
              />
            ))}
          </ul>
        </section>

        {groupByCategory(items).map(([category, categoryItems]) => (
          <section key={category} className="panel mb-5 break-inside-avoid p-5">
            <h2 className="mb-1 flex items-center gap-2 text-xl font-bold capitalize">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: categoryColor(category).dot }} />
              {category}
            </h2>
            <ul>
              {categoryItems.map((item) => (
                <Row
                  key={item.id}
                  name={item.name}
                  amount={formatAmount(item.quantity, item.unit)}
                  checked={item.checked}
                  notes={[
                    ...item.atHome.map((h) => `You have ${formatAmount(h.quantity, h.unit)} in the ${h.location}`),
                    ...boughtNote(item.lastPurchase),
                  ]}
                  onToggle={() => toggle('items', item)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {items.length === 0 && (
        <p>
          {hasPlan ? (
            'You already have everything this week’s meals need.'
          ) : (
            <>
              <Link to="/plan" className="link">
                Plan a week
              </Link>{' '}
              and its ingredients show up here.
            </>
          )}
        </p>
      )}
    </div>
  );
}
