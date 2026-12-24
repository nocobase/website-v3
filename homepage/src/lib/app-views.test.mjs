import { expect, test } from 'vitest';
import { fillViews, placeViews, texts, view, views } from '../../scripts/figs/apps/index.mjs';
import { readPage } from './pages.mjs';

test('every drawn app screen is used and renders', () => {
  const main = ['crm', 'itam', 'support', 'reach'].map((app) => readPage(`solution-${app}`).main).join('');
  const placed = [...main.matchAll(/data-app-view="(\w+):(\w+)"/g)].map((m) => m[1]);
  expect([...placed].sort()).toEqual(Object.keys(views).sort());
  for (const lang of ['zh', 'en', 'zh-TW', 'fr']) {
    const html = fillViews(main, lang);
    expect(html).not.toMatch(/data-app-view=|\{\{/);
    for (const id of placed) expect(html).toContain(`data-view="${id}"`);
  }
});

test('each language shows a screen in its own words', () => {
  for (const id of Object.keys(views)) {
    expect(view(id, 'zh')).toMatch(/[一-鿿]/);
    expect(view(id, 'en')).not.toMatch(/[一-鿿]|undefined/);
    for (const lang of Object.keys(texts)) expect(view(id, lang)).not.toBe(view(id, 'en'));
    for (const lang of ['de', 'es', 'fr', 'id', 'ko', 'pt', 'ru', 'vi']) expect(view(id, lang)).not.toMatch(/[一-鿿]/);
  }
});

test('the languages translate exactly the texts the screens use', () => {
  const used = new Set();
  const tr = (x) => (x.includes('~') && used.add(x.slice(x.indexOf('~') + 1)), x);
  for (const { alt, draw } of Object.values(views)) { tr(alt); draw(tr); }
  for (const [lang, text] of Object.entries(texts)) expect(Object.keys(text).sort(), lang).toEqual([...used].sort());
});

test('an unknown screen or shape fails the build', () => {
  expect(() => fillViews(placeViews('{{VIEW:nothing:panel}}'), 'en')).toThrow('Missing app view');
  expect(() => fillViews(placeViews('{{VIEW:crmlead:square}}'), 'en')).toThrow('Unknown shape');
});
