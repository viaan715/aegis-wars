import { useEffect, useState } from 'react';
import { IN_CLAUDE } from '../claudePage.js';

const DISMISSED = 'plately-install-dismissed';
const isApple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);
const isInstalled = () => navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

// Chrome says once per visit that it can install the app, maybe before this is on screen.
let chromePrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  chromePrompt = e;
  window.dispatchEvent(new Event('installready'));
});

const STEPS = isApple
  ? [
      'Open this page in Safari.',
      'Tap the Share button, a square with an arrow pointing up. If you don’t see it, tap the three dots next to the address first.',
      'Scroll down and tap “Add to Home Screen”, then “Add”.',
      'Open NutriMetric from your Home Screen and log in once more.',
    ]
  : ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap “Install app” or “Add to Home screen”, then “Install”.'];

/** Puts NutriMetric on the home screen as an app: one button where the browser allows that, the steps where it doesn't. */
export default function InstallApp({ canDismiss = false }) {
  const [prompt, setPrompt] = useState(chromePrompt);
  const [done, setDone] = useState(false);
  const [dismissed, setDismissed] = useState(() => canDismiss && !IN_CLAUDE && Boolean(localStorage.getItem(DISMISSED)));

  useEffect(() => {
    const onReady = () => setPrompt(chromePrompt);
    const onDone = () => setDone(true);
    window.addEventListener('installready', onReady);
    window.addEventListener('appinstalled', onDone);
    return () => {
      window.removeEventListener('installready', onReady);
      window.removeEventListener('appinstalled', onDone);
    };
  }, []);

  const isPhone = isApple || isAndroid;
  if (IN_CLAUDE || dismissed || isInstalled() || !(isPhone || ((prompt || done) && !canDismiss))) return null;

  async function handleInstall() {
    prompt.prompt();
    await prompt.userChoice;
    chromePrompt = null; // Each one works once.
    setPrompt(null);
  }

  function handleDismiss() {
    localStorage.setItem(DISMISSED, 'yes');
    setDismissed(true);
  }

  return (
    <section data-tone="3" className="panel p-5 print:hidden sm:p-7">
      <h2 className="text-xl font-bold">{done ? 'NutriMetric is installed' : isPhone ? 'Get the app on this phone' : 'Get the app on this computer'}</h2>
      {done ? (
        <p className="mt-1">Open it from your {isPhone ? 'home screen' : 'apps'}, like any other app.</p>
      ) : (
        <>
          <p className="mt-1 text-muted">It opens full screen and shows your list without internet. No app store needed.</p>
          {!prompt && (
            <ol className="mt-3 list-decimal space-y-1.5 pl-5">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
        {prompt && !done && (
          <button type="button" onClick={handleInstall} className="btn-secondary">
            Install NutriMetric
          </button>
        )}
        {canDismiss && (
          <button type="button" onClick={handleDismiss} className="link min-h-[44px] px-2">
            {done ? 'Close' : 'Not now'}
          </button>
        )}
      </div>
    </section>
  );
}
