import { useState } from 'react';
import { api } from '../api/client.js';
import { saveTick, sendTicks, waitingTicks, withTicks } from '../utils/waitingTicks.js';
import useLive from './useLive.js';

const EMPTY = { hasPlan: false, items: [], extras: [], estimatedCost: null, trip: null };

async function loadList() {
  const ticks = waitingTicks();
  sendTicks();
  return withTicks(await api.getGroceryList(), ticks);
}

export default function useShoppingList() {
  const [list, setList] = useState(EMPTY);
  const { loading, error, change } = useLive(loadList, setList);

  /** `kind` is 'items' (from the meal plan) or 'extras'. Shows the change at once and undoes it if saving fails. */
  const toggle = (kind, item) =>
    change(async () => {
      const setChecked = (checked) =>
        setList((prev) => ({ ...prev, [kind]: prev[kind].map((i) => (i.id === item.id ? { ...i, checked } : i)) }));
      setChecked(!item.checked);
      try {
        await saveTick(kind, item.id, !item.checked);
      } catch (err) {
        setChecked(item.checked);
        throw err;
      }
    });

  return { ...list, setList, loading, error, change, toggle };
}
