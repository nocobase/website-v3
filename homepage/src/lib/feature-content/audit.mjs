// Copy and illustration plan for features/audit. See ./README.md for the shape.
export default {
  lead: [
    '每一次写入都自动留痕、不可篡改。谁在什么时候改了什么，随时查得到。',
    'Every write is logged automatically and can’t be altered, so you always know who changed what, and when.',
  ],
  hero: ['auditlogs'],
  specs: [
    ['scroll-text', ['请求级审计日志', 'Request-level audit log'], ['自动记录每次写入到应用数据库，全程不可修改。', 'Automatically logs every write to your database, append-only and immutable.']],
    ['user-check', ['操作人与代理人', 'Actor and delegate'], ['记录谁执行，也记录 Agent 或密钥代谁执行。', 'See who acted, and on whose behalf an agent or key did.']],
    ['file-diff', ['变更前后对比', 'Before and after'], ['改动的字段逐项列出原值与新值。', 'Old and new values side by side for every changed field.']],
    ['eye-off', ['写入前脱敏', 'Pre-write redaction'], ['密码、令牌和业务密钥在落库前自动打码。', 'Passwords, tokens, and secrets are masked before hitting storage.']],
    ['file-down', ['检索与导出', 'Search and export'], ['按操作人、记录、IP 或请求 ID 查找并导出 Excel。', 'Filter by actor, record, IP, or request ID and export to Excel.']],
    ['calendar-clock', ['保留周期治理', 'Retention governance'], ['保留期限仅限人工配置，支持由运维锁定策略。', 'Human-only retention rules that operations can lock against changes.']],
  ],
  sections: [
    {
      heading: ['请求层自动审计，覆盖全部关键写入', 'Automatic request-layer auditing'],
      body: [
        '审计在请求层统一拦截，业务增删改、登录、权限与配置变更自动记入日志。谁执行的、代理谁执行、改了哪些字段都一目了然，无需在每个模块里重复埋点。',
        'Auditing runs at the request layer, automatically capturing creates, updates, deletes, sign-ins, and permission or config changes. You see who acted, on whose behalf, and what changed, with no per-feature boilerplate.',
      ],
      views: ['auditdetail'],
    },
    {
      heading: ['只读可查，不可修改、不可删除', 'Append-only by design'],
      body: [
        '审计日志不提供任何编辑或删除入口，只有设定的保留期限到期后才由清理任务自动移除。保留策略仅允许人工修改，并可由运维锁定。',
        'There is no UI or API to edit or delete audit entries. Records leave only through scheduled retention cleanup, and retention settings are human-only and lockable by ops.',
      ],
      views: ['auditsettings'],
    },
    {
      heading: ['按人、按记录查清来龙去脉', 'Trace any person or record'],
      body: [
        '按操作人、业务记录、IP 或请求 ID 检索，同一次请求带来的改动可以一起查看。结果可导出 Excel，方便内审和合规检查。',
        'Search by actor, record, IP, or request ID, and see everything a single request changed. Export the results to Excel for audits and compliance reviews.',
      ],
      views: ['auditexport'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取审计和集群就绪的 Skill，用 describeAudit 声明业务动作和需要脱敏的敏感字段。',
      'Your coding agent reads the audit and cluster-readiness skills and uses describeAudit to label business actions and redact sensitive fields.',
    ],
    prompt: [
      '给客户和订单补齐审计：调整信用额度、作废订单和发起退款都要留痕；客户手机号、身份证号和支付密钥不能写入日志。',
      'Add audit metadata for customers and orders: record credit limit changes, voided orders, and refunds, and redact customer phone numbers, ID numbers, and payment secrets before logging.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-audit'],
      ['edit', 'server/routes/customers.ts  describeAudit({ action: \'customer.updateCreditLimit\', redact: { fields: [\'mobile\', \'idNumber\'] } })'],
      ['edit', 'server/routes/orders.ts  describeAudit({ action: \'order.void\', resolveTargets })'],
      ['edit', 'server/routes/refunds.ts  describeAudit({ action: \'refund.create\', redact: { paths: [\'payment.secretKey\'] } })'],
      ['run', 'pnpm test customers orders refunds'],
      ['ok', ['3 个操作已进入审计日志；手机号、身份证号和支付密钥均脱敏为 ******', '3 actions audited; phone numbers, ID numbers, and payment secrets are redacted as ******']],
    ],
  },
  related: ['permissions', 'authentication', 'database'],
  manual: [
    ['foundation/audit-logs', '审计日志', 'Audit logs'],
  ],
};
