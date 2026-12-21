import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

/** The signed-in person's favorites and ratings, plus the actions that change them. */
export default function useRecipePrefs() {
  const [favorites, setFavorites] = useState([]);
  const [ratings, setRatings] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getFavorites(), api.getRatings()])
      .then(([favData, ratingData]) => {
        setFavorites(favData.favorites);
        setRatings(new Map(ratingData.ratings.map((r) => [r.recipe_id, r.rating])));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const isFavorite = (id) => favorites.some((r) => r.id === id);

  async function toggleFavorite(recipe) {
    setError('');
    try {
      if (isFavorite(recipe.id)) {
        await api.removeFavorite(recipe.id);
        setFavorites((prev) => prev.filter((r) => r.id !== recipe.id));
      } else {
        await api.addFavorite(recipe.id);
        setFavorites((prev) => [...prev, recipe]);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function rate(recipeId, rating) {
    setError('');
    try {
      if (rating === null) await api.clearRating(recipeId);
      else await api.setRating(recipeId, rating);
      setRatings((prev) => {
        const next = new Map(prev);
        if (rating === null) next.delete(recipeId);
        else next.set(recipeId, rating);
        return next;
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return { favorites, isFavorite, toggleFavorite, ratings, rate, loading, error };
}
