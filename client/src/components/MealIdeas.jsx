import { useState } from 'react';
import RecipeDetailModal from './RecipeDetailModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useRecipePrefs from '../hooks/useRecipePrefs.js';
import { mealTypeColor } from '../theme/colors.js';
import { formatAmount } from '../utils/grocery.js';

const MEALS = ['breakfast', 'lunch', 'dinner'];

function nextMeal() {
  const hour = new Date().getHours();
  return hour < 10 ? 'breakfast' : hour < 15 ? 'lunch' : 'dinner';
}

const needs = (missing) =>
  missing.length === 0 ? 'You have everything' : `Needs ${missing.map((m) => `${m.name} (${formatAmount(m.quantity, m.unit)})`).join(', ')}`;

/** What to cook from the food at home: a jug per recipe, filled by how much of it you already have. */
export default function MealIdeas({ ideas }) {
  const { user } = useAuth();
  const prefs = useRecipePrefs();
  const [meal, setMeal] = useState(nextMeal); // phones show one meal at a time
  const [recipe, setRecipe] = useState(null);

  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-2xl font-bold">What you can make</h2>
      <p className="mt-1 text-muted">
        The best matches for your fridge and pantry, for {user.householdSize} {user.householdSize === 1 ? 'person' : 'people'}.
      </p>

      <div role="group" aria-label="Meal" className="mt-4 grid grid-cols-3 border-b border-line lg:hidden">
        {MEALS.map((m) => (
          <button
            key={m}
            type="button"
            data-meal={m}
            aria-pressed={m === meal}
            onClick={() => setMeal(m)}
            className={`toned -mb-px min-h-[44px] border-b-4 font-semibold capitalize ${m === meal ? 'border-mark' : 'border-transparent text-muted'}`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="grid gap-x-8 lg:mt-5 lg:grid-cols-3">
        {MEALS.map((m) => {
          const c = mealTypeColor(m);
          return (
            <div key={m} data-meal={m} className={m === meal ? '' : 'max-lg:hidden'}>
              <h3 className="flex items-center gap-2 border-b border-line pb-2 text-xl font-bold capitalize max-lg:sr-only">
                <span className="swatch" style={{ backgroundColor: c.dot }} />
                {m}
              </h3>
              {ideas[m].length === 0 && <p className="py-3 text-muted">No {m} uses what you have yet.</p>}
              <ul className="divide-y divide-line">
                {ideas[m].map(({ recipe: r, have, missing }) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => setRecipe(r)} className="group flex w-full items-start gap-4 py-3 text-left">
                      <span aria-hidden="true" className="vessel mt-1 h-12 w-9 flex-none rounded-b-xl lg:rounded-b-xl">
                        <span className="vessel-pour rounded-b-[0.6rem] lg:rounded-b-[0.6rem]">
                          <span style={{ height: `${(have / r.ingredients.length) * 100}%`, backgroundColor: c.dot }} />
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className="toned block font-semibold leading-snug group-hover:underline">{r.name}</span>
                        <span className="block text-sm font-semibold">
                          {have} of {r.ingredients.length} ingredients
                        </span>
                        <span className="block text-sm text-muted">{needs(missing)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {recipe && <RecipeDetailModal recipe={recipe} servings={user.householdSize} prefs={prefs} onClose={() => setRecipe(null)} />}
    </section>
  );
}
