// Copy and illustration plan for features/deployment. See ./README.md for the shape.
export default {
  lead: [
    '标准化的安装、升级与回滚，部署在自己的服务器上。升级前自动备份，任何一步失败都自动切回上一版本。',
    'Standardized installs, upgrades, and rollbacks on your own servers. Every upgrade backs up first and switches back if any step fails.',
  ],
  hero: ['deployinstances'],
  specs: [
    ['package-check', ['标准化升级与回滚', 'Safe upgrades'], ['自动执行备份、迁移与健康检查，失败即回滚。', 'Automated backup, migration, and health checks with instant rollback on failure.']],
    ['container', ['Docker 运行宿主', 'Docker app host'], ['每个应用独立容器运行，支持按需启停。', 'Isolated container per app with on-demand start and stop.']],
    ['server', ['集中应用托管', 'Central app hosting'], ['在一处统一管理构建产物、运行实例与部署记录。', 'Manage build artifacts, running instances, and release history in one console.']],
    ['cpu', ['节点守护进程', 'Node daemon'], ['在远程服务器安装轻量守护进程，即可接入统一调度。', 'Install the lightweight daemon on any server to bring it under central hosting.']],
    ['key-round', ['加密密钥环', 'Encryption key ring'], ['支持多版本主密钥，一条命令完成全量密文轮换。', 'Versioned master keys with one-command re-encryption across secrets.']],
    ['settings-2', ['统一配置检查', 'Configuration checks'], ['启动前校验全部配置，缺项和错误一次列清。', 'Validate every setting before startup and list all problems at once.']],
  ],
  sections: [
    {
      heading: ['升级失败自动回滚', 'Automatic rollback on failed upgrades'],
      body: [
        '升级期间旧版本继续正常对外服务。如果备份、数据库迁移或健康检查任一步失败，系统自动切回上一版本并还原数据库，不中断业务。',
        'Your current release keeps serving while an upgrade runs. If the backup, migrations, or health checks fail at any step, the system switches back and restores the database automatically.',
      ],
      views: ['deployupgrade'],
    },
    {
      heading: ['每次发布都有记录，随时退回', 'Every release on record, ready to roll back'],
      body: [
        '构建产物、部署时间和操作人都留有记录。发现问题，选一个历史版本就能切回去。',
        'Artifacts, deploy times, and operators are all on record. If something looks wrong, pick an earlier version and switch back.',
      ],
      views: ['deployhistory', 'deployartifacts'],
    },
    {
      heading: ['加密密钥环与一键轮换', 'Central key ring and one-command rotation'],
      body: [
        '单点登录密钥、模型凭据和邮箱密码均由同一密钥环加密，且密文与所在数据行绑定。加入新版本主密钥后，一条命令即可完成全量重新加密。',
        'SSO secrets, model API keys, and mailbox credentials share one versioned key ring, with ciphertext bound to its own row. Add a new master key and re-encrypt everything in one command.',
      ],
      views: ['deploykeys'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取部署的 Skill，用同一套命令构建、检查并发布，生产环境的操作先由人确认。',
      'Your coding agent reads the deployment skill to build, check, and release with one CLI. Production steps wait for your approval.',
    ],
    prompt: [
      '把订单管理升级到 2.4.0。先备份数据库，在测试环境跑通后再升级生产。',
      'Upgrade order management to 2.4.0. Back up the database, verify on staging, then upgrade production.',
    ],
    lines: [
      ['skill', 'nocobase-deployment'],
      ['run', 'pnpm nocobase config check'],
      ['run', 'pnpm build --target linux-x64 --tar'],
      ['run', 'npx @nocobase/app-installer upgrade --dir /srv/orders-staging'],
      ['ok', ['测试环境已升级到 2.4.0，健康检查通过，等待确认升级生产', 'Staging is on 2.4.0 and healthy; waiting for your go-ahead on production']],
    ],
  },
  related: ['high-availability', 'multi-app', 'database'],
  manual: [
    ['operations/deployment/overview', '部署', 'Deployment'],
    ['operations/upgrade', '版本升级', 'Upgrade'],
    ['operations/configuration', '应用配置与密钥轮换', 'Configuration and key rotation'],
  ],
};
