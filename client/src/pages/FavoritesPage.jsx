import { useState } from 'react';
import { Link } from 'react-router-dom';
import RecipeSections from '../components/RecipeSections.jsx';
import RecipeDetailModal from '../components/RecipeDetailModal.jsx';
import useRecipePrefs from '../hooks/useRecipePrefs.js';

export default function FavoritesPage() {
  const prefs = useRecipePrefs();
  const [detailRecipe, setDetailRecipe] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Favorites</h1>
        <p className="mt-1 text-muted">These come up more often when you plan a week.</p>
      </div>
      {prefs.error && <p role="alert" className="error">{prefs.error}</p>}
      {prefs.loading && <p className="text-muted">Loading…</p>}
      {!prefs.loading && prefs.favorites.length === 0 && (
        <p>
          No favorites yet. Tap the star on any{' '}
          <Link to="/recipes" className="link">
            recipe
          </Link>{' '}
          to keep it here.
        </p>
      )}
      <RecipeSections recipes={prefs.favorites} prefs={prefs} onOpen={setDetailRecipe} />
      {detailRecipe && <RecipeDetailModal recipe={detailRecipe} prefs={prefs} onClose={() => setDetailRecipe(null)} />}
    </div>
  );
}
