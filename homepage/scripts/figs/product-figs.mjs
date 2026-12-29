// Studio 产品页的一张图，以及产品页共用的样式。
//   studioDash  Studio「各项进展一目了然」：仪表盘（交付的四个数字和模型用量）与一个任务的推进详情（现在、接下来、执行计划）。
//               字段对照 nocobase-studio 仓库 dev 分支的 client/pages/dashboard、agents 插件的用量页和任务页的「现在」一栏。
// 输出到 content/pages/snips/，正文里用 {{SNIP:studioDash:<宽度>}} 引用；product-pages.css 同步到 src/styles/site.css 末尾（/* PRODUCT-PAGES */ 标记之间）。
// 目录默认是 homepage/，可用环境变量 NB_HOMEPAGE_DIR 指向别的目录（例如在临时副本里验证输出）。
// 用法（在 homepage 目录下）：node scripts/figs/product-figs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT, STYLES } from '../../src/lib/paths.mjs';

const here = join(CONTENT, 'pages');
const T = (zh, en) => `<t-zh>${zh}</t-zh><t-en>${en}</t-en>`;
const I = (n) => `<i data-lucide="${n}"></i>`;

// ---------- studioDash ----------
// 左：仪表盘（交付的四个数字 + 模型用量）；右：一个任务的推进详情（「现在」「接下来」、执行计划、动态）。
// 「现在」一栏的写法对照 Studio 的 issue progress 文案：「{Agent} 正在…」「已运行 N 分钟」「在 {执行机}」「接下来：…」。
function win(crumbs, body) {
  const cr = crumbs.map((c, i) => (i === crumbs.length - 1 ? `<b>${T(...c)}</b>` : `<span>${T(...c)}</span>` + I('chevron-right'))).join('');
  return `<div class="sv-win"><div class="sv-top"><span class="sv-brand"><img src="https://static-docs.nocobase.com/logo-nocobase.png" alt="NocoBase"><span>Studio</span></span><i class="sep"></i>${cr}<span class="r"><span class="st-av">${T('王', 'L')}</span></span></div><div class="sv-body">${body}</div></div>`;
}
function stat(zh, en, val, dzh, den, good = true) {
  return `<div class="st-card db-stat"><small>${T(zh, en)}</small><b>${val}</b><span class="${good ? 'up' : ''}">${T(dzh, den)}</span></div>`;
}
function use(name, k, runs, inp, out, cost) {
  return `<tr><td><span class="who"><span class="st-a ${k}">${{ cc: 'CC', cx: 'CX', oc: 'OC' }[k]}</span>${name}</span></td><td>${runs}</td><td>${inp}</td><td>${out}</td><td><b>${cost}</b></td></tr>`;
}
const dash = win(
  [['仪表盘', 'Dashboard']],
  '<div class="db-hd"><div><h4>' + T('仪表盘', 'Dashboard') + '</h4><p>' + T('交付进展如何、Agent 表现怎样，以及哪些工作卡住了。', 'How delivery goes, how the agents perform, and what is stuck.') + '</p></div>' +
    '<span class="db-seg"><i>' + T('7 天', '7 days') + '</i><i class="on">' + T('30 天', '30 days') + '</i><i>' + T('90 天', '90 days') + '</i></span></div>' +
    '<div class="db-stats">' +
    stat('完成任务', 'Issues completed', '168', '上一周期 137', 'vs 137 before') +
    stat('周期时间中位数', 'Median cycle time', T('1.6 天', '1.6 days'), '上一周期 2.3 天', 'vs 2.3 days before') +
    stat('Agent 完成占比', 'Completed by agents', '93%', '上一周期 88%', 'vs 88% before') +
    stat('单任务成本', 'Cost per issue', T('¥ 28', '$3.90'), '上一周期 ¥ 31', 'vs $4.30 before') +
    '</div>' +
    '<div class="st-card"><div class="sv-ch"><b>' + T('模型用量', 'Model usage') + '</b><span>' + T('Agent 运行消耗的 token，以及按当前价格估算的费用', 'Tokens used by agent runs, and the estimated cost at current prices') + '</span></div>' +
    '<table class="st-tbl db-use"><thead><tr><th>' + T('模型', 'Model') + '</th><th>' + T('运行次数', 'Runs') + '</th><th>' + T('输入', 'Input') + '</th><th>' + T('输出', 'Output') + '</th><th>' + T('估算费用', 'Est. cost') + '</th></tr></thead><tbody>' +
    use('Claude · Opus 5.5', 'cc', '412', '84.1M', '6.2M', T('¥ 2,140', '$296')) +
    use('Codex · GPT-5.5', 'cx', '538', '109.6M', '7.9M', T('¥ 1,860', '$258')) +
    use('Claude · Sonnet 5.5', 'cc', '366', '48.7M', '3.4M', T('¥ 610', '$85')) +
    use('OpenCode · DeepSeek V4', 'oc', '201', '35.2M', '2.6M', T('¥ 96', '$13')) +
    '<tr class="tot"><td>' + T('合计', 'Total') + '</td><td>1,517</td><td>277.6M</td><td>20.1M</td><td><b>' + T('¥ 4,706', '$652') + '</b></td></tr>' +
    '</tbody></table></div>',
);
const AGN = { cc: 'CC', cx: 'CX', pm: null };
const ag = (k) => `<span class="st-a ${k}">${AGN[k] || T('调', 'C')}</span>`;
const si = (k) => `<span class="si ${k}"></span>`;
const SPIN = '<span class="st-spin"></span>';
function step(state, zh, en, who = null, small = null) {
  const mark = state === 'run' ? SPIN : si(state);
  const tail = who ? `<span class="who">${ag(who[0])}${who[1]}</span>` : `<span class="who db-me"><span class="st-av">${T('陈', 'A')}</span>${T('陈思', 'Ava')}</span>`;
  return `<div class="st-step${state === 'backlog' ? ' off' : ''}">${mark}<span>${T(zh, en)}${small ? `<small>${T(...small)}</small>` : ''}</span>${tail}</div>`;
}
function le(badge, zh, en, t) {
  return `<div class="st-le">${badge}<div>${T(zh, en)}</div><time>${t}</time></div>`;
}
const task = win(
  [
    ['我的任务', 'My issues'],
    ['SUP-91', 'SUP-91'],
  ],
  '<div class="sv-dh"><div><h4>' + T('退款工单 SLA 提醒', 'Refund ticket SLA alerts') + '</h4>' +
    '<div class="st-meta"><span><span class="k">' + T('负责人', 'Owner') + '</span><span class="st-av">' + T('陈', 'A') + '</span>' + T('陈思', 'Ava Clarke') + '</span>' +
    '<span><span class="k">' + T('执行者', 'Executor') + '</span>' + ag('pm') + T('调度 Agent', 'Coordinator') + '</span>' +
    '<span><span class="k">' + T('项目', 'Project') + '</span>' + T('客服工单', 'Support desk') + '</span></div></div>' +
    '<span class="st-pill">' + si('progress') + T('进行中', 'In progress') + '</span></div>' +
    '<div class="db-now"><div class="h">' + I('activity') + T('现在', 'Now') + '</div>' +
    '<p>' + SPIN + T('<b>Claude Code</b> 正在为 4 个超时场景写测试', '<b>Claude Code</b> is writing tests for the 4 timeout scenarios') + '</p>' +
    '<p class="m">' + T('已运行 12 分钟 · 在 Server 03', 'Running for 12 minutes · on Server 03') + '</p>' +
    '<p class="nx">' + T('接下来：测试通过后换一个模型评审代码，再交给陈思验收。', 'Next: once the tests pass, a different model reviews the code, then it goes to Ava for sign-off.') + '</p></div>' +
    '<div class="st-box"><div class="h">' + I('list-checks') + T('执行计划', 'Plan') + '<span class="r">' + T('第 3 / 5 步', 'Step 3 of 5') + '</span></div>' +
    step('done', '梳理 SLA 规则与 4 个超时场景', 'SLA rules and 4 timeout scenarios', ['cc', 'Claude Code']) +
    step('done', '工单字段与超时提醒', 'Ticket fields and timeout alerts', ['cx', 'Codex']) +
    step('run', '为 4 个超时场景写测试', 'Tests for the 4 timeout scenarios', ['cc', 'Claude Code'], ['12 / 16 通过', '12 / 16 passing']) +
    step('backlog', '代码评审（换一个模型）', 'Code review by a different model', ['cc', 'Claude Code']) +
    step('backlog', '验收', 'Sign-off') +
    '</div>' +
    '<div class="st-log">' +
    le(ag('pm'), '<b>调度 Agent</b> 把第 3 步交给 Claude Code', '<b>Coordinator</b> gave step 3 to Claude Code', '14:08') +
    le(ag('cx'), '<b>Codex</b> 完成第 2 步，PR #318 已提交', '<b>Codex</b> finished step 2 and opened PR #318', '13:55') +
    '</div>',
);
const studioDash = '<div class="db">' + dash + task + '</div>';

const snipdir = join(here, 'snips');
for (const [name, html] of [
  ['studioDash', studioDash],
]) {
  writeFileSync(join(snipdir, name + '.html'), html, 'utf8');
}

const css = readFileSync(join(here, 'product-pages.css'), 'utf8').trim() + '\n';
const block = '/* PRODUCT-PAGES */\n' + css + '/* /PRODUCT-PAGES */\n';
const cp = join(STYLES, 'site.css');
let c = readFileSync(cp, 'utf8');
let n = 0;
// 用函数做替换值，避免 block 里的 $ 被当成替换模式
c = c.replace(/\/\* PRODUCT-PAGES \*\/\n[\s\S]*?\/\* \/PRODUCT-PAGES \*\/\n/g, () => (n++, block));
if (!n) c = c.replace(/\n+$/, '') + '\n' + block;
writeFileSync(cp, c, 'utf8');
// 长度按码点计，与 Python 的 len() 一致
const len = (s) => [...s].length;
console.log(`snips {'studioDash': ${len(studioDash)}} css ${len(css)}`);
