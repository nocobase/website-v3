// Copy and illustration plan for features/agent-ready. See ./README.md for the shape.
export default {
  lead: [
    '统一的项目结构、接口契约和随版本同步的开发技能，让 Claude Code、Codex 等工具进入项目就能直接开工。',
    'A consistent project layout, clear API contracts, and version-synced skills, so Claude Code, Codex, and other tools can start building right away.',
  ],
  hero: ['devsession'],
  specs: [
    ['folder-tree', ['统一的项目结构', 'Consistent project layout'], ['页面、接口、迁移和测试各有固定位置，约定写在 AGENTS.md。', 'Pages, APIs, migrations, and tests each have a set place, with the rules in AGENTS.md.']],
    ['book-open', ['随版本同步的 Skills', 'Version-synced skills'], ['安装升级时自动同步，Agent 始终读取当前版本规范。', 'Synced on install and upgrade so coding agents match your exact version.']],
    ['terminal', ['应用专属 CLI', 'Application CLI'], ['插件自动注册子命令，应用也可扩展自己的业务命令。', 'Plugins register commands automatically; your app adds its own business commands.']],
    ['file-code', ['TypeScript 全栈工程', 'Full-stack TypeScript'], ['标准 React、Hono、OpenAPI、迁移与测试工程结构。', 'Standard React, Hono, OpenAPI, migrations, and Vitest out of the box.']],
    ['flask-conical', ['隔离测试框架', 'Isolated test harness'], ['每个用例独立启动真实应用与数据库，测试互不干扰。', 'Boot a real app instance on an isolated database per test suite.']],
    ['languages', ['内置多语言', 'Built-in i18n'], ['支持 11 种以上语言，可在应用内按翻译键覆盖任意文案。', '11+ built-in locales, with key-level string overrides right inside your app.']],
  ],
  sections: [
    {
      heading: ['换人、换模型，架构依然一致', 'One architecture across people and models'],
      body: [
        '页面、接口、迁移和测试都有固定位置，规则写在仓库里。不同的人、不同的模型接手，写出来的都是同一套结构。',
        'Pages, APIs, migrations, and tests each have a fixed place, and the rules live in the repo. Whoever picks it up next, person or model, builds the same way.',
      ],
      views: ['devproject'],
    },
    {
      heading: ['随版本同步的 Skills 与应用 CLI', 'Version-synced skills and app CLI'],
      body: [
        '每个插件自带与当前版本匹配的 Agent Skill，安装或升级时自动同步到项目里。应用 CLI 自动汇总所有插件命令，开发者和 Coding Agent 用同一套接口操作项目。',
        'Every plugin ships a version-matched Agent Skill that syncs into your project on install and upgrade. The app CLI gathers plugin commands so developers and coding agents use the exact same toolchain.',
      ],
      views: ['devskills'],
    },
    {
      heading: ['测试通过，再交到你手里', 'Tested before it reaches you'],
      body: [
        '每组用例都启动一个真实应用和独立数据库。Agent 写完代码，先自己验证登录、权限和业务规则。',
        'Every suite boots a real app on its own database, so agents verify sign-in, permissions, and business rules before handing work back.',
      ],
      views: ['devtests'],
    },
    {
      heading: ['开箱即用的多语言', 'Built-in localization'],
      body: [
        '内置 11 种以上语言。插件界面文案走统一翻译键，在应用里覆写即可调整措辞，不必改动插件源码。',
        '11+ built-in locales out of the box. Plugin copy uses translation keys you can override in your app without touching plugin code.',
      ],
      views: ['pluglocale'],
    },
  ],
  agent: {
    body: [
      '直接说业务需求。Coding Agent 会先读 AGENTS.md 和对应的 Skill，按项目规范写代码、补测试。',
      'Just describe the business need. Your coding agent reads AGENTS.md and the matching skills, then writes code and tests by the project’s conventions.',
    ],
    prompt: [
      '做一个设备工单功能：客户报修后自动建单，售后工程师只能看到自己负责的工单，关闭工单时通知客户经理。',
      'Build equipment work orders: create one when a customer reports a fault, let service engineers see only their own, and notify the account manager on close.',
    ],
    lines: [
      ['skill', 'AGENTS.md  →  nocobase-app-development'],
      ['edit', 'database/main/migrations/202612211020_work_orders.ts'],
      ['edit', 'server/routes/work-orders.ts  authorization.guard(viewWorkOrders)'],
      ['edit', 'client/pages/work-orders/index.tsx'],
      ['run', 'pnpm nocobase authorization check &amp;&amp; pnpm test work-orders'],
      ['ok', ['11 项测试通过：工程师只能看到自己负责的工单', '11 tests passed: engineers see only their own work orders']],
    ],
  },
  related: ['plugins', 'jobs', 'agents'],
  manual: [
    ['start/first-feature', '开发第一个业务功能', 'Build your first business feature'],
    ['foundation/cli-and-mcp', 'CLI 与 MCP', 'CLI and MCP'],
  ],
};
