import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import raw from '../../docs.config.ts';
import { headerProps, menuEntryDir, menuEntryTitle, scopeTree } from './chrome.mjs';
import { resolveConfig } from './config.mjs';
import { buildSite } from './site.mjs';

// A section with a `menu` (Apps) is a dropdown in the header: its pages and the entries not available yet, with the
// page shown marked current and the tab itself marked current inside the section.

const root = mkdtempSync(join(tmpdir(), 'docs-section-menu-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const config = resolveConfig(raw);

function site() {
  const write = (path, body) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
  };
  for (const lang of config.languages) {
    const prefix = lang.dir ? `${lang.dir}/` : '';
    for (const key of [...new Set([...config.sections.map(s => s.home), 'apps/crm/leads', 'apps/itam/index', 'apps/itam/devices', 'apps/support/index', 'apps/reach/index'])]) {
      write(`${prefix}${key}.md`, `---\ntitle: "Fixture ${lang.code} ${key}"\n---\n`);
    }
    for (const section of config.sections) {
      const path = section.home === 'index' ? '../index' : section.home.slice(section.dir.length + 1);
      write(`${prefix}${section.dir}/meta.json`, JSON.stringify({ pages: [
        { type: 'page', path },
        ...(section.id === 'apps'
          ? [
              { type: 'page', path: 'crm/leads' },
              { type: 'group', title: 'ITAM', pages: [{ type: 'page', path: 'itam/index' }, { type: 'page', path: 'itam/devices' }] },
              { type: 'page', path: 'support/index' },
              { type: 'page', path: 'reach/index' },
            ]
          : []),
      ] }));
    }
  }
  return buildSite({ config, contentDir: root });
}

test('the Apps tab is a dropdown of the apps, current within its section', () => {
  const docs = site();
  const header = headerProps(docs, { lang: 'zh-CN', sectionId: 'apps', pageKey: 'apps/crm/leads' });
  const apps = header.menu.find(m => m.label === '应用');
  expect(apps.active).toBe(true);
  expect(apps.items.map(i => (i.sep ? '—' : i.title))).toEqual(['NocoCRM', 'NocoITAM', 'NocoSupport', 'NocoReach']);
  const [crm, itam, support, reach] = apps.items;
  // A page below an app's directory marks the app current.
  expect(crm).toMatchObject({ href: '/zh-CN/apps/crm/', active: true });
  expect(itam).toMatchObject({ href: '/zh-CN/apps/itam/', active: false });
  expect(support).toMatchObject({ href: '/zh-CN/apps/support/', active: false });
  expect(reach).toMatchObject({ href: '/zh-CN/apps/reach/', active: false });
  // Phones list the same entries as a group, without the separator.
  expect(header.mobile.find(m => m.label === '应用').items.map(i => i.label)).toEqual(['NocoCRM', 'NocoITAM', 'NocoSupport', 'NocoReach']);

  // The tab opens the first app; elsewhere the tab and its entries are not current.
  expect(header.menu.find(m => m.label === '应用').href).toBe('/zh-CN/apps/crm/');
  const other = headerProps(docs, { lang: 'en', sectionId: 'develop', pageKey: 'develop/index' });
  const tab = other.menu.find(m => m.label === 'Apps');
  expect(tab.active).toBe(false);
  expect(tab.items.some(i => i.active)).toBe(false);
});

test('a page below an app names the app in its crumb', () => {
  const docs = site();
  expect(menuEntryTitle(docs, { lang: 'zh-CN', sectionId: 'apps', pageKey: 'apps/crm/leads' })).toBe('NocoCRM');
  expect(menuEntryTitle(docs, { lang: 'en', sectionId: 'develop', pageKey: 'develop/index' })).toBeUndefined();
});

test("an app's pages list only that app in the sidebar", () => {
  const docs = site();
  const section = docs.sections('zh-CN').find(s => s.id === 'apps');
  const keys = nodes => nodes.flatMap(n => (n.type === 'page' ? [n.key] : keys(n.children ?? [])));
  const dir = menuEntryDir(docs, { sectionId: 'apps', pageKey: 'apps/itam/devices' });
  expect(dir).toBe('apps/itam/');
  expect(keys(scopeTree(section.tree, dir))).toEqual(['apps/itam/index', 'apps/itam/devices']);
  expect(keys(scopeTree(section.tree, menuEntryDir(docs, { sectionId: 'apps', pageKey: 'apps/crm/leads' })))).not.toContain('apps/itam/devices');
  // Outside a dropdown entry the whole section is listed.
  expect(menuEntryDir(docs, { sectionId: 'develop', pageKey: 'develop/index' })).toBeUndefined();
});
