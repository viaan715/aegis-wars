// Picks light or dark before anything is drawn, so the page never flashes the wrong one.
// Loaded from <head> as a plain script; src/components/ThemeButton.jsx uses it.
(() => {
  const KEY = 'plately-theme';
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');
  let choice = null;
  try {
    choice = localStorage.getItem(KEY);
  } catch {
    // Not every browser allows storage here; it then follows the device.
  }

  // The person's own choice, then what Claude's viewer asks for, then the device.
  const isDark = () => (choice ?? root.dataset.theme ?? (device.matches ? 'dark' : 'light')) === 'dark';

  function apply() {
    root.classList.toggle('dark', isDark());
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#1b1e24' : '#ffffff');
    window.dispatchEvent(new Event('themechange'));
  }

  window.appTheme = {
    isDark,
    toggle() {
      const next = isDark() ? 'light' : 'dark';
      choice = null; // Back to following the device if that already gives what they want.
      if ((next === 'dark') !== isDark()) choice = next;
      try {
        if (choice) localStorage.setItem(KEY, choice);
        else localStorage.removeItem(KEY);
      } catch {
        // The choice then lasts until the page closes.
      }
      apply();
    },
  };

  device.addEventListener('change', apply);
  new MutationObserver(apply).observe(root, { attributeFilter: ['data-theme'] });
  apply();
})();
