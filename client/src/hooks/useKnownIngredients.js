import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

/** Every ingredient name used in a recipe, with the unit recipes measure it in. */
export default function useKnownIngredients() {
  const [known, setKnown] = useState(new Map());
  useEffect(() => {
    api
      .getRecipes()
      .then(({ recipes }) => {
        const all = recipes.flatMap((r) => r.ingredients.map((i) => [i.name.toLowerCase(), i.unit]));
        setKnown(new Map(all.sort(([a], [b]) => a.localeCompare(b))));
      })
      .catch(() => {}); // Only powers suggestions; typing still works without it.
  }, []);
  return known;
}
