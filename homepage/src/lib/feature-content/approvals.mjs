// Copy and illustration plan for features/approvals. See ./README.md for the shape.
export default {
  lead: [
    '在线拖拽设计流程，也可以交给 Agent 编排或随代码仓库交付；版本严格隔离，在途单据不受影响。',
    'Design approval flows visually, edit them with an agent, or ship them from Git, with strict versioning so open requests stay untouched.',
  ],
  hero: ['apprflow'],
  specs: [
    ['file-stack', ['审批定义与引擎', 'Definitions and engine'], ['表单字段随版本冻结，流转与权限全部在服务端执行。', 'Form schemas lock per version, with routing and access enforced server-side.']],
    ['workflow', ['在线流程设计器', 'Visual flow designer'], ['支持流程图、节点列表、事件钩子与代码视图切换。', 'Switch between canvas, step list, event hooks, and flow code.']],
    ['folder-git-2', ['随仓库交付', 'Git-based delivery'], ['审批定义是标准代码目录，测试通过后由人启用。', 'Store flows as code in Git, run automated tests, and activate manually.']],
    ['vote', ['条件分支与表决', 'Branching and voting'], ['按字段值自动分流，支持会签、按比例或按人数通过。', 'Route by form values with unanimous, percentage, or headcount voting.']],
    ['panels-top-left', ['自定义节点界面', 'Custom step UI'], ['任意审批节点都可替换成自己开发的 React 页面。', 'Render a custom React page at any step when a standard form isn’t enough.']],
    ['database', ['外部数据源', 'External data sources'], ['直接对 ERP 等外部数据库记录发起审批并写回状态。', 'Approve records in external ERP tables and write results back.']],
    ['inbox', ['独立审批中心', 'Approval center'], ['集中处理我的待办、已发起、已办结和抄送单据。', 'One place for pending tasks, submitted requests, history, and CC’d items.']],
    ['user-round-cog', ['委托与交接', 'Delegation and handover'], ['休假期间自动委托审批，人员异动时批量交接待办。', 'Delegate approvals while away and bulk-transfer open tasks on offboarding.']],
    ['bot', ['Agent 预审', 'Agent pre-review'], ['业务 Agent 提前核查风险并附意见，决定仍由人做。', 'Business agents check context and flag risks first; people decide.']],
  ],
  sections: [
    {
      heading: ['在线设计，或直接让 Agent 帮你改', 'Design on the canvas, or edit with an agent'],
      body: [
        '在画布上拖节点、配规则，也可以直接用自然语言告诉 Agent 要改什么。它在画布上改好后保存为草稿，等你核对确认。',
        'Drag steps and configure rules visually, or tell the agent what to change in plain language. It updates the flow and saves a draft for your review.',
      ],
      views: ['apprask'],
    },
    {
      heading: ['版本隔离，在途单据不受改版影响', 'Versioned flows that protect open requests'],
      body: [
        '每次发布都是独立版本，已提交的单据固定走提交时的流程。新版上线前先做模拟提交和差异对比，确认无误后再由人手动启用。',
        'Every release is immutable, so open requests stay on the version they started with. Simulate new paths, review the diff, and activate manually when ready.',
      ],
      views: ['apprsim', 'apprrelease'],
    },
    {
      heading: ['灵活的选人规则与节点权限', 'Flexible routing, voting, and step permissions'],
      body: [
        '审批人按组织架构和汇报线动态查找，支持会签与按比例表决。每个节点的字段权限由服务端校验，需要复杂交互时可接入自定义页面。',
        'Resolve reviewers from your org directory and reporting lines with flexible voting rules. Field access is enforced on the server at every step, and any step can mount a custom page.',
      ],
      views: ['apprnode', 'apprstep'],
    },
    {
      heading: ['连接外部系统，结果自动写回', 'Connect external systems and write results back'],
      body: [
        '直接对外部数据库里的订单发起审批：提交前通过事件校验信用额度，审批通过后自动把最新状态写回 ERP。',
        'Run approvals directly on records in external databases. Check credit limits before submission and write the final status back to your ERP automatically.',
      ],
      views: ['apprevents'],
    },
    {
      heading: ['待办集中处理，Agent 先看一遍', 'One inbox, pre-reviewed by agents'],
      body: [
        '待处理、已发起、已办结和抄送的单据都在审批中心。业务 Agent 提前核查风险并附上意见，是否通过仍由人决定。',
        'Pending, submitted, finished, and CC’d requests live in one approval center. Business agents check for risks and attach their notes first; people decide.',
      ],
      views: ['apprcenter', 'apprdoc'],
    },
    {
      heading: ['委托代理与批量交接', 'Delegation and task handover'],
      body: [
        '审批人休假前设置好委托规则，期间待办自动转给代理人；员工离职或调岗时，管理员可一键批量交接所有在途任务，流程不会卡住。',
        'Set a delegate before time off so incoming tasks route automatically. When someone leaves or changes roles, admins transfer their open tasks in bulk so nothing stalls.',
      ],
      views: ['apprdelegate'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取审批插件的 Skill，把流程写成标准代码文件，并用 JSON 测试用例验证每条分支。',
      'Your coding agent reads the approvals skills, writes flows as repository files, and tests every branch with JSON test cases.',
    ],
    prompt: [
      '给大额订单审批加一条规则：折扣超过 15% 时先由财务中心复核，60% 同意才通过，再交总经理审批。通过后把 ERP 里的订单状态更新为生产中。',
      'Update large-order approval so discounts over 15% go to Finance for price review with a 60% vote threshold before reaching the general manager. Once approved, set the ERP order status to In production.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-approvals'],
      ['skill', 'nocobase-app-plugin-approvals-pro'],
      ['edit', 'approvals/large-order/flow.json  values.discount &gt; 0.15'],
      ['edit', 'approvals/large-order/hooks/afterEnd.ts  outbox(\'salesOrders\')'],
      ['edit', 'approvals/large-order/tests/discount.test.json'],
      ['run', 'pnpm nocobase approvals check approvals/large-order --offline &amp;&amp; pnpm nocobase approvals test approvals/large-order'],
      ['ok', ['6 个用例全部通过；V3 候选版本已生成，可在设计器中核对并启用', '6 cases passed; V3 candidate is ready to review and activate in the designer']],
    ],
  },
  related: ['organization', 'lifecycles', 'notifications'],
  manual: [
    ['foundation/approvals/overview', '审批概览', 'Approvals overview'],
    ['foundation/approvals/design-with-agent', '用 Agent 设计流程', 'Design with an Agent'],
    ['foundation/approvals/designer', '流程设计器', 'Flow designer'],
    ['foundation/approvals/versions', '版本与发布', 'Versions and releases'],
    ['foundation/approvals/center', '审批中心', 'Approval center'],
    ['foundation/approvals/manage', '审批管理', 'Approval management'],
  ],
};
