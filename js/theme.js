(() => {
  const root = document.documentElement;
  root.setAttribute('data-scripted','');
  const themePreference = matchMedia('(prefers-color-scheme: dark)');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const themeKey = 'helbert-portfolio-theme';
  const motionKey = 'helbert-portfolio-motion';
  const themeOptions = ['system','light','dark'];
  const themeControls = () => document.querySelectorAll('[data-theme-button],[data-theme-mirror]');
  const motionControls = () => document.querySelectorAll('[data-motion-button],[data-motion-mirror]');

  function get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function persist(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Page controls still work. */ }
  }

  let themeMode = themeOptions.includes(get(themeKey)) ? get(themeKey) : 'system';
  const themeLabel = value => value[0].toUpperCase() + value.slice(1);

  function applyTheme() {
    const theme = themeMode === 'system' ? themePreference.matches ? 'dark' : 'light' : themeMode;
    root.dataset.theme = theme;
    root.dataset.themeMode = themeMode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1722' : '#f3f7f7');
    const upcoming = themeOptions[(themeOptions.indexOf(themeMode) + 1) % themeOptions.length];
    themeControls().forEach((button) => {
      const label = `Color Theme: ${themeLabel(themeMode)}. Switch to ${themeLabel(upcoming)}.`;
      button.title = label;
      button.setAttribute('aria-label',label);
      const text = button.querySelector('span');
      if (text) text.textContent = `Theme: ${themeLabel(themeMode)}`;
    });
  }

  function applyMotion() {
    const reduce = motionPreference.matches || get(motionKey) === 'reduced';
    root.dataset.motion = reduce ? 'reduce' : 'full';
    for (const button of motionControls()) {
      button.setAttribute('aria-pressed', String(reduce));
      button.disabled = motionPreference.matches;
      button.title = motionPreference.matches ? 'Motion is reduced by your system preference' : 'Reduce motion';
    }
    document.dispatchEvent(new Event('portfolio-motion'));
  }

  function setTheme(theme) {
    if (!themeOptions.includes(theme)) return;
    root.classList.add('theme-changing');
    themeMode = theme;
    persist(themeKey, theme);
    applyTheme();
    const control = document.querySelector('[data-theme-button]');
    if (root.dataset.motion !== 'reduce') {
      control?.querySelector(root.dataset.theme === 'light' ? '.theme-moon' : '.theme-sun')?.animate?.(
        [{ opacity: .35, rotate: '-38deg' }, { opacity: 1, rotate: '0deg' }],
        { duration: 275, easing: 'ease-out' }
      );
    }
  }

  applyTheme();
  applyMotion();
  themePreference.addEventListener('change', applyTheme);
  motionPreference.addEventListener('change', applyMotion);
  document.addEventListener('portfolio-theme', (event) => setTheme(event.detail));
  document.addEventListener('DOMContentLoaded', () => {
    for (const button of themeControls()) {
      button.hidden = false;
      button.addEventListener('click', () => setTheme(themeOptions[(themeOptions.indexOf(themeMode) + 1) % themeOptions.length]));
    }
    for (const button of motionControls()) {
      button.hidden = false;
      button.addEventListener('click', () => {
        persist(motionKey, root.dataset.motion === 'reduce' ? 'full' : 'reduced');
        applyMotion();
      });
    }
    applyTheme();
    applyMotion();
  });
})();
