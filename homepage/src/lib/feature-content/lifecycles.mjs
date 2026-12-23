// Copy and illustration plan for features/lifecycles. See ./README.md for the shape.
export default {
  lead: [
    '用代码声明单据的每个状态、流转条件和子流程，规则处处一致，每一步都有记录。',
    'Declare every state, transition, and child process in code. The rules hold everywhere, and every step is logged.',
  ],
  hero: ['flowmap'],
  specs: [
    ['git-branch', ['记录生命周期', 'Record lifecycles'], ['用代码声明状态、流转规则与前置校验。', 'Declare states, transitions, and guards directly in code.']],
    ['split', ['条件分支', 'Conditional branching'], ['按金额、类型等业务字段进入不同处理路径。', 'Route workflows dynamically based on record fields.']],
    ['network', ['子流程协同', 'Child processes'], ['拆分并行子流程，按设定策略汇总推进。', 'Spawn parallel child flows and settle the parent by policy.']],
    ['shield-check', ['流转校验', 'Guards and validation'], ['谁能推进、缺什么信息，流转前就给出原因。', 'Check who may act and what’s missing, and say why up front.']],
    ['alarm-clock', ['超时触发', 'Time triggers'], ['停留过久时自动提醒、转交或关闭。', 'Remind, reassign, or close records that sit too long.']],
    ['zap', ['提交后动作', 'Effects after commit'], ['状态提交成功后再通知、同步，失败自动重试。', 'Notify and sync only after the change commits, with retries.']],
    ['git-commit-horizontal', ['定义随版本走', 'Versioned definitions'], ['改了流程，在途单据仍按原版本走完。', 'Records in flight finish on the version they started with.']],
    ['history', ['流转记录', 'Transition history'], ['谁在何时推进到哪一步，全部可查。', 'See who moved a record, when, and to which state.']],
  ],
  sections: [
    {
      heading: ['声明式记录生命周期，防并发冲突', 'Declarative lifecycles with safe transitions'],
      body: [
        '订单的每个阶段和允许的流转都声明在代码里，状态直接存在记录本身。即使两人同时操作同一张单据，也只会合法流转一次，每步变更自动留痕。',
        'Every stage and valid transition is declared in code, with state stored directly on the record. Even if two users act at the same instant, only one transition succeeds and every step is logged.',
      ],
      views: ['flowhistory'],
    },
    {
      heading: ['条件分支与子流程协同', 'Branching and child process coordination'],
      body: [
        '复杂单据可按条件拆分出生产、质检、物流等并行子流程，在定义里明确父流程的汇总规则：全部完成、任一完成或达到指定数量后再往下推进。',
        'Split complex orders into parallel child flows like production, QA, and shipping. Declare how the parent settles: when all finish, any one finishes, or at least N complete.',
      ],
      views: ['flowchildren'],
    },
    {
      heading: ['到时间没处理，流程自己往下走', 'Overdue records move themselves'],
      body: [
        '发货 7 天未回款就提醒销售，满 30 天转交财务经理。时间条件写在同一份流程定义里，不用另写定时脚本。',
        'Remind the sales rep when an order is unpaid 7 days after shipping, then hand it to finance at 30. Time rules live in the same definition, with no separate scripts.',
      ],
      views: ['flowcode'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取记录生命周期的开发规范，直接复用底座的流转引擎，不用手写状态判断和定时检查。',
      'Your coding agent reads the lifecycle guide and builds on the state engine instead of hand-rolling status checks and timers.',
    ],
    prompt: [
      '订单发货后 7 天未回款，每个工作日上午 9 点提醒对应销售；满 30 天转交财务经理跟进。',
      'If an order is unpaid 7 days after shipment, remind the sales rep every weekday at 9 a.m.; after 30 days, escalate to the finance manager.',
    ],
    lines: [
      ['skill', 'nocobase-app-development  references/lifecycle.md'],
      ['edit', 'server/lifecycles/sales-order.ts  triggers: unpaid 7d, 30d'],
      ['edit', 'tests/server/sales-order-lifecycle.test.ts  createLifecycleTestKit()'],
      ['run', 'pnpm exec vitest run tests/server/sales-order-lifecycle.test.ts'],
      ['ok', ['9 项测试通过：第 7 天提醒负责销售，第 30 天转交财务经理', '9 tests passed: sales rep reminded on day 7, finance manager takes over on day 30']],
    ],
  },
  related: ['approvals', 'jobs', 'notifications'],
  manual: [
    ['foundation/lifecycles', '业务流转', 'Record lifecycles'],
  ],
};
