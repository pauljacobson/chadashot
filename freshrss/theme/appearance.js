(() => {
  const root = document.documentElement;
  const legacyKey = 'chadashot.appearance';
  const defaults = { accent: '#78acff', font: 'serif' };
  const colorPattern = /^#[0-9a-f]{6}$/i;
  const accountSettings = document.querySelector('meta[name="chadashot-appearance"]');
  const account = accountSettings ? JSON.parse(accountSettings.content) : null;
  let legacy = null;

  if (accountSettings && !account) {
    try {
      const previous = JSON.parse(localStorage.getItem(legacyKey));
      const accent = typeof previous?.accent === 'string' && colorPattern.test(previous.accent)
        ? previous.accent.toLowerCase() : defaults.accent;
      const font = previous?.font === 'sans' ? 'sans' : defaults.font;
      if (accent !== defaults.accent || font !== defaults.font) legacy = { accent, font };
    } catch {
      // Account settings work even if browser storage is unavailable.
    }
  }
  let saved = account ?? defaults;
  let { accent, font } = legacy ?? saved;

  function rgb(hex) {
    return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
  }

  function mix(from, to, weight) {
    return from.map((channel, index) => Math.round(channel * (1 - weight) + to[index] * weight));
  }

  function luminance(color) {
    const [red, green, blue] = color.map(channel => {
      const value = channel / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return .2126 * red + .7152 * green + .0722 * blue;
  }

  function readableAccent(color, surface, selection, darkMode) {
    const background = rgb(surface);
    const target = rgb(darkMode ? '#ffffff' : '#000000');
    const text = luminance(rgb(darkMode ? '#171719' : '#ffffff'));
    // Check both accent text on a tinted surface and text on a solid accent.
    for (let step = 0; step <= 25; step++) {
      const adjusted = mix(color, target, step / 25);
      const value = luminance(adjusted);
      const selected = luminance(mix(background, adjusted, selection));
      const contrastOnSelection = darkMode ? (value + .05) / (selected + .05) : (selected + .05) / (value + .05);
      const contrastOnAccent = darkMode ? (value + .05) / (text + .05) : 1.05 / (value + .05);
      if (contrastOnSelection >= 4.5 && contrastOnAccent >= 4.5) return `rgb(${adjusted.join(' ')})`;
    }
    return darkMode ? '#ffffff' : '#000000';
  }

  function applyAccent() {
    if (accent === defaults.accent) {
      root.style.removeProperty('--chadashot-accent-light');
      root.style.removeProperty('--chadashot-accent-dark');
      return;
    }
    const color = rgb(accent);
    root.style.setProperty('--chadashot-accent-light', readableAccent(color, '#eef0f3', .12, false));
    root.style.setProperty('--chadashot-accent-dark', readableAccent(color, '#262628', .22, true));
  }

  function applyFont() {
    root.dataset.chadashotArticleFont = font;
  }

  function clearLegacyPreferences() {
    try {
      localStorage.removeItem(legacyKey);
    } catch {
      // The account remains the source of truth.
    }
  }

  applyAccent();
  applyFont();

  document.addEventListener('DOMContentLoaded', () => {
    const panel = document.getElementById('chadashot-appearance');
    if (!panel) return;

    const swatches = panel.querySelectorAll('input[name="chadashot-accent"]');
    const fonts = panel.querySelectorAll('input[name="chadashot-font"]');
    const picker = panel.querySelector('#chadashot-custom-color');
    const status = panel.querySelector('.chadashot-appearance-status');
    const fieldsets = panel.querySelectorAll('fieldset');
    let saving = false;
    let refreshing = false;
    let version = 0;

    function syncAccentControls() {
      picker.value = accent;
      for (const swatch of swatches) swatch.checked = swatch.value === accent;
    }

    function chooseAccent(value) {
      if (!colorPattern.test(value)) return;
      accent = value.toLowerCase();
      applyAccent();
      syncAccentControls();
    }

    function restorePreferences() {
      chooseAccent(saved.accent);
      font = saved.font;
      applyFont();
      for (const option of fonts) option.checked = option.value === font;
    }

    async function requestPreferences(changes) {
      const response = await fetch(panel.dataset.endpoint, {
        method: changes ? 'POST' : 'GET',
        body: changes ? new URLSearchParams({ ...changes, _csrf: panel.dataset.csrf }) : undefined,
        credentials: 'same-origin',
        keepalive: !!changes,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout?.(12000),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Appearance request failed');
      return response.json();
    }

    async function savePreferences(changes) {
      if (saving) return;
      saving = true;
      version++;
      const focused = document.activeElement;
      for (const fieldset of fieldsets) fieldset.disabled = true;
      status.textContent = 'Saving to your account…';
      try {
        const result = await requestPreferences(changes);
        if (!result) throw new Error('Appearance save returned no settings');
        saved = result;
        clearLegacyPreferences();
        status.textContent = 'Saved to your account.';
      } catch {
        status.textContent = 'Could not save appearance. Refresh and try again.';
      } finally {
        restorePreferences();
        for (const fieldset of fieldsets) fieldset.disabled = false;
        if (panel.matches(':popover-open') && panel.contains(focused) && document.activeElement === document.body) {
          focused.focus({ preventScroll: true });
        }
        saving = false;
      }
    }

    async function refreshPreferences() {
      if (saving || refreshing || accent !== saved.accent) return;
      const startedAt = version;
      refreshing = true;
      try {
        const result = await requestPreferences();
        if (version !== startedAt || accent !== saved.accent) return;
        saved = result ?? defaults;
        if (result) clearLegacyPreferences();
        restorePreferences();
        status.textContent = '';
      } catch {
        status.textContent = 'Could not check account appearance.';
      } finally {
        refreshing = false;
      }
    }

    syncAccentControls();
    for (const option of fonts) option.checked = option.value === font;
    if (account) clearLegacyPreferences();
    if (legacy) savePreferences({ ...legacy, initialize: '1' });

    picker.addEventListener('input', () => chooseAccent(picker.value));
    picker.addEventListener('change', () => savePreferences({ accent }));

    for (const swatch of swatches) {
      swatch.addEventListener('change', () => {
        chooseAccent(swatch.value);
        savePreferences({ accent });
      });
    }

    for (const option of fonts) {
      option.addEventListener('change', () => {
        font = option.value;
        applyFont();
        savePreferences({ font });
      });
    }

    panel.querySelector('.chadashot-accent-reset').addEventListener('click', () => {
      chooseAccent(defaults.accent);
      savePreferences({ accent });
    });

    panel.addEventListener('toggle', event => {
      if (event.newState === 'open') refreshPreferences();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshPreferences();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) refreshPreferences();
    });
  });
})();
