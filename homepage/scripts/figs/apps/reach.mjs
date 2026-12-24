// NocoReach's screens. Labels and what the agents do follow the running app (its demo project Acme, and its wording);
// the data is made up. Strings are 'zh~en'.
import { ic, d, s, b, btn, tag, bar, check, slip } from './ui.mjs';

// A page as a search engine lists it: its address, title and description, with what the agent changed marked.
const listing = (tr, state, url, title, text, kind = '') => d('listing ' + kind,
  d('line', s('hint', tr(state))), d('entryof', d('dim url', url), d('found-title', tr(title)), d('dim', tr(text))));
// 28 days of clicks, as columns this high (percent).
const days = (from, to, seed) => Array.from({ length: 28 }, (_, i) => {
  const wave = Math.sin(i * 1.7 + seed) * 5 + Math.sin(i * 0.9 + seed * 2) * 4 - (i % 7 > 4 ? 6 : 0);
  return '<i style="height:' + Math.round(from + ((to - from) * i) / 27 + wave) + '%"></i>';
});

export const views = {
  rchforum: {
    alt: '每日分析发现论坛里 5 个主题在问怎么导入 Excel，写明为什么值得做，等你交给 Agent~The daily analysis finds five forum topics asking how to import from Excel, says why it is worth doing, and waits for you to hand it to an agent',
    draw: (tr) => slip(tr, {
      agent: '每日分析~Daily analysis', did: '在论坛里发现一个机会~found an opportunity in the forum', time: '今天 09:00~Today 09:00',
      icon: 'FilePen', name: '写一篇导入 Excel 的教程~Write a tutorial on importing from Excel', sub: '新文章 · 投入小~New article · Small effort', tone: ['优先级高~High priority', 'info'],
      channel: 'MessagesSquare', said: '来自论坛~From the forum', quote: '近 14 天，5 个主题在问怎么从 Excel 导入任务。~In the last 14 days, five topics asked how to import tasks from Excel.',
      head: '为什么值得做~Why it matters',
      done: ['3 个主题还没有人回复~Three of the topics still have no reply', '网站和文档里都没有这篇教程~Neither the site nor the docs explain it', '提问的多是正在试用的团队~Most of the people asking are on a trial'],
      ask: '接着问~Ask', skip: '忽略~Dismiss', accept: '交给 Agent~Hand off to agent',
    }),
  },

  rchrank: {
    alt: '每日分析发现一个关键词排名升到第 6，但点击率很低，建议优化标题和摘要~The daily analysis finds a keyword that climbed to sixth place but is rarely clicked, and suggests improving the title and description',
    draw: (tr) => slip(tr, {
      agent: '每日分析~Daily analysis', did: '在搜索数据里发现一个机会~found an opportunity in search data', time: '今天 09:00~Today 09:00',
      icon: 'Search', name: '优化首页的标题和摘要~Improve the homepage title and description', sub: '页面修改 · 投入小~Page change · Small effort', tone: ['优先级高~High priority', 'info'],
      channel: 'ChartNoAxesColumn', said: '来自 Search Console~From Search Console', quote: '“项目管理软件”的平均排名，从第 11 升到了第 6。~“Project management software” went from position 11 to 6.',
      head: '为什么值得做~Why it matters',
      done: ['排名上来了，点击率只有 1.2%~It ranks higher, but only 1.2% click', '标题里没有出现这个词~The title does not mention the term', '只改标题和摘要，正文不动~Only the title and description change'],
      ask: '接着问~Ask', skip: '忽略~Dismiss', accept: '交给 Agent~Hand off to agent',
    }),
  },

  rchreview: {
    alt: 'Agent 改好了首页的标题和摘要，改动前后并排给你看，通过后才发布~The agent has changed the homepage title and description; you see before and after, and it is published once you approve',
    draw: (tr) => d('review',
      d('line', s('portrait', ic('FilePen')), d('grow', b(tr('优化首页的标题和摘要~Improve the homepage title and description')), d('dim', tr('Agent 已改好，等你审核~The agent is done and waits for your review'))), tag(tr('等你~Your turn'), 'info')),
      listing(tr, '改动前~Before', 'acme.example', 'Acme - 首页~Acme - Home', '欢迎来到 Acme，了解我们的产品和服务。~Welcome to Acme. Learn about our products and services.'),
      listing(tr, '改动后~After', 'acme.example', 'Acme：<mark>简单好用的项目管理软件</mark>~Acme: <mark>Simple Project Management Software</mark>', '<mark>任务、排期和甘特图放在一处</mark>，团队当天就能用起来。~<mark>Tasks, schedules, and Gantt charts in one place</mark>. Your team can start today.', 'after'),
      d('line', btn(tr('直接编辑~Edit directly'), 'link', 'Pencil'), s('grow'), btn(tr('提修改意见~Request changes'), 'out'), btn(tr('通过并发布~Approve and publish'), 'pri', 'Check'))),
  },

  rchimpact: {
    alt: '首页改动上线后 28 天的搜索点击，与上线前 28 天对比，从 860 升到 1,340~Search clicks on the homepage in the 28 days after the change went live, against the 28 days before: from 860 to 1,340',
    draw: (tr) => d('impact',
      d('line', b(tr('首页的搜索点击~Search clicks on the homepage')), s('grow'), s('hint key edited', '<i></i>' + tr('上线前 28 天~28 days before')), s('hint key', '<i></i>' + tr('上线后 28 天~28 days after'))),
      d('columns', d('days', days(42, 44, 1)), d('launch', s('hint', tr('上线~Live'))), d('days after', days(52, 86, 3))),
      d('verdict', s('big', '+56%'), d('grow', b('860 → 1,340'), d('dim', tr('第 28 天的对比~Compared on day 28'))), tag(tr('数据上升~Went up'), 'ok', 'TrendingUp'))),
  },

  // These four stand beside a title and a sentence, so they are pictures: bars for the text, no words.
  rchsearch: {
    alt: '搜索结果里，自己的页面排名上升~One’s own page climbing in the search results',
    draw: () => d('bit shelf',
      d('slot', s('disc', ic('Globe')), d('grow', bar(58))),
      d('slot new', s('disc ai', ic('Globe')), d('grow', bar(74)), s('disc ai', ic('ArrowUp'))),
      d('slot', s('disc', ic('Globe')), d('grow', bar(46)))),
  },

  rchanswer: {
    alt: 'AI 回答一个问题，并列出引用的网站~An AI answers a question and lists the sites it cites',
    draw: () => d('bit group',
      d('line back', d('bubble me', bar(84))),
      d('line', s('disc ai', ic('Sparkles')), d('bubble wide', bar(92), bar(70), d('refs', s('disc', ic('Globe')), s('disc', ic('Globe')), s('disc ai', ic('Link')))))),
  },

  rchcommunity: {
    alt: '社区里反复出现的同一个问题~The same question coming up again and again in a community',
    draw: () => d('bit crowd',
      [['UserRound', 72, 'ai'], ['UserRound', 54, ''], ['UserRound', 66, 'ai']].map(([icon, w, mine]) => d('line', s('disc', ic(icon)), d('post ' + (mine && 'same'), bar(w))))),
  },

  rchdraft: {
    alt: '说一句要做什么，AI 起草出一份做法~Say what you want done, and AI drafts a playbook',
    draw: () => d('bit ask',
      d('bubble me', bar(100)),
      d('bubble', bar(86), bar(64), d('line', ic('Workflow'), d('grow', bar(58)), check()))),
  },
};
