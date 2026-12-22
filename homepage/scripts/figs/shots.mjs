// Screens of the running product with sample data, in Chinese and English, as static HTML.
//
// Two shapes keep the figures in proportion on every page: `window` shows a whole product window (1280×800) and
// `panel` one part of it (900×600). Phones show the same screen, scaled down.
// Every screen is a page of its own in public/ui/ (the product's markup and styles, no scripts of the product), shown
// in an inert frame so its styles stay apart from the website's. shots.json lists them; see scripts/figs/README.md.
import shots from './shots.json' with { type: 'json' };

export { shots };
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
// Chinese pages show the product in Chinese, all others in English. The film's cover follows the film's language.
const uiOf = (lang, id) => (lang === 'zh' || (lang === 'zh-TW' && id === 'poster') ? 'zh' : 'en');

// `kind` is window, panel, device (a phone screen shown on its own) or bare (no frame).
export function shot(id, lang, kind = 'panel') {
  const s = shots[id];
  if (!s) throw new Error('Missing product screen ' + id);
  const ui = uiOf(lang, id);
  // `view` is the size the page is laid out at, `clip` the part of it that the figure shows: [x, y, width, height].
  const [vw, vh] = s.view;
  const [x, y, w] = s.clip;
  return (
    `<div class="shot shot-${kind}" data-shot="${id}" role="img" aria-label="${attr(s.alt[ui])}"><div>` +
    `<iframe src="/ui/${s[ui]}" style="${vars({ vw, vh, x, y, w })}" loading="lazy" scrolling="no" tabindex="-1" inert></iframe></div></div>`
  );
}

// Page sources place a screen with this marker; it is filled in after the page has been localized.
export const place = (id, kind) => `<div data-place="${id}:${kind}"></div>`;
export const fillShots = (html, lang) => html.replace(/<div data-place="(\w+):(\w+)"><\/div>/g, (_, id, kind) => shot(id, lang, kind));
