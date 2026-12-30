// Copy and illustration plan for features/permissions. See ./README.md for the shape.
export default {
  lead: [
    '从页面入口到每一行数据、每一个字段，用一套服务端权限体系管住人、API 密钥和业务 Agent。',
    'Server-enforced access control from pages and actions down to individual rows and fields, shared by people, API keys, and agents.',
  ],
  hero: ['permops'],
  specs: [
    ['panels-top-left', ['页面权限', 'Page access'], ['未授权页面不显示在菜单中，直接访问链接也会被拦截。', 'Unauthorized pages stay out of navigation and direct URLs are blocked.']],
    ['list-checks', ['操作权限', 'Operation permissions'], ['按业务模块细分查看、新建、编辑、审批与导出权限。', 'Granular view, create, edit, approve, and export grants per module.']],
    ['rows-3', ['行级数据范围', 'Row-level data scopes'], ['支持本人、本部门、本部门及下级或自定义筛选条件。', 'Scope rows by owner, department, sub-departments, or custom filters.']],
    ['columns-3', ['字段权限', 'Field permissions'], ['针对每个操作单独控制可读和可写的字段。', 'Set readable and writable fields independently per operation.']],
    ['user-plus', ['默认访问', 'Default access'], ['新角色自动具备基础数据范围，无需从零配置。', 'Baseline data scope applied to new roles with no manual setup.']],
    ['share-2', ['共享规则', 'Sharing rules'], ['按条件将指定记录共享给特定人员或角色。', 'Share matching records with specific people or roles.']],
    ['shield-minus', ['限制规则', 'Restriction rules'], ['划定硬性访问上限，优先级高于角色和共享规则。', 'Hard access ceilings that override any role grant or sharing rule.']],
    ['search-check', ['权限检查', 'Permission check'], ['逐层追踪某人能否执行某项操作，并直接给出原因。', 'Trace layer by layer why a user or key can or cannot perform an action.']],
    ['bot', ['统一权限边界', 'Unified boundaries'], ['人、密钥和 Agent 遵守同一套规则；仅限人工的操作对程序关闭。', 'One policy engine for people, keys, and agents, with human-only guards.']],
  ],
  sections: [
    {
      heading: ['行级数据范围与字段权限', 'Row-level scopes and field permissions'],
      body: [
        '同一张订单表，销售只能看自己的订单，主管看本部门，分公司负责人看整个区域。条件直接下推到数据库查询，页面、API、导出和 Agent 看到的结果完全一致。',
        'On the same orders table, reps see their own orders, managers see their department, and branch leads see the whole region. Filters run inside the database query, so the UI, API, exports, and agents always return the same records.',
      ],
      views: ['permrows', 'permfields'],
    },
    {
      heading: ['默认访问、共享与限制规则', 'Default, sharing, and restriction rules'],
      body: [
        '数据范围由三层规则叠加决定：默认访问和共享规则按需放宽可见范围，限制规则划定硬性上限，且始终优先。',
        'Row access combines three layers. Default access and sharing rules widen visibility where needed, while restriction rules set a hard ceiling that always wins.',
      ],
      views: ['permrules', 'permshare'],
    },
    {
      heading: ['保存前核对权限变更', 'Review permission changes before saving'],
      body: [
        '修改角色配置时，保存前会逐条列出新增、移除和范围变动，高危权限单独提醒，避免误操作放开数据。',
        'Before saving role edits, review every grant, removal, and scope change in a clear diff, with high-risk permissions flagged separately.',
      ],
      views: ['permreview'],
    },
    {
      heading: ['在线排查权限结果', 'Debug access in one place'],
      body: [
        '选定一名用户或一把 API 密钥，再指定对象和操作，系统逐层说明放行或拦截的原因，并列出最终可访问的记录。',
        'Pick any user or API key, choose a resource and action, and trace exactly why access is allowed or denied, along with the records they can reach.',
      ],
      views: ['permcheck'],
    },
    {
      heading: ['人、密钥和 Agent 共用一套边界', 'One boundary for people, keys, and agents'],
      body: [
        '个人密钥不会超过持有人权限，系统密钥绑定独立权限集，在线 Agent 默认继承当前用户的权限。标记为「仅限人工」的操作，对密钥和 Agent 一律关闭。',
        'Personal keys stay within their owner’s rights, system keys carry their own permission set, and online agents inherit the active user’s permissions. Actions marked human-only remain closed to keys and agents.',
      ],
      views: ['permagents'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取权限插件的 Skill，按标准方式声明资源、操作和数据范围，不用手写鉴权中间件。',
      'Your coding agent reads the authorization skill and declares resources, actions, and row scopes the standard way, with no hand-rolled permission middleware.',
    ],
    prompt: [
      '销售代表只能查看和编辑自己的客户和订单，销售经理看本部门及下级的全部订单。「作废订单」只允许人工在网页上确认。',
      'Sales reps can view and edit only their own customers and orders; sales managers see all orders in their department and below. Voiding an order must be confirmed by a person in the browser.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-authorization'],
      ['edit', 'server/sales-resources.ts  defineCompositeResource(\'sales.orders\')'],
      ['edit', 'server/sales-resources.ts  void: { risk: \'sensitive\', humanOnly }'],
      ['edit', 'database/seed-data/permission-sets.ts  definePermissionSet(\'sales_rep\')'],
      ['run', 'pnpm nocobase authorization check'],
      ['run', 'pnpm test orders'],
      ['ok', ['权限检查 0 个问题；销售代表仅可见本人名下的 3 张订单', 'authorization check: 0 issues; sales rep sees only their 3 orders']],
    ],
  },
  related: ['organization', 'authentication', 'agents'],
  manual: [
    ['foundation/roles-and-permissions', '角色与权限', 'Roles & permissions'],
    ['foundation/api-keys', 'API 密钥', 'API keys'],
    ['foundation/business-agents', '业务 Agent', 'Business agents'],
  ],
};
