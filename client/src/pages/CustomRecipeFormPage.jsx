import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const CATEGORIES = ['produce', 'dairy', 'meat', 'seafood', 'bakery', 'pantry', 'frozen', 'spices', 'other'];

function emptyIngredient() {
  return { name: '', quantity: '', unit: '', category: 'produce' };
}

export default function CustomRecipeFormPage() {
  const navigate = useNavigate();
  const [allDiets, setAllDiets] = useState([]);
  const [name, setName] = useState('');
  const [mealType, setMealType] = useState('dinner');
  const [baseServings, setBaseServings] = useState(4);
  const [diets, setDiets] = useState([]);
  const [ingredients, setIngredients] = useState([emptyIngredient()]);
  const [instructions, setInstructions] = useState(['']);
  const [nutrition, setNutrition] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getDiets().then((d) => setAllDiets(d.diets));
  }, []);

  function toggleDiet(diet) {
    setDiets((prev) => (prev.includes(diet) ? prev.filter((d) => d !== diet) : [...prev, diet]));
  }

  function updateIngredient(index, field, value) {
    setIngredients((prev) => prev.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing)));
  }

  function updateInstruction(index, value) {
    setInstructions((prev) => prev.map((s, i) => (i === index ? value : s)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createCustomRecipe({
        name,
        mealType,
        baseServings: Number(baseServings),
        diets,
        ingredients: ingredients
          .filter((ing) => ing.name.trim())
          .map((ing) => ({ ...ing, quantity: Number(ing.quantity) })),
        instructions: instructions.filter((s) => s.trim()),
        nutrition: {
          calories: Number(nutrition.calories) || 0,
          protein: Number(nutrition.protein) || 0,
          carbs: Number(nutrition.carbs) || 0,
          fat: Number(nutrition.fat) || 0,
        },
      });
      navigate('/recipes');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Add your own recipe</h1>
      </div>

      <form onSubmit={handleSubmit} className="panel space-y-7 p-5 sm:p-7">
        <div>
          <label htmlFor="r-recipe" className="label">Recipe name</label>
          <input
            id="r-recipe"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full field"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="r-meal" className="label">Meal type</label>
            <select
              id="r-meal"
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="mt-1 w-full field pr-8 capitalize"
            >
              {MEAL_TYPES.map((mt) => (
                <option key={mt} value={mt}>
                  {mt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="r-serves" className="label">Serves</label>
            <input
              id="r-serves"
              type="number"
              min={1}
              required
              value={baseServings}
              onChange={(e) => setBaseServings(e.target.value)}
              className="mt-1 w-full field"
            />
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold">Dietary tags (optional)</h2>
          <p className="mt-1 text-sm text-muted">Only tick what's true. The recipe can show up in any plan with these diets.</p>
          <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
            {allDiets.map((diet) => (
              <label key={diet} className="flex min-h-[40px] cursor-pointer items-center gap-2">
                <input type="checkbox" checked={diets.includes(diet)} onChange={() => toggleDiet(diet)} className="h-5 w-5 accent-link" />
                <span className="first-letter:uppercase">{diet}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 className="font-display text-xl font-bold">Ingredients</h2>
            <button
              type="button"
              onClick={() => setIngredients((prev) => [...prev, emptyIngredient()])}
              className="link min-h-[44px]"
            >
              Add ingredient
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {ingredients.map((ing, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  required
                  aria-label={`Ingredient ${i + 1}`}
                  placeholder="Ingredient"
                  value={ing.name}
                  onChange={(e) => updateIngredient(i, 'name', e.target.value)}
                  className="w-32 flex-1 field"
                />
                <input
                  required
                  aria-label={`Amount ${i + 1}`}
                  placeholder="Amount"
                  type="number"
                  min={0.01}
                  step="any"
                  value={ing.quantity}
                  onChange={(e) => updateIngredient(i, 'quantity', e.target.value)}
                  className="w-28 field"
                />
                <input
                  required
                  aria-label={`Unit ${i + 1}`}
                  placeholder="Unit"
                  value={ing.unit}
                  onChange={(e) => updateIngredient(i, 'unit', e.target.value)}
                  className="w-24 field"
                />
                <select
                  aria-label={`Aisle ${i + 1}`}
                  value={ing.category}
                  onChange={(e) => updateIngredient(i, 'category', e.target.value)}
                  className="field capitalize"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIngredients((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-tomato h-11 w-9 text-xl"
                    aria-label="Remove ingredient"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 className="font-display text-xl font-bold">Instructions</h2>
            <button
              type="button"
              onClick={() => setInstructions((prev) => [...prev, ''])}
              className="link min-h-[44px]"
            >
              Add step
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {instructions.map((step, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="mt-3 flex-none text-sm text-muted">{i + 1}.</span>
                <textarea
                  required
                  aria-label={`Step ${i + 1}`}
                  value={step}
                  onChange={(e) => updateInstruction(i, e.target.value)}
                  rows={2}
                  className="flex-1 field"
                />
                {instructions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setInstructions((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-tomato h-11 w-9 text-xl"
                    aria-label="Remove step"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold">Nutrition (per serving)</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {['calories', 'protein', 'carbs', 'fat'].map((field) => (
              <div key={field}>
                <label htmlFor={`n-${field}`} className="block text-sm text-muted first-letter:uppercase">{field === 'calories' ? field : `${field} (g)`}</label>
                <input
                  id={`n-${field}`}
                  type="number"
                  min={0}
                  value={nutrition[field]}
                  onChange={(e) => setNutrition((prev) => ({ ...prev, [field]: e.target.value }))}
                  className="mt-1 w-full field"
                />
              </div>
            ))}
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Saving…' : 'Save recipe'}
        </button>
      </form>
    </div>
  );
}
