import { useEffect } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import useOnline from '../hooks/useOnline.js';
import { IN_CLAUDE } from '../claudePage.js';
import { sendTicks } from '../utils/waitingTicks.js';

/** Fetching these leaves a copy on the device (public/sw.js), for a store without signal. */
async function getReadyForTheStore() {
  await sendTicks();
  await navigator.serviceWorker.ready;
  await Promise.all([api.getMe(), api.getCurrentMealPlan(), api.getGroceryList(), api.getPantry(), api.getFavorites(), api.getRatings()]);
}

/** Says when there is no internet, and sends what was ticked off once it is back. */
export default function ConnectionBar() {
  const { user } = useAuth();
  const online = useOnline();

  useEffect(() => {
    if (online && !IN_CLAUDE && navigator.serviceWorker) getReadyForTheStore().catch(() => {}); // The pages report their own errors.
  }, [online, user]); // `user` is new after joining or leaving a kitchen, which has other lists.

  return (
    <p role="status" className={online ? 'sr-only' : 'bg-tint px-4 py-2 text-center text-sm font-semibold'}>
      {!online && 'No internet. You can still look around and tick off your list.'}
    </p>
  );
}
