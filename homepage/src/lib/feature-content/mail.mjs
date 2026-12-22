// Copy and illustration plan for features/mail. See ./README.md for the shape.
export default {
  lead: [
    '把个人与团队邮箱直接接入业务页面，客户往来邮件就在订单和客户旁边。',
    'Embed personal and team mailboxes inside your app, with customer threads right beside the orders they’re about.',
  ],
  hero: ['mailinbox'],
  specs: [
    ['mail', ['个人邮箱', 'Personal mailboxes'], ['支持 Gmail、Microsoft 365 及任意 IMAP/SMTP 邮箱。', 'Connect Gmail, Microsoft 365, or any IMAP/SMTP server.']],
    ['users', ['团队邮箱', 'Team mailboxes'], ['按客户域名汇总全组往来邮件，主管只读查看。', 'View team-wide threads by customer domain, read-only for leads.']],
    ['refresh-cw', ['断点续传同步', 'Resumable sync'], ['同步进度随检查点保存，重启后自动续传。', 'Checkpointed sync resumes where it stopped after restarts.']],
    ['send', ['幂等与定时发信', 'Reliable sending'], ['支持服务端定时发信，网络重试不会重复发出。', 'Server-side scheduled sends with idempotent retries that never send twice.']],
    ['link', ['关联业务记录', 'Linked to records'], ['按客户域名匹配往来邮件，显示在订单和客户页。', 'Match threads by customer domain and show them on orders and accounts.']],
    ['pen-line', ['Agent 起草回复', 'Agent-drafted replies'], ['业务 Agent 结合订单与库存起草，由本人核对发出。', 'Agents draft from orders and stock; the mailbox owner reviews and sends.']],
  ],
  sections: [
    {
      heading: ['客户往来邮件，直接关联业务记录', 'Customer threads right on the record'],
      body: [
        '在客户或订单详情页，自动按域名汇总相关邮件并标注本单往来。主管可通过团队邮箱只读查看全组沟通记录，不用翻聊天记录找上下文。',
        'Order and customer pages list threads by domain and highlight messages tied to that record. Team leads can read the team’s customer history directly, read-only.',
      ],
      views: ['mailorder', 'mailteam'],
    },
    {
      heading: ['断点续传同步，重试不重发', 'Resumable sync and idempotent sending'],
      body: [
        '拉取邮件时每页都与检查点一起落库，服务重启后从断点继续，不重不漏。每封外发邮件携带唯一请求号，超时重试也只会发出一封。',
        'Each synced page commits alongside its checkpoint, so restarts resume cleanly without gaps. Outgoing mail carries an idempotency key so retrying after a timeout never sends twice.',
      ],
      views: ['mailsync', 'mailsend'],
    },
    {
      heading: ['Agent 写好草稿，人来确认发送', 'Agents draft, people send'],
      body: [
        '新邮件到了，业务 Agent 先查好订单、库存和交期，把回复写成草稿。核对无误，点一下就能发出。',
        'When a message arrives, a business agent looks up the order, stock, and delivery dates and prepares a draft. Check it and send.',
      ],
      views: ['maildraft'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取邮件的 Skill，用 MailClient 接入业务，未经授权不会连接邮箱或发送真实邮件。',
      'Your coding agent reads the mail skill to wire up MailClient, and never connects a mailbox or sends live email without permission.',
    ],
    prompt: [
      '订单发货后，给客户联系人发一封发货确认邮件。订单详情页里展示和这家客户的往来邮件。',
      'When an order ships, email a shipping confirmation to the customer contact. Show email threads with that customer on the order detail page.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-mail'],
      ['edit', 'server/orders/ship.ts  mailClient.send({ to, template, idempotencyKey })'],
      ['edit', 'client/pages/orders/mail-section.tsx  listMessages({ participant })'],
      ['run', 'pnpm test orders'],
      ['ok', ['7 项测试通过：超时重试也只发出一封确认邮件', '7 tests passed: a retry after a timeout still sends one confirmation']],
    ],
  },
  related: ['notifications', 'agents', 'storage'],
  manual: [
    ['foundation/mail/overview', '邮箱概览', 'Mailboxes overview'],
    ['foundation/mail/team', '团队邮箱', 'Team mailboxes'],
  ],
};
