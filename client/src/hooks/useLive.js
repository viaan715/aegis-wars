import { useEffect, useRef, useState } from 'react';

const EVERY = 15 * 1000;

/**
 * Loads something the whole kitchen shares and keeps it fresh: again every 15 seconds while it is on
 * screen, and when the person or the connection comes back. Make changes through `change`, so that
 * an answer from before the change can't put the old state back.
 */
export default function useLive(get, set) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const changes = useRef({ started: 0, finished: 0 }).current;
  const loaded = useRef(false);

  async function load() {
    const { started, finished } = changes;
    if (started !== finished) return;
    const data = await get();
    // A copy from last time is fine to open with, but what's on screen by now is newer.
    if (changes.started !== started || (data.saved && loaded.current)) return;
    loaded.current = true;
    set(data);
  }

  async function change(action) {
    changes.started += 1;
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      changes.finished += 1;
    }
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    // A refresh nobody asked for fails quietly: what's on screen stays, and the next one tries again.
    const refresh = () => document.visibilityState === 'visible' && load().catch(() => {});
    const timer = setInterval(refresh, EVERY);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { loading, error, change };
}
