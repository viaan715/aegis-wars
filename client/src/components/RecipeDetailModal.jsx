import { useLayoutEffect, useRef, useState } from 'react';
import StarButton from './StarButton.jsx';
import { mealTypeColor } from '../theme/colors.js';
import { formatAmount } from '../utils/grocery.js';

/** `servings` rescales the ingredient amounts; `children` is for actions that only make sense on one page. */
export default function RecipeDetailModal({ recipe, servings = recipe.baseServings, prefs, onClose, onDelete, children }) {
  const dialogRef = useRef(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Layout effect: its cleanup runs before the dialog leaves the page, so closing can return focus.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const c = mealTypeColor(recipe.mealType);
  const rating = prefs.ratings.get(recipe.id);
  const scale = servings / recipe.baseServings;

  return (
    <dialog
      ref={dialogRef}
      data-meal={recipe.mealType}
      aria-labelledby="recipe-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === dialogRef.current && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-md bg-panel p-0 text-ink backdrop:bg-black/60 sm:m-auto sm:max-w-3xl sm:rounded-b-3xl"
    >
      <div className="px-5 pb-5 pt-4 sm:px-8 sm:pb-6 sm:pt-6" style={{ backgroundColor: c.bg }}>
        <div className="flex items-center justify-between">
          <p className="font-semibold capitalize" style={{ color: c.text }}>
            {recipe.mealType}
            {recipe.isCustom && ', your own recipe'}
          </p>
          <div className="-mr-2 flex items-center">
            <StarButton recipe={recipe} active={prefs.isFavorite(recipe.id)} onToggle={prefs.toggleFavorite} className="h-11 w-11" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close recipe"
              className="flex h-11 w-11 items-center justify-center rounded-full text-2xl hover:bg-ink/10"
            >
              &times;
            </button>
          </div>
        </div>
        <h2 id="recipe-title" className="mt-1 max-w-[22ch] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          {recipe.name}
        </h2>
        <p className="mt-3">
          <strong>{recipe.nutrition.calories} kcal</strong> per serving, with {recipe.nutrition.protein} g protein,{' '}
          {recipe.nutrition.carbs} g carbs and {recipe.nutrition.fat} g fat
        </p>
        {recipe.diets.length > 0 && <p className="mt-1 text-sm first-letter:uppercase">{recipe.diets.join(', ')}</p>}
      </div>

      <div className="grid gap-8 px-5 py-6 sm:grid-cols-5 sm:px-8">
        <section className="sm:col-span-2">
          <h3 className="text-xl font-bold">Ingredients</h3>
          <p className="text-sm text-muted">
            For {servings} {servings === 1 ? 'person' : 'people'}
          </p>
          <ul className="mt-2">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex gap-4 border-b border-line py-2">
                <span className="w-20 toned flex-none font-bold">{formatAmount(ing.quantity * scale, ing.unit)}</span>
                <span className="first-letter:uppercase">{ing.name}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="sm:col-span-3">
          <h3 className="text-xl font-bold">Steps</h3>
          <ol className="mt-3 list-outside list-decimal space-y-3 pl-6 leading-relaxed marker:font-display marker:font-bold">
            {recipe.instructions.map((step, i) => (
              <li key={i} className="pl-1">
                {step}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-8">
        {children}
        <div className="flex gap-2" role="group" aria-label="Rate this recipe">
          {[
            [1, 'More like this'],
            [-1, 'Less often'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={rating === value}
              onClick={() => prefs.rate(recipe.id, rating === value ? null : value)}
              className={`min-h-[44px] rounded-full border border-control px-4 text-sm font-semibold ${
                rating === value ? 'bg-ink text-ground' : 'hover:bg-ground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {onDelete &&
          (confirmingDelete ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm">This leaves a gap in any plan that uses it.</span>
              <button type="button" onClick={() => onDelete(recipe.id)} className="btn bg-[#B0371C] text-white">
                Delete recipe
              </button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className="link min-h-[44px]">
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmingDelete(true)} className="min-h-[44px] text-sm font-semibold text-tomato underline">
              Delete recipe
            </button>
          ))}
      </div>
      {prefs.error && <p className="error mx-5 mb-5">{prefs.error}</p>}
    </dialog>
  );
}
