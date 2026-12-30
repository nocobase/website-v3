// Copy and illustration plan for features/agents. See ./README.md for the shape.
export default {
  lead: [
    '在业务系统里内建模型服务与业务 Agent；Agent 替人处理日常事务，权限不超过使用者，关键操作先由人确认。',
    'Built-in model providers and business agents. Agents handle routine work within user permissions and pause for approval on key actions.',
  ],
  hero: ['aipanel'],
  specs: [
    ['boxes', ['统一模型服务', 'Unified model services'], ['对话、向量和重排序模型集中配置，云端与本地自由切换。', 'Configure chat, embedding, and rerank models, cloud or local, in one place.']],
    ['bot', ['业务 Agent', 'Business agents'], ['按场景独立配置技能、模型与允许调用的工具范围。', 'Configure each agent with its own skills, model, and allowed tools.']],
    ['messages-square', ['上下文会话', 'Context-aware sessions'], ['在任意业务页面侧栏打开，自动带入当前记录上下文。', 'Open beside any screen with the active record automatically attached.']],
    ['calendar-clock', ['定时与事件调度', 'Scheduled and triggered runs'], ['按计划或业务事件自动运行，结果直接写回对应字段。', 'Run on schedules or business events and write results back to records.']],
    ['list-checks', ['运行记录与用量', 'Run logs and metering'], ['完整留存执行步骤、提示词、Token 用量与费用明细。', 'Inspect full transcripts, prompts, token counts, and costs for every run.']],
    ['shield-check', ['权限不超过人', 'User-bounded permissions'], ['实际权限取 Agent 范围与当前使用者权限的交集。', 'Effective access is the intersection of agent scope and user rights.']],
    ['hand', ['关键操作人工确认', 'Human confirmation'], ['发邮件、改数据等敏感工具执行前暂停，等请求人确认。', 'Sensitive tools pause before running and wait for the requester’s sign-off.']],
    ['server', ['Agent Runner 与 ACP Bridge', 'Agent Runner and ACP Bridge'], ['接入服务器或个人电脑上的 Coding Agent 运行环境。', 'Connect coding agent runtimes on remote servers or local laptops.']],
  ],
  sections: [
    {
      heading: ['把高频日常工作交给业务 Agent', 'Put business agents to work on routine tasks'],
      body: [
        '销售助理帮业务员起草客户回复，审批助理提前核查订单风险，经营分析每天早晨自动汇总日报。每次运行的完整过程、耗时和费用都清晰可查。',
        'A sales agent drafts customer replies, an approval agent pre-reviews orders, and an analytics agent prepares the 8 a.m. briefing. Every run records its full transcript, duration, and token cost.',
      ],
      views: ['aiagents', 'airuns'],
    },
    {
      heading: ['严格继承权限，绝不越权', 'Strict permission boundaries'],
      body: [
        'Agent 能访问什么数据，永远是自身工具范围与当前使用者权限的交集。区域经理调用审批助理时，Agent 同样只能看到该区域内的订单。',
        'An agent can only reach what both its own scope and the active user’s permissions allow. When a regional manager calls an agent, it sees only that region’s records.',
      ],
      views: ['aiscope'],
    },
    {
      heading: ['关键操作执行前先由人确认', 'Human confirmation on sensitive actions'],
      body: [
        '需要确认的工具会在执行前暂停，向请求人展示具体内容；批准后重新校验最新数据再执行。审批通过与否等关键决定始终由人做出。',
        'Tools marked for confirmation pause before running and show the exact action to the requester. Once approved, they re-check the latest data before executing, and final decisions always stay with people.',
      ],
      views: ['aireview'],
    },
    {
      heading: ['模型自由选择，运行环境自主部署', 'Bring your own models and runtimes'],
      body: [
        '云端大模型和内网 Ollama 可在同一后台统一管理，涉密合同审阅可指定只走本地模型。Coding Agent 可部署在自有服务器或员工电脑上按需调度。',
        'Manage cloud LLMs and on-prem Ollama side by side, routing sensitive work like contract review strictly to local models. Run coding agents on your own servers or team laptops.',
      ],
      views: ['aimodels', 'airunners'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取 Agent 插件的 Skill，通过标准扩展点注册业务 Agent、上下文对象、工具及人工确认规则。',
      'Your coding agent reads the agents skill to register business agents, context subjects, tools, and confirmation rules through standard extension points.',
    ],
    prompt: [
      '让审批助理预审每一张订单审批：核查客户回款、库存和交期，把意见附在审批单上。需要补材料时它可以给客户发邮件，但每封必须由申请人确认后才能发出。',
      'Have the Approval Agent pre-review every order approval by checking customer payments, stock, and delivery dates and attaching its notes. It can email customers for missing documents, but the requester must confirm each email first.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-agents'],
      ['skill', 'nocobase-app-plugin-approvals'],
      ['edit', 'server/agents/approval-agent.ts  agents.ensureSystem({ id: \'approval-agent\' })'],
      ['edit', 'server/agents/subjects.ts  subjects.register({ kind: \'orderApproval\' })'],
      ['edit', 'server/agents/tools/request-documents.ts  needsApproval: true'],
      ['run', 'pnpm test agents/approval-agent'],
      ['ok', ['9 项测试通过：邮件在申请人确认前不会发出', '9 tests passed: no email goes out before the requester confirms']],
    ],
  },
  related: ['knowledge', 'permissions', 'approvals'],
  manual: [
    ['foundation/business-agents', '业务 Agent', 'Business agents'],
    ['foundation/models', '模型服务', 'Model services'],
    ['foundation/runtimes', '运行环境', 'Runtimes'],
    ['foundation/skills', '技能', 'Skills'],
    ['foundation/usage', '用量与价格', 'Usage and pricing'],
  ],
};
