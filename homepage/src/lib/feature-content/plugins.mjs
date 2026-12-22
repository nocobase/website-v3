// Copy and illustration plan for features/plugins. See ./README.md for the shape.
export default {
  lead: [
    '所有内置能力都是可组合的源码插件：标准功能按需启用，需要定制时只接管单个页面或接口，其余部分继续随官方升级。',
    'Every built-in capability is a standard TypeScript plugin in your repo. Enable what you need, eject a single page or API route when requirements diverge, and keep upgrading everything else.',
  ],
  hero: ['pluglist'],
  specs: [
    ['blocks', ['全模块插件化', 'Everything is a plugin'], ['30 多项企业级能力均以插件提供，按需注册启用。', '30+ enterprise capabilities packaged as modular plugins enabled on demand.']],
    ['file-output', ['局部接管（eject）', 'Granular ejection'], ['按单个页面或接口接管源码，不影响插件其他部分升级。', 'Copy one page or API route into your app while the rest stays upgradeable.']],
    ['package', ['跨项目业务插件', 'Shared business plugins'], ['把通用业务封装为内部插件，各项目锁定版本独立升级。', 'Package shared domain logic once and pin versions independently per project.']],
    ['puzzle', ['扩展点', 'Extension points'], ['插件选项和服务接口就能改行为，不必接管源码。', 'Change behavior through plugin options and service tokens, no eject needed.']],
    ['git-compare', ['接管状态追踪', 'Eject tracking'], ['升级后列出哪些接管副本的上游有改动。', 'After an upgrade, see which ejected copies changed upstream.']],
    ['workflow', ['依赖自动补齐', 'Prerequisites included'], ['启用插件时，需要的前置插件一并注册。', 'Enabling a plugin registers whatever it depends on.']],
  ],
  sections: [
    {
      heading: ['插件即代码，环境完全一致', 'Plugins as code, reproducible everywhere'],
      body: [
        '启用插件只需一条命令，依赖包、前后端注册与前置插件一次写进代码仓库。改动走正常的 Git 评审，各环境构建出完全一致的应用。',
        'One command installs the package, wires client and server registrations, and adds prerequisites directly to your repo. Changes go through Git review so every environment builds identically.',
      ],
      views: ['plugcommands'],
    },
    {
      heading: ['只接管要改的一处，其余继续升级', 'Eject one unit, keep upgrading the rest'],
      body: [
        '执行 <code>plugin eject</code> 将单个页面或接口复制到应用源码里定制，插件其余功能仍随官方升级。升级后运行 <code>--status</code>，就能查看哪些接管副本的上游有变更。',
        'Run <code>plugin eject</code> to copy a single page or API route into your app for customization while the rest stays managed. After upgrading, <code>--status</code> shows which copies have upstream changes.',
      ],
      views: ['plugeject', 'plugtrack'],
    },
    {
      heading: ['把共用业务封装成插件，跨项目复用', 'Package shared logic for reuse across projects'],
      body: [
        '数据表、接口、页面、多语言和自动化测试都可以打包成独立插件。在多个内部系统或客户项目间复用核心能力，各项目锁定自己的版本节奏。',
        'Bundle tables, routes, pages, translations, and tests into a single plugin. Reuse proven modules across internal apps or client deliveries, with each project pinning its own version.',
      ],
      views: ['plugshare'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 先读取对应插件的 Skill，仅接管需要改动的页面和接口，并用自动化测试守住登录和权限边界。',
      'Your coding agent reads the plugin’s skill first, ejects only the page and route it needs to customize, and runs tests to verify auth and permissions stay intact.',
    ],
    prompt: [
      '给用户列表加一列「工号」，邀请新同事时设为必填。用户管理的其余部分继续沿用官方插件，方便后续升级。',
      'Add an Employee No. column to the user list and make it required on invitations. Keep the rest of user management on the official plugin so upgrades stay clean.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-users'],
      ['skill', 'nocobase-app-development  references/plugin-overrides.md'],
      ['run', 'pnpm nocobase plugin eject users settingsUsers usersListUsers usersInviteUsers'],
      ['edit', 'client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx'],
      ['edit', 'server/overrides/@nocobase/app-plugin-users/routes/users/list.ts  .extend({ employeeNo })'],
      ['run', 'pnpm nocobase plugin eject --check && pnpm exec vitest run tests/server'],
      ['ok', ['2 个接管的接口匿名访问返回 401，其余 25 个单元仍随插件升级', '2 overridden routes return 401 anonymously; the other 25 units still upgrade with the plugin']],
    ],
  },
  related: ['agent-ready', 'database', 'multi-app'],
  manual: [
    ['foundation/plugins', '插件', 'Plugins'],
    ['agent/built-in-capabilities', '复用底座能力', 'Reuse built-in capabilities'],
  ],
};
