import { Fragment, useState } from 'react';
import Vessel, { scaleFor } from './Vessel.jsx';
import StarButton from './StarButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { mealTypeColor } from '../theme/colors.js';
import { DAYS, MEAL_TYPES, dayDate, shortDate, todayIndex } from '../utils/week.js';

/**
 * A week of meals. Wide screens get the full table; narrow ones get one day at
 * a time, picked from the row of jugs. Without onSwap/onMove it is read-only.
 */
export default function WeekView({ weekStartDate, items, nutrition, prefs, onOpen, onSwap, onMove, swappingKey }) {
  const goal = useAuth().user.calorieGoal;
  const [day, setDay] = useState(() => todayIndex(weekStartDate));
  const [drag, setDrag] = useState(null);
  const [overKey, setOverKey] = useState(null);

  const mealsOn = (dayIndex) => items.filter((i) => i.dayIndex === dayIndex);
  const max = scaleFor([...nutrition.perDay.map((d) => d.calories), goal ?? 0]);
  const scale = Array.from({ length: Math.ceil(max / 500) - 1 }, (_, i) => (i + 1) * 500);
  const isToday = (dayIndex) => dayDate(weekStartDate, dayIndex).toDateString() === new Date().toDateString();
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
        className={`font-semibold disabled:opacity-50 ${className}`}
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
      <div className="hidden grid-cols-[104px_repeat(7,minmax(0,1fr))] lg:grid print:grid print:grid-cols-[92px_repeat(7,minmax(0,1fr))]">
        <div className="relative h-60 text-right font-display text-sm font-bold text-mark" aria-hidden="true">
          {scale.map((kcal) => (
            <span key={kcal} className="absolute right-2 translate-y-1/2" style={{ bottom: `${(kcal / max) * 100}%` }}>
              {kcal.toLocaleString()}
            </span>
          ))}
          <span className="absolute bottom-0 right-2 font-semibold">kcal</span>
        </div>
        {DAYS.map((label, i) => (
          <div key={label} className="px-2.5 print:px-1.5">
            <Vessel meals={mealsOn(i)} max={max} goal={goal} delay={i * 70} className="h-60">
              <span
                className={`bg-ground px-1 font-display text-2xl font-extrabold leading-none tracking-tight ${
                  goal && nutrition.perDay[i].calories > goal * 1.1 ? 'text-tomato' : ''
                }`}
              >
                {nutrition.perDay[i].calories.toLocaleString()}
              </span>
            </Vessel>
          </div>
        ))}

        <div />
        {DAYS.map((label, i) => (
          <div key={label} data-tone={i} className="px-2.5 pb-4 pt-3 print:px-1.5">
            <h2 className="text-[15px] font-bold leading-tight print:text-xs">{label}</h2>
            <span className="sr-only">{nutrition.perDay[i].calories} kcal</span>
            <span className={`text-sm ${isToday(i) ? 'font-bold text-mark' : 'text-muted'}`}>
              {isToday(i) ? 'Today' : shortDate(dayDate(weekStartDate, i))}
            </span>
          </div>
        ))}

        {MEAL_TYPES.map((mealType) => {
          const c = mealTypeColor(mealType);
          return (
            <Fragment key={mealType}>
              <div
                data-meal={mealType}
                className="toned flex items-start gap-2 border-t border-line pl-1 pt-3 text-[15px] font-bold capitalize print:text-[13px]">
                <span className="swatch" style={{ backgroundColor: c.dot }} />
                {mealType}
              </div>
              {DAYS.map((label, i) => {
                const item = mealAt(i, mealType);
                if (!item) return <div key={label} className="border-t border-line" />;
                return (
                  <div
                    key={label}
                    {...dragProps(item)}
                    data-meal={mealType}
                    className={`flex min-h-[112px] flex-col justify-between gap-1 border-t border-line px-2.5 pb-1.5 pt-3 print:min-h-0 print:px-1.5 ${
                      onMove && item.recipe ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                    style={overKey === `${i}-${mealType}` ? { backgroundColor: c.bg, boxShadow: `inset 0 0 0 3px ${c.dot}` } : undefined}
                  >
                    {item.recipe ? (
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="toned -my-[3px] py-[3px] text-left text-[14px] font-medium leading-snug print:text-[11px] hover:underline"
                      >
                        <span className="sr-only">{label} {mealType}: </span>
                        {item.recipe.name}
                      </button>
                    ) : (
                      <p className="text-sm">Nothing here</p>
                    )}
                    <div className="-mr-1.5 flex items-center justify-between print:hidden">
                      {swapButton(item, 'min-h-[32px] text-[13px] text-link hover:underline')}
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

      <div className="lg:hidden print:hidden">
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Choose a day">
          {DAYS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setDay(i)}
              aria-pressed={day === i}
              data-tone={i}
              className={`toned flex flex-col items-center gap-1.5 border-b-4 px-0.5 pb-1.5 text-sm font-semibold ${
                day === i ? 'border-mark' : 'border-transparent'
              }`}
            >
              <Vessel meals={mealsOn(i)} max={max} goal={goal} delay={i * 50} className="h-32 w-full max-w-[80px] bg-panel" />
              {label.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="mb-3 mt-5 flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 data-tone={day} className="text-2xl font-bold">
            {DAYS[day]}, {shortDate(dayDate(weekStartDate, day))}
          </h2>
          <span className="flex-none font-display text-xl font-extrabold">
            {nutrition.perDay[day].calories.toLocaleString()}
            {goal && ` of ${goal.toLocaleString()}`} kcal
          </span>
        </div>
        <ul className="panel divide-y divide-line px-4">
          {MEAL_TYPES.map((mealType) => {
            const item = mealAt(day, mealType);
            const c = mealTypeColor(mealType);
            if (!item) return null;
            return (
              <li key={mealType} data-meal={mealType} className="pb-2 pt-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold capitalize text-muted">
                      <span className="swatch" style={{ backgroundColor: c.dot }} />
                      {mealType}
                    </p>
                    {item.recipe ? (
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="toned mt-1 text-left text-lg font-bold leading-snug hover:underline"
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
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted">
                    {item.recipe && `${item.recipe.nutrition.calories} kcal, ${item.recipe.nutrition.protein} g protein`}
                  </span>
                  {swapButton(item, '-mr-3 min-h-[44px] px-3 text-link')}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
