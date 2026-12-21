import { Link } from 'react-router-dom';
import useShoppingList from '../hooks/useShoppingList.js';
import { formatAmount, groupByCategory } from '../utils/grocery.js';
import { categoryColor } from '../theme/colors.js';

export default function ShoppingModePage() {
  const { items, extras, loading, error, toggle } = useShoppingList();
  const all = [...items, ...extras];
  const got = all.filter((i) => i.checked).length;
  const groups = groupByCategory(items).map(([name, list]) => [name, list, 'items']);
  if (extras.length > 0) groups.unshift(['also buy', extras, 'extras']);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-white">
      <header className="on-green flex-none bg-brand-800 px-5 py-3 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <h1 className="text-2xl font-bold" role="status">
            {got} of {all.length} in the cart
          </h1>
          <Link to="/grocery" className="flex min-h-[44px] items-center font-semibold underline">
            Exit
          </Link>
        </div>
        <div className="mx-auto mt-1 h-2.5 max-w-2xl overflow-hidden rounded-full bg-brand-900">
          <div className="h-full rounded-full bg-yolk transition-[width]" style={{ width: `${all.length ? (got / all.length) * 100 : 0}%` }} />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="mx-auto max-w-2xl space-y-7">
          {loading && <p className="text-muted">Loading your list…</p>}
          {error && <p role="alert" className="error">{error}</p>}
          {!loading && all.length === 0 && <p>Nothing to buy yet.</p>}
          {groups.map(([name, list, kind]) => (
            <section key={name}>
              <h2 className="flex items-center gap-2 text-2xl font-bold first-letter:uppercase">
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: categoryColor(name).dot }} />
                <span className="first-letter:uppercase">{name}</span>
              </h2>
              <ul className="mt-1 divide-y divide-line">
                {list.map((item) => (
                  <li key={item.id}>
                    <label className="flex min-h-[60px] cursor-pointer items-center gap-4 text-lg">
                      <input type="checkbox" checked={item.checked} onChange={() => toggle(kind, item)} className="h-7 w-7 flex-none accent-brand-700" />
                      <span className={`flex-1 ${item.checked ? 'text-muted line-through' : 'font-semibold'}`}>
                        <span className="block first-letter:uppercase">{item.name}</span>
                      </span>
                      {item.unit && <span className={item.checked ? 'text-muted line-through' : ''}>{formatAmount(item.quantity, item.unit)}</span>}
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <footer className="flex-none border-t border-line bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link to="/receipts/new" className="btn-primary mx-auto flex min-h-[56px] w-full max-w-2xl text-lg">
          Done, scan the receipt
        </Link>
      </footer>
    </div>
  );
}
