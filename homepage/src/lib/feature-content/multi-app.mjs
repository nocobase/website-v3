// Copy and illustration plan for features/multi-app. See ./README.md for the shape.
export default {
  lead: [
    '先在一个应用里按角色拆分门户，系统多了再拆成多个应用；员工一次登录，随时切换。',
    'Start with role-based portals inside one app, split into separate apps as you grow, and keep a single sign-in across all of them.',
  ],
  hero: ['multiapps'],
  specs: [
    ['panels-top-left', ['多业务门户', 'Business portals'], ['一个应用内拆分多个独立门户，各有专属菜单与首页。', 'Run multiple portals inside one app, each with its own menu and home.']],
    ['toggle-right', ['门户分级授权', 'Portal access control'], ['按角色分别控制门户入口、页面访问与业务操作。', 'Control portal entry, page access, and business operations per role.']],
    ['layout-grid', ['多应用工作台', 'My Apps workspace'], ['托管应用与外部系统集中展示，一键切换。', 'One launcher for both hosted NocoBase apps and external systems.']],
    ['key-round', ['OIDC 身份提供方', 'OIDC identity provider'], ['主应用作为统一 IdP，为每个子应用签发独立客户端凭据。', 'The main app acts as an OIDC IdP, issuing dedicated clients per child app.']],
    ['log-in', ['平台单点登录', 'Platform SSO'], ['全平台一次登录，各子应用仍独立管理自己的角色与权限。', 'Sign in once across apps while each app manages its own permissions.']],
    ['server', ['集中应用托管', 'Central app hosting'], ['在一处统一管理构建产物、运行实例与部署记录。', 'Manage build artifacts, running instances, and release history in one console.']],
    ['cpu', ['节点守护进程', 'Node daemon'], ['在远程服务器安装轻量守护进程，即可接入统一调度。', 'Install the lightweight daemon on any server to bring it under central hosting.']],
    ['power', ['按需启停', 'On-demand scaling'], ['低频或测试实例空闲时自动休眠，有访问时自动唤醒。', 'Idle instances stop automatically and wake up on the next request.']],
  ],
  sections: [
    {
      heading: ['单应用按角色拆分多门户', 'Multiple portals inside one app'],
      body: [
        '设备运维、备件库存和售后服务可作为同一应用里的三个独立门户运行，各自拥有菜单、首页与权限，底层共享账号、数据与发布版本。',
        'Run Equipment Ops, Spare Parts, and Field Service as separate portals inside one app. Each has its own menus, home page, and role grants while sharing accounts, data, and releases.',
      ],
      views: ['multiportal', 'multirole'],
    },
    {
      heading: ['多应用统一入口与平台单点登录', 'Multi-app workspace and platform SSO'],
      body: [
        '订单、仓储、财务等系统各自保持独立代码库、数据库与发版节奏。员工一次登录后即可从「我的应用」或顶栏随时切换，权限边界仍由各应用独立管控。',
        'Keep orders, warehouse, and finance in separate codebases with their own databases and release cycles. Users sign in once, switch apps from My Apps or the header, and follow each app’s own permissions.',
      ],
      views: ['multisso'],
    },
    {
      heading: ['集中托管，按需启停实例', 'Central hosting with on-demand runtime'],
      body: [
        '构建产物、实例状态与发布记录集中在主应用管理。远程服务器装上节点守护进程即可接入，空闲实例按策略自动停止，有访问时自动拉起。',
        'Manage builds, instances, and deployment logs from the main app. Attach remote servers by installing the node daemon, and let idle apps stop automatically until the next visit.',
      ],
      views: ['multinodes'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取多门户和部署的 Skill，按标准脚手架创建门户、配置权限并部署到目标环境。',
      'Your coding agent reads the multi-portal and deployment skills to scaffold portals, wire permissions, and deploy to target environments.',
    ],
    prompt: [
      '在远山设备云里新增一个「备件库存」门户，包含概览、备件清单和仓库三个页面。备件管理员可进入该门户，库存调拨需要单独授权。完成后部署到测试环境。',
      'Add a Spare Parts portal to our equipment cloud with Overview, Parts, and Warehouses pages. Grant access to parts managers, require a separate permission for stock transfers, and deploy to staging.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-multi-portal-development'],
      ['run', 'pnpm create @nocobase/portal@beta spare-parts --title \'zh-CN=备件库存\' --title \'en-US=Spare Parts\' --icon Warehouse'],
      ['edit', 'packages/app-portal-spare-parts/client/routes.ts  pageAccess(\'overview\' | \'parts\' | \'warehouses\')'],
      ['edit', 'packages/app-portal-spare-parts/server/routes.ts  definePortalApiRoutes · authz.guard(transfer)'],
      ['skill', 'nocobase-deploy-cli'],
      ['run', 'pnpm nocobase deploy artifact upload --build --yes && pnpm nocobase deploy instance plan dev'],
      ['ok', ['备件库存门户已部署：备件管理员可进入，缺少调拨权限的角色调用接口返回 403', 'Spare Parts portal deployed: parts managers can enter, and roles without the transfer grant get 403']],
    ],
  },
  related: ['multi-tenant', 'authentication', 'deployment'],
  manual: [
    ['platform/overview', '门户、应用与租户', 'Portals, apps and tenants'],
    ['platform/multi-portal', '多门户', 'Multi-portal'],
    ['platform/multi-app', '多应用', 'Multi-app'],
  ],
};
