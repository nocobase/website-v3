// The props of the shared Header and Footer for a docs page. Text goes to the components as HTML, so everything from the config is escaped here.
import { githubStars } from '@nocobase/site-shared/config';

export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * @param site the site model (lib/site.mjs)
 * @param {{ lang: string, sectionId?: string, pageKey?: string, stars?: string }} page pageKey: the page the language menu keeps; omitted, the menu goes to each language's home
 */
export function headerProps(site, { lang, sectionId, pageKey, stars = githubStars() }) {
  const { config } = site;
  const l = config.byCode[lang];
  const ui = l.ui;
  const home = site.urlOf(lang, 'index');
  const tabs = config.sections.filter(s => s.showInNav !== false).map(s => ({ title: config.sectionTitle(s, lang), href: site.urlOf(lang, s.home), active: s.id === sectionId, items: s.menu && menuItems(site, s, lang, pageKey) }));
  return {
    logo: { href: home, src: config.site.logo.src, alt: config.site.logo.alt, width: config.site.logo.width, height: config.site.logo.height },
    version: {
      label: '3',
      ariaLabel: 'NocoBase 3',
      items: [
        { href: home, icon: 'check', title: 'NocoBase 3', tag: escapeHtml(ui.version.current), kind: 'cur', desc: escapeHtml(ui.version.currentDesc) },
        { href: config.nav.versionSwitch, icon: 'mouse-pointer-click', title: 'NocoBase 2', arrow: true, external: true, kind: 'ext', desc: escapeHtml(ui.version.v2Desc) },
      ],
    },
    menu: tabs.map(t => ({ label: escapeHtml(t.title), href: t.href, active: t.active, ...(t.items ? { items: t.items } : {}) })),
    mobile: [
      ...tabs.map(t => (t.items
        // A dropdown is a group on phones: its pages, and the entries not available yet with their label.
        ? { label: escapeHtml(t.title), items: t.items.filter(i => !i.sep).map(i => ({ href: i.href, label: i.title, ...(i.soon ? { small: i.soon } : {}), active: i.active })) }
        : { label: escapeHtml(t.title), href: t.href, active: t.active })),
      { href: l.website, label: escapeHtml(ui.website), small: '↗', external: true },
      { href: config.nav.github, label: 'GitHub', small: stars, external: true },
    ],
    languages: config.languages.map(x => ({
      code: x.code, name: x.label, html: x.hreflang, current: x.code === lang,
      url: pageKey && site.page(x.code, pageKey) ? site.urlOf(x.code, pageKey) : site.urlOf(x.code, 'index'),
    })),
    links: [
      { href: config.nav.github, icon: 'github', label: stars, external: true },
      { href: l.website, label: `${escapeHtml(ui.website)} ↗`, external: true },
    ],
    labels: { menu: ui.menu, language: ui.language, primary: ui.sections },
    search: { label: ui.search.label, placeholder: ui.search.placeholder, shortcut: ui.search.shortcut },
  };
}

const localized = (v, lang) => (typeof v === 'string' ? v : (v[lang] ?? Object.values(v)[0]));

// Whether a dropdown entry (DocsSection.menu) is current: the page shown is its page or, for a directory's index below
// the section's own directory, any page below that directory.
const covers = (section, it, pageKey) => {
  if (!it.page) return false;
  const dir = it.page.endsWith('/index') ? it.page.slice(0, -'index'.length) : null;
  return pageKey === it.page || Boolean(dir && dir !== `${section.dir}/` && pageKey?.startsWith(dir));
};

// A section's dropdown as the Header's items, the current one marked.
function menuItems(site, section, lang, pageKey) {
  const text = v => escapeHtml(localized(v, lang));
  return section.menu.items.map(it => {
    if (it.sep) return { sep: true, title: '' };
    const base = { ...(it.icon ? { icon: it.icon } : {}), title: text(it.title), ...(it.desc ? { desc: text(it.desc) } : {}) };
    if (it.soon) return { ...base, soon: text(section.menu.soon) };
    return { ...base, href: site.urlOf(lang, it.page), active: covers(section, it, pageKey) };
  });
}

/** The title (plain text) of the dropdown entry a page belongs to, for the page's crumb (Apps › NocoCRM › …); undefined outside a dropdown. */
// The directory of the dropdown entry (an app) the page belongs to, such as `apps/itam/`; undefined outside one.
export function menuEntryDir(site, { sectionId, pageKey }) {
  const section = site.config.sections.find(s => s.id === sectionId);
  const it = section?.menu?.items.find(x => !x.sep && !x.soon && covers(section, x, pageKey));
  return it?.page.endsWith('/index') ? it.page.slice(0, -'index'.length) : undefined;
}

// A section's sidebar tree kept to the pages below `dir` (one app's), groups and folders left out once empty.
export function scopeTree(nodes, dir) {
  if (!dir) return nodes;
  return nodes.flatMap(n => {
    if (n.type === 'page') return n.key.startsWith(dir) ? [n] : [];
    if (n.type === 'planned') return [];
    const children = scopeTree(n.children, dir);
    const link = n.link && n.link.key.startsWith(dir) ? n.link : undefined;
    return children.length || link ? [{ ...n, children, link }] : [];
  });
}

export function menuEntryTitle(site, { lang, sectionId, pageKey }) {
  const section = site.config.sections.find(s => s.id === sectionId);
  const it = section?.menu?.items.find(x => !x.sep && !x.soon && covers(section, x, pageKey));
  return it && localized(it.title, lang);
}

export function footerProps(site, { lang }) {
  const { config } = site;
  const l = config.byCode[lang];
  const f = l.ui.footer;
  const href = h => (/^https?:/.test(h) ? h : `${l.website}${h}`);
  return {
    logo: { src: config.site.logo.src, alt: config.site.logo.alt, width: config.site.logo.width, height: config.site.logo.height },
    tagline: escapeHtml(f.tagline),
    columns: f.columns.map(c => ({ title: escapeHtml(c.title), links: c.links.map(x => ({ href: href(x.href), label: escapeHtml(x.label), external: x.external })) })),
    copyright: escapeHtml(f.copyright),
  };
}
