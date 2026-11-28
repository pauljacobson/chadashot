(() => {
  const root = document.documentElement;
  const storageKey = 'chadashot.appearance';
  const defaultAccent = '#78acff';
  const colorPattern = /^#[0-9a-f]{6}$/i;
  let accent = defaultAccent;
  let font = 'serif';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (typeof saved?.accent === 'string' && colorPattern.test(saved.accent)) accent = saved.accent.toLowerCase();
    if (saved?.font === 'sans') font = 'sans';
  } catch {
    // The controls still work when browser storage is unavailable.
  }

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
    if (accent === defaultAccent) {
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

  function savePreferences() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ accent, font }));
    } catch {
      // Keep the active choices for this page.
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

    syncAccentControls();
    for (const option of fonts) option.checked = option.value === font;
    picker.addEventListener('input', () => chooseAccent(picker.value));
    picker.addEventListener('change', savePreferences);

    for (const swatch of swatches) {
      swatch.addEventListener('change', () => {
        chooseAccent(swatch.value);
        savePreferences();
      });
    }

    for (const option of fonts) {
      option.addEventListener('change', () => {
        font = option.value;
        applyFont();
        savePreferences();
      });
    }

    panel.querySelector('.chadashot-accent-reset').addEventListener('click', () => {
      chooseAccent(defaultAccent);
      savePreferences();
    });
  });
})();
