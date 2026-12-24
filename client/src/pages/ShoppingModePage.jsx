import { Link } from 'react-router-dom';
import useOnline from '../hooks/useOnline.js';
import useShoppingList from '../hooks/useShoppingList.js';
import { formatAmount, groupByCategory } from '../utils/grocery.js';
import { tone } from '../theme/colors.js';

export default function ShoppingModePage() {
  const { items, extras, loading, error, toggle } = useShoppingList();
  const online = useOnline();
  const all = [...items, ...extras];
  const got = all.filter((i) => i.checked).length;
  const groups = groupByCategory(items).map(([name, list]) => [name, list, 'items']);
  if (extras.length > 0) groups.unshift(['also buy', extras, 'extras']);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-panel">
      <header className="on-banner flex-none flood px-5 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <h1 className="text-2xl font-bold">
            <span role="status">
              {got} of {all.length} in the cart
            </span>
          </h1>
          <Link to="/grocery" className="flex min-h-[44px] items-center font-semibold underline">
            Exit
          </Link>
        </div>
        {!online && <p className="mx-auto max-w-2xl text-sm font-semibold">No internet. Your ticks are saved and sent later.</p>}
        <div className="mx-auto mt-1 h-2.5 max-w-2xl overflow-hidden rounded-full bg-black/25">
          <div className="h-full flood-fill rounded-full transition-[width]" style={{ width: `${all.length ? (got / all.length) * 100 : 0}%` }} />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="mx-auto max-w-2xl space-y-7">
          {loading && <p className="text-muted">Loading your list…</p>}
          {error && <p role="alert" className="error">{error}</p>}
          {!loading && all.length === 0 && <p>Nothing to buy yet.</p>}
          {groups.map(([name, list, kind], i) => (
            <section key={name} data-tone={tone(i)}>
              <h2 className="text-2xl font-bold first-letter:uppercase">{name}</h2>
              <ul className="mt-1 divide-y divide-line">
                {list.map((item) => (
                  <li key={item.id}>
                    <label className="flex min-h-[60px] cursor-pointer items-center gap-4 text-lg">
                      <input type="checkbox" checked={item.checked} onChange={() => toggle(kind, item)} className="h-7 w-7 flex-none accent-link" />
                      {item.unit && (
                        <span className={`w-28 max-w-[35%] flex-none ${item.checked ? 'text-muted line-through' : 'toned font-bold'}`}>{formatAmount(item.quantity, item.unit)}</span>
                      )}
                      <span className={`min-w-0 flex-1 break-words ${item.checked ? 'text-muted line-through' : ''}`}>
                        <span className="block first-letter:uppercase">{item.name}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <footer className="flex-none border-t border-line bg-panel px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link to="/receipts/new" className="btn-primary mx-auto flex min-h-[56px] w-full max-w-2xl text-lg">
          Done, scan the receipt
        </Link>
      </footer>
    </div>
  );
}
