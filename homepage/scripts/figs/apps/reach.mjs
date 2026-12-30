// NocoReach's screens. Labels and workflow follow the running app;
// the brand and metrics are made up. Strings are 'zh~en'.
import { ic, d, s, b, tag, bar, check, slip } from './ui.mjs';

const column = (tr, { icon, title, date, badgeIcon, name, role, rows, done, note }) => d('person',
  d('line', s('disc ai', ic(icon)), b(tr(title)), s('grow'), s('time', tr(date))),
  d('who', s('portrait', ic(badgeIcon)), d('grow', b(tr(name)), d('dim', tr(role)))),
  rows.map(([kind, thing, state, tone]) => d('thing', ic(kind), s('grow', tr(thing)), tag(tr(state), tone))),
  d('sofar', d('track', '<i style="width:' + (done / rows.length) * 100 + '%"></i>'), s('', tr(note))));

export const views = {
  reachopp: {
    alt: '每日分析 Agent 发现一个排名接近首页的增长机会，附上数据依据并建议优化首页标题与摘要~Daily analysis finds a page close to the top 5 with low clicks, attaches evidence, and suggests updating the title and meta',
    draw: (tr) => slip(tr, {
      agent: '每日分析 Agent~Daily analysis agent', did: '发现了 1 个增长机会~found a growth opportunity', time: '09:00',
      icon: 'TrendingUp', name: '「项目管理软件」排名升到第 6~“Project management” reached #6', sub: 'Search Console · 近 28 天 18,400 曝光~Search Console · 18,400 impressions (28d)', tone: ['高优先级~High priority', 'info'],
      channel: 'Sparkles', said: '为什么值得做~Why it matters', quote: '“曝光高但点击率偏低，改写首页标题和摘要就能直接拉升自然点击。”~“High impressions with low CTR. Sharper title and meta can lift organic clicks.”',
      head: '建议怎么做~Suggested plan',
      done: ['优化首页标题与摘要，突出核心卖点~Rewrite the home title and meta description', '补充 2 个客户案例，增强搜索结果信任感~Add two customer stories to lift trust', '按「页面优化」做法执行，改完等你审核~Run Page optimization; stops for your review'],
      accept: '交给 Agent~Hand to agent',
    }),
  },

  reachreview: {
    alt: '内容 Agent 按做法完成页面改动并生成前后对比，等待人工审核通过后发布~The content agent finishes the page edits with a before-and-after diff and waits for your approval before publishing',
    draw: (tr) => slip(tr, {
      agent: '内容 Agent~Content agent', did: '完成改动，等你审核~finished edits for review', time: '12 分钟前~12m',
      icon: 'FileCheck2', name: '优化首页标题与摘要~Update home title and meta', sub: '任务 T-34 · 中英双语 2 处改动~Task T-34 · 2 bilingual edits', tone: ['等你审核~Waiting for you', 'info'],
      channel: 'GitPullRequest', said: '改动摘要~What changed', quote: '“已按项目记忆里的品牌语气更新首页标题、摘要与案例模块，未改动定价区。”~“Updated title, meta, and case block in your brand voice; pricing untouched.”',
      head: '审核前已备好~Ready for your review',
      done: ['文章按读者视图预览，页面改动高亮前后对比~Reader preview with before-and-after diffs', '通过即自动发布，不满意写意见让 Agent 重改~Approve to publish, or ask for revisions', '上线后第 7、28 天自动对比点击与浏览量~Auto-compares clicks and views on days 7 & 28'],
      ask: '提修改意见~Request edits', askIcon: 'MessageSquare', accept: '通过并发布~Approve and publish',
    }),
  },

  // Three compact illustrations for the data sources block: bars stand for details.
  reachsearch: {
    alt: '搜索与 AI 搜索来源：Search Console、ChatGPT、Google AI 概览和关键词排名~Search and AI search sources: Search Console, ChatGPT, Google AI Overviews, and rankings',
    draw: (tr) => d('bit rail2', [['Search', '', 'Search', 64], ['Sparkles', 'ai', 'ChatGPT', 52], ['Globe', '', 'AI 概览~Google AI', 46], ['TrendingUp', '', '排名词~Rankings', 58]].map(([icon, tone, name, w]) =>
      d('stop', s('disc ' + tone, ic(icon)), b(tr(name)), bar(w)))),
  },

  reachcommunity: {
    alt: '社区、社媒与开源平台：论坛讨论、GitHub 仓库和社交帖子汇在一处~Community, social, and open-source feeds gathered in one place',
    draw: () => d('bit shelf',
      [['MessagesSquare', 62], ['Github', 48]].map(([icon, w]) => d('slot', s('disc', ic(icon)), bar(w), s('grow'), s('tick', ic('Check')))),
      d('slot new', s('disc ai', ic('AtSign')), bar(56), s('grow'), s('disc ai', ic('Plus')))),
  },

  reachpublish: {
    alt: '监控竞品与网站变化，改动通过 Git 仓库或 CMS 审核发布~Monitor site and competitor changes, and publish approved edits via Git or CMS',
    draw: (tr) => d('bit linked',
      d('target quiet', s('disc', ic('Binoculars')), d('grow', bar(58), bar(82))),
      d('wire'),
      d('target', s('disc ai', ic('GitPullRequest')), d('grow', b(tr('审核发布~Publish')), bar(64)), s('btn pri', ic('Check')))),
  },

  reachimpact: {
    alt: '左边是审核通过后发布的任务检查，右边是上线后第 7 天和第 28 天的自动效果对比~On the left, the review checklist before release; on the right, automatic impact comparison on days 7 and 28',
    draw: (tr) => d('pair',
      column(tr, {
        icon: 'Eye', title: '审核与发布~Review & publish', date: '任务 T-34~Task T-34', badgeIcon: 'FilePenLine', name: '优化首页标题与摘要~Update home title & meta', role: '按「页面优化」做法完成~Done via Page optimization',
        rows: [
          ['BookOpen', '遵循品牌语气与禁区~Matches brand voice & rules', '已核对~Checked', 'ok'],
          ['Eye', '读者视图与前后对比~Reader preview & diff', '已预览~Previewed', 'ok'],
          ['Globe', '中英双语版本校验~Bilingual copy check', '已通过~Passed', 'ok'],
          ['GitPullRequest', '合并发布到官网仓库~Merge to website repo', '等你通过~Ready', 'info'],
        ],
        done: 3, note: '审核通过后自动发布，不满意可打回重改~Publishes on approval, or send back for edits',
      }),
      column(tr, {
        icon: 'BarChart3', title: '效果自动对比~Impact comparison', date: '上线第 28 天~Day 28 live', badgeIcon: 'TrendingUp', name: '首页自然流量变化~Home organic movement', role: '与上线前 28 天对比~vs. prior 28 days',
        rows: [
          ['MousePointerClick', '搜索点击~Search clicks', '+24% 上升~+24% Up', 'ok'],
          ['Eye', '页面浏览量~Page views', '+19% 上升~+19% Up', 'ok'],
          ['Sparkles', 'AI 搜索引用~AI search citations', '+6 次~+6 cited', 'ok'],
          ['Search', '核心词排名~Target keyword', '#6 → #4', 'ok'],
        ],
        done: 4, note: '第 7、28 天自动复盘：只摆数据，不推因果~Auto-checked on days 7 & 28: data, not guesses',
      })),
  },

  reachmemory: {
    alt: '项目记忆每周从修改意见、审核通过的成果和官网变化中提炼 4 条建议，逐条确认后生效~Project memory distills four weekly updates from task feedback, approved work, and site changes for you to confirm',
    draw: (tr) => d('quad', [
      ['Megaphone', '品牌语气~Brand voice', '每周整理~Weekly', 'MessageSquare', '来自任务 T-34 的修改意见~From feedback on task T-34', '写产品卖点时优先摆数据与场景~Lead with concrete data and workflows', '避免使用「颠覆」「革命性」等虚词~Avoid hype words in headlines', '已确认：后续任务自动遵循~Confirmed: applied to future tasks'],
      ['ShieldAlert', '写作禁区~No-go areas', '每周整理~Weekly', 'FileCheck2', '来自已审核通过的 3 篇对比文章~From 3 approved comparison posts', '不主动改动定价页与授权条款~Never alter pricing or license copy', '对比竞品只引用公开文档事实~Cite only public facts for competitors', '已确认：写入项目红线~Confirmed: saved as guardrails'],
      ['Users', '目标受众~Target audience', '每周整理~Weekly', 'MessagesSquare', '来自社区高频提问汇总~From recurring community questions', '重点面向工程负责人与增长团队~Focus on engineering and growth leads', '教程先给可运行步骤再讲原理~Put runnable steps before theory', '等你确认：补充到受众说明~Waiting: add to audience profile'],
      ['Globe', '产品更新~Product updates', '每周整理~Weekly', 'GitPullRequest', '检测到官网与文档新增 2 个模块~Detected 2 new docs and site pages', '同步新版本能力名称与发布口径~Sync new capability names & phrasing', '替换旧版本截图与过时参数描述~Replace outdated feature wording', '等你确认：替换旧记忆条目~Waiting: replace older entries'],
    ].map(([icon, name, time, from, what, ...done]) => d('ready',
      d('line', s('disc ai', ic(icon)), b(tr(name)), s('grow'), s('time', tr(time))),
      d('came', ic(from), tr(what)),
      done.map((x) => d('line', check(), s('', tr(x))))))),
  },

  reachask: {
    alt: '在洞察页向对话助手提问，它结合搜索、AI 搜索和流量数据回答，并建议立即执行的任务~Ask the growth assistant on Insights: it checks search, AI search, and traffic data and suggests a task to run',
    draw: () => d('bit ask',
      d('bubble me', bar(100)),
      d('bubble', bar(86), bar(62), d('refs', ['Search', 'Sparkles', 'TrendingUp'].map((x) => s('disc ai', ic(x)))))),
  },
};
