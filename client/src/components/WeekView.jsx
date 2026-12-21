import { Fragment, useState } from 'react';
import Plate from './Plate.jsx';
import StarButton from './StarButton.jsx';
import { mealTypeColor } from '../theme/colors.js';
import { DAYS, MEAL_TYPES, dayDate, shortDate, todayIndex } from '../utils/week.js';

/**
 * A week of meals. Wide screens get the full table; narrow ones get one day at
 * a time, picked from the row of plates. Without onSwap/onMove it is read-only.
 */
export default function WeekView({ weekStartDate, items, nutrition, prefs, onOpen, onSwap, onMove, swappingKey }) {
  const [day, setDay] = useState(() => todayIndex(weekStartDate));
  const [drag, setDrag] = useState(null);
  const [overKey, setOverKey] = useState(null);

  const mealsOn = (dayIndex) => items.filter((i) => i.dayIndex === dayIndex);
  const mealAt = (dayIndex, mealType) => items.find((i) => i.dayIndex === dayIndex && i.mealType === mealType);

  function swapButton(item, className) {
    if (!onSwap) return null;
    const busy = swappingKey === `${item.dayIndex}-${item.mealType}`;
    return (
      <button
        type="button"
        onClick={() => onSwap(item.dayIndex, item.mealType)}
        disabled={busy}
        aria-label={item.recipe ? `Swap ${item.recipe.name} for something else` : `Find a ${item.mealType}`}
        className={`rounded-full border border-current font-semibold hover:bg-white disabled:opacity-50 ${className}`}
      >
        {busy ? 'Swapping…' : item.recipe ? 'Swap' : 'Find one'}
      </button>
    );
  }

  function dragProps(item) {
    if (!onMove) return {};
    const key = `${item.dayIndex}-${item.mealType}`;
    const accepts = drag && drag.mealType === item.mealType;
    return {
      draggable: Boolean(item.recipe),
      onDragStart: () => setDrag(item),
      onDragEnd: () => {
        setDrag(null);
        setOverKey(null);
      },
      onDragOver: (e) => {
        if (!accepts) return;
        e.preventDefault();
        setOverKey(key);
      },
      onDrop: (e) => {
        e.preventDefault();
        if (accepts && drag.dayIndex !== item.dayIndex) onMove(item.mealType, drag.dayIndex, item.dayIndex);
        setDrag(null);
        setOverKey(null);
      },
    };
  }

  return (
    <>
      <div className="hidden grid-cols-[92px_repeat(7,minmax(0,1fr))] gap-y-1.5 lg:grid">
        <div />
        {DAYS.map((label, i) => (
          <div key={label} className="flex flex-col items-center pb-2 text-center">
            <Plate meals={mealsOn(i)} className="w-[92px]">
              <span className="font-display text-lg font-bold leading-none">{nutrition.perDay[i].calories}</span>
              <span className="text-[11px] leading-tight text-muted">kcal</span>
            </Plate>
            <h2 className="mt-2 font-bold leading-tight">{label}</h2>
            <span className="text-sm text-muted">{shortDate(dayDate(weekStartDate, i))}</span>
          </div>
        ))}

        {MEAL_TYPES.map((mealType) => {
          const c = mealTypeColor(mealType);
          return (
            <Fragment key={mealType}>
              <div
                className="flex items-center rounded-l-2xl pl-3 font-display font-bold capitalize"
                style={{ backgroundColor: c.bg, color: c.text }}
              >
                {mealType}
              </div>
              {DAYS.map((label, i) => {
                const item = mealAt(i, mealType);
                if (!item) return <div key={label} style={{ backgroundColor: c.bg }} />;
                return (
                  <div
                    key={label}
                    {...dragProps(item)}
                    className={`flex min-h-[132px] flex-col justify-between gap-2 border-l-2 border-ground p-2.5 last:rounded-r-2xl ${
                      onMove && item.recipe ? 'cursor-grab active:cursor-grabbing' : ''
                    } ${i === 6 ? 'rounded-r-2xl' : ''}`}
                    style={{
                      backgroundColor: c.bg,
                      boxShadow: overKey === `${i}-${mealType}` ? `inset 0 0 0 3px ${c.text}` : undefined,
                    }}
                  >
                    {item.recipe ? (
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="text-left text-[15px] font-semibold leading-snug hover:underline"
                      >
                        {item.recipe.name}
                      </button>
                    ) : (
                      <p className="text-sm">Nothing here</p>
                    )}
                    <div className="flex items-center justify-between" style={{ color: c.text }}>
                      {swapButton(item, 'min-h-[28px] px-2.5 text-[13px]')}
                      {item.recipe && (
                        <StarButton recipe={item.recipe} active={prefs.isFavorite(item.recipe.id)} onToggle={prefs.toggleFavorite} />
                      )}
                    </div>
                  </div>
                );
              })}
            </Fragment>
          );
        })}
      </div>

      <div className="lg:hidden">
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Choose a day">
          {DAYS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setDay(i)}
              aria-pressed={day === i}
              aria-label={label}
              className={`flex flex-col items-center gap-1 rounded-2xl px-0.5 py-1.5 text-sm font-semibold ${
                day === i ? 'bg-brand-800 text-white' : 'text-ink hover:bg-white'
              }`}
            >
              <Plate meals={mealsOn(i)} className="w-full max-w-[72px]" />
              {label.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="mb-3 mt-5 flex items-baseline justify-between gap-3">
          <h2 className="text-2xl font-bold">
            {DAYS[day]}, {shortDate(dayDate(weekStartDate, day))}
          </h2>
          <span className="flex-none text-muted">{nutrition.perDay[day].calories} kcal</span>
        </div>
        <ul className="space-y-1.5">
          {MEAL_TYPES.map((mealType) => {
            const item = mealAt(day, mealType);
            const c = mealTypeColor(mealType);
            if (!item) return null;
            return (
              <li key={mealType} className="rounded-2xl p-4" style={{ backgroundColor: c.bg }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold capitalize" style={{ color: c.text }}>
                      {mealType}
                    </p>
                    {item.recipe ? (
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="mt-0.5 text-left font-display text-xl font-bold leading-snug hover:underline"
                      >
                        {item.recipe.name}
                      </button>
                    ) : (
                      <p className="mt-0.5">Nothing here</p>
                    )}
                  </div>
                  {item.recipe && (
                    <StarButton
                      recipe={item.recipe}
                      active={prefs.isFavorite(item.recipe.id)}
                      onToggle={prefs.toggleFavorite}
                      className="-mr-2 -mt-2 h-11 w-11"
                    />
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between" style={{ color: c.text }}>
                  <span className="text-sm">
                    {item.recipe && `${item.recipe.nutrition.calories} kcal, ${item.recipe.nutrition.protein} g protein`}
                  </span>
                  {swapButton(item, 'min-h-[44px] px-5')}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
