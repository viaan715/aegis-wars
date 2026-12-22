import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { shortDate, weekRange } from '../utils/week.js';
import { tone } from '../theme/colors.js';

export default function MealPlanHistoryPage() {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getMealPlanHistory()
      .then((data) => setHistory(data.history))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="page-title">Past weeks</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {!history && !error && <p className="text-muted">Loading…</p>}
      {history?.length === 0 && (
        <p>
          Every week you plan is kept here.{' '}
          <Link to="/plan" className="link">
            Plan your first one
          </Link>
        </p>
      )}
      {history?.length > 0 && (
        <ul className="panel divide-y divide-line overflow-hidden">
          {history.map((plan, i) => (
            <li key={plan.id} data-tone={tone(i)}>
              <Link to={`/history/${plan.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-tint">
                <span>
                  <span className="toned block font-display text-xl font-bold">{weekRange(plan.weekStartDate)}</span>
                  <span className="text-sm text-muted">
                    For {plan.householdSize}, planned {shortDate(new Date(`${plan.createdAt.replace(' ', 'T')}Z`))}
                  </span>
                </span>
                {i === 0 && <span className="font-semibold text-mark">Current</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
