// SEO metadata helpers for docs pages: unique context-aware titles, indexable-only hreflang clusters, and schema.org JSON-LD.
import { menuEntryDir, menuEntryTitle } from './chrome.mjs';

/** Deprecated sections kept live temporarily until 301 redirects cut over; excluded from sitemap, llms.txt, and site search (without adding noindex so PageRank transfers cleanly on 301). */
export const DEPRECATED_SECTIONS = new Set(['core', 'getting-started']);

/** True for deprecated pages (by front matter `deprecated: true` or legacy section fallback), never for the docs home page (`index`, which still hangs off `getting-started.extra` until cutover). */
export const isDeprecatedPage = page => Boolean(page && page.key !== 'index' && (page.deprecated || DEPRECATED_SECTIONS.has(page.section)));

const titleCache = new WeakMap();

/**
 * Computes concise, unique document and OpenGraph titles for every non-placeholder page in a language.
 * - Docs home (`index`) uses `siteTitle` once instead of repeating it.
 * - Regular pages default to `<page.title> - <app or section> - <siteTitle>`.
 * - Only when two live pages share the same default title do we inject the distinguishing trail segment(s),
 *   skipping segments shared by every page in the colliding group (e.g. "Extensions") so titles stay short.
 */
function buildTitleMap(site, lang) {
  let perLang = titleCache.get(site);
  if (!perLang) {
    perLang = new Map();
    titleCache.set(site, perLang);
  }
  if (perLang.has(lang)) return perLang.get(lang);

  const { config } = site;
  const siteTitle = config.siteTitle(lang);
  const sectionById = new Map(site.sections(lang).map(s => [s.id, s]));
  const pages = site.pages.filter(p => p.lang === lang && !p.placeholder);

  const entries = pages.map(page => {
    const section = sectionById.get(page.section);
    const app = menuEntryTitle(site, { lang, sectionId: page.section, pageKey: page.key });
    const topLabel = app || (section && section.id !== config.sections[0].id ? section.title : '');
    const active = !isDeprecatedPage(page);
    return {
      page,
      topLabel,
      active,
      extra: [],
    };
  });

  const formatParts = (entry) => {
    if (entry.page.key === 'index') return { docTitle: siteTitle, ogTitle: siteTitle };
    const parts = [entry.page.title];
    for (const item of entry.extra) {
      if (item && !parts.includes(item) && item !== entry.topLabel && item !== siteTitle) parts.push(item);
    }
    if (entry.topLabel && !parts.includes(entry.topLabel) && entry.topLabel !== siteTitle) parts.push(entry.topLabel);
    const ogTitle = parts.join(' - ');
    const docTitle = parts.includes(siteTitle) ? ogTitle : `${ogTitle} - ${siteTitle}`;
    return { docTitle, ogTitle };
  };

  // Resolve collisions among active (non-deprecated) pages first, then among deprecated pages separately
  // so legacy /core/ pages never bloat active /develop/ titles.
  for (const activeFlag of [true, false]) {
    const groupEntries = entries.filter(e => e.active === activeFlag);
    for (let pass = 0; pass < 4; pass++) {
      const buckets = new Map();
      for (const entry of groupEntries) {
        const key = formatParts(entry).docTitle;
        const list = buckets.get(key) ?? [];
        list.push(entry);
        buckets.set(key, list);
      }
      let changed = false;
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        // Find trail labels that are identical across every page in this collision bucket (they do not disambiguate).
        const commonTrail = new Set(list[0].page.trail);
        for (const e of list.slice(1)) {
          const s = new Set(e.page.trail);
          for (const item of [...commonTrail]) {
            if (!s.has(item)) commonTrail.delete(item);
          }
        }
        for (const entry of list) {
          const candidates = [...entry.page.trail].reverse().filter(
            item => !entry.extra.includes(item) && item !== entry.page.title && item !== entry.topLabel && item !== siteTitle,
          );
          // Prefer a trail item that actually differs across the colliding pages; fall back to any remaining trail item.
          const pick = candidates.find(item => !commonTrail.has(item)) ?? candidates[0];
          if (pick) {
            entry.extra.push(pick);
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
  }

  const result = new Map(entries.map(e => [e.page.key, formatParts(e)]));
  perLang.set(lang, result);
  return result;
}

/**
 * Returns `{ docTitle, ogTitle }` for a page.
 * For placeholder or non-page views (like 404), falls back cleanly without repeating `siteTitle`.
 */
export function seoTitle(site, { lang, key, fallbackTitle }) {
  const siteTitle = site.config.siteTitle(lang);
  if (key) {
    const hit = buildTitleMap(site, lang).get(key);
    if (hit) return hit;
  }
  const t = fallbackTitle || siteTitle;
  return {
    docTitle: t === siteTitle ? siteTitle : `${t} - ${siteTitle}`,
    ogTitle: t,
  };
}

/**
 * Returns indexable hreflang alternates for a page, matching `sitemap-0.xml`.
 * - Placeholder (`noindex`) pages emit no alternates and are omitted from other locales' alternate lists.
 */
export function seoAlternates(site, { key, noindex = false }) {
  if (!key || noindex) return { alternates: [], xDefault: null };
  const { config } = site;
  const alternates = config.languages
    .filter(l => {
      const p = site.page(l.code, key);
      return Boolean(p && !p.placeholder);
    })
    .map(l => ({ hreflang: l.hreflang, href: site.absolute(site.urlOf(l.code, key)) }));
  const defaultPage = site.page(config.defaultLanguage.code, key);
  const xDefault = defaultPage && !defaultPage.placeholder
    ? site.absolute(site.urlOf(config.defaultLanguage.code, key))
    : null;
  return { alternates, xDefault };
}

/**
 * Returns a schema.org JSON-LD string (`WebSite` on home, `BreadcrumbList` + `TechArticle` on doc pages),
 * or `null` for `noindex` / non-page routes. Escapes `<` to prevent `</script>` breakout.
 */
export function seoJsonLd(site, { lang, key, title, description, home = false, noindex = false }) {
  if (!key || noindex) return null;
  const page = site.page(lang, key);
  if (!page || page.placeholder) return null;

  const { config } = site;
  const langConfig = config.byCode[lang];
  const siteTitle = config.siteTitle(lang);
  const homeUrl = site.absolute(site.urlOf(lang, 'index'));
  const canonical = site.absolute(site.urlOf(lang, key));
  const publisher = {
    '@type': 'Organization',
    name: 'NocoBase',
    url: langConfig.website,
  };

  let payload;
  if (home || key === 'index') {
    payload = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteTitle,
      url: homeUrl,
      inLanguage: langConfig.hreflang,
      description: description || title || siteTitle,
      publisher,
    };
  } else {
    const section = site.sections(lang).find(s => s.id === page.section);
    const appDir = menuEntryDir(site, { sectionId: page.section, pageKey: key });
    const appTitle = menuEntryTitle(site, { lang, sectionId: page.section, pageKey: key });

    // Only emit breadcrumb entries that map to real navigable URLs (never non-page folder headings).
    const crumbs = [{ name: siteTitle, item: homeUrl }];
    const pushCrumb = (name, url) => {
      if (!name || !url || crumbs.some(c => c.item === url)) return;
      crumbs.push({ name, item: url });
    };

    if (appDir && appTitle) {
      const appHomeKey = `${appDir}index`;
      if (site.page(lang, appHomeKey)) pushCrumb(appTitle, site.absolute(site.urlOf(lang, appHomeKey)));
    } else if (section && section.id !== config.sections[0].id && section.home && site.page(lang, section.home)) {
      pushCrumb(section.title, site.absolute(site.urlOf(lang, section.home)));
    }
    pushCrumb(page.title, canonical);

    const breadcrumbList = {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: c.name,
        item: c.item,
      })),
    };

    const article = {
      '@type': 'TechArticle',
      headline: page.title,
      description: description || page.metaDescription || page.title,
      url: canonical,
      inLanguage: langConfig.hreflang,
      isPartOf: {
        '@type': 'WebSite',
        name: siteTitle,
        url: homeUrl,
      },
      publisher,
    };

    payload = {
      '@context': 'https://schema.org',
      '@graph': [breadcrumbList, article],
    };
  }

  return JSON.stringify(payload).replaceAll('<', '\\u003c');
}
