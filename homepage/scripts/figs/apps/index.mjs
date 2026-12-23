// Drawn screens of the NocoBase apps, placed in a page source with {{VIEW:<id>:<window|panel|bit|slip>}}.
// They are HTML drawn for the size they are shown at, checked against the running app; see ./README.md.
// Text is '中文~English' in the drawing; the other languages are in text/<lang>.json, keyed by the English.
import { views as crm } from './crm.mjs';
import { views as itam } from './itam.mjs';
import { views as support } from './support.mjs';
import { views as reach } from './reach.mjs';
import de from './text/de.json' with { type: 'json' };
import es from './text/es.json' with { type: 'json' };
import fr from './text/fr.json' with { type: 'json' };
import id from './text/id.json' with { type: 'json' };
import ja from './text/ja.json' with { type: 'json' };
import ko from './text/ko.json' with { type: 'json' };
import pt from './text/pt.json' with { type: 'json' };
import ru from './text/ru.json' with { type: 'json' };
import vi from './text/vi.json' with { type: 'json' };
import zhTW from './text/zh-TW.json' with { type: 'json' };

export const views = { ...crm, ...itam, ...support, ...reach };
// The NocoReach page exists in Chinese and English only, so its screens have no text in the other languages.
export const bilingual = Object.keys(reach);
export const texts = { de, es, fr, id, ja, ko, pt, ru, vi, 'zh-TW': zhTW };

const attr = (x) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export function view(id, lang, shape = 'panel') {
  if (!views[id]) throw new Error('Missing app view ' + id);
  if (!['window', 'panel', 'bit', 'slip'].includes(shape)) throw new Error('Unknown shape of app view ' + id + ': ' + shape);
  if (lang !== 'zh' && lang !== 'en' && !texts[lang]) throw new Error('No figure text for language ' + lang);
  const tr = (x) => {
    const at = x.indexOf('~');
    if (at < 0) return x;
    if (lang === 'zh') return x.slice(0, at);
    const en = x.slice(at + 1);
    if (lang === 'en') return en;
    if (!texts[lang][en]) throw new Error('Missing ' + lang + ' text in app view ' + id + ': ' + en);
    return texts[lang][en];
  };
  const { alt, draw } = views[id];
  return (
    '<div class="app-view av-' + shape + '" data-view="' + id + '" role="img" aria-label="' + attr(tr(alt)) + '"><div class="av-canvas" lang="' + (lang === 'zh' ? 'zh-CN' : lang) + '" aria-hidden="true">' + draw(tr) + '</div></div>'
  );
}

// The marker stands in the source while the page is localized, and is filled in afterwards.
export const placeViews = (html) => html.replace(/\{\{VIEW:(\w+):(\w+)\}\}/g, (_, id, shape) => '<div data-app-view="' + id + ':' + shape + '"></div>');
export const fillViews = (html, lang) => html.replace(/<div data-app-view="(\w+):(\w+)"><\/div>/g, (_, id, shape) => view(id, lang, shape));
