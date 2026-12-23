// NocoSupport's screens. Labels and what the agent does follow the running app (its wording is in client/locales) and doc/content/apps/support;
// the companies and people are made up. Strings are 'zh~en'.
import { ic, d, s, b, tag, bar, check, slip } from './ui.mjs';

// One customer's ticket: where it came from, who wrote it, and what they said.
const ticket = (tr, icon, name, said) => d('ticket', s('disc', ic(icon)), d('grow', b(tr(name)), d('dim', tr(said))));

export const views = {
  supdraft: {
    alt: '客户问传感器读数偏高，Agent 查了过往工单和校准手册，起草好回复等客服发送~A customer reports high sensor readings; the agent checks past tickets and the calibration manual, and drafts a reply for your team to send',
    draw: (tr) => slip(tr, {
      agent: '调查工单~Investigate ticket', did: '查完并起草了回复~looked into it and drafted a reply', time: '2 分钟前~2m',
      initial: '李~LR', name: '李然~Lena Ross', sub: '华川精密 · #128~Harbor Precision · #128', tone: ['剩 59 分钟~59m left', 'info'],
      channel: 'MessagesSquare', said: '来自客户群~From the customer’s channel', quote: '“新到的传感器，读数都偏高，怎么办？”~“The sensors that just arrived all read high. What should we do?”',
      head: 'Agent 查到~What the agent found',
      done: ['过往工单：同一批次报过，重新校准后解决~A past ticket: same batch, solved by recalibrating', '校准手册：第 4 节写了具体步骤~The calibration manual: section 4 has the steps', '回复已写好，附上步骤和出处~The reply is drafted, with the steps and the source'],
      ask: '编辑~Edit', askIcon: 'Pencil', skip: '驳回~Reject', accept: '采用并发送~Use and send',
    }),
  },

  suphandover: {
    alt: '客户询问退款，涉及费用和合同，Agent 不直接回答，转给客服并写明原因~A customer asks for a refund; it involves cost and a contract, so the agent does not answer and hands it to a person with the reason',
    draw: (tr) => slip(tr, {
      agent: '自动回复~Automatic reply', did: '转给了客服~handed it to your team', time: '6 分钟前~6m',
      initial: '陈~MT', name: '陈杰~Mark Taylor', sub: '青禾医疗 · #135~Greenfield Medical · #135', tone: ['待回复~Needs a reply', 'info'],
      channel: 'Mail', said: '来自邮件~From email', quote: '“我们想提前终止服务，剩下的费用能退吗？”~“We want to end the service early. Can the rest be refunded?”',
      head: '为什么转给你~Why it came to you',
      done: ['涉及费用和合同，需要人来决定~It involves cost and a contract, so a person decides', '没有直接答复客户~The customer has not been given an answer', '已通知负责人林悦~The owner, Nora Lin, has been told'],
      ask: '工单助手~Ticket assistant', skip: '发起审批~Request approval', skipIcon: 'Stamp', accept: '回复客户~Reply',
    }),
  },

  supsame: {
    alt: '三位客户从不同渠道报了同一个问题，归成一组，只建一个任务，完成后通知每张工单的负责人~Three customers report the same problem through different channels; they are grouped, one task is created, and each ticket’s owner is told when it is done',
    draw: (tr) => d('merge',
      d('tickets', d('boxhead', tr('三位客户，同一个问题~Three customers, one problem')),
        ticket(tr, 'MessagesSquare', '华川精密~Harbor Precision', '新到的传感器读数偏高~New sensors read high'),
        ticket(tr, 'Mail', '恒远物流~Evergreen Logistics', '测出来的数比实际高~Values are above actual'),
        ticket(tr, 'Globe', '青禾医疗~Greenfield Medical', '监测数值一直偏大~Readings stay too high')),
      d('join'),
      d('task', d('boxhead', tr('只建一个任务~One task')),
        d('taskcard', d('line', s('disc ai', ic('Wrench')), b(tr('复检 B12 批次~Recheck batch B12'))),
          d('dim', tr('周航负责 · 同步到 Jira~Ethan Zhou · synced to Jira')),
          d('told', d('hint', tr('完成后，通知负责人~Owners told when it is done')),
            ['华川精密~Harbor Precision', '恒远物流~Evergreen Logistics', '青禾医疗~Greenfield Medical'].map((x) => d('line', check(), s('grow', tr(x)), s('dim', tr('已通知~Told')))))))),
  },

  supgate: {
    alt: '最近 50 条试运行的回复，47 条原样发出，3 条改过再发，达到 90% 的标准~Of the last 50 trial replies, 47 went out unchanged and 3 were edited first, which passes the 90% mark',
    draw: (tr) => d('gate',
      d('line', b(tr('最近 50 条试运行的回复~The last 50 trial replies')), s('grow'), s('hint key', '<i></i>' + tr('原样发出~Sent as drafted')), s('hint key edited', '<i></i>' + tr('改过再发~Edited first'))),
      d('dots', Array.from({ length: 50 }, (_, i) => ([13, 28, 41].includes(i) ? '<i class="av-edited"></i>' : '<i></i>'))),
      d('verdict', s('big', '94%'), d('grow', b(tr('原样发出~Sent as drafted')), d('dim', tr('标准是 90%~The mark is 90%'))), tag(tr('可以开启直接发送~Ready to send directly'), 'ok', 'Check'))),
  },

  // These four stand beside a title and a sentence, so they are pictures: bars for the text, no words.
  supchat: {
    alt: '客户在群里提问，回复也出现在群里~A customer asks in a group chat and the reply appears there',
    draw: () => d('bit group',
      d('line', s('disc', ic('UserRound')), d('bubble', bar(88), bar(60))),
      d('line back', d('bubble me', bar(84)), s('disc ai', ic('Headset')))),
  },

  supmail: {
    alt: '客户来信和回复在同一个邮件线程里~A customer’s email and the reply in one thread',
    draw: () => d('bit linked thread',
      d('target quiet', s('disc', ic('Mail')), d('grow', bar(46), bar(84))),
      d('wire'),
      d('target', s('disc ai', ic('Reply')), d('grow', bar(40), bar(72)))),
  },

  supform: {
    alt: '网页上的提交表单~A form on a web page',
    draw: () => d('bit webform', d('sheetform', bar(38), d('field', bar(52)), d('field tall', bar(80), bar(58)), s('btn pri', ic('Send')))),
  },

  suphelper: {
    alt: '在工单上向工单助手提问，它查资料后回答，并列出查了什么~Ask the ticket assistant on a ticket: it looks things up, answers, and lists what it checked',
    draw: () => d('bit ask',
      d('bubble me', bar(100)),
      d('bubble', bar(86), bar(64), d('refs', ['Ticket', 'BookOpen', 'Github'].map((x) => s('disc ai', ic(x)))))),
  },
};
