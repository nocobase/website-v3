// Copy and illustration plan for features/database. See ./README.md for the shape.
export default {
  lead: [
    '支持 PostgreSQL、MySQL、Oracle 及达梦、人大金仓、OceanBase 等 8 种数据库；自建表用迁移演进，已有外部库直接接入不改结构。',
    'One data layer across 8 databases, from SQLite and Postgres to Oracle and Dameng. Evolve app tables with migrations and attach existing databases untouched.',
  ],
  hero: ['dbexplorer'],
  specs: [
    ['database', ['8 种主流与国产数据库', 'Eight database engines'], ['SQLite、PostgreSQL、MySQL、SQL Server、Oracle，以及达梦、人大金仓、OceanBase。', 'SQLite, PostgreSQL, MySQL, SQL Server, Oracle, Dameng, KingbaseES, and OceanBase.']],
    ['layers', ['统一数据访问层', 'Unified data layer'], ['一套 Repository、查询与事务写法，跨数据库通用。', 'One API for repositories, queries, and transactions across every engine.']],
    ['plug', ['安全接入外部库', 'External databases'], ['外部连接只读写数据，禁止建表、改结构和执行迁移。', 'Read and write rows in external DBs while blocking DDL and migrations.']],
    ['git-commit-horizontal', ['版本化迁移', 'Versioned migrations'], ['表结构变更随代码提交，支持回滚或显式声明不可逆。', 'Schema changes committed in Git, reversible or explicitly marked irreversible.']],
    ['lock', ['迁移锁与校验和', 'Locks and checksums'], ['同一时刻只跑一份，篡改历史迁移自动报错。', 'Locks prevent concurrent runs; checksums catch edited history.']],
    ['table-2', ['只读数据库浏览器', 'Read-only explorer'], ['逻辑字段与物理列、外键、索引对照查看。', 'Inspect logical models next to physical columns, keys, and indexes.']],
    ['key-round', ['连接凭据隔离', 'Isolated credentials'], ['主机、账号和密码绝不暴露给前端页面或公开接口。', 'Hosts, usernames, and passwords never reach the browser or API.']],
    ['archive', ['完整归档备份', 'Atomic backups'], ['受管数据库和文件打包为同一份 SHA-256 校验归档。', 'Bundle managed databases and files into one SHA-256 verified archive.']],
    ['rotate-ccw', ['可回退恢复', 'Reversible restores'], ['恢复前自动快照现状，不兼容归档直接拒绝，失败自动回退。', 'Snapshots current state first, rejects incompatible archives, and rolls back on failure.']],
  ],
  sections: [
    {
      heading: ['直接接入 ERP、CRM，不改一张表', 'Connect existing ERP and CRM databases safely'],
      body: [
        '一个应用可同时连接多个数据库。标记为外部管理的连接仅允许读写记录，任何建表、改字段或迁移操作都会被直接拒绝。',
        'Attach as many databases as your app needs. Externally managed connections read and write rows while blocking DDL and migrations completely.',
      ],
      views: ['dbconnections', 'dbexternal'],
    },
    {
      heading: ['从本地到生产，跑同一套迁移', 'Versioned migrations across every environment'],
      body: [
        '所有表结构变更写成迁移文件随代码提交。开发、预发和生产环境各自记录已执行清单，发布时自动补跑增量迁移。',
        'Schema changes live as migration files in Git. Every environment tracks its own ledger and applies only pending migrations on release.',
      ],
      views: ['dbmigrate'],
    },
    {
      heading: ['逻辑模型与物理表结构一目了然', 'Logical models and physical schemas together'],
      body: [
        '内置只读数据库浏览器，同时展示应用定义的字段、关联与库里真实的列、外键、索引和约束。表结构变化后，点击刷新即可同步查看。',
        'Inspect your app’s fields and relations right beside the actual columns, foreign keys, indexes, and constraints, read-only and refreshable anytime.',
      ],
      views: ['dbphysical'],
    },
    {
      heading: ['一套业务代码，适配八种数据库', 'Eight databases, one codebase'],
      body: [
        '八种数据库均由统一数据访问层屏蔽方言差异。交付不同客户或切换信创环境时，只需调整配置，无需重写业务代码。',
        'All eight supported engines sit behind the same data access layer. Switching databases for a customer or compliance requirement is a config change, not a rewrite.',
      ],
      views: ['dbdialects'],
    },
    {
      heading: ['完整备份与可回退恢复', 'Atomic backups and safe restores'],
      body: [
        '备份将所有受管数据库和文件写入同一份校验归档，任意一项导出失败即中止。恢复前自动保存现状，出错即回退，不留半成品。',
        'Backups bundle every managed database and file store into one verified archive. If any step fails, nothing is written. Restores snapshot your current state first and roll back cleanly on error.',
      ],
      views: ['dbbackup'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取 nocobase-db 技能，清楚迁移目录规范、回滚写法，以及外部数据库禁止改结构的边界。',
      'Your coding agent reads the nocobase-db skill to follow migration conventions, write rollbacks, and respect schema boundaries on external databases.',
    ],
    prompt: [
      '新建合同和回款记录两张表，回款关联合同，按合同和回款日期建索引。再把 ERP 的 Oracle 库接进来，命名为 erp，只读写数据，不允许改表结构。',
      'Create contracts and payments tables with payments linked to contracts and an index on contract and payment date. Then attach the ERP Oracle database as erp: data read/write only, no schema changes.',
    ],
    lines: [
      ['skill', 'nocobase-db'],
      ['edit', 'server/config/database.ts  erp: { dialect: \'oracle\', schemaManagement: \'external\' }'],
      ['edit', 'database/main/migrations/202612180930_add_contract_payments.ts'],
      ['run', 'pnpm nocobase db apply --connection main --dry-run'],
      ['run', 'pnpm nocobase db apply --all'],
      ['ok', ['main 已应用 2 条迁移；erp 已跳过（由外部管理）', 'main: 2 migrations applied; erp skipped (managed externally)']],
    ],
  },
  related: ['storage', 'plugins', 'deployment'],
  manual: [
    ['foundation/database', '数据库', 'Database'],
    ['operations/upgrade', '版本升级', 'Upgrade'],
  ],
};
