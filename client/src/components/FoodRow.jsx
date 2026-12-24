const field = 'field mt-1 w-full font-normal';

/** One food to check before it's saved. Names are suggested from the page's <datalist id="known-ingredients">. */
export default function FoodRow({ item, number, places, hasPrice = false, note, onChange, onRemove }) {
  const columns = hasPrice ? 'grid-cols-2 md:grid-cols-[2.4fr_.7fr_1fr_.9fr_1.2fr_auto]' : 'grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] md:grid-cols-[2.4fr_.7fr_1fr_1.2fr_auto]';
  return (
    <fieldset className={`grid items-end gap-3 ${columns}`}>
      <legend className="sr-only">Item {number}</legend>
      <label className="label col-span-full md:col-span-1">
        Item
        <input required list="known-ingredients" value={item.name} onChange={(e) => onChange({ name: e.target.value })} className={field} />
      </label>
      <label className="label">
        Amount
        <input type="number" required min={0.01} step="any" value={item.quantity} onChange={(e) => onChange({ quantity: e.target.value })} className={field} />
      </label>
      <label className="label">
        Unit
        <input required value={item.unit} onChange={(e) => onChange({ unit: e.target.value })} className={field} />
      </label>
      {hasPrice && (
        <label className="label">
          Price ($)
          <input type="number" min={0} step="0.01" value={item.price ?? ''} onChange={(e) => onChange({ price: e.target.value })} className={field} />
        </label>
      )}
      <label className="label">
        Goes in
        <select value={item.location} onChange={(e) => onChange({ location: e.target.value })} className={field}>
          {places.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-x-3 md:contents">
        {note && <p className="text-sm text-muted md:order-last md:col-span-full">{note}</p>}
        <button
          type="button"
          disabled={!onRemove}
          onClick={onRemove}
          aria-label={`Leave out item ${number}`}
          className="min-h-[44px] px-2 text-left text-sm font-semibold text-tomato underline disabled:opacity-40"
        >
          Leave out
        </button>
      </div>
    </fieldset>
  );
}
