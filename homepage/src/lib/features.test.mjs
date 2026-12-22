import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { topics } from './features.mjs';
import { featurePages, highlights } from './feature-pages.mjs';
import { makeHref, navSpec } from './nav.mjs';
import { docLinksFor, rewrite } from './links.mjs';
import { details } from './feature-details.mjs';
import { readHome, readPage } from './pages.mjs';
import { Lingo, localize } from './html.mjs';
import { layouts, renderDrawn, screens } from '../../scripts/figs/features/product.mjs';
import { fillShots, place, shots } from '../../scripts/figs/shots.mjs';

test('desktop and mobile menus link to the same 20 topics and overview', () => {
  const { header } = navSpec('features/organization');
  const menu = header.menu[0];
  expect(menu.label).toBe('<t-zh>特性</t-zh><t-en>Features</t-en>');
  expect(menu.groups.map((g) => g.items.length)).toEqual([4, 4, 3, 2, 3, 4]);
  const desktop = [...menu.groups.flatMap((g) => g.items), ...menu.items];
  const mobile = header.mobile[0].items.filter((i) => i.href);
  const targets = featurePages().map((p) => p.id + '.html');
  expect(new Set(targets).size).toBe(21);
  for (const links of [desktop, mobile]) {
    expect(links.map((i) => i.href).sort()).toEqual(targets.sort());
    expect(links.filter((i) => i.active).map((i) => i.href)).toEqual(['features/organization.html']);
  }
});

test('homepage figures and links are expanded without a scroll script', () => {
  const home = readHome();
  expect(home.main).not.toContain('{{');
  expect(home.main).toContain('nb-film');
  expect(home.main).toMatch(/id="faq">\s*<div>\s*<div class="label"><b>FAQ<\/b>/);
  expect(home.main).toContain(highlights());
  expect(highlights().match(/class="nb-feature"/g)).toHaveLength(6);
  expect(home.after).toBe('');
  const order = ['start', 'customers', 'why', 'how', 'tools', 'studio', 'apps', 'faq', 'open'];
  expect([...home.main.matchAll(/<section [^>]*id="([^"]+)"/g)].map((m) => m[1])).toEqual(order);
});

test('the home poster is a frame of the film and defers a single localized film', () => {
  const { main } = readHome();
  const hero = main.slice(0, main.indexOf('</section>'));
  for (const [lang, track] of [['zh', 'zh'], ['zh-TW', 'zh'], ['en', 'en'], ['fr', 'en']]) {
    const content = localize(hero, new Lingo(lang, {}, {}, true));
    expect(content.match(/<video\b/g)).toHaveLength(1);
    expect(content).toContain('preload="none"');
    expect(content).toContain(`src="https://static-docs.nocobase.com/nocobase-3-${track}.mp4"`);
    expect(fillShots(content, lang)).toContain('data-shot="poster"');
    expect(content).toContain('class="nb-play"');
  }
  expect(main).toContain(place('studiorequest', 'panel'));
});

test('topic URLs are localized consistently in body and navigation', () => {
  const resolve = (name) => '/zh-CN/' + name + '/';
  for (const { href, id } of topics) {
    const path = '/zh-CN/features/' + id + '/';
    expect(makeHref(resolve, 'zh')(href)).toBe(path);
    expect(rewrite('<a href="' + href + '">', resolve)).toBe('<a href="' + path + '">');
  }
});

test('home separates installation from the demo and includes all eight standard questions', () => {
  const { main } = readHome();
  const hero = main.slice(0, main.indexOf('</section>'));
  expect(hero).toContain('command="show-modal" commandfor="qsCoreModal"');
  expect(hero).toContain('href="#video"');
  expect(hero).toContain('id="video"');
  expect(hero).not.toContain('<figcaption>');
  expect(main).not.toContain('Includes pre-releases');
  expect(hero).not.toContain('command="--copy"');
  expect(main.match(/<details>/g)).toHaveLength(8);
  expect(main).toContain('复杂通用能力很难从零做好');
});

test('How covers ready-made capabilities, handoffs and scaling in Why order', () => {
  const how = readHome().main.split('id="how">')[1].split('</section>')[0];
  expect(how.match(/<h2 /g)).toHaveLength(1);
  expect(how.match(/<h3><a href=/g)).toHaveLength(3);
  expect(how).toContain('href="features/agent-ready.html"');
  expect(how).toContain('href="features/plugins.html"');
  expect(how).toContain('href="features/multi-app.html"');
  expect(how).toContain('nocobase plugin eject users invite');
  expect(how.indexOf('AGENTS.md')).toBeGreaterThan(how.indexOf(highlights()));
  expect(how.indexOf('My Apps')).toBeGreaterThan(how.indexOf('AGENTS.md'));
});

test('How shows the department hierarchy, approval inbox and both application sign-in modes', () => {
  const how = readHome().main.split('id="how">')[1].split('</section>')[0];
  expect(how).toContain('cv-branches');
  expect(how).toContain('SO-2026-0418');
  expect(how).toContain('当前环节');
  expect(how).toContain('自有登录');
  expect(how).toContain('平台登录');
});

test('each feature page covers its scope, tells its stories and hands the work to a coding agent', () => {
  const pages = featurePages();
  expect(Object.keys(details).sort()).toEqual(topics.map((f) => f.id).sort());
  for (const f of topics) {
    const d = details[f.id],
      page = pages.find((p) => p.id === 'features/' + f.id);
    expect(page.main, f.id).not.toMatch(/undefined|\{\{|docs\.nocobase\.com\/core\/|NocoBase Core|比较版本|Compare editions/);
    expect(page.main).toContain('commandfor="qsCoreModal"');
    expect(d.specs.length, f.id).toBeGreaterThanOrEqual(6);
    expect(d.sections.length, f.id).toBeGreaterThanOrEqual(3);
    expect(d.sections.length, f.id).toBeLessThanOrEqual(6);
    expect(d.agent.lines.length, f.id).toBeGreaterThanOrEqual(4);
    expect(d.agent.lines.some(([kind]) => kind === 'skill'), f.id).toBe(true);
    expect(page.main).toMatch(/class="fx-specs c[34]"/);
    expect(page.main).toContain('class="fx-agent"');
    for (const { heading, body } of d.sections)
      for (const phrase of [...heading, ...body]) expect(page.main).toContain(phrase);
    expect(new Set(d.related).size).toBe(3);
    expect(d.related).not.toContain(f.id);
    for (const id of d.related) expect(page.main).toContain('href="features/' + id + '.html"');
    // Manual paths are relative to the manual; a leading slash points elsewhere in the docs.
    for (const [path, zh, en] of d.manual) {
      const url = (path.startsWith('/') ? path.slice(1) : 'manual/' + path) + '/';
      expect(zh && en, f.id + ' ' + path).toBeTruthy();
      expect(page.main).toContain('https://docs.nocobase.com/' + url);
      expect(docLinksFor('zh')(page.main)).toContain('https://docs.nocobase.com/zh-CN/' + url);
    }
    expect(d.question ?? d.options, f.id).toBeUndefined();
    expect(page.main).not.toContain('fx-example');
  }
});
test('Studio pairs company-wide delivery with quality, parallel work and shared memory', () => {
  const { main, meta } = readPage('studio');
  expect(main).not.toMatch(/\{\{|NocoBase Core|社区版|专业版|企业版|Editions|七个维度|Agent 自主推进/);
  expect(main).toContain(meta.desc_zh);
  expect(main).toContain(meta.desc_en);
  for (const heading of ['企业统一部署，支持全员开发与自动上线', '全流程把关质量', '24&nbsp;小时并行推进<wbr>多个项目和任务', '组织规范、知识与经验持续沉淀', '私有部署，按需采用'])
    expect(main).toContain(heading);
  expect(main).toContain('Studio 可按需采用');
  expect(main).toContain('href="https://docs.nocobase.com/studio/setup/"');
  expect(main).toMatch(/href="https:\/\/docs\.nocobase\.com\/studio\/"[^>]*><t-zh>详细了解/);
  for (const [first, ...rest] of [
    ['collab-request', 'collab-accept', 'collab-directory', 'collab-insights'],
    ['quality-workflows', 'quality-quality', 'quality-releases'],
    ['team-team', 'team-mobile'],
    ['memory-memory', 'memory-skills', 'memory-knowledge'],
  ]) {
    expect(main).toContain('aria-controls="' + first + '" aria-pressed="true"');
    for (const id of rest) expect(main).toContain('aria-controls="' + id + '" aria-pressed="false"');
    for (const id of [first, ...rest]) expect(main).toContain('id="' + id + '"');
  }
  expect(main.match(/data-place="studio\w+:\w+"/g)).toHaveLength(13);
  expect(main.match(/class="ss-row"/g)).toHaveLength(4);
  expect(main).not.toContain('ss-checks');
});


test('every section shows its own product view, in a fixed shape', () => {
  const pages = featurePages();
  expect(Object.keys(layouts).sort()).toEqual(topics.map((t) => t.id).sort());
  const seen = new Set();
  for (const { id } of topics) {
    const { main } = pages.find((p) => p.id === 'features/' + id);
    const views = [...main.matchAll(/data-(?:place|drawn)="([a-z]+)/g)].map((m) => m[1]);
    expect(views, id).toEqual(layouts[id].flat());
    expect(views.length, id).toBeGreaterThanOrEqual(4);
    for (const key of views) {
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
    const rows = main.split(/<div (?:data-fx-group )?class="fx-row">/).slice(1);
    const sections = layouts[id].slice(1).filter((g) => g.length);
    expect(rows).toHaveLength(sections.length);
    sections.forEach((views, n) => {
      const copy = rows[n].split('<div class="fx-ui">')[0];
      expect(copy.match(/<h2>/g)).toHaveLength(1);
      // A row with several views puts its switch in the copy, above the illustration.
      expect(copy.includes('class="fx-switch"'), id + ' row ' + n).toBe(views.length > 1);
    });
    for (const lang of ['zh', 'en']) {
      const html = fillShots(renderDrawn(main, lang), lang);
      expect(html, id).not.toMatch(/data-place|undefined|127\.0\.0\.1|localhost|\/Users\//);
      expect(html.match(/data-shot="|data-drawn="/g)).toHaveLength(views.length);
    }
  }
  expect([...seen].sort()).toEqual(Object.keys(screens).sort());
});

test('every product screen has a page in both languages, free of scripts, requests and local addresses', () => {
  const dir = new URL('../../public/ui/', import.meta.url);
  const pages = readdirSync(dir).filter((f) => f.endsWith('.html'));
  const used = new Set();
  for (const [id, s] of Object.entries(shots)) {
    expect(s.alt.zh && s.alt.en, id).toBeTruthy();
    // Window and panel shapes stay the same everywhere, so figures line up from page to page.
    if (!['poster', 'studiomobile'].includes(id)) expect([1.6, 1.5], id).toContain(s.clip[2] / s.clip[3]);
    for (const key of ['zh', 'en']) {
      expect(pages, id + ' ' + key).toContain(s[key]);
      used.add(s[key]);
    }
  }
  for (const f of pages) {
    const html = readFileSync(new URL(f, dir), 'utf8');
    for (const [, src] of html.matchAll(/<iframe src="([^"]+)"/g)) used.add(src);
    expect(html, f).toContain('<meta name="robots" content="noindex">');
    expect(html.match(/<script/g), f).toHaveLength(1);
    expect(html, f).not.toMatch(/ src="(?:https?:)?\/\/|localhost|\/home\//);
  }
  expect(pages.filter((f) => !used.has(f))).toEqual([]);
});
