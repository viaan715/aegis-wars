import { mealTypeColor } from '../theme/colors.js';
import { MEAL_TYPES } from '../utils/week.js';

const GAP = 1.5;

/** A day drawn as a plate: each meal's wedge is its share of the day's calories. Decorative; pair it with text. */
export default function Plate({ meals, className, children }) {
  const calories = MEAL_TYPES.map((type) => meals.find((m) => m.mealType === type)?.recipe?.nutrition.calories ?? 0);
  const total = calories.reduce((a, b) => a + b, 0);
  let start = 0;

  return (
    <span className={`relative inline-block aspect-square ${className}`}>
      <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden="true">
        <circle cx="50" cy="50" r="49" className="fill-panel stroke-line" strokeWidth="1.5" />
        <g fill="none" strokeWidth="17" transform="rotate(-90 50 50)">
          {MEAL_TYPES.map((type, i) => {
            const share = total ? (calories[i] / total) * 100 : 0;
            const wedge = Math.max(0, share - GAP);
            const offset = -start;
            start += share;
            return (
              <circle
                key={type}
                cx="50"
                cy="50"
                r="35"
                pathLength="100"
                stroke={mealTypeColor(type).dot}
                strokeDasharray={`${wedge} ${100 - wedge}`}
                strokeDashoffset={offset}
                style={{ transition: 'stroke-dasharray .5s, stroke-dashoffset .5s' }}
              />
            );
          })}
        </g>
      </svg>
      {children && <span className="absolute inset-0 flex flex-col items-center justify-center">{children}</span>}
    </span>
  );
}
