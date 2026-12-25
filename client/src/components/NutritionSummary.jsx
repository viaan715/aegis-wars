import { DAYS } from '../utils/week.js';

const NUTRIENTS = [
  ['calories', 'Calories', ''],
  ['protein', 'Protein', ' g'],
  ['carbs', 'Carbs', ' g'],
  ['fat', 'Fat', ' g'],
];

const LEAST = 1600;

export default function NutritionSummary({ nutrition }) {
  if (!nutrition) return null;

  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-2xl font-bold">Nutrition for one person</h2>
      <p className="mt-1 max-w-prose text-muted">
        Counts one serving of every meal in the plan.
        {nutrition.week.calories / 7 < LEAST && ' Most adults need between 1,600 and 3,000 calories a day, so have more if this is less than you need.'}
      </p>

      <div role="region" aria-label="Nutrition by day" tabIndex={0} className="mt-5 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right text-[15px] sm:text-base">
          <thead>
            <tr className="text-sm text-muted">
              <th scope="col" className="py-2 text-left font-semibold">
                Day
              </th>
              {NUTRIENTS.map(([key, label], i) => (
                <th key={key} scope="col" data-tone={i} className="toned py-2 pl-2 font-semibold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nutrition.perDay.map((day) => (
              <tr key={day.dayIndex} className="border-t border-line">
                <th scope="row" className="py-2 text-left font-normal">
                  <span className="sm:hidden">{DAYS[day.dayIndex].slice(0, 3)}</span>
                  <span className="hidden sm:inline">{DAYS[day.dayIndex]}</span>
                </th>
                {NUTRIENTS.map(([key, , unit]) => (
                  <td key={key} className="py-2 pl-2">
                    {day[key].toLocaleString()}
                    {unit}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink font-display text-lg font-bold sm:text-xl">
              <th scope="row" className="py-3 text-left">
                Average
              </th>
              {NUTRIENTS.map(([key, , unit], i) => (
                <td key={key} data-tone={i} className="toned py-3 pl-2">
                  {Math.round(nutrition.week[key] / 7).toLocaleString()}
                  {unit}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
