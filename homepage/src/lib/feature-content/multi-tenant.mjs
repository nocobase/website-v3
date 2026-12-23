// Copy and illustration plan for features/multi-tenant. See ./README.md for the shape.
export default {
  lead: [
    '给每家客户一套独立的应用、数据库和访问地址，开通、续期和升级都在一处完成。',
    'Give every customer their own app, database, and URL, and handle provisioning, renewals, and upgrades from one place.',
  ],
  hero: ['tenantlist'],
  specs: [
    ['boxes', ['独立应用实例', 'Dedicated instances'], ['每家客户单独运行，互不影响。', 'Every customer runs separately, with no shared process.']],
    ['database', ['数据物理隔离', 'Physical data isolation'], ['数据库和文件各存各的，平台不保存租户业务数据。', 'Separate databases and files; the platform never holds tenant data.']],
    ['list-checks', ['向导式开通', 'Guided provisioning'], ['选版本、节点和门户，自动完成部署与登录配置。', 'Pick a version, node, and portals; deployment and sign-in are automatic.']],
    ['calendar-clock', ['授权与到期', 'Licenses and expiry'], ['按租户控制门户、用户数和有效期，到期转为只读。', 'Set portals, user limits, and expiry per tenant; expired tenants go read-only.']],
    ['layers', ['分批升级', 'Staged upgrades'], ['逐个租户备份、升级、检查，失败只还原这一家。', 'Back up, upgrade, and check one tenant at a time; a failure restores only that one.']],
    ['activity', ['运维监控', 'Operations monitoring'], ['节点容量、实例状态和即将到期的租户集中查看。', 'Watch node capacity, instance health, and upcoming expiries.']],
  ],
  sections: [
    {
      heading: ['开箱即用的多租户平台', 'Dedicated-instance multi-tenancy'],
      body: [
        '面向 SaaS 或多客户交付，一分钟即可为新客户开通独立实例、数据库、文件存储和访问地址。平台侧只保存开通、授权与监控信息，租户数据彻底物理隔离。',
        'Built for SaaS and multi-client delivery: provision an isolated instance, database, file store, and domain per customer in minutes. The control plane keeps only provisioning, licensing, and health data.',
      ],
      views: ['tenantcreate', 'tenantdetail'],
    },
    {
      heading: ['一家升级失败，不影响其他客户', 'One failed upgrade never spreads'],
      body: [
        '升级按租户依次进行，每家先备份，再迁移和检查。哪家没通过就自动还原哪家，其他客户照常使用。',
        'Upgrades run tenant by tenant: back up, migrate, check. If one fails, only that tenant is restored while everyone else keeps working.',
      ],
      views: ['tenantupgrade'],
    },
    {
      heading: ['平台管开通，客户管自己的业务', 'You run the platform, they run their app'],
      body: [
        '平台侧只负责开通、授权和监控。进到租户里，角色、流程和数据都由客户自己的管理员设置。',
        'The platform covers provisioning, licensing, and monitoring. Inside each tenant, the customer’s own admins set roles, flows, and data.',
      ],
      views: ['tenantsplit'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取多租户的开发规范，把业务做成租户应用版本，测试通过后再发布给客户。',
      'Your coding agent reads the multi-tenant guide, packages your app as a tenant version, and publishes it once tests pass.',
    ],
    prompt: [
      '把设备云发布成 v2.4.0，先给「华东化工」的测试租户升级，检查通过后再给其他租户分批升级。',
      'Publish the equipment cloud as v2.4.0. Upgrade East China Chemicals’ test tenant first, then roll out to the rest in batches once checks pass.',
    ],
    lines: [
      ['skill', 'nocobase-deploy-cli'],
      ['run', 'pnpm nocobase deploy artifact upload --build --yes'],
      ['run', 'pnpm nocobase deploy instance plan east-china-test'],
      ['ok', ['测试租户健康检查通过；其余 7 个租户已加入升级计划，等待确认', 'Test tenant healthy; 7 more tenants are queued and waiting for your go-ahead']],
    ],
  },
  related: ['multi-app', 'deployment', 'high-availability'],
  manual: [
    ['platform/multi-tenant/overview', '多租户概览', 'Multi-tenancy overview'],
    ['platform/multi-tenant/apps-and-releases', '发版与租户升级', 'Releases & upgrades'],
    ['platform/multi-tenant/tenants', '租户管理', 'Tenant management'],
    ['platform/multi-tenant/operations', '监控与备份运维', 'Monitoring & backup'],
  ],
};
