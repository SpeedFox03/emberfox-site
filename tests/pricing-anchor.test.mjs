import assert from 'node:assert/strict';
import test from 'node:test';
import { initPricingAnchor } from '../src/scripts/pricing-anchor.mjs';

function run(url) {
  const calls = [];
  const listeners = new Map();
  const window = {
    location: new URL(url, 'https://enkotech.be'),
    document: {
      getElementById(id) {
        assert.equal(id, 'formules');
        return { scrollIntoView: options => calls.push(options) };
      },
    },
    addEventListener: (event, listener) => listeners.set(event, listener),
  };
  const original = window.location.href;
  initPricingAnchor(window);
  assert.equal(window.location.href, original);
  return { window, calls, listeners };
}

test('scrolls to prices when the report URL appends UTMs after the anchor', () => {
  const { calls } = run('/sites-web/?gad_source=1&gad_campaignid=24589817983#formules?utm_source=google&utm_medium=cpc');
  assert.deepEqual(calls, [{ behavior: 'instant', block: 'start' }]);
});

test('leaves normal, unrelated and non-UTM anchors to the browser', () => {
  for (const fragment of ['', '#formules', '#configurateur?utm_source=google', '#formules?tab=monthly']) {
    assert.equal(run('/sites-web/?utm_source=google' + fragment).calls.length, 0);
  }
});

test('scrolls when a tracked pricing hash is opened on the same page', () => {
  const { window, calls, listeners } = run('/sites-web/');
  window.location.hash = '#formules?other=value&utm_medium=cpc';
  listeners.get('hashchange')();
  assert.equal(calls.length, 1);
});
