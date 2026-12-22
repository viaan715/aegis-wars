import StarButton from './StarButton.jsx';

export default function RecipeRow({ recipe, prefs, onOpen }) {
  const rating = prefs.ratings.get(recipe.id);
  return (
    <li className="flex items-center gap-1 border-t border-line py-1">
      <button type="button" onClick={() => onOpen(recipe)} className="group min-h-[52px] flex-1 py-1.5 text-left">
        <span className="toned block font-semibold leading-snug group-hover:underline">{recipe.name}</span>
        <span className="text-sm text-muted">
          {recipe.nutrition.calories} kcal
          {recipe.isCustom && ', your recipe'}
          {rating === 1 && ', planned more often'}
          {rating === -1 && ', planned less often'}
        </span>
      </button>
      <StarButton recipe={recipe} active={prefs.isFavorite(recipe.id)} onToggle={prefs.toggleFavorite} className="h-11 w-11" />
    </li>
  );
}
