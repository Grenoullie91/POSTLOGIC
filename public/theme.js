(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: light)');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const storageKey = 'postlogic:theme';
  const valid = value => value === 'light' || value === 'dark';
  let preference;
  try {
    const saved = localStorage.getItem(storageKey);
    if (valid(saved)) preference = saved;
  } catch {
    // The preference still works for the current page.
  }

  function apply() {
    const theme = preference ?? (system.matches ? 'light' : 'dark');
    root.dataset.theme = theme;
    themeColor.content = theme === 'light' ? '#fffcf8' : '#14111b';
    document.querySelectorAll('[data-theme-switch]').forEach(button => {
      button.setAttribute('aria-checked', String(theme === 'light'));
      button.hidden = false;
    });
  }

  apply();
  document.addEventListener('DOMContentLoaded', apply, {once:true});
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    preference = valid(event.newValue) ? event.newValue : undefined;
    apply();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-switch]')) return;
    preference = root.dataset.theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(storageKey, preference);
    } catch {
      // Keep the manual choice in memory.
    }
    apply();
  });
})();
