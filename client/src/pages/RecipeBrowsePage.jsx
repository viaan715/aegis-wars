import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import RecipeSections from '../components/RecipeSections.jsx';
import RecipeDetailModal from '../components/RecipeDetailModal.jsx';
import useRecipePrefs from '../hooks/useRecipePrefs.js';
import { MEAL_TYPES } from '../utils/week.js';
import { tone } from '../theme/colors.js';

function FilterButton({ active, onClick, children, ...colour }) {
  return (
    <button
      {...colour}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold first-letter:uppercase ${
        active ? 'border-primary bg-primary text-on-primary' : 'toned border-control bg-panel hover:bg-tint'
      }`}
    >
      {children}
    </button>
  );
}

export default function RecipeBrowsePage() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [mealType, setMealType] = useState('');
  const [diets, setDiets] = useState([]);
  const [allDiets, setAllDiets] = useState([]);
  const [detailRecipe, setDetailRecipe] = useState(null);
  const prefs = useRecipePrefs();

  useEffect(() => {
    Promise.all([api.getRecipes(), api.getDiets()])
      .then(([recipeData, dietData]) => {
        setRecipes(recipeData.recipes);
        setAllDiets(dietData.diets);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const search = q.trim().toLowerCase();
  const shown = recipes.filter(
    (r) =>
      (!mealType || r.mealType === mealType) &&
      diets.every((d) => r.diets.includes(d)) &&
      (!search || r.name.toLowerCase().includes(search) || r.ingredients.some((i) => i.name.toLowerCase().includes(search)))
  );

  const toggleDiet = (diet) => setDiets((prev) => (prev.includes(diet) ? prev.filter((d) => d !== diet) : [...prev, diet]));

  function clearFilters() {
    setQ('');
    setMealType('');
    setDiets([]);
  }

  async function handleDelete(recipeId) {
    try {
      await api.deleteCustomRecipe(recipeId);
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    } catch (err) {
      setError(err.message);
    }
    setDetailRecipe(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="page-title">Recipes</h1>
        <Link to="/recipes/new" className="btn-primary">
          Add your own
        </Link>
      </div>

      <div className="space-y-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search recipes"
          placeholder="Search by dish or ingredient"
          className="field w-full max-w-xl"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Meal">
          {MEAL_TYPES.map((mt) => (
            <FilterButton key={mt} data-meal={mt} active={mealType === mt} onClick={() => setMealType(mealType === mt ? '' : mt)}>
              {mt}
            </FilterButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Diet">
          {allDiets.map((diet, i) => (
            <FilterButton key={diet} data-tone={tone(i)} active={diets.includes(diet)} onClick={() => toggleDiet(diet)}>
              {diet}
            </FilterButton>
          ))}
        </div>
      </div>

      {(error || prefs.error) && <p role="alert" className="error">{error || prefs.error}</p>}

      {loading ? (
        <p className="text-muted">Loading recipes…</p>
      ) : (
        <>
          <p role="status" className="text-muted">
            {shown.length === 1 ? '1 recipe' : `${shown.length} recipes`}
            {shown.length === 0 && (
              <>
                {' '}
                match.{' '}
                <button type="button" onClick={clearFilters} className="link">
                  Clear filters
                </button>
              </>
            )}
          </p>
          <RecipeSections recipes={shown} prefs={prefs} onOpen={setDetailRecipe} />
        </>
      )}

      {detailRecipe && (
        <RecipeDetailModal
          recipe={detailRecipe}
          prefs={prefs}
          onDelete={detailRecipe.isCustom ? handleDelete : undefined}
          onClose={() => setDetailRecipe(null)}
        />
      )}
    </div>
  );
}
