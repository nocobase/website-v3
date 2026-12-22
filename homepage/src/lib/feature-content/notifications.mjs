// Copy and illustration plan for features/notifications. See ./README.md for the shape.
export default {
  lead: [
    '业务事件发生时，按每个人选的渠道和语言送达，每条投递都有记录。',
    'Business events reach each person on the channels and in the language they choose, with a record of every delivery.',
  ],
  hero: ['notifyinbox'],
  specs: [
    ['bell-ring', ['统一通知中心', 'Notification center'], ['集中管理通知模板、发送渠道和完整投递记录。', 'Manage templates, delivery channels, and logs in one place.']],
    ['sliders-horizontal', ['个人接收偏好', 'User preferences'], ['成员按通知类型自选渠道，关键通知支持锁定必收。', 'Users pick channels per notification; required alerts stay locked on.']],
    ['message-square', ['多渠道投递', 'Multi-channel delivery'], ['覆盖 SMTP / Resend 邮件、短信、飞书与钉钉。', 'Deliver via SMTP/Resend email, SMS, Feishu, and DingTalk.']],
    ['smartphone', ['站内信与 Web Push', 'Inbox and Web Push'], ['支持桌面和手机浏览器推送，审批消息可直达处理。', 'Desktop and mobile browser push, with direct links to act on approvals.']],
    ['radio', ['WebSocket 实时推送', 'Realtime WebSockets'], ['新消息和未读数即时刷新，无需轮询。', 'Live inbox updates and unread counts over WebSockets, no polling.']],
    ['file-text', ['多语言模板', 'Localized templates'], ['每种通知一份模板，按收件人的语言生成内容。', 'One template per notification, rendered in each recipient’s language.']],
  ],
  sections: [
    {
      heading: ['一次发送，多渠道送达', 'Send once, reach every channel'],
      body: [
        '渠道和模板都在后台配置，业务代码只管发通知。换服务商、加渠道，都不用改代码。',
        'Channels and templates are set up in the admin. Your code just sends a notification, so switching providers or adding a channel needs no code change.',
      ],
      views: ['notifychannels', 'notifytemplates'],
    },
    {
      heading: ['按个人偏好和语言投递通知', 'Delivered on each user’s terms'],
      body: [
        '业务事件触发通知后，系统按每位收件人设置的渠道和语言自动渲染发送；需要强制触达的告警可锁定为不可关闭。',
        'When a business event fires, each recipient receives the alert in their preferred language and on the channels they chose, while critical alerts stay locked on.',
      ],
      views: ['notifyprefs'],
    },
    {
      heading: ['每条投递都有迹可循', 'Full delivery logs and safe retries'],
      body: [
        '发送记录按收件人和渠道逐条留痕，地址默认脱敏展示但支持完整检索；投递失败时可查看原因并记录理由后重试。',
        'Every recipient and channel gets its own log entry. Addresses are masked in the UI yet searchable in full, and failed deliveries can be retried with a recorded reason.',
      ],
      views: ['notifylogs'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取通知的 Skill，直接调用 notify() 接入业务事件，不用逐个对接渠道。',
      'Your coding agent reads the notification skill and calls notify() on business events instead of integrating each channel.',
    ],
    prompt: [
      '订单发货时，按销售负责人自己的接收偏好发通知。同一次发货重复触发也只通知一次。',
      'When an order ships, notify the sales owner using their channel preferences. Never notify twice for the same shipment.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-notification'],
      ['edit', 'server/notifications/order-shipped.ts  notificationTemplateRegistryToken'],
      ['edit', 'server/orders/ship.ts  notify(\'order.shipped\', { to, data, idempotencyKey })'],
      ['run', 'pnpm test orders'],
      ['ok', ['9 项测试通过：同一发货事件触发两次，只通知一次', '9 tests passed: duplicate ship events still notify once']],
    ],
  },
  related: ['approvals', 'mail', 'jobs'],
  manual: [
    ['foundation/notifications', '通知', 'Notifications'],
  ],
};
