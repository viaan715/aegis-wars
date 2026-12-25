import { mealTypeColor } from '../theme/colors.js';
import { MEAL_TYPES } from '../utils/week.js';

const STEP = 250;

export const dayCalories = (meals) => meals.reduce((sum, m) => sum + (m.recipe?.nutrition.calories ?? 0), 0);

/** Top of the scale for a set of days, leaving room above the fullest one for its number. */
export const scaleFor = (days) => Math.max(1000, Math.ceil((Math.max(...days) * 1.2) / STEP) * STEP);

/**
 * A day drawn as a measuring jug: each meal is poured in as a layer, breakfast first, and
 * the height is its calories. Give days side by side the same `max` so they can be compared.
 * `goal` is a dashed line at that many calories. Decorative; pair it with text.
 */
export default function Vessel({ meals = [], max = 2000, goal, delay = 0, className = '', children }) {
  const layers = MEAL_TYPES.map((type) => [type, dayCalories(meals.filter((m) => m.mealType === type))]).filter(([, kcal]) => kcal > 0);
  const level = (dayCalories(meals) / max) * 100;
  const marks = Array.from({ length: Math.ceil(max / STEP) - 1 }, (_, i) => (i + 1) * STEP);

  return (
    <span aria-hidden="true" className={`vessel ${className}`}>
      <span className="vessel-pour" style={{ animationDelay: `${delay}ms` }}>
        {layers.map(([type, kcal]) => (
          <span key={type} title={`${type[0].toUpperCase()}${type.slice(1)}, ${kcal} kcal`} style={{ height: `${(kcal / max) * 100}%`, backgroundColor: mealTypeColor(type).dot }} />
        ))}
      </span>
      {marks.map((kcal) => (
        <span key={kcal} className={`vessel-mark ${kcal % 500 === 0 ? 'w-[20%]' : 'w-[11%]'}`} style={{ bottom: `${(kcal / max) * 100}%` }} />
      ))}
      {goal && <span className="vessel-goal" style={{ bottom: `${(goal / max) * 100}%` }} />}
      {children && (
        <span className="absolute inset-x-0 pb-1 pl-[16%] text-center" style={{ bottom: `${level}%` }}>
          {children}
        </span>
      )}
    </span>
  );
}
