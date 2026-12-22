// Copy and illustration plan for features/jobs. See ./README.md for the shape.
export default {
  lead: [
    '定时任务、持久化队列和事务性消息开箱即用，服务重启或多实例运行，依然不重不漏。',
    'Scheduled jobs, persistent queues, and transactional messaging that stay consistent across restarts and clusters.',
  ],
  hero: ['jobschedules'],
  specs: [
    ['calendar-clock', ['定时任务', 'Scheduled jobs'], ['支持时区配置，集群多实例下保证单次执行。', 'Timezone-aware cron jobs guaranteed to fire once across a cluster.']],
    ['history', ['执行记录与重跑', 'Run history and retries'], ['记录触发来源、耗时与报错，失败任务一键重跑。', 'Inspect trigger, duration, and errors for every run, with one-click retry.']],
    ['list-checks', ['持久化任务队列', 'Persistent job queue'], ['支持延迟、优先级与自动重试，服务重启不丢任务。', 'Delays, priorities, and retries that survive restarts.']],
    ['send', ['事务性消息', 'Transactional messaging'], ['Outbox / Inbox 保证提交后才发、重复投递只处理一次。', 'Outbox/inbox delivery guarantees publish-after-commit and deduped handling.']],
    ['cable', ['RabbitMQ 集成', 'RabbitMQ integration'], ['内置发布确认、断线重连与死信队列支持。', 'Publisher confirms, automatic reconnects, and dead-letter queues.']],
    ['lock', ['并发锁与限流', 'Locks and rate limits'], ['跨实例的命名并发锁与全局请求限速。', 'Distributed named locks and cluster-wide rate limiting.']],
  ],
  sections: [
    {
      heading: ['多实例下也只执行一次的定时任务', 'Cluster-safe scheduled jobs'],
      body: [
        '集群里多台服务器同时到点时，分布式锁确保只有一个实例真正执行，其余自动跳过。后台清晰展示每次运行的耗时与状态，失败任务可直接重跑。',
        'When multiple servers hit the same schedule, distributed locking runs the job on one instance and skips the rest. Review every run’s status and duration, and retry failures in one click.',
      ],
      views: ['jobruns', 'jobtask'],
    },
    {
      heading: ['事务性消息，不丢也不重', 'Transactional outbox and inbox messaging'],
      body: [
        '业务事件与订单数据在同一数据库事务中写入，提交成功后再发出；若保存失败则一并回滚。消费端按消息 ID 自动去重，避免重复建单。',
        'Events write inside the same database transaction as the record and publish only after commit, rolling back together on failure. Consumers deduplicate by message ID so redeliveries never run twice.',
      ],
      views: ['joboutbox'],
    },
    {
      heading: ['持久化队列与全局限流', 'Persistent queues and global rate limits'],
      body: [
        '同步外部系统、批量生成文档等耗时任务进入持久化队列异步执行。限流按整个集群合计生效，业务高峰也不会冲垮下游 ERP 或第三方接口。',
        'Move heavy work into a persistent queue for async execution. Rate limits apply across all instances combined, protecting downstream ERPs and third-party APIs during peak traffic.',
      ],
      views: ['jobqueue'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取调度器的 Skill，直接复用底座的定时任务、队列和消息代理，不用手写定时器和重试逻辑。',
      'Your coding agent reads the scheduler skill to use the built-in cron, queue, and broker instead of hand-rolling timers and retries.',
    ],
    prompt: [
      '每晚 2 点半将新订单同步到 ERP，集群多实例下只同步一次。失败自动重试，连续三次失败通知信息部。',
      'Sync new orders to the ERP at 2:30 a.m. nightly, running once across all instances. Retry failures, and alert IT after three in a row.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-scheduler'],
      ['edit', ['server/providers/erp-sync.ts  { cron: \'30 2 * * *\', tz: \'Asia/Shanghai\' }', 'server/providers/erp-sync.ts  { cron: \'30 2 * * *\', tz: \'America/Chicago\' }']],
      ['edit', 'tests/server/erp-sync.test.ts'],
      ['run', 'pnpm exec vitest run tests/server/erp-sync.test.ts'],
      ['ok', ['7 项测试通过：两个实例同时到点，只执行一次', '7 tests passed: two instances fire together, the job runs once']],
    ],
  },
  related: ['lifecycles', 'high-availability', 'notifications'],
  manual: [
    ['foundation/schedules', '定时任务', 'Schedules'],
  ],
};
