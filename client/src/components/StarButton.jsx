export default function StarButton({ recipe, active, onToggle, className = 'h-8 w-8' }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(recipe)}
      aria-pressed={active}
      aria-label={`Favorite ${recipe.name}`}
      title={active ? 'Remove from favorites' : 'Add to favorites'}
      className={`flex flex-none items-center justify-center rounded-full hover:bg-ink/10 ${className}`}
    >
      <svg viewBox="0 0 24 24" className={`h-5 w-5 stroke-muted ${active ? 'fill-yolk' : 'fill-none'}`} strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z" />
      </svg>
    </button>
  );
}
