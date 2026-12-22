import RecipeRow from './RecipeRow.jsx';
import { mealTypeColor } from '../theme/colors.js';
import { MEAL_TYPES } from '../utils/week.js';

export default function RecipeSections({ recipes, prefs, onOpen }) {
  return MEAL_TYPES.map((mealType) => {
    const group = recipes.filter((r) => r.mealType === mealType);
    if (group.length === 0) return null;
    const c = mealTypeColor(mealType);
    return (
      <section key={mealType} data-meal={mealType} className="panel p-5 sm:p-7">
        <h2 className="mb-3 flex items-center gap-2.5 text-2xl font-bold capitalize">
          <span className="swatch" style={{ backgroundColor: c.dot }} />
          {mealType}
        </h2>
        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {group.map((recipe) => (
            <RecipeRow key={recipe.id} recipe={recipe} prefs={prefs} onOpen={onOpen} />
          ))}
        </ul>
      </section>
    );
  });
}
