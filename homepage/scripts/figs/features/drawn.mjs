// Figures for things that have no page in the product: source code, terminals and architecture.
// Everything with a real page is captured from the running product instead; see ./shots.mjs.
// Strings use 'zh~en'; tr() picks the language. Keys: lowercase letters only, unique across features.
import { icons } from 'lucide';

const svg = ([name, props, children = []]) =>
  '<' + name + ' ' + Object.entries(props).map(([k, v]) => k + '="' + v + '"').join(' ') + '>' + children.map(svg).join('') + '</' + name + '>';
const icon = (name) => svg(icons[name]);
const d = (cls, html) => '<div class="' + cls.split(' ').map((c) => 'dv-' + c).join(' ') + '">' + html + '</div>';
const s = (cls, html) => '<span class="' + cls.split(' ').map((c) => 'dv-' + c).join(' ') + '">' + html + '</span>';
const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Caption of each view, shown on the gallery switch buttons and as the view's accessible name.
export const captions = {
  flowcode: ['流程定义', 'Lifecycle definition'],
  dbmigrate: ['版本化迁移', 'Versioned migrations'],
  dbdialects: ['8 种数据库', '8 databases'],
  dbbackup: ['备份与恢复', 'Backup and restore'],
  printflow: ['本地生成', 'Rendered locally'],
  plugeject: ['接管一个页面', 'Eject one page'],
  plugtrack: ['跟进上游变更', 'Track upstream changes'],
  plugshare: ['共用业务插件', 'Shared business plugin'],
  devsession: ['Coding Agent 开发一个功能', 'A coding agent building a feature'],
  devproject: ['项目结构与开发规范', 'Project layout and conventions'],
  devskills: ['随版本同步的 Skills', 'Version-synced skills'],
  devtests: ['隔离测试', 'Isolated tests'],
  joboutbox: ['事务性消息', 'Transactional messaging'],
  tenantsplit: ['平台与租户的分工', 'Platform and tenant responsibilities'],
  deployupgrade: ['升级与自动回滚', 'Upgrade with auto-rollback'],
  deploykeys: ['密钥轮换', 'Key rotation'],
  haconfig: ['切换到 Redis', 'Switch to Redis'],
  hacluster: ['多实例集群', 'Multi-instance cluster'],
};

// ---- Building blocks ----
const lexer = /(\/\/[^\n]*|(?:^|(?<=\s))#[^\n]*)|('[^'\n]*'|"[^"\n]*"|`[^`]*`)|(\$\{\w+\})|\b(import|from|export|const|await|async|return|default|new|if)\b(?!:)|\b(\d[\d_]*)\b|([\w-]+)(?=\()/gm;
const paint = (code) => {
  let out = '', at = 0;
  for (const m of code.matchAll(lexer)) {
    const kind = ['c', 's', 'v', 'k', 'n', 'f'][m.slice(1).findIndex((x) => x !== undefined)];
    out += esc(code.slice(at, m.index)) + '<i class="dv-' + kind + '">' + esc(m[0]) + '</i>';
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
};
// Code with line numbers. A leading '+' or '-' on a line marks it as added or removed.
const code = (text, { diff = false, from = 1 } = {}) => {
  let n = from;
  return d('code', text.split('\n').map((line) => {
    const mark = diff && /^[+-]/.test(line) ? line[0] : '';
    const body = diff ? line.slice(1) : line;
    const no = mark === '-' ? '' : n++;
    return d('ln' + (mark === '+' ? ' add' : mark === '-' ? ' del' : ''), '<em>' + no + '</em><span>' + (mark ? '<u>' + mark + '</u>' : '') + (paint(body) || ' ') + '</span>');
  }).join(''));
};
const dots = '<b class="dv-dots"><i></i><i></i><i></i></b>';
const terminal = (title, lines) => d('term', d('bar', dots + s('title', title)) + d('out', lines.join('')));
const cmd = (x) => d('tl cmd', '<em>$</em><span>' + x + '</span>');
const line = (x, cls = '') => d('tl ' + cls, '<span>' + x + '</span>');
const good = (x) => d('tl good', icon('Check') + '<span>' + x + '</span>');
const gap = d('tl gap', '');
const pairs = (rows, cls = '') => d('pairs ' + cls, rows.map((r) => d('pair', r.map((c) => '<span>' + c + '</span>').join(''))).join(''));
const editor = (tabs, body, { side = '', foot = '' } = {}) =>
  d('editor', d('bar', dots + d('files', tabs.map(([name, note], n) => s('file' + (n ? '' : ' on'), icon('FileCode') + name + (note ? s('note', note) : ''))).join(''))) +
    d('work', (side && d('side', side)) + d('main', body)) + (foot && d('foot', foot)));
// [depth, name, state]: state 'new' marks files the change adds, 'on' the open one; a trailing slash makes a folder.
const tree = (rows) => rows.map(([depth, name, state = '', note = '']) =>
  d('node d' + depth + (state ? ' ' + state : ''), icon(name.endsWith('/') ? 'Folder' : name.endsWith('.md') ? 'FileText' : 'FileCode') + '<span>' + name + '</span>' + (note && s('note', note)) + (state.includes('new') ? s('letter', 'A') : state.includes('mod') ? s('letter', 'M') : ''))).join('');
const chip = (x, cls = '') => s('chip ' + cls, x);
const box = (ic, title, hint = '', extra = '', cls = '') => d('box ' + cls, d('boxhead', icon(ic) + '<b>' + title + '</b>') + (hint && d('hint', hint)) + extra);
const wire = (path) => '<svg class="dv-wire" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="' + path + '"/></svg>';
const board = (...parts) => d('board', parts.join(''));

// ---- Views ----
const views = {
  flowcode: (tr) => editor([['server/lifecycles/orders.ts']], code(`export const orderLifecycle = defineLifecycle<OrderTypes>({
  name: 'orders',
  initial: 'draft',
  parameters: { remindDays: 7, handoverDays: 30 },
  transitions: {
    remind: { from: 'shipped', to: 'paymentDue', effects: [notifySales] },
    handOver: { from: 'paymentDue', to: 'collection', effects: [notifyFinance] },
    pay: { from: ['shipped', 'paymentDue', 'collection'], to: 'completed' },
  },
  triggers: {
    remindUnpaid: {
      transition: 'remind', when: 'shipped',
      after: ({ remindDays }) => days(remindDays),
    },
    handOverOverdue: {
      transition: 'handOver', when: 'paymentDue',
      after: ({ remindDays, handoverDays }) => days(handoverDays - remindDays),
    },
  },
});`, { from: 12 }), { foot: d('steps', [
    ['已发货~Shipped', '12-01', 'done'], ['已提醒销售~Sales reminded', '12-08', 'done'], ['转交财务~Handed to finance', '12-31', 'next'],
  ].map(([a, b, c]) => d('step ' + c, '<i></i><b>' + tr(a) + '</b>' + s('note', b))).join('')) }),

  dbmigrate: (tr) => editor([['202612180930_add_contract_payments.ts']], code(`export default defineMigration({
  name: '202612180930_add_contract_payments',
  async up({ builder }) {
    await builder.createCollections([
      {
        name: 'contracts',
        definition: (c) => {
          c.string('id', { length: 64 }).primary().notNull();
          c.string('contractNo', { length: 32 }).notNull();
          c.decimal('amount', { precision: 14, scale: 2 });
          c.unique(['contractNo']);
        },
      },
    ]);
  },
  async down({ builder }) {
    await builder.dropCollection('contracts');
  },
});`), { foot: d('envs', [['开发~Development', 'SQLite', '12-18 09:42'], ['预发~Staging', 'PostgreSQL', '12-19 14:05'], ['生产~Production', 'PostgreSQL', '12-21 22:10']]
    .map(([a, b, c]) => d('env', icon('CircleCheck') + '<div><b>' + tr(a) + '</b>' + d('hint', b + ' · ' + c) + '</div>')).join('')) }),

  dbdialects: (tr) => board(
    box('Code', tr('业务代码~Your business code'), 'server/ · database/', '', 'center'),
    wire('M50 0V20'),
    box('Layers', tr('统一数据访问层~Unified data access layer'), '', d('chips', ['Repository', 'Query', tr('事务~Transactions'), tr('迁移~Migrations'), 'Schema Inspector'].map((x) => chip(x)).join('')), 'center strong'),
    wire('M50 0V10M12.5 10H87.5M12.5 10V20M37.5 10V20M62.5 10V20M87.5 10V20'),
    d('grid4', ['PostgreSQL', 'MySQL', 'SQL Server', 'Oracle', 'SQLite', tr('达梦~Dameng'), tr('人大金仓~KingbaseES'), 'OceanBase'].map((x) => box('Database', x)).join('')),
    d('caption', icon('Terminal') + '<code>DB_DIALECT=dameng</code>' + s('note', tr('换数据库只改配置~Switching engines is a config change'))),
  ),

  printflow: (tr) => board(
    d('pair2', box('FileText', tr('订单确认单.docx~order-confirmation.docx'), tr('Word 模板~Word template')) + box('Database', tr('订单 SO-2026-0418~Order SO-2026-0418'), tr('华东精工机械 · 3 行明细~Eastline Machinery · 3 line items'))),
    wire('M25 0V10M75 0V10M25 10H75M50 10V20'),
    d('zone', d('zonehead', icon('Server') + tr('自己的服务器~Your own server')) +
      d('flow3', box('ShieldCheck', tr('校验权限~Check permissions'), tr('有权查看这张订单~Can view this order')) + icon('ArrowRight') + box('PenLine', tr('填入数据~Fill in data'), tr('明细、图片、二维码~Line items, images, QR codes')) + icon('ArrowRight') + box('FileOutput', tr('转换格式~Convert'), 'LibreOffice'))),
    wire('M50 0V10M25 10H75M25 10V20M75 10V20'),
    d('pair2', box('FileText', tr('订单确认单-SO-2026-0418.docx~SO-2026-0418-confirmation.docx'), tr('继续编辑~Keep editing')) + box('FileCheck', tr('订单确认单-SO-2026-0418.pdf~SO-2026-0418-confirmation.pdf'), tr('发给客户~Send to the customer'))),
  ),

  plugeject: (tr) => d('stack', terminal('order-app', [
    cmd('pnpm nocobase plugin eject users invite'),
    good(tr('已复制到 client/overrides/@nocobase/app-plugin-users/~Copied to client/overrides/@nocobase/app-plugin-users/')),
    good(tr('其余 27 个单元继续随插件升级~The other 27 units keep upgrading with the plugin')),
  ]) + editor([['accept-invitation-page.tsx', tr('已接管~Ejected')]], code(`   <Field label={t('email')}>
     <Input value={invitation.email} disabled />
   </Field>
   <Field label={t('name')}>
     <Input {...form.register('name')} />
   </Field>
+  <Field label={t('employeeNo')}>
+    <Input {...form.register('employeeNo')} />
+  </Field>
   <Button type="submit">{t('accept')}</Button>`, { diff: true, from: 86 }))),

  plugtrack: (tr) => terminal('order-app', [
    line(tr('# 将 @nocobase/app-plugin-users 升级到 3.0.0-beta.11 之后~# After upgrading @nocobase/app-plugin-users to 3.0.0-beta.11'), 'dim'),
    cmd('pnpm nocobase plugin eject --status'),
    line('@nocobase/app-plugin-users  ' + tr('2 个副本~2 copies')),
    pairs([['invite', '<b class="dv-warn">' + tr('上游已变更~upstream changed') + '</b>'], ['usersListUsers', tr('无变化~unchanged')]]),
    gap,
    cmd('pnpm nocobase plugin eject users invite --merged'),
    good(tr('已记录：invite 已合并到 3.0.0-beta.11~Recorded: invite merged up to 3.0.0-beta.11')),
    gap,
    cmd('pnpm nocobase plugin eject --check'),
    good(tr('覆盖目录与注册一致~Overrides and registrations agree')),
    gap,
    cmd('pnpm exec vitest run tests/server/plugin-route-overrides.test.ts'),
    good(tr('被接管的接口，匿名访问均返回 401~Every overridden route answers 401 to anonymous requests')),
  ]),

  plugshare: (tr) => board(
    d('zone solid', d('zonehead', icon('Package') + '<b>@summit/app-plugin-freight</b>' + chip('1.4.0', 'good')) +
      d('grid3', [['client/', '页面与组件~Pages and components'], ['server/', '接口与服务~Routes and services'], ['database/migrations/', '版本化迁移~Versioned migrations'], ['locales/', '多语言~Languages'], ['tests/', '隔离测试~Isolated tests'], ['skills/', '给 Agent 的用法~Usage for agents']]
        .map(([a, b]) => box('Folder', a, tr(b))).join(''))),
    wire('M50 0V10M16.7 10H83.3M16.7 10V20M50 10V20M83.3 10V20'),
    d('grid3', [['远山订单~Summit Orders', '1.4.0', 1], ['远山采购~Summit Purchasing', '1.4.0', 1], ['远山售后~Summit Service', '1.3.2', 0]]
      .map(([a, b, on]) => box('AppWindow', tr(a), 'package.json · "' + b + '"', on ? chip(tr('最新~Up to date'), 'good') : chip(tr('可升级到 1.4.0~Update to 1.4.0'), 'blue'))).join('')),
  ),

  devsession: (tr) => editor([['server/routes/work-orders.ts'], ['client/pages/work-orders/index.tsx']],
    code(`import { viewWorkOrders } from '../../shared/access.ts';

routes.get('/',
  authentication.required(),
  authorization.guard(viewWorkOrders),
  describeRoute({
    tags: ['Work orders'],
    summary: 'List work orders',
    operationId: 'workOrdersList',
    responses: { 200: listResponse(WorkOrder) },
  }),
  async (c) => {
    const scope = await c.var.authz.scope(viewWorkOrders);
    const orders = await repository.find({
      where: scope,
      orderBy: { dueAt: 'asc' },
      relations: ['customer', 'engineer'],
    });
    return c.json({ data: orders });
  },
);`), {
      side: d('zonehead', 'service-app') + tree([
        [0, 'AGENTS.md'], [0, '.agents/skills/'], [0, 'client/'], [1, 'pages/work-orders/'], [2, 'index.tsx', 'new'], [1, 'routes.ts', 'mod'], [1, 'locales/'], [2, 'zh-CN.ts', 'mod'], [2, 'en-US.ts', 'mod'],
        [0, 'server/'], [1, 'routes/'], [2, 'work-orders.ts', 'new on'], [0, 'database/main/migrations/'], [1, '202612211020_work_orders.ts', 'new'], [0, 'tests/server/'], [1, 'work-orders.test.ts', 'new'],
      ]),
    }) + d('agent', d('bar', s('title', icon('Bot') + 'Claude Code')) + d('out', [
      d('ask', tr('做一个设备工单功能：客户报修后自动建单，售后工程师只能看到自己负责的工单，关闭工单时通知客户经理。~Build equipment work orders: create one when a customer reports a fault, let service engineers see only their own, and notify the account manager on close.')),
      d('act', '<b>Read</b> AGENTS.md'),
      d('act', '<b>Skill</b> nocobase-app-development'),
      d('act', '<b>Skill</b> nocobase-app-plugin-notification'),
      d('act', '<b>Write</b> ' + tr('迁移、接口、页面和多语言~migration, API, page, and locales')),
      d('act', '<b>Bash</b> pnpm nocobase authorization check'),
      d('act', '<b>Bash</b> pnpm test work-orders'),
      good(tr('11 项测试通过~11 tests passed')),
      d('say', tr('设备工单已完成。工程师登录后只看到分配给自己的工单，用两个测试账号核对过。关闭工单会通知对应的客户经理。~Work orders are ready. Engineers see only the orders assigned to them, checked with two test accounts. Closing one notifies its account manager.')),
    ].join(''))),

  devproject: (tr) => editor([['AGENTS.md']], d('prose', [
      ['h', tr('放在哪里~Where things go')],
      ['li', '<code>client/routes.ts</code> ' + tr('声明页面~declares a page')],
      ['li', '<code>server/routes/</code> ' + tr('HTTP 接口~HTTP endpoints')],
      ['li', '<code>database/main/migrations/</code> ' + tr('结构变更~schema changes')],
      ['li', '<code>client/locales/</code> ' + tr('所有界面文字~every user-visible string')],
      ['li', '<code>tests/</code> ' + tr('测试，不和源码放在一起~tests, never beside the source')],
      ['h', tr('动手之前~Before you build')],
      ['p', tr('先读插件的 Skill，再开发它已经提供的能力。每个接口都要自己声明登录和权限。迁移一旦合并，修正只能再写一个新迁移。~Read a plugin’s Skill before building what it already does. Every route owns its own security. Once a migration is merged, every correction is a new migration.')],
    ].map(([k, x]) => d(k, x)).join('')), {
    side: d('zonehead', 'order-app') + tree([[0, 'AGENTS.md', 'on'], [0, '.agents/'], [1, 'skills/'], [1, 'rules/'], [0, 'client/'], [1, 'routes.ts'], [1, 'pages/'], [1, 'locales/'], [0, 'server/'], [1, 'plugins.ts'], [1, 'routes/'], [1, 'providers/'], [0, 'database/main/migrations/'], [0, 'packages/'], [1, 'app-plugin-orders/'], [0, 'tests/']]),
  }),

  devskills: (tr) => d('stack', terminal('order-app', [
    cmd('pnpm install'),
    line('postinstall: nocobase skills sync', 'dim'),
    good(tr('已同步 49 个 Skill 到 .agents/skills/~Synced 49 skills to .agents/skills/')),
  ]) + d('board', d('zonehead', icon('BookOpen') + '<b>.agents/skills/</b>' + s('note', tr('随已安装的版本生成~Generated from installed packages'))) +
    d('list', ['nocobase-app-development', 'nocobase-app-plugin-approvals', 'nocobase-app-plugin-authorization', 'nocobase-app-plugin-notification', 'nocobase-app-plugin-scheduler', 'nocobase-app-upgrade'].map((x) => d('item', icon('FileText') + '<code>' + x + '</code>' + s('note', '3.0.0-beta.11'))).join('')))),

  devtests: (tr) => d('stack', editor([['tests/server/work-orders.test.ts']], code(`const test = createAppTest({ createServer: createStandaloneServer });

test('engineers see only their own work orders', async ({ request }) => {
  const mine = await request('/work-orders', { as: engineer });
  expect(mine.status).toBe(200);
  expect(await ids(mine)).toEqual(['WO-0127', 'WO-0131']);
});`)) + terminal('order-app', [
    cmd('pnpm test work-orders'),
    line('RUN  ' + tr('独立数据库 · 38 个迁移已执行~isolated database · 38 migrations applied'), 'dim'),
    good(tr('报修后自动建单~a fault report creates a work order')),
    good(tr('工程师只能看到自己负责的工单~engineers see only their own work orders')),
    good(tr('关闭工单时通知客户经理~closing one notifies the account manager')),
    line('<b>Tests  11 passed</b>', 'pass'),
  ])),

  joboutbox: (tr) => board(
    d('zone', d('zonehead', icon('Database') + '<b>' + tr('同一个数据库事务~One database transaction') + '</b>' + chip(icon('Check') + tr('已提交~Committed'), 'good')) +
      d('pair2', box('Table2', 'orders', tr('新增 SO-2026-0446 · 鼎盛制造~Insert SO-2026-0446 · Pinnacle Mfg.')) + box('Send', 'outbox', 'order.placed'))),
    wire('M50 0V20'),
    box('Rabbit', 'RabbitMQ', '', d('chips', chip('orderEvents') + chip(tr('发送已确认~Publish confirmed'), 'good') + chip(tr('死信队列~Dead-letter queue'))), 'center strong'),
    wire('M50 0V10M16.7 10H83.3M16.7 10V20M50 10V20M83.3 10V20'),
    d('grid3', box('Truck', tr('发货~Shipping'), tr('已创建 SH-2026-0081~Created SH-2026-0081')) + box('ChartLine', tr('客户统计~Customer stats'), tr('订单数 12 → 13~Orders 12 → 13')) + box('CopyX', tr('重复投递~Redelivery'), tr('收件箱已有记录，跳过~Already in the inbox, skipped'), '', 'muted')),
  ),

  tenantsplit: (tr) => board(
    d('zone solid', d('zonehead', icon('Building2') + '<b>' + tr('平台~Platform') + '</b>' + s('note', tr('由你管理~Run by you'))) +
      d('chips', ['开通与配置~Provisioning', '授权与到期~Licenses and expiry', '版本升级~Upgrades', '备份~Backups', '运维监控~Monitoring'].map((x) => chip(tr(x))).join(''))),
    wire('M50 0V10M16.7 10H83.3M16.7 10V20M50 10V20M83.3 10V20'),
    d('grid3', [['华东化工~East China Chemicals', 'PostgreSQL', '200'], ['北方钢铁~Northern Steel', 'MySQL', '80'], ['南方制药~Southern Pharma', 'PostgreSQL', '120']].map(([a, db, n]) =>
      d('zone', d('zonehead', icon('Factory') + '<b>' + tr(a) + '</b>') +
        d('list', d('item', icon('AppWindow') + tr('独立应用~Own app')) + d('item', icon('Database') + db) + d('item', icon('HardDrive') + tr('独立文件~Own files')) + d('item', icon('Users') + n + tr(' 个用户~ users'))))).join('')),
    d('caption', icon('UserCog') + s('note', tr('角色、流程和数据，由各租户的管理员自己设置~Each tenant’s own admins set roles, flows, and data'))),
  ),

  // Commands and output as in app-cli's backup commands.
  dbbackup: (tr) => terminal('ops@erp', [
    cmd('pnpm nocobase backup create --output backups/1222.tar.gz'),
    good('Created backups/1222.tar.gz (48211604 bytes, SHA-256 9f2c…e41a).'),
    gap,
    cmd('pnpm nocobase backup verify backups/1222.tar.gz'),
    good('Verified backups/1222.tar.gz (SHA-256 9f2c…e41a).'),
    gap,
    cmd('pnpm nocobase backup restore backups/1222.tar.gz'),
    pairs([['Database main', 'restored'], ['Database audit', 'restored'], ['Disk contracts', 'restored'], ['Disk uploads', 'restored']], 'ok'),
  ]),

  deployupgrade: (tr) => terminal('ops@erp', [
    cmd('npx @nocobase/app-installer upgrade --dir /srv/summit/erp --to 2.4.0'),
    gap,
    pairs([['Preflight', 'port 13000 · disk 18 GB free · pm2 summit-erp'], ['Build', '2.4.0 built while 2.3.1 keeps serving'], ['Backup', 'backups/20261219_2.3.1_to_2.4.0/'], ['Migrate', '38 migrations applied']], 'ok'),
    pairs([['Health check', '/api/healthz no answer within 180 s']], 'bad'),
    pairs([['Rolled back', '2.3.1 running · databases restored']], 'back'),
    gap,
    cmd('npx @nocobase/app-installer status --dir /srv/summit/erp'),
    pairs([[tr('运行版本~Running'), '2.3.1 · ' + '<b class="dv-okc">' + tr('健康~healthy') + '</b>'], [tr('磁盘上的版本~Releases on disk'), '2.4.0 · 2.3.1 · 2.3.0'], [tr('上次操作~Last operation'), tr('升级已回滚，可修复后重试~Upgrade rolled back; fix and retry')]]),
  ]),

  deploykeys: (tr) => d('stack', editor([['config.yml']], code(`secrets:
  keys:
    - "2:\${SECRETS_KEY_2026}"
    - "1:\${SECRETS_KEY_2025}"`)) + terminal('ops@erp', [
    cmd('pnpm nocobase secrets status'),
    line('Current key: 2'),
    line('<b class="dv-warn">22 values still sealed with key 1</b>'),
    gap,
    cmd('pnpm nocobase secrets rotate'),
    pairs([['sso.clientSecrets', '6 resealed'], ['ai.providerKeys', '4 resealed'], ['mail.credentials', '12 resealed']], 'ok'),
    good('All 31 values sealed with key 2. Key 1 can be removed.'),
  ])),

  haconfig: () => editor([['config.yml']], code(` caching:
-  default: memory
+  default: shared
   providers:
+    shared: { driver: redis, connection: { host: redis.internal } }
 concurrency:
+  default: shared
+  backends:
+    shared: { adapter: redis, connection: { host: redis.internal } }
 jobs:
+  default: redis
+  backends:
+    redis: { adapter: redis, connection: { host: redis.internal } }
 queue:
+  default: redis
+  backends:
+    redis: { adapter: redis, connection: { host: redis.internal } }
 realtime:
   broker:
-    adapter: inMemory
+    adapter: redis
+    connection: { host: redis.internal }`, { diff: true, from: 41 })),

  hacluster: (tr) => board(
    box('Network', tr('负载均衡~Load balancer'), tr('erp.yuanshantech.com~erp.summitlabs.com'), '', 'center'),
    wire('M50 0V10M16.7 10H83.3M16.7 10V20M50 10V20M83.3 10V20'),
    d('grid3', box('Server', tr('实例 A~Instance A'), 'workerId 3', chip(tr('运行中~Running'), 'good')) + box('Server', tr('实例 B~Instance B'), 'workerId 7', chip(tr('更新中~Updating'), 'blue')) + box('Server', tr('实例 C~Instance C'), 'workerId 9', chip(tr('运行中~Running'), 'good'))),
    wire('M16.7 0V10M50 0V10M83.3 0V10M16.7 10H83.3M16.7 10V20M50 10V20M83.3 10V20'),
    d('grid3', box('Database', 'PostgreSQL', tr('业务数据~Business data')) + box('Zap', 'Redis', tr('缓存、锁、任务、队列、实时消息~Cache, locks, jobs, queues, realtime'), '', 'strong') + box('HardDrive', 'S3', tr('附件~Attachments'))),
    d('caption', icon('CalendarCheck') + '<b>' + tr('每日数据备份~Daily backup') + '</b>' + s('note', tr('本周期执行 1 次 · 实例 A~Ran once this period · Instance A'))),
  ),
};

export function drawn(id, lang) {
  if (!views[id]) return '';
  const zh = lang === 'zh';
  const tr = (x) => { const [a, b] = x.split('~'); return zh || b === undefined ? a : b; };
  return views[id](tr);
}
