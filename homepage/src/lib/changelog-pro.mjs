// 商业插件（Pro）的更新日志：开源和商业两边各写各的文件，构建时在这里合成一个条目。
// Pro 文件（front matter 里 source: pro）按 Pro 自己的批次命名：pro-<channel>-<version>.md，batch 是它要显示在哪个批次下面：
// - 和开源一起发的，batch 是那次开源发版的批次（两边的序号可能不一样），url 是那次开源的 GitHub Release；
// - 单独发的，batch 就是自己的批次，没有 url。开源以后发了同一个批次，就自动并进去。
// 同一个批次可以有多个 Pro 文件，按自己的批次先后排。
// 合并规则：按「新特性 / 优化 / 修复」分节，每节里开源的在前、Pro 的在后；同名模块合成一组，单行的模块合并后变成嵌套列表。
// Pro 文件里每条更新的文字以版本标记开头（{{edition:enterprise}} 或 {{edition:professional}}，没写按专业版+），显示的位置在这里定：单行的挪到模块名前面，嵌套的留在每个 Pro 子项前面，开源的子项不加。
const EDITION = /^\{\{edition:(?:professional|enterprise)\}\}(?=\s)/;
const DEFAULT_EDITION = '{{edition:professional}}';

// 小节标题，按开头的图标认，各语言的顺序和 nocobase 仓库 scripts/changelog.mjs 的 TYPE_TITLES 一致
const SECTIONS = {
  '🎉': { en: '🎉 New Features', 'zh-CN': '🎉 新特性', 'ja-JP': '🎉 新機能' },
  '🚀': { en: '🚀 Improvements', 'zh-CN': '🚀 优化', 'ja-JP': '🚀 改善' },
  '🐛': { en: '🐛 Bug Fixes', 'zh-CN': '🐛 修复', 'ja-JP': '🐛 不具合修正' },
};
const LOCALES = ['en', 'zh-CN', 'ja-JP'];
export const BATCH = /^\d{4}-\d{2}-\d{2}\.\d+$/;

// 拆成 [{ key, modules: [{ name, items }] }]。只认发版流程写的三种行（### 小节、- **[模块]** …、  - …），其他的直接报错，不悄悄丢内容
export function parseNotes(md, file) {
  const sections = [];
  let mod;
  for (const line of md.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const bad = () => new Error(`更新日志条目 ${file}：和商业插件的更新合并时，不认识这一行：${line}`);
    const [, title] = /^### (.+?)\s*$/.exec(line) ?? [];
    if (title) {
      const key = Object.keys(SECTIONS).find(k => title.startsWith(k));
      if (!key) throw bad();
      sections.push({ key, modules: [] });
      mod = undefined;
      continue;
    }
    const [, name, text] = /^- \*\*\[(.+?)\]\*\*[ \t]*(.*)$/.exec(line) ?? [];
    const [, sub] = /^ {2}- (.+)$/.exec(line) ?? [];
    if (name && sections.length) sections.at(-1).modules.push(mod = { name, items: text ? [text] : [] });
    else if (sub && mod) mod.items.push(sub);
    else throw bad();
  }
  return sections;
}

// parts：[{ pro, md, file }]，已经排好先后
export function mergeNotes(parts, locale) {
  const sections = new Map(Object.keys(SECTIONS).map(k => [k, new Map()]));
  for (const { pro, md, file } of parts) {
    for (const { key, modules } of parseNotes(md, file)) {
      const merged = sections.get(key);
      for (const { name, items } of modules) {
        if (!merged.has(name)) merged.set(name, []);
        merged.get(name).push(...items.map(text => {
          if (!pro) return { badge: '', text };
          const edition = EDITION.exec(text)?.[0];
          return { badge: `${edition ?? DEFAULT_EDITION} `, text: text.slice(edition?.length ?? 0).trim() };
        }));
      }
    }
  }
  return [...sections].filter(([, modules]) => modules.size).map(([key, modules]) => {
    const lines = [...modules].flatMap(([name, items]) => (items.length === 1
      ? [`- ${items[0].badge}**[${name}]** ${items[0].text}`]
      : [`- **[${name}]**`, ...items.map(i => `  - ${i.badge}${i.text}`)]));
    return `### ${SECTIONS[key][locale]}\n\n${lines.join('\n')}`;
  }).join('\n\n');
}

const seq = batch => Number(batch.split('.')[1]);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// 把 Pro 条目并进同一渠道、同一批次的开源条目；没有开源条目的合成一个 source: pro 的条目，id 和开源条目以后会用的一样，锚点不变。
// 合并后的条目沿用开源条目的标题、日期、publishedAt 和 url；某种语言有一边缺了就用那一边的英文，两边都缺就不写这种语言。
export function mergeProEntries(entries) {
  const groups = new Map();
  for (const e of entries.filter(e => e.source === 'pro')) {
    const id = `${e.channel}-${e.batch}`;
    groups.set(id, [...(groups.get(id) ?? []), e]);
  }
  const take = id => {
    const pros = groups.get(id)?.sort((a, b) => cmp(a.version.split('.')[0], b.version.split('.')[0]) || seq(a.version) - seq(b.version));
    groups.delete(id);
    return pros;
  };
  const merge = (oss, pros) => {
    const sides = [...(oss ? [oss] : []), ...pros];
    const notes = {};
    for (const l of LOCALES) {
      if (!sides.some(e => e.notes[l])) continue;
      notes[l] = mergeNotes(sides.map(e => ({ pro: e.source === 'pro', md: e.notes[l] ?? e.notes.en, file: `${e.id}${e.notes[l] && l !== 'en' ? `.${l}` : ''}.md` })), l);
    }
    return notes;
  };
  const out = entries.filter(e => e.source !== 'pro').map(e => {
    const pros = e.type === 'release' && e.product === 'nocobase' && take(`${e.channel}-${e.version}`);
    return pros ? { ...e, notes: merge(e, pros) } : e;
  });
  for (const id of [...groups.keys()]) {
    const pros = take(id);
    const { type, source, product, channel, batch, title, date } = pros[0];
    out.push({
      id, type, source, product, channel, version: batch, title, date,
      publishedAt: pros.map(e => e.publishedAt).filter(Boolean).sort()[0],
      url: pros.find(e => e.url)?.url,
      notes: merge(undefined, pros),
    });
  }
  return out;
}
