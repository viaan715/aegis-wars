import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const EMPTY = { hasPlan: false, items: [], extras: [], estimatedCost: null, trip: null };

export default function useShoppingList() {
  const [list, setList] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getGroceryList()
      .then(setList)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  /** `kind` is 'items' (from the meal plan) or 'extras'. Shows the change at once and undoes it if saving fails. */
  async function toggle(kind, item) {
    const setChecked = (checked) =>
      setList((prev) => ({ ...prev, [kind]: prev[kind].map((i) => (i.id === item.id ? { ...i, checked } : i)) }));
    setError('');
    setChecked(!item.checked);
    try {
      await (kind === 'items' ? api.toggleGroceryItem : api.toggleExtra)(item.id, !item.checked);
    } catch (err) {
      setError(err.message);
      setChecked(item.checked);
    }
  }

  return { ...list, setList, loading, error, setError, toggle };
}
