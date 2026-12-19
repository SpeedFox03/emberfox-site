// Google Ads tracking can be appended after the fragment on inbound links.
// Restore the scroll target without rewriting the URL or changing attribution.
/** @param {Window} win */
export function initPricingAnchor(win) {
  function scrollToPricing() {
    const prefix = '#formules?';
    const { hash } = win.location;
    if (!hash.startsWith(prefix)) return;
    const params = new URLSearchParams(hash.slice(prefix.length));
    if (![...params.keys()].some(key => /^utm_[a-z0-9_]+$/i.test(key))) return;
    win.document.getElementById('formules')?.scrollIntoView({
      behavior: 'instant',
      block: 'start',
    });
  }

  scrollToPricing();
  win.addEventListener('hashchange', scrollToPricing);
}
