import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { expect, test } from 'vitest';
import siteFiles, { llmsTxt, markdownCopy, robotsTxt } from './integration.mjs';

test('robots.txt points at the sitemap index of the site', () => {
  assert.equal(robotsTxt({ site: 'https://www.nocobase.com/' }), 'User-agent: *\nAllow: /\n\nSitemap: https://www.nocobase.com/sitemap-index.xml\n');
  assert.equal(robotsTxt({ site: 'https://x.test', sitemap: '/s.xml', disallow: ['/api/'] }), 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://x.test/s.xml\n');
});

test('the integration writes robots.txt into the build output and nothing else', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-files-'));
  const integration = siteFiles({ robots: { sitemap: 'sitemap-index.xml' } });
  const logger = { info() {} };
  integration.hooks['astro:config:done']({ config: { site: 'https://www.nocobase.com' } });
  integration.hooks['astro:build:done']({ dir: pathToFileURL(dir + '/'), logger });
  assert.match(readFileSync(join(dir, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/www\.nocobase\.com\/sitemap-index\.xml/);
});

test('without any option no file is written', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-files-'));
  const integration = siteFiles({});
  integration.hooks['astro:config:done']({ config: { site: 'https://x.test' } });
  integration.hooks['astro:build:done']({ dir: pathToFileURL(dir + '/'), logger: { info() {} } });
  expect(readdirSync(dir)).toEqual([]);
});

test('llms.txt lists the pages by section and group and links to the .md copies', () => {
  const text = llmsTxt({
    title: 'Docs', summary: 'Everything.',
    sections: [
      { title: 'Start', groups: [{ pages: [{ title: 'Home', path: '/index.md' }] }, { title: 'Basics', pages: [{ title: 'A', description: 'About A', path: '/a.md' }] }] },
    ],
  }, 'https://x.test/');
  assert.equal(text, ['# Docs', '', '> Everything.', '', '## Start', '', '- [Home](https://x.test/index.md)', '', '### Basics', '', '- [A](https://x.test/a.md): About A', ''].join('\n'));
  assert.match(llmsTxt({ title: 'T', sections: [] }, 'https://x.test'), /^# T\n\n> T\n/);
});

test('a markdown copy has the title, the quoted description and the trimmed body', () => {
  assert.equal(markdownCopy({ title: 'T', description: 'D', body: '\nBody\n\n' }), '# T\n\n> D\n\nBody\n');
  assert.equal(markdownCopy({ title: 'T', body: 'B' }), '# T\n\nB\n');
});

test('the integration writes llms.txt files and .md copies, from arrays or functions, into nested directories', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-files-'));
  const integration = siteFiles({
    llms: [{ path: 'zh-CN/llms.txt', title: 'Z', sections: [] }],
    markdownCopies: () => [{ path: 'core/index.md', title: 'Core', body: 'Hi' }],
  });
  integration.hooks['astro:config:done']({ config: { site: 'https://x.test' } });
  integration.hooks['astro:build:done']({ dir: pathToFileURL(dir + '/'), logger: { info() {} } });
  assert.match(readFileSync(join(dir, 'zh-CN/llms.txt'), 'utf8'), /^# Z/);
  assert.equal(readFileSync(join(dir, 'core/index.md'), 'utf8'), '# Core\n\nHi\n');
});

test('Analytics.astro inline script parses cleanly and sends GA4 page_view and cta_click on allowed hosts', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const src = readFileSync(join(here, 'Analytics.astro'), 'utf8');
  const m = src.match(/String\.raw`([\s\S]*?)`;/);
  assert.ok(m, 'Analytics.astro must render boot script via String.raw so regex escapes survive');
  const rendered = m[1]
    .replace('${JSON.stringify(allowedHosts)}', JSON.stringify(['www.nocobase.com', 'docs.nocobase.com']))
    .replace("${JSON.stringify(siteApp || '')}", JSON.stringify('homepage'))
    .replace('${JSON.stringify(siteVersion)}', JSON.stringify('v3'))
    .replace("${JSON.stringify(ga4 || '')}", JSON.stringify('G-TEST123'))
    .replace("${JSON.stringify(clarity || '')}", JSON.stringify(''));
  // Fails fast if any regex or string escape inside the template literal breaks JS parsing.
  new vm.Script(rendered);
  const appended = [];
  const listeners = {};
  const timers = [];
  const winListeners = {};
  let cookieJar = '_ga=GA1.2.123456789.987654321';
  const win = {
    location: { hostname: 'www.nocobase.com', pathname: '/en/pricing', search: '?utm_source=chatgpt&utm_medium=referral', href: 'https://www.nocobase.com/en/pricing?utm_source=chatgpt&utm_medium=referral', protocol: 'https:' },
    navigator: { userAgent: 'Mozilla/5.0', languages: ['en-US'] },
    screen: { width: 1920, height: 1080 },
    innerHeight: 900,
    scrollY: 1200,
    addEventListener: (ev, fn) => { winListeners[ev] = fn; },
  };
  const doc = {
    get cookie() { return cookieJar; },
    set cookie(v) {
      const pair = String(v).split(';')[0];
      const eq = pair.indexOf('=');
      if (eq < 0) return;
      const name = pair.slice(0, eq).trim();
      const parts = cookieJar.split(';').map((x) => x.trim()).filter(Boolean).filter((x) => !x.startsWith(name + '='));
      parts.push(pair.trim());
      cookieJar = parts.join('; ');
    },
    referrer: '',
    documentElement: { lang: 'en', scrollHeight: 2000, clientHeight: 900, scrollTop: 1200 },
    body: { scrollHeight: 2000 },
    visibilityState: 'visible',
    title: 'Pricing',
    head: { appendChild: (el) => appended.push(el) },
    createElement: (tag) => ({ tag }),
    addEventListener: (ev, fn) => { listeners[ev] = fn; },
  };
  vm.runInContext(
    rendered,
    vm.createContext({
      window: win,
      document: doc,
      location: win.location,
      navigator: win.navigator,
      screen: win.screen,
      setInterval: (fn) => { timers.push(fn); return 1; },
      URL,
      URLSearchParams,
      Math,
      Date,
      Object,
      Array,
      String,
      JSON,
      encodeURIComponent,
      decodeURIComponent,
    }),
  );
  assert.equal(typeof win.nbTrack, 'function');
  assert.equal(typeof win.nbAttr, 'function');
  assert.equal(typeof win.nbConsultCode, 'function');
  const code = win.nbConsultCode();
  assert.match(code, /^\d{6}$/);
  assert.equal(win.nbConsultCode(), code);
  const attr = win.nbAttr();
  assert.equal(attr.consult_code, code);
  assert.equal(attr.first_source, 'chatgpt');
  assert.equal(attr.first_medium, 'referral');
  assert.equal(attr.first_version, 'v3');
  assert.equal(attr.ga_client_id, '123456789.987654321');
  assert.equal(appended.length, 1);
  assert.match(appended[0].src, /gtag\/js\?id=G-TEST123$/);
  const events = win.dataLayer.map((e) => Array.from(e));
  assert.ok(events.some((e) => e[0] === 'event' && e[1] === 'page_view' && e[2].site_version === 'v3' && e[2].first_source === 'chatgpt'));
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://github.com/nocobase/nocobase' : null), textContent: 'GitHub' }) } });
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://demo.nocobase.com/new' : null), textContent: 'Live Demo' }) } });
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://solutions.nocobase.com/crm/' : null), textContent: 'Open Demo' }) } });
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://docs.nocobase.com/studio/setup/install/' : null), textContent: 'Install Studio' }) } });
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://forum.nocobase.com/' : null), textContent: 'Forum' }) } });
  listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? 'https://nocode.nocobase.com/' : null), textContent: 'NocoBase 2' }) } });
  for (let i = 0; i < 6; i++) timers[0]();
  const after = win.dataLayer.map((e) => Array.from(e));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'github'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'demo_launch' && e[2].demo_url === 'https://demo.nocobase.com/new'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'demo' && e[2].cta_href === 'https://demo.nocobase.com/new'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'solution_demo_open' && e[2].solution_app === 'crm' && e[2].demo_url === 'https://solutions.nocobase.com/crm/'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'solution_demo' && e[2].cta_href === 'https://solutions.nocobase.com/crm/'));
  assert.ok(!after.some((e) => e[0] === 'event' && e[1] === 'demo_launch' && e[2].demo_url === 'https://solutions.nocobase.com/crm/'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'docs'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'forum'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'cta_click' && e[2].cta_id === 'nocode_v2'));
  assert.ok(after.some((e) => e[0] === 'event' && e[1] === 'engaged_read' && e[2].read_sec === 30 && e[2].max_scroll >= 50));
  assert.ok(win.nbAttr().milestones.includes('er'));
  assert.ok(win.nbAttr().milestones.includes('dm'));
  assert.ok(win.nbAttr().milestones.includes('so'));
  win.nbTrack('email_contact_click', { consult_code: code, email_to: 'hello@nocobase.com' });
  const finalAttr = win.nbAttr();
  assert.ok(finalAttr.milestones.includes('ec'));
  assert.equal('journey' in finalAttr, false);
  assert.equal(typeof win.nbJourney, 'function');
  const journey = win.nbJourney();
  assert.deepEqual(
    Array.from(journey, (step) => [step.path, step.event]),
    [
      ['/en/pricing', 'page_view'],
      ['/en/pricing', 'demo_launch'],
      ['/en/pricing', 'solution_demo_open'],
      ['/en/pricing', 'email_contact_click'],
    ],
  );
  assert.ok(Array.from(journey).every((step) => typeof step.ts === 'number' && step.ts > 0));
});
