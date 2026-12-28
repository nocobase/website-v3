// 导航规格和链接换算：站内链接换成各语言的地址、文档站链接按语言补 zh-CN/、星标数从共用配置来。
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { headerStars } from './github-stats.mjs';
import { ALL } from './config.mjs';
import { collectText, languageList, makeHref, navSpec, qsModalSpec, socialLinks } from './nav.mjs';
import { localizeQsModal } from './site.mjs';

const resolve = name => ({ index: '/', core: '/core/', 'solution-crm': '/solution-crm/' })[name] ?? null;

test('source file names become the page address in the page language, other links stay', () => {
  const en = makeHref(name => { const u = resolve(name); return u; }, 'en');
  assert.equal(en('core.html'), '/core/');
  assert.equal(en('index.html'), '/');
  assert.equal(en('core.html#x'), '/core/#x');
  assert.equal(en('https://github.com/nocobase/nocobase'), 'https://github.com/nocobase/nocobase');
  assert.equal(en('missing.html'), 'missing.html');
  assert.equal(en('#'), '#');
});

test('Simplified Chinese and Japanese pages link to their docs, other languages to the English docs', () => {
  assert.equal(makeHref(resolve, 'zh')('https://docs.nocobase.com/'), 'https://docs.nocobase.com/zh-CN/');
  assert.equal(makeHref(resolve, 'ja')('https://docs.nocobase.com/apps/support/'), 'https://docs.nocobase.com/ja-JP/apps/support/');
  assert.equal(makeHref(resolve, 'ja')('https://docs.nocobase.com/ja-JP/core/'), 'https://docs.nocobase.com/ja-JP/core/');
  assert.equal(makeHref(resolve, 'zh-TW')('https://docs.nocobase.com/core/'), 'https://docs.nocobase.com/core/');
  assert.equal(makeHref(resolve, 'de')('https://docs.nocobase.com/'), 'https://docs.nocobase.com/');
  assert.equal(makeHref(resolve, 'zh')('https://nocode.nocobase.com/'), 'https://nocode.nocobase.com/');
});

test('the active page is highlighted in the menu, the mobile menu and nowhere else', () => {
  const { header } = navSpec('blog');
  const active = header.menu.flatMap(m => m.items ?? [m]).filter(i => i.active).map(i => i.href);
  assert.deepEqual(active, ['blog.html']);
  assert.deepEqual(header.mobile.flatMap(i => i.items ?? [i]).filter(i => i.active).map(i => i.href), ['blog.html']);
  assert.equal(navSpec('home').header.menu.flatMap(m => m.items ?? [m]).some(i => i.active), false);
});

test('the GitHub star count comes from the shared config and can be overridden with GITHUB_STARS', () => {
  const stars = spec => spec.header.links[0].label;
  assert.equal(stars(navSpec('home')), headerStars());
  assert.equal(headerStars({ GITHUB_STARS: '30101' }), '30.1K');
  assert.equal(stars(navSpec('home', { stars: '30.1K' })), '30.1K');
  assert.equal(navSpec('home', { stars: '30.1K' }).header.mobile.at(-1).small, '30.1K');
});

test('every translatable string in the menus is bilingual or a plain name', () => {
  const { header, footer } = navSpec('');
  for (const [node, key] of [...collectText(header), ...collectText(footer)]) {
    const v = node[key];
    if (/[一-鿿]/.test(v)) assert.match(v, /<t-zh>.*<\/t-zh><t-en>.*<\/t-en>/s, v);
  }
});

test('the language list marks the current language and carries each page address', () => {
  const urls = Object.fromEntries(['en', 'zh', 'ja'].map(c => [c, '/' + c + '/']));
  const list = languageList('zh', urls);
  assert.equal(list.length, 12);
  assert.deepEqual(list.filter(l => l.current).map(l => l.html), ['zh-CN']);
  assert.equal(list.find(l => l.code === 'ja').url, '/ja/');
});

test('the changelog entry is a link once there are entries, greyed out before', () => {
  const find = spec => spec.header.menu.find(m => m.items?.some(i => /Changelog/.test(i.title))).items.find(i => /Changelog/.test(i.title));
  const foot = spec => spec.footer.columns.flatMap(c => c.links).find(l => /Changelog/.test(l.label));
  const off = navSpec('home', { changelog: false }), on = navSpec('changelog', { changelog: true });
  assert.equal(find(off).href, undefined);
  assert.equal(find(off).soon, '');
  assert.equal(foot(off).href, undefined);
  assert.equal(find(on).href, 'changelog.html');
  assert.equal(find(on).active, true);
  assert.equal(foot(on).href, 'changelog.html');
  assert.ok(on.header.mobile.flatMap(i => i.items ?? [i]).some(i => i.href === 'changelog.html'));
});

test('quick-start modal fields are localized as plain text without <t-zh>/<t-en> tags', () => {
  for (const [node, key] of collectText(qsModalSpec())) {
    assert.match(node[key], /^<t-zh>.*<\/t-zh><t-en>.*<\/t-en>$/s, key);
  }
  for (const lang of ALL) {
    const qsModal = localizeQsModal(lang);
    for (const [key, value] of Object.entries(qsModal)) {
      assert.equal(typeof value, 'string', `${lang}.${key}`);
      assert.doesNotMatch(value, /<\/?t-(?:zh|en)\b/, `${lang}.${key}: ${value}`);
      assert.doesNotMatch(value, /\{url\}/, `${lang}.${key}: ${value}`);
    }
  }
  assert.equal(localizeQsModal('zh').title, '快速开始 · NocoBase');
  assert.equal(localizeQsModal('en').title, 'Quick Start · NocoBase');
  assert.equal(localizeQsModal('ja').title, 'クイックスタート · NocoBase');
});

test('the footer shows the overseas social accounts in every language, after the Chinese ones on Simplified Chinese pages', () => {
  for (const lang of ALL) assert.deepEqual(socialLinks(lang).map(s => s.icon), lang === 'zh' ? ['wechat', 'xiaohongshu', 'x', 'youtube', 'linkedin'] : ['x', 'youtube', 'linkedin'], lang);
});

test('mobile Get Started opens qsCoreModal with tracking metadata on every page', () => {
  for (const page of ['home', 'pricing', 'blog']) {
    const cta = navSpec(page).header.mobile.find(i => i.command === 'show-modal');
    assert.ok(cta, `${page} mobile menu should have a Get Started modal button`);
    assert.equal(cta.commandfor, 'qsCoreModal');
    assert.equal(cta.trackCta, 'get_started');
    assert.equal(cta.qsTrigger, 'mobile_menu');
  }
});
