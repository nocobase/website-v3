import { expect, test } from 'vitest';
import { getSite } from './site.mjs';
import { isDeprecatedPage, seoAlternates, seoJsonLd, seoTitle } from './seo.mjs';

const site = getSite();

test('home page title is not duplicated with siteTitle', () => {
  expect(seoTitle(site, { lang: 'en', key: 'index', fallbackTitle: 'NocoBase 3 Docs' })).toEqual({
    docTitle: 'NocoBase 3 Docs',
    ogTitle: 'NocoBase 3 Docs',
  });
  expect(seoTitle(site, { lang: 'zh-CN', key: 'index', fallbackTitle: 'NocoBase 3 文档' })).toEqual({
    docTitle: 'NocoBase 3 文档',
    ogTitle: 'NocoBase 3 文档',
  });
});

test('every active non-placeholder page in every configured language has a unique document title', () => {
  for (const lang of site.config.languages.map(l => l.code)) {
    const activePages = site.pages.filter(p => p.lang === lang && !p.placeholder && !isDeprecatedPage(p));
    const seen = new Map();
    const dups = [];
    for (const p of activePages) {
      const { docTitle } = seoTitle(site, { lang, key: p.key, fallbackTitle: p.title });
      if (seen.has(docTitle)) dups.push([docTitle, seen.get(docTitle), p.key]);
      else seen.set(docTitle, p.key);
    }
    expect(dups, `duplicate titles in ${lang}`).toEqual([]);
  }
});

test('disambiguates colliding develop titles concisely without redundant shared trail labels', () => {
  const srvCfg = seoTitle(site, { lang: 'en', key: 'develop/app/server/configuration' }).docTitle;
  const cliCfg = seoTitle(site, { lang: 'en', key: 'develop/app/client/configuration' }).docTitle;
  const opsCfg = seoTitle(site, { lang: 'en', key: 'manual/operations/configuration' }).docTitle;
  expect(new Set([srvCfg, cliCfg, opsCfg]).size).toBe(3);
  expect(srvCfg).toBe('Configuration - Server - Develop - NocoBase 3 Docs');
  expect(cliCfg).toBe('Configuration - Client - Develop - NocoBase 3 Docs');
  expect(opsCfg).toBe('Configuration - Manual - NocoBase 3 Docs');

  const pluginSrv = seoTitle(site, { lang: 'en', key: 'develop/plugins/extensions/server' }).docTitle;
  const portalSrv = seoTitle(site, { lang: 'en', key: 'develop/portal/extensions/server' }).docTitle;
  expect(pluginSrv).toBe('Server extensions - Developing plugins - Develop - NocoBase 3 Docs');
  expect(portalSrv).toBe('Server extensions - Developing portals - Develop - NocoBase 3 Docs');

  const refCfg = seoTitle(site, { lang: 'en', key: 'develop/reference/configuration' }).docTitle;
  const studioCfg = seoTitle(site, { lang: 'en', key: 'studio/reference/config' }).docTitle;
  expect(refCfg).toBe('Configuration reference - Develop - NocoBase 3 Docs');
  expect(studioCfg).toBe('Configuration reference - Studio - NocoBase 3 Docs');
});

test('hreflang alternates exclude placeholder (noindex) locales and omit clusters on noindex pages', () => {
  const key = 'develop/app/server/routes';
  const expectedLangs = site.config.languages
    .filter(l => {
      const p = site.page(l.code, key);
      return Boolean(p && !p.placeholder);
    })
    .map(l => l.hreflang);
  const live = seoAlternates(site, { key, noindex: false });
  expect(live.alternates.map(a => a.hreflang)).toEqual(expectedLangs);
  expect(live.xDefault).toBe('https://docs.nocobase.com/develop/app/server/routes/');

  // Also test on a page with placeholder locales (core/index stays placeholder in de/fr/id/vi)
  const coreLive = seoAlternates(site, { key: 'core/index', noindex: false });
  expect(coreLive.alternates.map(a => a.hreflang)).toEqual(['en', 'zh-CN', 'ja-JP']);

  const placeholder = seoAlternates(site, { key, noindex: true });
  expect(placeholder).toEqual({ alternates: [], xDefault: null });
});

test('JSON-LD emits WebSite on home, BreadcrumbList + TechArticle on doc pages, and null on noindex pages', () => {
  const homeLd = JSON.parse(seoJsonLd(site, { lang: 'en', key: 'index', title: 'NocoBase 3 Docs', description: 'Docs', home: true, noindex: false }));
  expect(homeLd['@type']).toBe('WebSite');
  expect(homeLd.url).toBe('https://docs.nocobase.com/');

  const pageLd = JSON.parse(seoJsonLd(site, { lang: 'en', key: 'develop/app/server/routes', title: 'Routes', description: 'Build routes', home: false, noindex: false }));
  expect(pageLd['@graph']).toHaveLength(2);
  const [bc, article] = pageLd['@graph'];
  expect(bc['@type']).toBe('BreadcrumbList');
  expect(bc.itemListElement.map(i => i.item)).toEqual([
    'https://docs.nocobase.com/',
    'https://docs.nocobase.com/develop/',
    'https://docs.nocobase.com/develop/app/server/routes/',
  ]);
  expect(article['@type']).toBe('TechArticle');
  expect(article.headline).toBe('Routes');
  expect(article.url).toBe('https://docs.nocobase.com/develop/app/server/routes/');

  const appLd = JSON.parse(seoJsonLd(site, { lang: 'en', key: 'apps/itam/customization', title: 'Common customisations', home: false, noindex: false }));
  expect(appLd['@graph'][0].itemListElement.map(i => i.item)).toEqual([
    'https://docs.nocobase.com/',
    'https://docs.nocobase.com/apps/itam/',
    'https://docs.nocobase.com/apps/itam/customization/',
  ]);

  expect(seoJsonLd(site, { lang: 'de-DE', key: 'develop/app/server/routes', title: 'Routes', noindex: true })).toBeNull();
});

test('docs home page (index) is never treated as deprecated even while attached to getting-started', () => {
  expect(isDeprecatedPage(site.page('en', 'index'))).toBe(false);
  expect(isDeprecatedPage(site.page('zh-CN', 'index'))).toBe(false);
  expect(isDeprecatedPage(site.page('en', 'getting-started/what-is-nocobase'))).toBe(true);
  expect(isDeprecatedPage(site.page('en', 'core/index'))).toBe(true);
  expect(isDeprecatedPage(site.page('en', 'guides/build-reliable-enterprise-apps'))).toBe(true);
  expect(isDeprecatedPage(site.page('en', 'develop/index'))).toBe(false);
});

test('deprecated sections (guides, getting-started, core) are marked deprecated across all configured languages', () => {
  const deprecatedDirs = ['guides/', 'getting-started/', 'core/'];
  for (const page of site.pages) {
    if (page.key === 'index') expect(page.deprecated, `${page.relPath} home must not be deprecated`).toBe(false);
    else if (deprecatedDirs.some(prefix => page.key.startsWith(prefix))) {
      expect(page.deprecated, `${page.relPath} deprecated flag`).toBe(true);
    }
  }
});
