import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import { useAuth } from '../context/AuthContext.jsx';
import InstallApp from '../components/InstallApp.jsx';
import Vessel from '../components/Vessel.jsx';
import WeekView from '../components/WeekView.jsx';
import NutritionSummary from '../components/NutritionSummary.jsx';
import RecipeDetailModal from '../components/RecipeDetailModal.jsx';
import useLive from '../hooks/useLive.js';
import useRecipePrefs from '../hooks/useRecipePrefs.js';
import { DAYS, weekRange } from '../utils/week.js';

const TEMPLATES = [
  { value: '', label: 'Short grocery list' },
  { value: 'variety', label: 'Something new each day' },
  { value: 'high-protein', label: 'High protein' },
  { value: 'lower-calorie', label: 'Lower calorie' },
  { value: 'budget-friendly', label: 'Budget-friendly' },
];

export default function MealPlanPage() {
  const goal = useAuth().user.calorieGoal;
  const [plan, setPlan] = useState({ mealPlan: null, items: [], nutrition: null });
  const [generating, setGenerating] = useState(false);
  const [swappingKey, setSwappingKey] = useState(null);
  const [openItem, setOpenItem] = useState(null);
  const [template, setTemplate] = useState('');
  const prefs = useRecipePrefs();
  const { loading, error, change } = useLive(api.getCurrentMealPlan, setPlan);
  const { mealPlan, items, nutrition } = plan;

  /** Every change returns the parts of the plan that moved, so merge them in. */
  const update = (action) =>
    change(async () => {
      const data = await action();
      setPlan((prev) => ({ ...prev, ...data }));
    });

  async function handleGenerate() {
    setGenerating(true);
    await update(() => api.generateMealPlan(template || undefined));
    setGenerating(false);
  }

  async function handleSwap(dayIndex, mealType) {
    setSwappingKey(`${dayIndex}-${mealType}`);
    await update(() => api.swapMeal(dayIndex, mealType));
    setSwappingKey(null);
  }

  const handleMove = (mealType, from, to) => update(() => api.swapMealPositions(mealType, from, to));

  if (loading) return <p className="text-muted">Loading your plan…</p>;

  const controls = (
    <div className="flex flex-wrap items-end gap-3 print:hidden">
      <label className="label min-w-[9rem] flex-1 sm:flex-none">
        Focus on
        <select value={template} onChange={(e) => setTemplate(e.target.value)} className="field mt-1 block w-full pr-8 font-normal">
          {TEMPLATES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={handleGenerate} disabled={generating} className={mealPlan ? 'btn-secondary' : 'btn-primary'}>
        {generating ? 'Planning…' : mealPlan ? 'Plan a new week' : 'Plan my week'}
      </button>
      {!IN_CLAUDE && (
        <Link to="/plan/menus" className="link flex min-h-[44px] items-center">
          Plan from your own menus
        </Link>
      )}
    </div>
  );

  if (!mealPlan) {
    return (
      <div className="max-w-2xl space-y-5">
        <InstallApp canDismiss />
        <h1 className="page-title">Plan your first week</h1>
        <p className="text-lg">
          You get breakfast, lunch, dinner and a snack for seven days, plus the grocery list. If you avoid any foods,{' '}
          <Link to="/profile" className="link">
            set your diet
          </Link>{' '}
          first.
        </p>
        {error && <p role="alert" className="error">{error}</p>}
        {controls}
        <div className="grid grid-cols-7 gap-2 pt-4 sm:gap-4">
          {DAYS.map((label) => (
            <div key={label} className="text-center text-sm font-semibold text-muted">
              <Vessel className="mb-2 h-36 bg-panel" />
              {label.slice(0, 3)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <InstallApp canDismiss />
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="page-title">{weekRange(mealPlan.weekStartDate)}</h1>
          <p className="mt-1 text-muted">
            Meals for {mealPlan.householdSize} {mealPlan.householdSize === 1 ? 'person' : 'people'}.{' '}
            {goal ? (
              `The dashed line is your ${goal.toLocaleString()} kcal goal. `
            ) : (
              <>
                <Link to="/profile" className="link">
                  Set a daily calorie goal
                </Link>
                {' or '}
              </>
            )}
            <Link to="/history" className="link">
              {goal ? 'See' : 'see'} past weeks
            </Link>
          </p>
        </div>
        {controls}
      </div>

      {(error || prefs.error) && <p role="alert" className="error">{error || prefs.error}</p>}

      <WeekView
        key={mealPlan.id}
        weekStartDate={mealPlan.weekStartDate}
        items={items}
        nutrition={nutrition}
        prefs={prefs}
        onOpen={setOpenItem}
        onSwap={handleSwap}
        onMove={handleMove}
        swappingKey={swappingKey}
      />

      <NutritionSummary nutrition={nutrition} />

      {openItem && (
        <RecipeDetailModal
          recipe={openItem.recipe}
          servings={Math.round(openItem.servingsMultiplier * openItem.recipe.baseServings)}
          prefs={prefs}
          onClose={() => setOpenItem(null)}
        >
          <label className="flex items-center gap-2 text-sm font-semibold">
            Day
            <select
              value={openItem.dayIndex}
              onChange={(e) => {
                handleMove(openItem.mealType, openItem.dayIndex, Number(e.target.value));
                setOpenItem(null);
              }}
              className="field pr-8 font-normal"
            >
              {DAYS.map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </RecipeDetailModal>
      )}
    </div>
  );
}
