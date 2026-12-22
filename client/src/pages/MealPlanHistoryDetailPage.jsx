import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import WeekView from '../components/WeekView.jsx';
import NutritionSummary from '../components/NutritionSummary.jsx';
import RecipeDetailModal from '../components/RecipeDetailModal.jsx';
import useRecipePrefs from '../hooks/useRecipePrefs.js';
import { weekRange } from '../utils/week.js';

export default function MealPlanHistoryDetailPage() {
  const { id } = useParams();
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const [openItem, setOpenItem] = useState(null);
  const prefs = useRecipePrefs();

  useEffect(() => {
    setPlan(null);
    setError('');
    api.getMealPlanById(id).then(setPlan).catch((err) => setError(err.message));
  }, [id]);

  return (
    <div className="space-y-8">
      <div>
        <Link to="/history" className="link inline-block py-1">
          Past weeks
        </Link>
        {plan && <h1 className="page-title mt-2">{weekRange(plan.mealPlan.weekStartDate)}</h1>}
      </div>
      {(error || prefs.error) && <p role="alert" className="error">{error || prefs.error}</p>}
      {!plan && !error && <p className="text-muted">Loading…</p>}
      {plan && (
        <>
          <WeekView
            weekStartDate={plan.mealPlan.weekStartDate}
            items={plan.items}
            nutrition={plan.nutrition}
            prefs={prefs}
            onOpen={setOpenItem}
          />
          <NutritionSummary nutrition={plan.nutrition} />
        </>
      )}
      {openItem && (
        <RecipeDetailModal
          recipe={openItem.recipe}
          servings={Math.round(openItem.servingsMultiplier * openItem.recipe.baseServings)}
          prefs={prefs}
          onClose={() => setOpenItem(null)}
        />
      )}
    </div>
  );
}
