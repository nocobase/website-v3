import { renderDrawn } from '../../scripts/figs/features/product.mjs';
import { fillShots } from '../../scripts/figs/shots.mjs';
import { fillViews } from '../../scripts/figs/apps/index.mjs';
// 官网的页面：收集所有页面（首页、子页面、博客、客户案例、更新日志）和它们的语言，按语言生成每个页面要渲染的内容（标题、描述、处理好语言的正文、导航页脚的参数、head 里的 canonical 和 hreflang）。
// Astro 的页面（content/pages/）用 getPaths() 列出地址，用 renderPage() 取内容，再交给 layouts/Base.astro 输出。
//
// 页面：
// - content/pages/home.html：首页，12 种语言。
// - content/pages/<名称>.body.html：子页面，头部写了 i18n: <组> 的有 12 种语言，没写的只有英文和简体中文（NocoReach）；404.body.html 只有英文。
// - content/blog/：博客、客户案例（blog.mjs），有英文和简体中文；有日文正文的博客文章、客户案例和两个列表页另有日文版（ja-JP）。
// - content/changelog/：更新日志（changelog.mjs），分页的时间线，有英文、简体中文和日文（ja-JP）。
// 只有英文和简体中文的页面，语言菜单和站内链接里繁体中文链接到简体中文版，其他语言链接到英文版。
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { blogPages } from './blog.mjs';
import { changelogPages } from './changelog.mjs';
import { ALL, ATTRIBUTION_ENDPOINT, BY_CODE, LANGS, LEADS_ENDPOINT, ORIGIN, ZH_EN } from './config.mjs';
import { Lingo, localize, unescape } from './html.mjs';
import * as i18n from './i18n.mjs';
import * as links from './links.mjs';
import { collectText, languageList, makeHref, navSpec, qsModalSpec, socialLinks } from './nav.mjs';
import { headerStars } from './github-stats.mjs';
import { featurePages } from './feature-pages.mjs';
import { readHome, readPage } from './pages.mjs';
import { CONTENT } from './paths.mjs';

const warn = msg => console.warn('警告：' + msg);

export class Page {
  // mains：某种语言另有一份正文（{ 语言: 正文 }，博客的日文版），其余语言用 main
  constructor(id, langs, meta, { main = '', mains = {}, style = '', after = '', kind = 'body' } = {}) {
    Object.assign(this, { id, langs, meta, main, mains, style, after, kind });
    this.group = meta.i18n;
    this.noindex = meta.noindex === '1';
  }

  // 地址（以 / 开头）
  path(lang) {
    if (this.id === '404') return '/404.html';
    const d = BY_CODE[lang].dir;
    return '/' + (d ? d + '/' : '') + (this.id ? this.id + '/' : '');
  }

  // 没有这种语言的页面：繁体中文先退到简体中文，其余退到英文（单语种页退到它自身仅有的语言）
  url(lang) {
    if (this.langs.includes(lang)) return this.path(lang);
    return this.path(
      lang === 'zh-TW' && this.langs.includes('zh')
        ? 'zh'
        : this.langs.includes('en')
          ? 'en'
          : this.langs[0],
    );
  }
}

let SITE;
export function getSite() {
  if (SITE) return SITE;
  const home = readHome();
  const pages = [new Page('', ALL, home.meta, { main: home.main, after: home.after, kind: 'home' })];
  for (const { id, meta, main } of featurePages()) pages.push(new Page(id, ALL, meta, { main }));
  const dir = join(CONTENT, 'pages');
  for (const f of readdirSync(dir).filter(f => f.endsWith('.body.html')).sort()) {
    const name = f.slice(0, -'.body.html'.length);
    const p = readPage(name), m = p.meta;
    const langs = m.langs ? m.langs.split(/\s+/) : m.i18n ? ALL : ZH_EN;
    pages.push(new Page(name, langs, m, p));
  }
  for (const it of [...blogPages(), ...changelogPages()]) {
    // 每种语言各有一份正文的（更新日志）：langs 和 mains 直接给出
    if (it.langs) { pages.push(new Page(it.id, it.langs, it.meta, { main: it.main, mains: it.mains })); continue; }
    if (!it.ja) { pages.push(new Page(it.id, ZH_EN, it.meta, { main: it.main })); continue; }
    pages.push(new Page(it.id, [...ZH_EN, 'ja'], { ...it.meta, title_ja: it.ja.title, desc_ja: it.ja.desc }, { main: it.main, mains: { ja: it.ja.main } }));
  }
  SITE = { pages, byId: new Map(pages.map(p => [p.id, p])) };
  return SITE;
}

// 每个页面和语言的（页面, 语言）对，Astro 的 getStaticPaths 用
export function pageLangs() {
  return getSite().pages.flatMap(page => page.langs.map(lang => ({ page, lang })));
}

const TR = new Map();
function translations(group, lang) {
  const key = group + '\0' + lang;
  if (!TR.has(key)) {
    const t = i18n.load(group, lang);
    if (t.errors.length) throw new Error(`译文有 ${t.errors.length} 个错误：\n  ` + t.errors.join('\n  '));
    if (t.missing.length) warn(`${group}.${lang} 缺 ${t.missing.length} 条译文（显示英文）：` + t.missing.slice(0, 5).map(m => m.slice(0, 60)).join('；') + (t.missing.length > 5 ? '……' : ''));
    TR.set(key, t);
  }
  return TR.get(key);
}

const inlineJson = v => JSON.stringify(v).replaceAll('</', '<\\/');
const sortKeys = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));

// 一个页面在一种语言的处理参数：中英文直接选，其他语言换上译文。home 的子页面译文要加上导航页脚那组（site）。
// 没有译文组的页面（博客的日文版）正文已经是这种语言，只用 site 那组，标题和描述取 meta 里的 title_<语言>、desc_<语言>
function lingoFor(page, lang) {
  const m = page.meta;
  if (lang === 'zh' || lang === 'en') return { lingo: new Lingo(lang), title: m[`title_${lang}`], desc: m[`desc_${lang}`] };
  const t = translations(page.group || 'site', lang);
  const strings = page.group === 'home' ? t.strings : { ...translations('site', lang).strings, ...t.strings };
  const lingo = new Lingo(lang, strings, t.ui, page.group === 'home');
  if (page.group === 'features' && page.id !== 'features') {
    const title = (m.title_key ? unescape(lingo.tr(m.title_key)) + ' · NocoBase' : m.title_en);
    const desc = unescape(lingo.tr(m.desc_en));
    return { lingo, title, desc };
  }
  return { lingo, title: m[`title_${lang}`] ?? t.meta.title ?? m.title_en, desc: m[`desc_${lang}`] ?? t.meta.description ?? m.desc_en };
}

const NAV_LINGO = new Map();
function navLingo(lang) {
  if (!NAV_LINGO.has(lang)) NAV_LINGO.set(lang, lang === 'zh' || lang === 'en' ? new Lingo(lang) : new Lingo(lang, translations('site', lang).strings));
  return NAV_LINGO.get(lang);
}

// 导航和页脚的文字一起处理：用不会出现在文案里的分隔符连起来，localize 一次，再拆开放回去。
// plain=true 时去掉 <t-zh>/<t-en> 包装标签并还原实体，供纯文本插值和 HTML 属性（如 qsModal）使用。
function localizeAll(spec, lang, { plain = false } = {}) {
  const refs = collectText(spec);
  const SEP = '\u0001';
  const out = localize(refs.map(([n, k]) => n[k]).join(SEP), navLingo(lang)).split(SEP);
  refs.forEach(([n, k], i) => {
    n[k] = plain ? unescape(out[i].replace(/<\/?t-(?:zh|en)(?:\s[^>]*)?>/g, '')) : out[i];
  });
}

export function localizeQsModal(lang) {
  const qsModal = qsModalSpec();
  localizeAll(qsModal, lang, { plain: true });
  const qsDocsUrl = lang === 'zh'
    ? 'https://docs.nocobase.com/zh-CN/manual/start/create-and-start/'
    : lang === 'ja'
      ? 'https://docs.nocobase.com/ja-JP/manual/start/create-and-start/'
      : 'https://docs.nocobase.com/manual/start/create-and-start/';
  qsModal.prompt = qsModal.prompt.replace('{url}', qsDocsUrl);
  qsModal.docsHref = qsDocsUrl;
  return qsModal;
}

function mapHrefs(node, fn) {
  if (Array.isArray(node)) node.forEach(n => mapHrefs(n, fn));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'href' && typeof v === 'string') node[k] = fn(v);
      else if (typeof v === 'object') mapHrefs(v, fn);
    }
  }
}

// 页面里 <script>…</script>（没有 src 的）等 DOM 解析完、打包的脚本（图标库等）执行之后再运行：打包的脚本是 module，延迟到解析完才执行
export function deferInlineScripts(html) {
  return html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => `<script>document.addEventListener('DOMContentLoaded', function () {\n${code}\n});</script>`);
}

/**
 * 一个页面在一种语言的全部渲染内容。
 * 返回 { code, htmlLang, title, description, canonical, alternates, noindex, share, inline, pageId, band, mainId, style, main, after, header, footer }
 * share：分享卡片（og:/twitter: 标签）的图片和类型，博客和客户案例的文章用自己的封面，其余页面用默认图
 */
export function renderPage(page, lang) {
  const { byId } = getSite();
  const L = BY_CODE[lang], m = page.meta;
  const resolve = name => {
    const target = byId.get(name === 'index' ? '' : name);
    return target ? target.url(lang) : null;
  };
  const finish = text => {
    text = links.rewrite(text, resolve);
    return links.docLinksFor(lang)(text);
  };
  const { lingo, title, desc } = lingoFor(page, lang);
  const qsModal = localizeQsModal(lang);
  const main = localize(page.mains[lang] ?? page.main, lingo);
  if (lingo.missingUi.size) warn(`${page.id || 'home'} 繁体中文缺 ${lingo.missingUi.size} 条界面文字（显示简体中文）：` + [...lingo.missingUi].sort().slice(0, 5).join('；'));

  let inline = `window.__lang = ${JSON.stringify(lang)};`;
  if (page.kind !== 'home' && /\bdata-(lead|partner)-form\b/.test(page.main)) inline += ` window.NB_LEADS_ENDPOINT = ${inlineJson(LEADS_ENDPOINT)};`;
  if (page.kind !== 'home' && (/\bdata-(lead|partner)-form\b/.test(page.main) || /\bdata-wechat-qr\b/.test(page.main) || /\bmailto:(?:hello|partner)@nocobase\.com\b/i.test(page.main))) {
    inline += ` window.NB_ATTRIBUTION_ENDPOINT = ${inlineJson(ATTRIBUTION_ENDPOINT)};`;
  }
  if (page.kind !== 'home' && /\bdata-(public|lead|partner)-form\b/.test(page.main) && lang !== 'zh' && lang !== 'en') {
    // 表单脚本（public-form.js、lead-form.js、partner-forms.js）在浏览器里要用的译文（提示语、下拉和多选的选项）
    const keys = [...new Set([...i18n.formKeys('site'), ...(page.group ? i18n.formKeys(page.group) : [])])].sort();
    inline += ` window.NB_STRINGS = ${inlineJson(Object.fromEntries(keys.map(k => [k, lingo.tr(k)]).filter(([k, v]) => v !== k)))};`;
  }

  const { header, footer } = navSpec(m.page);
  localizeAll(header, lang);
  localizeAll(footer, lang);
  footer.social = socialLinks(lang);
  const href = makeHref(resolve, lang);
  mapHrefs(header, href);
  mapHrefs(footer, href);
  const urls = Object.fromEntries(LANGS.map(l => [l.code, page.url(l.code)]));
  header.languages = languageList(lang, urls);
  header.labels = { menu: 'Menu', language: 'Language' };

  const alternates = page.noindex ? [] : [...ALL.filter(c => page.langs.includes(c)).map(c => [BY_CODE[c].html, ORIGIN + page.path(c)]), ['x-default', ORIGIN + page.path('en')]];
  return {
    code: lang,
    htmlLang: L.html,
    title, description: desc,
    canonical: page.noindex ? null : ORIGIN + page.path(lang),
    alternates, noindex: page.noindex,
    share: { image: m.image, type: /^(blog|customers)\//.test(page.id) ? 'article' : 'website' },
    inline,
    pageId: page.kind === 'home' ? '' : m.page,
    band: /class="(?:[^"]*\s)?band(?:\s[^"]*)?"/.test(page.main),
    mainId: page.kind === 'home' ? 'top' : undefined,
    style: page.style,
    main: fillViews(fillShots(renderDrawn(finish(main), lang), lang), lang),
    after: deferInlineScripts(finish(page.after)),
    header, footer, qsModal,
    stars: headerStars(),
  };
}
