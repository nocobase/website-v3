// Copy and illustration plan for features/high-availability. See ./README.md for the shape.
export default {
  lead: [
    '接入 Redis，单实例应用无需重写业务代码即可扩成集群；上线前自动检查隐患。',
    'Plug in Redis and scale one instance into a cluster without rewriting business code. Readiness checks catch problems before you go live.',
  ],
  hero: ['haready'],
  specs: [
    ['list-checks', ['集群就绪检查', 'Cluster readiness'], ['逐项排查多实例隐患，并给出可直接复制的修复配置。', 'Scans for multi-instance pitfalls and gives copy-ready config fixes.']],
    ['database-zap', ['共享缓存', 'Shared cache'], ['所有实例读写同一份缓存。', 'Every instance reads and writes the same cache.']],
    ['lock', ['分布式锁', 'Distributed locks'], ['跨实例互斥，自动续期。', 'Mutual exclusion across instances, renewed automatically.']],
    ['calendar-clock', ['任务只跑一次', 'Jobs that run once'], ['定时任务每个周期只由一个实例执行。', 'Each schedule fires on one instance per period.']],
    ['list-checks', ['共享队列', 'Shared queues'], ['任务由空闲实例领取，实例退出后自动接续。', 'Any free instance picks up work and takes over if another exits.']],
    ['radio', ['跨实例实时消息', 'Cross-instance realtime'], ['连在不同实例上的人同时收到更新。', 'People on different instances get updates together.']],
    ['fingerprint', ['节点 ID 自动分配', 'Automatic node IDs'], ['每个实例领取唯一编号，主键不会冲突。', 'Each instance claims a unique ID, so keys never collide.']],
    ['shield-alert', ['故障时不降级', 'No silent fallback'], ['Redis 不可用时拒绝启动，不会悄悄退回单机模式。', 'If Redis is unavailable the app refuses to start, never falling back silently.']],
  ],
  sections: [
    {
      heading: ['先检查，再扩容', 'Check first, then scale'],
      body: [
        '扩成多实例前，就绪检查会自动排查 SQLite、本地磁盘、进程内缓存与锁、重复节点 ID 等隐患，并附上修复配置。',
        'Before scaling out, readiness checks flag configs that break across instances, like SQLite, local disks, in-process locks, or duplicate node IDs, with ready-to-paste fixes.',
      ],
      views: ['hafix'],
    },
    {
      heading: ['改配置，不改业务代码', 'Change config, not code'],
      body: [
        '缓存、锁、任务、队列和实时消息都有对应的 Redis 扩展。在配置里切换后端，业务代码一行不动。',
        'Cache, locks, jobs, queues, and realtime each have a Redis adapter. Switch backends in config and leave your business code alone.',
      ],
      views: ['haconfig'],
    },
    {
      heading: ['一台停了，业务照常', 'Lose an instance, keep working'],
      body: [
        '请求自动转到健康的实例，未完成的任务由其他实例接着跑。发版时逐台更新，用户不用等停机窗口。',
        'Traffic moves to healthy instances and unfinished jobs resume elsewhere. Release one instance at a time, with no downtime window.',
      ],
      views: ['hacluster'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取集群就绪的 Skill，先跑检查，再按结果补齐 Redis 配置。',
      'Your coding agent reads the cluster-readiness skill, runs the checks, and fills in the Redis config they call for.',
    ],
    prompt: [
      '订单系统要扩成两个实例。检查还有哪些地方只适合单机运行，改好配置，并验证定时任务不会重复执行。',
      'Scale the order system to two instances. Find anything that only works on one, fix the config, and verify scheduled jobs don’t run twice.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-cluster-readiness'],
      ['skill', 'nocobase-app-plugin-jobs-redis'],
      ['edit', 'config.yml  caching, concurrency, jobs, queue, realtime → redis'],
      ['run', 'pnpm nocobase config check'],
      ['ok', ['就绪检查 9 / 9 通过；两个实例同时运行，定时任务每周期只执行一次', 'Readiness 9 / 9 passed; with two instances up, each schedule runs once per period']],
    ],
  },
  related: ['deployment', 'jobs', 'multi-app'],
  manual: [
    ['operations/cluster/overview', '集群部署', 'Cluster deployment'],
    ['operations/configuration', '应用配置与密钥轮换', 'Configuration and key rotation'],
  ],
};
