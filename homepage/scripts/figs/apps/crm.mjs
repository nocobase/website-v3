// NocoCRM's screens. Labels, stages and layout follow the running app (its wording is in client/locales/crm);
// the companies and people are made up. Strings are 'zh~en'.
import { ic, d, s, b, btn, check, bar, slip } from './ui.mjs';

export const views = {
  crmlead: {
    alt: '客户在官网留言后，线索跟进 Agent 查了公司背景、评为 A 级并写好首封邮件~After a website inquiry, the lead follow-up agent checks the company, grades the lead A and drafts the first email',
    draw: (tr) => slip(tr, {
      agent: '线索跟进 Agent~Lead follow-up agent', did: '跟进了一条新线索~followed up on a new lead', time: '2 分钟前~2m',
      initial: '周~DR', name: '周晓~Dana Reed', sub: '星海物流 · 运营经理~Northwind Logistics · Operations manager', tone: ['新线索~New lead', 'info'],
      channel: 'Globe', said: '客户在官网留言~Sent from your website', quote: '“我们 300 多个网点还在用表格做巡检，想换成一套系统。”~“Our 300 depots still run inspections on spreadsheets. We want one system.”',
      done: ['查了公司背景：物流企业，1,000 人以上~Checked the company: logistics, over 1,000 employees', '评为 A 级：需求明确，值得优先联系~Graded the lead A: a clear need, worth calling first', '写好首封邮件，约本周线上沟通~Drafted the first email, proposing a call this week'],
      accept: '全部采纳~Accept all',
    }),
  },

  crmdeal: {
    alt: '客户回信后，商机跟进 Agent 核对条款、找出要审批的内容并建议进入商务谈判~After a customer’s reply, the opportunity follow-up agent checks the terms, finds what needs approval and suggests negotiation',
    draw: (tr) => slip(tr, {
      agent: '商机跟进 Agent~Opportunity follow-up agent', did: '跟进了客户回信~followed up on a reply', time: '5 分钟前~5m',
      initial: '李~LG', name: '李建~Leo Grant', sub: '华岳酒店 · 门店运营平台~Harborview Hotels · Store operations platform', tone: ['¥ 420,000~$58,000', 'muted'],
      channel: 'Mail', said: '客户回了邮件~Replied by email', quote: '“试用没问题，合同里能包含三年运维吗？”~“The trial went well. Can the contract include three years of support?”',
      done: ['核对合同条款：三年运维需要审批~Checked the terms: three-year support needs approval', '备好审批申请，采纳后提交~Prepared the approval request, submitted once you accept', '建议把商机推进到“商务谈判”~Suggests moving the deal to Negotiation'],
      accept: '采纳并推进~Accept and advance',
    }),
  },

  // These four stand beside a title and a sentence, so they are pictures: bars for the text, and only a word or two.
  crmtimeline: {
    alt: '一个商机的时间线：Agent 建议、WhatsApp、邮件和审批按时间排在一起~A deal’s timeline: agent suggestions, WhatsApp, email and approvals in one place',
    draw: (tr) => d('bit rail2', [['Sparkles', 'ai', 'Agent', 58], ['MessageCircle', '', 'WhatsApp', 40], ['Mail', '', '邮件~Email', 66], ['ListChecks', '', '审批~Approval', 34]].map(([icon, tone, name, w]) =>
      d('stop', s('disc ' + tone, ic(icon)), b(tr(name)), bar(w)))),
  },

  crmmail: {
    alt: 'Agent 为客户来信起草的回复，确认后发送~A reply the agent drafted to a customer’s email, sent once confirmed',
    draw: (tr) => d('bit letters',
      d('sheet2 back', d('line', s('disc', ic('Mail')), d('grow', bar(38), bar(62)))),
      d('sheet2', d('line', s('disc ai', ic('Sparkles')), b(tr('回复草稿~Draft reply'))), bar(96), bar(88), d('line', bar(44), s('grow'), btn(tr('发送~Send'), 'pri', 'Send')))),
  },

  crmwhatsapp: {
    alt: '一段 WhatsApp 对话，自动关联到商机~A WhatsApp conversation linked to its deal',
    draw: (tr) => d('bit linked',
      d('bubble', bar(100), bar(64)),
      d('bubble me', bar(100)),
      d('wire'),
      d('target', s('disc ai', ic('Handshake')), d('grow', b(tr('商机~Opportunity')), bar(70)), s('tick', ic('Check')))),
  },

  crmask: {
    alt: '问销售专家一个商机的进展，它给出现状，并建议一个等你确认的任务~Ask the Sales Expert about a deal: it answers with the status and suggests a task for you to confirm',
    draw: () => d('bit ask',
      d('bubble me', bar(100)),
      d('bubble', bar(92), bar(64),
        d('line', ic('SquareCheckBig'), bar(46), s('grow'), s('btn pri', ic('Check'))))),
  },

  crmready: {
    alt: 'Agent 备好的四件事：客户公司的新动态、今天的会议、一笔折扣审批，和从聊天记录整理出的线索~Four things agents have ready: news about a customer, today’s meeting, a discount request, and a lead taken from a chat',
    draw: (tr) => d('quad', [
      ['Activity', '公司信号~Company signals', '08:00', 'Globe', '华岳酒店：新任 CIO 今天上任~Harborview Hotels: a new CIO starts today', '附上公告来源~Source attached: company news', '通知负责人陈思~Told the owner, Sophie Miller', '建议本周约见新 CIO~Suggests meeting the new CIO this week'],
      ['ClipboardList', '任务准备~Task preparation', '08:30', 'Clock', '今天 10:00 方案评审会~Today 10:00: solution review', '要点：试用结果、上线范围、付款~Points: trial, rollout, payment', '要问：采购审批需要多久？~Ask: how long is procurement?', '对方：李建，决策人；邵佳，采购~Leo Grant decides; Paula Shaw buys'],
      ['ListChecks', '审批辅助~Approval review', '09:12', 'BadgePercent', '北辰能源申请 18% 折扣~Crestview Energy asks for 18% off', '比公司标准 10% 多让 8 个百分点~8 points over your 10% standard', '近半年同类最高批到 15%~15% at most in the last six months', '建议最高批 15%，意见已起草~Suggests 15% at most, comment drafted'],
      ['ClipboardPaste', '表单整理~Form capture', '09:40', 'MessageSquareText', '你粘贴了一段展会聊天~You pasted a chat from a trade show', '填好姓名、公司和职位~Filled in the name, company and title', '提炼需求：6 家院区，3 月前上线~Need: 6 clinics, live by March', '查过重复：没有相同的线索~No duplicate leads found'],
    ].map(([icon, name, time, from, what, ...done]) => d('ready',
      d('line', s('disc ai', ic(icon)), b(tr(name)), s('grow'), s('time', time)),
      d('came', ic(from), tr(what)),
      done.map((x) => d('line', check(), s('', tr(x))))))),
  },
};
