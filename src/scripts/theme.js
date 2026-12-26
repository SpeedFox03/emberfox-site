// Exécuté dans le head avant le premier affichage, y compris au changement de page.
(() => {
  const key = 'enkotech-theme';
  const root = document.documentElement;
  let mode = 'auto';
  let timer;
  let fadeTimer;

  // Lever et coucher à Ciney en UTC, sans dépendre du fuseau du navigateur.
  // https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF
  function solarTheme(now) {
    const { PI, cos, sin, tan, acos } = Math;
    const rad = PI / 180;
    const latitude = 50.3 * rad;
    const longitude = 5.1;
    const year = new Date(now).getUTCFullYear();
    const start = Date.UTC(year, 0, 1);
    const midnight = now - now % 86400000;
    const gamma = 2 * PI * (midnight - start) / (Date.UTC(year + 1, 0, 1) - start);
    const equation = 229.18 * (0.000075 + 0.001868 * cos(gamma) - 0.032077 * sin(gamma)
      - 0.014615 * cos(2 * gamma) - 0.040849 * sin(2 * gamma));
    const declination = 0.006918 - 0.399912 * cos(gamma) + 0.070257 * sin(gamma)
      - 0.006758 * cos(2 * gamma) + 0.000907 * sin(2 * gamma)
      - 0.002697 * cos(3 * gamma) + 0.00148 * sin(3 * gamma);
    const angle = acos(cos(90.833 * rad) / (cos(latitude) * cos(declination))
      - tan(latitude) * tan(declination)) / rad;
    const noon = 720 - 4 * longitude - equation;
    const sunrise = midnight + (noon - 4 * angle) * 60000;
    const sunset = midnight + (noon + 4 * angle) * 60000;
    const next = now < sunrise ? sunrise : now < sunset ? sunset : midnight + 86400000;
    timer = setTimeout(apply, Math.ceil(next - now));
    return now >= sunrise && now < sunset ? 'light' : 'dark';
  }

  function showTheme(theme) {
    const previous = root.dataset.theme;
    if (previous === theme) return;
    const update = () => { root.dataset.theme = theme; };
    const trigger = document.querySelector('#themePicker summary');
    if (!previous || !trigger || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update();
      return;
    }

    // Sur mobile, la capture de la page peut être décalée par les barres du navigateur.
    // Animer les couleurs sur les éléments en place garde la navigation fixe.
    const mobile = matchMedia('(max-width: 768px)').matches || matchMedia('(pointer: coarse)').matches;
    if (!document.startViewTransition || mobile) {
      clearTimeout(fadeTimer);
      root.classList.add('theme-fade');
      update();
      fadeTimer = setTimeout(() => root.classList.remove('theme-fade'), 500);
      return;
    }

    // Le fondu part du soleil ou de la lune, même lors d'une bascule automatique.
    const { left, top, width, height } = trigger.getBoundingClientRect();
    root.style.setProperty('--theme-x', (left + width / 2) + 'px');
    root.style.setProperty('--theme-y', (top + height / 2) + 'px');
    document.startViewTransition(update);
  }

  function apply() {
    clearTimeout(timer);
    showTheme(mode === 'auto' ? solarTheme(Date.now()) : mode);
    for (const button of document.querySelectorAll('[data-theme-choice]')) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === mode));
    }
  }

  function restore() {
    try {
      const saved = localStorage.getItem(key);
      mode = saved === 'light' || saved === 'dark' ? saved : 'auto';
    } catch { /* Conserver le choix en mémoire si le stockage est bloqué. */ }
    apply();
  }

  restore();
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) restore(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.getElementById('themePicker');
    apply();
    for (const button of picker.querySelectorAll('[data-theme-choice]')) {
      button.addEventListener('click', () => {
        mode = button.dataset.themeChoice;
        try {
          if (mode === 'auto') localStorage.removeItem(key);
          else localStorage.setItem(key, mode);
        } catch { /* Le thème reste utilisable sur cette page. */ }
        picker.open = false;
        picker.querySelector('summary').focus({ preventScroll: true });
        apply();
      });
    }
  });
})();
