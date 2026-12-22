import { t, i, box, buttons, group, panels } from './ui.mjs';
import { captions } from './captions.mjs';
import { captions as drawnCaptions, drawn } from './drawn.mjs';
import { place } from '../shots.mjs';
import { details } from '../../../src/lib/feature-details.mjs';

// Every view of the feature pages: captured product screens and drawn ones.
export const screens = { ...captions, ...drawnCaptions };

// The hero view first, then one gallery per section; [] marks a text-only section.
export const layouts = Object.fromEntries(
  Object.entries(details).map(([id, d]) => [id, [d.hero, ...d.sections.map((s) => s.views)]]),
);

// A hero shows a whole window, a section one part of it.
const frame = (id, kind = 'panel') => {
  if (!screens[id]) throw new Error('Missing product view ' + id);
  return '<div class="fx-ui">' + (captions[id] ? place(id, kind) : '<div class="fx-paper" data-drawn="' + id + '"></div>') + '</div>';
};
// Switches sit above the illustration, so a taller or shorter view only moves
// what is below it: the text and the buttons being read stay where they are.
const tabs = (ids) => buttons(ids.map((id) => t(...screens[id])), 'switch');
const panes = (ids) => box('gallery', panels(ids.map((id) => frame(id))));
const gallery = (ids) => (ids.length === 1 ? frame(ids[0]) : group(tabs(ids) + panes(ids), 'fx-views'));
const tx = (s) => (Array.isArray(s) ? t(...s) : s);
const specs = (list = []) =>
  list.length
    ? box(
        'specs ' + (list.length % 4 === 0 ? 'c4' : list.length % 3 === 0 ? 'c3' : 'c4'),
        '<ul>' +
          list
            .map(([icon, name, clause]) => '<li>' + i(icon) + '<b>' + tx(name) + '</b><span>' + tx(clause) + '</span></li>')
            .join('') +
          '</ul>',
      )
    : '';
const marks = { skill: 'book-open', run: 'terminal', edit: 'file-pen-line', ok: 'circle-check' };
function agent(a) {
  if (!a) return '';
  const heading = a.heading ?? ['交给 Coding Agent', 'Use it with your coding agent'];
  const lines = a.lines
    .map(([kind, s]) => '<li class="fx-' + kind + '">' + i(marks[kind]) + '<span>' + tx(s) + '</span></li>')
    .join('');
  return box(
    'agent',
    box(
      'copy',
      '<span class="fx-kicker">' + i('bot') + t('Agent 友好', 'Built for agents') + '</span><h2>' + tx(heading) + '</h2><p>' + tx(a.body) + '</p>',
    ) +
      '<div class="fx-term"><div class="fx-term-bar" aria-hidden="true"><i></i><i></i><i></i></div><p class="fx-prompt">' +
      tx(a.prompt) +
      '</p><ul>' +
      lines +
      '</ul></div>',
  );
}
export function productStory(id, d, heading) {
  const copy = (s) => box('copy', '<h2>' + tx(s.heading) + '</h2><p>' + tx(s.body) + '</p>');
  const rows = [],
    extras = [];
  for (const s of d.sections) {
    if (!s.views?.length) extras.push(copy(s));
    else if (s.views.length === 1) rows.push(box('row', box('prose', copy(s)) + frame(s.views[0])));
    else rows.push(group(box('prose', copy(s) + tabs(s.views)) + panes(s.views), 'fx-row'));
  }
  const body =
    box('hero full', heading + frame(d.hero[0], 'window')) +
    specs(d.specs) +
    rows.join('') +
    (extras.length ? box('columns', box('prose', extras.join(''))) : '') +
    agent(d.agent);
  return body;
}

// Drawn views are localized separately from the surrounding website: Chinese pages show them in Chinese, all others in English.
export const renderDrawn = (html, lang) =>
  html.replace(/<div class="fx-paper" data-drawn="([a-z]+)"><\/div>/g, (_, id) => {
    const ui = lang === 'zh' ? 'zh' : 'en';
    return '<div class="fx-paper fx-drawn" role="img" aria-label="' + screens[id][ui === 'zh' ? 0 : 1] + '" data-drawn="' + id + '">' + drawn(id, ui) + '</div>';
  });
