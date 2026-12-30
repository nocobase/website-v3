// Building blocks of the app pages' drawn screens. Classes carry the prefix `av-` and are styled in
// src/styles/app-views.css, where every size is in em and the figure's em follows its width.
import { icons } from 'lucide';

const svg = ([name, props, children = []]) =>
  '<' + name + ' ' + Object.entries(props).map(([k, v]) => k + '="' + v + '"').join(' ') + '>' + children.map(svg).join('') + '</' + name + '>';
export const ic = (name) => {
  if (!icons[name]) throw new Error('Unknown icon ' + name);
  return svg(icons[name]);
};
const cls = (c) => c.split(' ').filter(Boolean).map((x) => 'av-' + x).join(' ');
export const d = (c, ...kids) => '<div class="' + cls(c) + '">' + kids.flat().join('') + '</div>';
export const s = (c, ...kids) => '<span class="' + cls(c) + '">' + kids.flat().join('') + '</span>';
export const b = (x) => '<b>' + x + '</b>';

export const tag = (x, tone = 'muted', icon = '') => s('tag ' + tone, icon && ic(icon), x);
export const btn = (x, kind = 'out', icon = '') => s('btn ' + kind, icon && ic(icon), x);
export const face = (x, tone = '') => s('face ' + tone, x);
export const check = () => s('check', ic('Check'));
// A label beside its value, as the agents' cards lay out a finding.
export const row = (label, ...value) => d('row', s('label', label), d('value', ...value));
export const list = (items, ordered = false) => (ordered ? '<ol>' : '<ul>') + items.map((x) => '<li>' + x + '</li>').join('') + (ordered ? '</ol>' : '</ul>');
export const box = (title, ...kids) => d('box', d('boxhead', title), ...kids);
// Tabs: [icon, label, count]; the first one is open unless `on` says otherwise.
export const tabs = (items, on = 0) =>
  d('tabs', items.map(([icon, x, n], k) => s('tab' + (k === on ? ' on' : ''), ic(icon), x, n === undefined ? '' : '<i>' + n + '</i>')));
export const switcher = (items, on = 0) => s('switch', items.map((x, k) => '<span' + (k === on ? ' class="av-on"' : '') + '>' + x + '</span>'));
// An agent's entry in a timeline: who, what it did, its state, when, and its card.
export const entry = (icon, head, time, card = '', tone = '') => d('entry ' + tone, s('mark', ic(icon)), d('entrybody', d('entryhead', d('grow', head), s('time', time)), card && d('card', card)));
// A bar in place of a line of text, as wide as this percentage.
export const bar = (w) => '<i class="av-barline" style="width:' + w + '%"></i>';
// One agent's work as a card of its own, told in order: what came in, what the agent did, what is left to accept. `initial` is a person's, `icon` a thing's.
export const slip = (tr, { agent, did, time, initial, icon, name, sub, tone, said, channel, quote, head = 'Agent 已经做好~What the agent did', done, ask = '讨论~Discuss', askIcon = 'Sparkles', skip = '忽略~Dismiss', skipIcon = 'X', accept }) => d('slip',
  d('slipbar', s('disc ai', ic('Sparkles')), b(tr(agent)), s('dim', tr(did)), s('grow'), s('time', tr(time))),
  d('slipbody',
    d('who', s('portrait', icon ? ic(icon) : tr(initial)), d('grow', b(tr(name)), d('dim', tr(sub))), tag(tr(tone[0]), tone[1])),
    d('said', d('hint', ic(channel), tr(said)), d('', tr(quote))),
    d('todo', d('boxhead', tr(head)), done.map((x) => d('line', check(), s('', tr(x))))),
    d('act', btn(tr(ask), 'link', askIcon), s('grow'), btn(tr(skip), 'plain', skipIcon), btn(tr(accept), 'pri', 'Check'))));
