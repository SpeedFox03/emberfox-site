import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import ts from 'typescript';
import { offers, calculateQuote } from '../src/data/web-offers.mjs';
import { contactFieldErrors } from '../src/data/contact-validation.mjs';

function setup(t, url = 'https://enkotech.be/Sites-web') {
  const window = new Window({ url, settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true, enableJavaScriptEvaluation: false } });
  window.document.write(readFileSync(join('dist', new URL(url).pathname, 'index.html'), 'utf8'));
  window.IntersectionObserver = class { observe() {} disconnect() {} };
  window.__pricing = { offers, calculateQuote };
  window.enkotechTrack = () => {};
  window.__contactFieldErrors = contactFieldErrors;
  window.__initContactValidation = run(window, 'src/scripts/form-validation.ts');
  t.after(() => window.happyDOM.close());
  return window;
}
function run(window, path) {
  let source = readFileSync(path, 'utf8');
  if (path.endsWith('.astro')) source = source.match(/<script>([\s\S]*?)<\/script>/)[1];
  source = source.replace(/^import .*;\s*$/gm, '').replace(/^export \{\};/gm, '').replace(/^export function /gm, 'function ');
  source = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const validation = path.endsWith('form-validation.ts') ? 'const contactFieldErrors = window.__contactFieldErrors;' : 'const initContactValidation = window.__initContactValidation;';
  return window.eval(`(function(){${validation}${path.includes('configurator') ? 'const { offers, calculateQuote } = window.__pricing;' : ''}\n${source}\n${path.endsWith('form-validation.ts') ? 'return initContactValidation;' : ''}})()`);
}
function runTagManager(window) {
  const bootstrap = window.document.head.querySelector('script[data-google-tag-manager]');
  assert.ok(bootstrap, 'GTM bootstrap must be in the head');
  assert.equal(bootstrap.hasAttribute('type'), false, 'GTM bootstrap must run synchronously');
  window.eval(bootstrap.textContent);
}
function runTheme(window) {
  const script = window.document.head.querySelector('script[data-theme-init]');
  assert.ok(script && !script.hasAttribute('type') && !script.hasAttribute('src'));
  window.eval(script.textContent);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return window.document.documentElement.dataset;
}
test('the default theme follows sunrise and sunset at Ciney in summer and winter', t => {
  const window = setup(t);
  let now = Date.parse('2026-06-21T03:15Z');
  window.Date.now = () => now;
  let transition;
  let animations = 0;
  window.document.startViewTransition = update => { animations++; update(); };
  window.setTimeout = (callback, delay) => { transition = () => { now += delay; callback(); }; };
  const state = runTheme(window);
  assert.equal(state.theme, 'dark');
  assert.equal(animations, 0);
  transition();
  assert.equal(state.theme, 'light');
  assert.ok(now < Date.parse('2026-06-21T03:35Z'));
  transition();
  assert.equal(state.theme, 'dark');
  assert.ok(Math.abs(now - Date.parse('2026-06-21T19:55Z')) < 10 * 60000);
  now = Date.parse('2026-12-21T07:25Z');
  window.document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(state.theme, 'dark');
  transition();
  assert.equal(state.theme, 'light');
  assert.ok(now < Date.parse('2026-12-21T07:45Z'));
  transition();
  assert.equal(state.theme, 'dark');
  assert.ok(Math.abs(now - Date.parse('2026-12-21T15:38Z')) < 10 * 60000);
  assert.equal(animations, 4);
  assert.equal(window.localStorage.getItem('enkotech-theme'), null);
});
test('theme override survives navigation and returning to automatic clears it', t => {
  const window = setup(t);
  window.Date.now = () => Date.parse('2026-12-21T12:00Z');
  window.localStorage.setItem('enkotech-theme', 'dark');
  let animations = 0;
  window.document.startViewTransition = update => { animations++; update(); };
  const state = runTheme(window);
  const choice = mode => window.document.querySelector(`[data-theme-choice="${mode}"]`);
  assert.equal(state.theme, 'dark');
  assert.equal(choice('dark').getAttribute('aria-pressed'), 'true');
  choice('light').click();
  assert.equal(state.theme, 'light');
  assert.equal(window.localStorage.getItem('enkotech-theme'), 'light');
  choice('dark').click();
  assert.equal(window.localStorage.getItem('enkotech-theme'), 'dark');
  choice('auto').click();
  assert.equal(state.theme, 'light');
  assert.equal(choice('auto').getAttribute('aria-pressed'), 'true');
  assert.equal(animations, 3);
  assert.equal(window.localStorage.getItem('enkotech-theme'), null);
});
test('mobile theme changes animate in place for manual selection and sunset', t => {
  const window = setup(t);
  window.happyDOM.setViewport({ width: 433, height: 847 });
  let now = Date.parse('2026-06-21T12:00Z');
  window.Date.now = () => now;
  const { document } = window;
  let snapshots = 0;
  document.startViewTransition = update => { snapshots++; update(); };
  const state = runTheme(window);
  const root = document.documentElement;
  assert.equal(state.theme, 'light');
  assert.ok(!root.classList.contains('theme-fade'));
  document.querySelector('[data-theme-choice="dark"]').click();
  assert.equal(state.theme, 'dark');
  assert.ok(root.classList.contains('theme-fade'));
  document.querySelector('[data-theme-choice="auto"]').click();
  assert.equal(state.theme, 'light');
  now = Date.parse('2026-06-21T21:00Z');
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(state.theme, 'dark');
  assert.equal(snapshots, 0);
});
test('theme can be changed even with storage disabled', t => {
  const window = setup(t);
  window.Date.now = () => Date.parse('2026-06-21T22:00Z');
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage unavailable'); } });
  const state = runTheme(window);
  assert.equal(state.theme, 'dark');
  window.document.querySelector('[data-theme-choice="light"]').click();
  assert.equal(state.theme, 'light');
});
function lastConsent(window) {
  return Array.from(window.dataLayer).filter(item => item[0] === 'consent').at(-1)[2];
}
const deniedConsent = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
test('configurator switches billing, retains recurring option costs and restores shared selections', t => {
  const window = setup(t, 'https://enkotech.be/Sites-web?plan=site&billing=purchase&quantity=2&options=blog#configurateur');
  run(window, 'src/scripts/configurator.ts'); const document = window.document;
  assert.match(document.getElementById('summarySetup').textContent, /1.?550/);
  assert.match(document.getElementById('summaryMonthly').textContent, /15/);
  assert.match(document.getElementById('summaryYear').textContent, /1.?730/);
  assert.match(document.getElementById('summaryNote').textContent, /coût mensuel/);
  assert.ok(document.querySelector('.plan-options[data-options-for="landing"]').hidden);
  document.querySelector('[data-billing-mode="subscription"]').click();
  assert.match(document.getElementById('summarySetup').textContent, /400/);
  assert.match(document.getElementById('summaryMonthly').textContent, /160/);
  const draft = JSON.parse(window.localStorage.getItem('enkotech-configuration-v1'));
  assert.deepEqual(Object.keys(draft).sort(), ['billing', 'options', 'plan', 'quantity']);
  document.getElementById('resetQuote').click();
  assert.match(document.getElementById('summarySetup').textContent, /250/);
  assert.match(document.getElementById('summaryMonthly').textContent, /125/);
  assert.ok(!window.location.search);
  assert.equal(window.localStorage.getItem('enkotech-configuration-v1'), null);
});
test('malformed shared values fall back to a valid configuration', t => {
  const window = setup(t, 'https://enkotech.be/Sites-web?plan=invalid&billing=free&quantity=-2&options=unknown');
  run(window, 'src/scripts/configurator.ts');
  assert.match(window.document.getElementById('summarySetup').textContent, /250/);
});
test('submission sends option identifiers, displays server totals and prevents repeated sends', async t => {
  const window = setup(t); const sent = [];
  window.fetch = async (_url, init) => { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, quote: { setup: 250, monthly: 125, firstYear: 1750 } }), { headers: { 'Content-Type': 'application/json' } }); };
  run(window, 'src/scripts/configurator.ts');
  const form = window.document.getElementById('quoteForm');
  form.querySelector('[name="name"]').value = 'Test du formulaire';
  form.querySelector('[name="email"]').value = 'client@example.test';
  form.dispatchEvent(new window.Event('submit', { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].quote.plan, 'site'); assert.equal(sent[0].quote.billing, 'subscription');
  assert.ok(!Object.hasOwn(sent[0].quote, 'monthly'));
  assert.match(window.document.getElementById('quoteFeedback').textContent, /Configuration envoyée/);
  form.dispatchEvent(new window.Event('submit', { cancelable: true })); await new Promise(setImmediate);
  assert.equal(sent.length, 1);
});
test('GTM loads before the banner with consent denied and stays denied after refusal', t => {
  const window = setup(t);
  const loads = [];
  const append = window.document.head.append.bind(window.document.head);
  window.document.head.append = script => {
    loads.push({ src: script.src, consent: lastConsent(window), events: Array.from(window.dataLayer) });
    append(script);
  };
  runTagManager(window);
  assert.equal(loads.length, 2);
  assert.deepEqual(loads.map(load => new URL(load.src).searchParams.get('id')), ['GTM-TVHL3SZ2', 'GTM-P32K4HZS']);
  for (const load of loads) {
    assert.deepEqual({ ...load.consent }, deniedConsent);
    assert.ok(load.events.some(item => item.event === 'gtm.js' && typeof item['gtm.start'] === 'number'));
    assert.ok(load.events.some(item => item[0] === 'set' && item[1] === 'ads_data_redaction' && item[2] === true));
  }
  run(window, 'src/scripts/privacy.ts');
  const document = window.document;
  assert.equal(document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
  assert.equal(document.getElementById('cookiePanel').hidden, false);
  document.querySelector('[data-consent="reject"]').click();
  assert.equal(document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
  assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
  assert.equal(document.getElementById('cookiePanel').hidden, true);
  assert.equal(JSON.parse(window.localStorage.getItem('enkotech-consent-v1')).analytics, false);
  window.enkotechTrack('generate_lead', { source: 'test' });
  assert.equal(window.dataLayer.filter(item => item.event === 'generate_lead').length, 1);
  window.enkotechTrack('plan_select', { plan: 'site' });
  assert.ok(!window.dataLayer.some(item => item.event === 'plan_select'));
  assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
});
test('granular Google consent updates existing containers once and keeps advertising denied', t => {
  const window = setup(t); runTagManager(window); run(window, 'src/scripts/privacy.ts'); const document = window.document;
  document.querySelector('[data-consent="customize"]').click();
  document.getElementById('consentAnalytics').checked = true;
  document.querySelector('[data-consent="save"]').click();
  assert.equal(document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
  window.enkotechTrack('plan_select', { plan: 'site' });
  assert.ok(window.dataLayer.some(item => item.event === 'plan_select'));
  assert.ok(window.dataLayer.some(item => item[0] === 'consent' && item[1] === 'update' && item[2].analytics_storage === 'granted' && item[2].ad_storage === 'denied'));
  document.querySelector('[data-cookie-settings]').click(); document.querySelector('[data-consent="save"]').click();
  assert.equal(document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
});

test('accepting all grants all four consents without adding loaders', t => {
  const window = setup(t); runTagManager(window); run(window, 'src/scripts/privacy.ts');
  window.document.querySelector('[data-consent="accept"]').click();
  assert.deepEqual({ ...lastConsent(window) }, Object.fromEntries(Object.keys(deniedConsent).map(key => [key, 'granted'])));
  assert.equal(window.document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
});

test('saved consent is restored before GTM startup and is not reset by the banner', t => {
  for (const choice of [{ analytics: true, marketing: false }, { analytics: false, marketing: true }, { analytics: false, marketing: false }, { analytics: true, marketing: true }]) {
    const window = setup(t);
    window.localStorage.setItem('enkotech-consent-v1', JSON.stringify({ ...choice, expires: Date.now() + 60_000 }));
    runTagManager(window);
    const commands = Array.from(window.dataLayer);
    assert.equal(commands[0][1], 'default');
    assert.deepEqual({ ...commands[0][2] }, deniedConsent);
    const updateIndex = commands.findIndex(item => item[0] === 'consent' && item[1] === 'update');
    assert.ok(updateIndex < commands.findIndex(item => item.event === 'gtm.js'));
    assert.deepEqual({ ...lastConsent(window) }, {
      analytics_storage: choice.analytics ? 'granted' : 'denied',
      ad_storage: choice.marketing ? 'granted' : 'denied',
      ad_user_data: choice.marketing ? 'granted' : 'denied',
      ad_personalization: choice.marketing ? 'granted' : 'denied',
    });
    const count = window.dataLayer.length;
    run(window, 'src/scripts/privacy.ts');
    assert.equal(window.dataLayer.length, count);
    assert.equal(window.document.getElementById('cookiePanel').hidden, true);
  }
});

test('expired, malformed or unavailable consent storage keeps GTM denied and shows the banner', t => {
  for (const stored of ['{', JSON.stringify({ analytics: true, marketing: true, expires: Date.now() - 1 }), JSON.stringify({ analytics: 'true', marketing: true, expires: Date.now() + 60_000 }), JSON.stringify({ analytics: true, marketing: true, expires: '9999999999999' }), null]) {
    const window = setup(t);
    if (stored === null) Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage unavailable'); } });
    else window.localStorage.setItem('enkotech-consent-v1', stored);
    runTagManager(window); run(window, 'src/scripts/privacy.ts');
    assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
    assert.equal(window.document.querySelectorAll('script[src*="googletagmanager"]').length, 2);
    assert.equal(window.document.getElementById('cookiePanel').hidden, false);
    window.document.querySelector('[data-consent="reject"]').click();
    assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
  }
});

test('withdrawing consent updates Google and removes measurement cookies', async t => {
  const window = setup(t);
  window.localStorage.setItem('enkotech-consent-v1', JSON.stringify({ analytics: true, marketing: true, expires: Date.now() + 60_000 }));
  runTagManager(window); run(window, 'src/scripts/privacy.ts');
  window.document.cookie = '_ga=test; path=/; domain=.enkotech.be';
  window.document.cookie = '_gcl_au=test; path=/';
  window.document.cookie = 'essential=keep; path=/';
  window.document.querySelector('[data-cookie-settings]').click();
  window.document.querySelector('[data-consent="reject"]').click();
  assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
  // Happy DOM treats Max-Age=0 as expired only once the clock advances.
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.doesNotMatch(window.document.cookie, /_ga=|_gcl_au=/);
  assert.match(window.document.cookie, /essential=keep/);
  window.enkotechTrack('generate_lead', { source: 'test' });
  assert.equal(window.dataLayer.filter(item => item.event === 'generate_lead').length, 1);
  window.enkotechTrack('form_error', { source: 'test' });
  assert.ok(!window.dataLayer.some(item => item.event === 'form_error'));
  assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
});

const forms = [
  { page: 'Contact', id: 'contactForm', script: 'src/pages/Contact.astro', source: 'contact' },
  { page: 'Sites-web', id: 'quoteForm', script: 'src/scripts/configurator.ts', source: 'configurator' },
];

for (const { page, id, script, source } of forms) {
  for (const consent of ['default', 'reject', 'saved', 'accept']) {
    test(`${page}: only confirmed sends generate one lead with ${consent} consent`, async t => {
      const window = setup(t, `https://enkotech.be/${page}`);
      if (consent === 'saved') window.localStorage.setItem('enkotech-consent-v1', JSON.stringify({ analytics: false, marketing: false, expires: Date.now() + 60_000 }));
      runTagManager(window); run(window, 'src/scripts/privacy.ts');
      if (consent === 'reject' || consent === 'accept') window.document.querySelector(`[data-consent="${consent}"]`).click();
      run(window, script);
      const form = window.document.getElementById(id);
      const name = form.querySelector('[name="name"]');
      const email = form.querySelector('[name="email"]');
      const leads = () => window.dataLayer.filter(item => item.event === 'generate_lead');
      let requests = 0;
      let finish;
      window.fetch = async () => { requests++; return new Promise(resolve => { finish = resolve; }); };
      const submit = () => form.dispatchEvent(new window.Event('submit', { cancelable: true }));

      name.value = '   '; email.value = 'client@localhost';
      form.querySelector('[name="message"]').value = 'Une demande de test';
      submit();
      assert.equal(requests, 0);
      assert.equal(leads().length, 0);
      for (const field of [name, email]) {
        assert.equal(field.getAttribute('aria-invalid'), 'true');
        assert.equal(window.document.getElementById(field.getAttribute('aria-describedby')).hidden, false);
      }
      assert.match(name.validationMessage, /renseigner votre nom/);
      assert.match(email.validationMessage, /adresse email valide/);
      name.value = 'Élodie D’Haene'; email.value = 'client@example.test';
      for (const field of [name, email]) field.dispatchEvent(new window.Event('input', { bubbles: true }));
      assert.equal(name.hasAttribute('aria-invalid'), false);
      assert.equal(email.hasAttribute('aria-invalid'), false);
      assert.equal(form.querySelector('[data-field-error="email"]').hidden, true);

      submit();
      assert.equal(requests, 1);
      assert.equal(leads().length, 0, 'pending requests are not leads');
      finish(new Response(JSON.stringify({ error: 'Veuillez vérifier votre adresse email.', fieldErrors: { email: 'Veuillez vérifier votre adresse email.' } }), { status: 400 }));
      await new Promise(setImmediate);
      assert.equal(leads().length, 0, 'server validation failures are not leads');
      assert.equal(email.getAttribute('aria-invalid'), 'true');
      assert.match(form.querySelector('[data-field-error="email"]').textContent, /vérifier votre adresse email/);
      assert.equal(window.document.activeElement, email);

      email.dispatchEvent(new window.Event('input', { bubbles: true }));
      window.fetch = async () => { throw new Error('Erreur réseau'); };
      submit(); await new Promise(setImmediate);
      assert.equal(leads().length, 0, 'network failures are not leads');
      window.fetch = async () => new Response(JSON.stringify({ ok: true }));
      submit(); await new Promise(setImmediate);
      assert.equal(leads().length, 1);
      assert.equal(leads()[0].source, source);
      assert.ok(!Object.hasOwn(leads()[0], 'name'));
      assert.ok(!Object.hasOwn(leads()[0], 'email'));
      assert.ok(!Object.hasOwn(leads()[0], 'message'));
      if (consent !== 'accept') assert.deepEqual({ ...lastConsent(window) }, deniedConsent);
    });
  }

  test(`${page}: native invalid fields and blur show errors, reset clears them`, t => {
    const window = setup(t, `https://enkotech.be/${page}`);
    run(window, script);
    const form = window.document.getElementById(id);
    const name = form.querySelector('[name="name"]');
    const email = form.querySelector('[name="email"]');
    form.checkValidity();
    assert.equal(form.querySelector('[data-field-error="name"]').hidden, false);
    assert.match(form.querySelector('[data-field-error="email"]').textContent, /renseigner votre adresse email/);
    name.value = '   '; name.dispatchEvent(new window.Event('blur'));
    assert.match(name.validationMessage, /renseigner votre nom/);
    form.reset();
    for (const field of [name, email]) {
      assert.equal(field.hasAttribute('aria-invalid'), false);
      assert.equal(field.validity.customError, false);
    }
    assert.equal(form.querySelector('[data-field-error="name"]').hidden, true);
    assert.equal(form.querySelector('[data-field-error="email"]').hidden, true);
  });
}
test('built pages have working internal targets, metadata and native POST forms', t => {
  const all = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? all(join(dir, entry.name)) : [join(dir, entry.name)]);
  const pages = all('dist').filter(file => file.endsWith('.html'));
  assert.ok(pages.length >= 14);
  for (const file of pages) {
    const window = new Window({ url: 'https://enkotech.be', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
    t.after(() => window.happyDOM.close());
    window.document.write(readFileSync(file, 'utf8')); const document = window.document;
    assert.equal(document.querySelectorAll('h1').length, 1, file);
    assert.ok(document.querySelector('link[rel="canonical"]'), file);
    assert.ok(document.querySelector('meta[property="og:image"]'), file);
    assert.ok(document.querySelector('script[type="application/ld+json"]'), file);
    assert.equal(document.head.querySelectorAll('script[data-google-tag-manager]').length, 1, file);
    assert.equal(document.querySelectorAll('script[src*="googletagmanager"]').length, 0, file);
    for (const form of document.querySelectorAll('form')) { assert.equal(form.method, 'post'); assert.ok(form.getAttribute('action')); }
    for (const img of document.querySelectorAll('img')) { assert.ok(img.hasAttribute('alt')); assert.ok(img.hasAttribute('width')); assert.ok(img.hasAttribute('height')); }
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      const url = new URL(link.href); const path = decodeURIComponent(url.pathname);
      if (path.startsWith('/.netlify/')) continue;
      const target = join('dist', path, path.endsWith('.html') ? '' : 'index.html');
      assert.ok(existsSync(target), `${file}: broken link ${path}`);
      if (url.hash && path !== '/') {
        const targetHtml = readFileSync(target, 'utf8');
        assert.ok(targetHtml.includes(`id="${url.hash.slice(1)}"`), `${file}: broken fragment ${url.hash}`);
      }
    }
  }
  const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
  assert.ok(!sitemap.includes('404')); assert.ok(!sitemap.includes('event-flow')); assert.ok(sitemap.includes('moment-d-art'));
});
