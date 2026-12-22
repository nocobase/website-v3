import { groups, topics } from './features.mjs';
import { details } from './feature-details.mjs';
import { preview } from '../../scripts/figs/feature-ui.mjs';
import { productStory } from '../../scripts/figs/features/product.mjs';
import { unescape } from './html.mjs';

const text = ([zh, en]) => '<t-zh>' + zh + '</t-zh><t-en>' + en + '</t-en>';
const icon = name => '<i data-lucide="' + name + '"></i>';
const all = text(['查看全部特性', 'All features']);
const title = f => `<h3>${icon(f.icon)}${text(f.title)}${icon('arrow-up-right')}</h3>`;
const list = f => '<ul>' + f.capabilities.map(c => '<li>' + text(c) + '</li>').join('') + '</ul>';
const catalog = new Map(topics.map(f=>[f.id,f]));
const docs = (path = '') =>
  `<a class="link" href="https://docs.nocobase.com/${path}">${text(['阅读文档', 'Read the docs'])}${icon('arrow-up-right')}</a>`;

// Describe the capability independently of the example records in the preview.
export const highlights = () => ['authentication','organization','permissions','approvals','database','agents'].map(id => {
  const f = catalog.get(id);
  return `<a class="nb-feature" href="${f.href}">${title(f)}<p>${text(f.intro)}</p>${preview(id)}</a>`;
}).join('\n');

function page(id, title, desc, body) {
  return { id, meta: {
    page: id, i18n: 'features', title_key: unescape(title[1]),
    title_zh: title[0] + ' · NocoBase', title_en: unescape(title[1]) + ' · NocoBase',
    desc_zh: desc[0], desc_en: unescape(desc[1]),
  }, main: '<div class="container nb-feature-page">' + body + '</div>' };
}

function overview(){
  const heading = ['全部特性', 'All features'];
  const intro = ['30 多项经过验证的企业级通用能力，开箱即用。开发者和 Coding Agent 直接调用，专注写业务代码。', '30+ proven enterprise capabilities built into the foundation. Developers and coding agents call them directly and focus on business logic.'];
  return page('features',heading,intro,`
    <div class="fd-index"><h1>${text(heading)}</h1><p class="lead">${text(intro)}</p>
    <div class="links">${groups.map((g,i)=>`<a href="#group-${i}">${text(g)} ${icon('arrow-down')}</a>`).join('')}</div></div>
    ${groups.map((g,i)=>`<section id="group-${i}"><h2>${text(g)}</h2><div class="nb-grid">
      ${topics.filter(f=>f.group===i).map(f=>`<a class="nb-feature" href="${f.href}">${title(f)}<p>${text(f.intro)}</p>${list(f)}</a>`).join('')}
    </div></section>`).join('')}
    `);
}

// Paths are relative to the manual; a leading slash points elsewhere in the docs.
const docPath = (path) => (path.startsWith('/') ? path.slice(1) : 'manual/' + path) + '/';
function manual(d) {
  if (!d.manual?.length) return '';
  const linksHtml = d.manual
    .map(([path, zh, en]) => `<a class="link" href="https://docs.nocobase.com/${docPath(path)}">${text([zh, en])}${icon('arrow-up-right')}</a>`)
    .join('');
  return `<div class="fd-manual">${icon('book-open')} ${text(['使用手册', 'Manual'])} ${linksHtml}</div>`;
}

function topicPage(f){
  const d = details[f.id];
  const lead = d.lead ?? f.intro;
  const heading = `<div><h1>${text(f.title)}</h1><p class="lead">${text(lead)}</p>
        <div class="links"><button type="button" class="btn btn-pri" command="show-modal" commandfor="qsCoreModal">${icon('terminal')}${text(['用 Agent 安装','Install with an agent'])}</button>
        ${docs(d.manual[0] ? docPath(d.manual[0][0]) : '')}</div>
      </div>`;
  return page('features/'+f.id,f.title,lead,`
    <div class="fd-crumb"><a href="features.html">${icon('arrow-left')} ${all}</a> ${icon('chevron-right')} <a href="features.html#group-${f.group}">${text(groups[f.group])}</a></div>
    <div class="fx-story">${productStory(f.id,d,heading)}</div>
    ${manual(d)}
    <section><h2>${text(['相关特性','Related features'])}</h2><div class="nb-grid">
      ${d.related.map(id=>catalog.get(id)).map(o=>`<a class="nb-feature" href="${o.href}">${title(o)}<p>${text(o.intro)}</p></a>`).join('')}
    </div></section>`);
}

export function featurePages() {
  return [overview(), ...topics.map(topicPage)];
}
