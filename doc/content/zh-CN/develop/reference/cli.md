---
title: CLI 命令参考
metaDescription: 查阅 NocoBase 3 应用命令行（pnpm nocobase）、package.json 质量脚本、配置与运行时存储编辑、数据库与备份命令、OpenAPI/授权/语言检查、插件注册与接管（plugin eject）、Skills 同步及 JSON 自动化契约。
---

本页说明 NocoBase 3 应用的 `nocobase` 命令行（`@nocobase/app-cli`）、默认模板中的 `package.json` 脚本以及创建本地插件与门户的 `@nocobase/create-plugin`、`@nocobase/create-portal` 选项。创建应用与生产发布安装见[创建并启动应用](../../manual/start/create-and-start.md)与[部署指南](../../manual/operations/deployment/overview.md)；动手开发见[编写第一个插件](../plugins/start/first-plugin.md)与[编写第一个门户](../portal/start/first-portal.md)。

## 调用入口

NocoBase 3 应用要求 Node.js 24+ 与 pnpm（具体版本以项目 `package.json` 的 `packageManager` 为准）。请始终使用 `pnpm nocobase` 而非裸 `nocobase`，以确保 pnpm 优先解析当前应用依赖的 `@nocobase/app-cli`，避免误调全局命令。

在应用源码根目录调用：

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

`package.json` 中仅保留 `pnpm dev`、`pnpm build`、`pnpm start` 及质量检查脚本（`pnpm check`、`pnpm check:packages`、`pnpm lint`、`pnpm typecheck`、`pnpm test` 等）；其余所有命令均通过 `pnpm nocobase <topic> <command>` 调用（不存在 `pnpm db:apply`、`pnpm config:init` 或 `nocobase app db apply` 等旧写法）。CLI 命令直接操作文件与数据库，运行前无需启动 `pnpm dev`。

生产构建产物会输出 `dist/cli/index.js`，可在部署根目录（或任意目录指向 `dist/`）调用：

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

部署产物仅保留运行时主题（`backup`、`collections`、`commands`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`、应用自有命令与插件运行时命令）。开发类主题（`authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start`）仅在源码工作区提供。

## 常用 package.json 脚本

默认应用模板提供以下开发与校验快捷脚本：

| 脚本 | 用途 |
| --- | --- |
| `pnpm dev` | 启动开发服务端与 Vite 前端 |
| `pnpm build` | 构建工作区依赖、服务端、客户端、`dist/cli/index.js` 与 `dist/variables.json` |
| `pnpm start` | 启动已构建的应用 |
| `pnpm check` | 执行完整质量流水线：`pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | 检查 `packages/**` 下每个内部工作区包是否定义非空 `check` 脚本并全部执行 |
| `pnpm lint` / `pnpm lint:fix` | 执行 Oxlint（启用类型感知、警告视为错误）与 UI 规范检查 |
| `pnpm format` / `pnpm format:check` | 使用 Prettier 格式化或校验格式 |
| `pnpm fix` | 执行 `pnpm lint:fix && pnpm format` |
| `pnpm typecheck` | 检查客户端、Node 工具与服务端全部 tsconfig（`tsc -b ... --noEmit`） |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | 运行 Vitest 测试套件 |
| `pnpm test:e2e` | 运行 Playwright 端到端测试 |

构建面向指定平台的部署归档：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` 指定目标服务器的系统、架构与 C 库（如 `linux-x64`、`linux-arm64-musl`），`--node-version` 指定目标 Node 主版本，`--tar` 将产物打包到 `storage/exports/dist.tar.gz`。

## 内置命令速查

“源码”表示仅限开发工作区；“两者”表示源码工作区与 `dist/` 部署运行时均提供。插件还可注册自己的命令主题，请使用 `pnpm nocobase commands --json` 查看当前应用的完整命令树、参数、标志与能力标记。

| 命令 | 环境 | 用途与常用选项 |
| --- | --- | --- |
| `commands` / `info` | 两者 | 查看命令树（`commands --json` 输出命令来源、参数、选项与能力）/ 查看应用信息 |
| `dev` / `build` / `start` | 源码 | 开发、构建与启动构建产物 |
| `dist check` / `dist retarget` | 源码 | 校验现有 `dist/` 或将其原生依赖重定位到其他目标平台 |
| `screenshot` | 源码 | 面向应用捕获浏览器截图用于验证 |
| `config init` | 两者 | 基于 `config.example.yml` 初始化 `config.yml`（`--dialect`、`--config`、`--force`）；不安装数据库驱动 |
| `config get [path...]` | 两者 | 查看生效配置值与来源（`--explain`、`--json`） |
| `config list` | 两者 | 列出配置项（`--section`、`--path`、`--editable`、`--status customized`） |
| `config set <key=value...>` | 两者 | 修改配置（`--from-env`、`--literal`、`--json-value`、`--from-file`、`--stdin`、`--target auto\|file\|store`、`--dry-run`、`--if-revision`、`--fail-on-shadowed`） |
| `config unset <path...>` | 两者 | 移除 YAML 配置键或重置运行时存储覆盖（`--target auto\|file\|store`、`--entry`、`--dry-run`、`--if-revision`） |
| `config status` | 两者 | 查看所有实例的配置版本、在线状态、待重启项与错误 |
| `config store export` / `import` / `clear` | 两者 | 导出（敏感值加密封装）、导入或清空运行时配置存储 |
| `config check` | 两者 | 校验配置并检查缺失的插件配置分区（`--no-connect`、`--connect`、`--strict`） |
| `config env` | 两者 | 列出已声明环境变量（`--section`、`--missing-required`） |
| `config variables` / `config manifest` | 两者 | 输出部署变量清单（`dist/variables.json`）/ 分区规则与路径类型（`dist/config-manifest.json`），支持 `--out` |
| `db apply` | 两者 | 应用待执行迁移与种子数据（`--connection`、`--all`、`--dry-run`） |
| `db rollback` / `db redo` | 两者 | 回滚或回滚并重放最近一批迁移（非交互环境需 `--force`） |
| `db reset` | 两者 | 删除并重建受管表（破坏性操作，非交互环境需 `--force`） |
| `db repair` | 两者 | 在有意执行不影响表结构的编辑后修复迁移校验和（`--dry-run`、`--force`） |
| `db unlock` | 两者 | 释放残留迁移锁（仅在确认无活跃进程时使用 `--force`） |
| `db sample` | 仅开发 | 加载尚未执行的示例数据与示例服务注册（生产部署中禁止执行） |
| `collections generate` / `collections doctor` | 两者 | 重新生成 `database/<connection>/collections/`（`--check`）/ 诊断模型与表结构差异（`--fix`） |
| `openapi check` | 两者 | 校验路由 `describeRoute()` 声明、Schema 与 Agent 只读策略（`--all`、`--json`、`--verbose`） |
| `openapi export` | 两者 | 无需启动服务即可本地导出 OpenAPI 3.1 JSON（`--output`、`--verbose`） |
| `authorization check` | 源码 | 无需启动应用即可静态检查页面、操作与记录权限声明（`--dir`、`--json`） |
| `locales check` | 两者 | 检查客户端与服务端声明的语言列表是否一致 |
| `secrets status` / `secrets rotate` | 两者 | 检查密钥环状态 / 轮换密文数据（`--dry-run`、`--batch-size`） |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | 两者 | 检查备份能力、创建已校验的 `tar.gz` 备份、校验完整性、查看清单或在停机状态下恢复 |
| `plugin inspect <name>` | 源码 | 只读检查插件入口与集成状态（`--json`） |
| `plugin register <name>` | 源码 | 安装并注册插件的 Client、Server 与 CLI 入口（`--dry-run`） |
| `plugin unregister <name>` | 源码 | 取消注册插件但保留在 `devDependencies` 中（`--dry-run`）；不删除业务数据 |
| `plugin remove <name>` | 源码 | 取消注册并卸载插件及其同步的 Skills（`--dry-run`） |
| `plugin update [name]` | 源码 | 升级指定插件（或全部已注册插件）并同步 Skills（`--dry-run`） |
| `plugin eject` | 源码 | 接管插件可弹出的页面或 API 路由（`--list`、`<package> <unit...>`、`--remove`、`--status`、`--merged`、`--check`、`--sync`、`--dry-run`） |
| `package remove <package>` | 源码 | 移除直接依赖的非插件 NocoBase 包及其 Skills（`--dry-run`） |
| `skills sync` | 源码 | 从已安装包刷新 `.agents/skills/` 与 `.claude/skills/`（`--dry-run`） |
| `cli link` / `cli build` | 源码 | 本地链接应用自有品牌 CLI（`nocobase.cli`）/ 打包可分发的 CLI 或 Runner 压缩包（`--runner`、`--universal`） |

## 配置与运行时存储命令

修改配置前，先查询生效来源与可写策略：

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`：** 报告生效值、所属层级（`defaults`、`deployment`、`store`、`env` 或 `runtime`）、写入策略、`recommendedTarget`、当前存储名称，以及用于乐观锁控制（`--if-revision`）的 `revisions.file` 与 `revisions.store`。
- **`config set --from-env`：** 从已有环境变量读取敏感值写入 `config.yml` 或配置存储，避免将密钥直接暴露在命令行参数中（数组、对象和批量写入可用 `--json-value`、`--from-file` 或 `--stdin`）。若直接把环境变量名传给敏感配置项而未加 `--from-env`，CLI 会拒绝执行，除非显式传入 `--literal`。
- **目标选择（`--target auto | file | store`）：** 默认 `auto` 将未锁定的可写路径写入当前运行时存储（`@nocobase/app-plugin-config`），将引导配置写入 `config.yml`；若同一批次混用两类路径会返回 `CONFIG_MIXED_TARGET`。自动化脚本和 CI 建议显式指定 `--target file` 或 `--target store`。
- **存储迁移：** `config store export --file settings.json` 将普通值写入 `entries` 并使用 `secrets.keys` 将敏感值加密封装到 `sealed`；`config store import settings.json` 以单次版本写入还原；`config store clear` 清除存储覆盖（包含无法解密或已废弃的路径）。见[配置项参考](configuration.md)。

## 数据库与 Collection 命令

支持选择连接的数据库命令可传入 `--connection <name>` 或 `--all`（二者互斥）；省略时作用于默认连接。

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **先预览再执行（`--dry-run`）：** `db apply`、`db rollback`、`db redo`、`db reset` 与 `db repair` 均支持 `--dry-run`，不会产生任何改动（甚至不会新建尚未存在的 SQLite 文件），并在 `result.plan` 中返回执行计划。
- **非交互安全保护（`--force`）：** `db reset`、`db rollback`、`db redo`、`db repair` 在非交互终端下若未提供 `--force` 将拒绝执行（`error.code` 为 `FORCE_REQUIRED`，退出码 `2`），并在 `error.details.plan` 中列出具体操作。切勿对重要数据库盲目添加 `--force`——`db reset` 会删除全部受管表。
- **锁处理：** 遇到迁移锁占用时返回 `DATABASE_LOCKED`，并在 `error.details` 中给出 `lockedBy`、`heartbeatAt` 和 `expired`。仅在确认另一迁移进程已退出后才可使用 `db unlock --force`。
- **示例数据：** `db sample` 在开发环境中加载未执行的示例种子（`sample: true`）与 `sampleDataToken` 注册项，在生产部署中被禁止执行。见[迁移与种子数据](../app/database/migrations.md)。

## OpenAPI、授权与语言检查

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`：** 使用临时 SQLite 数据库与进程内队列/任务/实时后端离线启动应用，检查应用路由的 `describeRoute()` 声明、Schema、`$ref` 引用以及内置 Agent 只读策略（`runToken` 或 `'x-agent-read-opt-out'`），或直接导出 OpenAPI 3.1 JSON 文档。传入 `--all` 可一并检查插件和框架路由，`--verbose` 可在 stderr 输出应用日志。与运行中的 `/api/swagger` 对比时，请保持 `APP_SERVER_PORT` 与 `APP_BASE_PATH` 一致。
- **`authorization check`：** 无需启动应用即可静态检查应用与插件源码，发现混用授权界面、缺失页面/资源绑定、多语言标签遗漏或授权不一致等问题；动态运行时行为仍需配合测试验证。
- **`locales check`：** 验证客户端与服务端声明的语言集合一致。见[测试与检查](../app/testing.md)。

## 插件、`plugin eject`、包与 Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- 预装的可选插件位于 `devDependencies` 并提供 Agent Skills：`plugin register` 将其启用并注册入口，`plugin unregister` 取消注册但保留开发依赖与 Skills，`plugin remove` 则连同同步的 Skills 一并卸载。
- **`plugin eject`：** 支持插件短名（如 `users`），且不执行插件代码。支持 `--list`、`<package> <unit...>`、`--remove`、`--status`、`--merged`、`--check` 与 `--sync` 模式，均可用 `--dry-run` 预览。接管后的源码位于 `client/overrides/` 与 `server/overrides/`，对应 `index.ts` 为自动生成文件。见[插件管理](../plugins/delivery/build-and-publish.md)与[插件接管](../plugins/delivery/source-customization.md)。
- **`skills sync`：** 根据已安装的 NocoBase 包与插件重新生成 `.agents/skills/`（及 `.claude/skills/`）。切勿直接修改同步副本，应修改源包后重新同步。见[插件 Skills](../plugins/delivery/plugin-skills.md)。

## 创建插件脚手架（`@nocobase/create-plugin`）

在已有 App 根目录运行，将本地插件生成在 `packages/app-plugin-<name>/` 并自动接入 pnpm 工作区（必须至少传入一个 `--with` 或使用 `--empty`，两者不可混用）：

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| 选项 | 说明 |
| --- | --- |
| `--with <capability>` | 显式选择能力（可重复传入，支持 `all`）：`database`、`server.service-providers`、`server.routes`、`server.jobs`、`server.locales`、`client.routes`、`client.components`、`client.service-providers`、`client.react-providers`、`client.locales`、`cli`、`skills` |
| `--empty` | 仅生成包基础结构，不生成任何运行时入口 |
| `--dir <directory>` | 显式指定目标 App 目录（默认当前目录） |
| `--display-name <name>` / `--description <text>` | 设置包显示名与简介 |
| `--no-install` | 写入插件与根工程文件但暂不运行 `pnpm install` |
| `--dry-run` / `--json` | 只读预览生成计划，或输出统一 JSON 信封（失败时按 `error.code` 分支） |

短名（如 `audit-log`）默认生成 `@nocobase/app-plugin-audit-log`，传入完整包名（如 `@my-company/app-plugin-audit-log`）保留自定义作用域。各能力对应的目录与入口见[插件结构](../plugins/start/plugin-structure.md)。

## 创建门户脚手架（`@nocobase/create-portal`）

在已安装并双端注册 `@nocobase/app-plugin-multi-portal` 的企业版 App 根目录运行，将本地门户生成在 `packages/app-portal-<name>/`，默认安装依赖并自动注册 Client 与 Server 入口：

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| 选项 | 说明 |
| --- | --- |
| `--dir <directory>` | 显式指定目标 App 目录（默认当前目录） |
| `--template minimal` | 门户模板（当前仅支持 `minimal`） |
| `--title <locale=text>` | 门户名称，可重复传入不同语言（不带语言前缀默认 `en-US`；含 `=` 的英文文本写 `en-US=A=B`） |
| `--description <locale=text>` | 门户简介，可重复传入不同语言，允许留空 |
| `--key <key>` | 自定义 `/portals/<key>` 与 `/api/portals/<key>` 路径段（默认取去掉 `app-portal-` 后的短包名，发布后保持稳定） |
| `--icon <name>` | 门户图标（支持 12 个内置图标名，默认 `LayoutGrid`） |
| `--tone <n>` | 图表色调整数 `1` 到 `5`（默认 `1`） |
| `--no-install` | 仅写入文件并输出后续 `pnpm install` 与 `plugin register` 命令 |
| `--dry-run` / `--json` | 只读预览生成计划与 `result.nocobase`，或输出机器可读 JSON |

门户默认未安装，启动应用后需在 **系统设置 › 门户** 安装启用。完整流程与目录说明见[编写第一个门户](../portal/start/first-portal.md)与[门户结构](../portal/start/portal-structure.md)。

## 应用自有命令与品牌业务 CLI

- **应用自有命令（`app` 主题）：** `cli/commands/` 下的文件直接映射为 `pnpm nocobase app ...`（例如 `cli/commands/orders/sync.ts` 对应 `pnpm nocobase app orders sync`）。插件命令默认使用去掉作用域与 `app-plugin-` 前缀的主题名。见[应用命令](../app/cli/app-commands.md)与[扩展命令行](../plugins/extensions/cli.md)。
- **品牌业务 CLI（`nocobase.cli`）：** 在 `package.json` 的 `nocobase.cli` 中配置，由 `@nocobase/app-cli-client` 驱动，支持人员和外部 Coding Agent 通过浏览器设备授权登录并调用 `GET /api/cli/manifest` 发布的业务命令。本地开发可使用 `pnpm nocobase cli link` 测试 `pnpm exec <bin>`，使用 `pnpm nocobase cli build --universal`（或 `--runner`）打包可分发产物。见[应用命令行客户端](../app/cli/app-cli.md)。

## JSON 输出、退出码与自动化

为支持的命令传入 `--json`（或设置环境变量 `NOCOBASE_CONTENT_TYPE=json`）后，stdout 仅输出单个 JSON 文档，日志与进度输出到 stderr：

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **`status` 取值：** `success`（成功）、`success-noop`（预览或无需变更）、`partial-success`（部分完成，需检查 `warnings`）或 `failure`（失败，查看 `error.code`、`error.suggestions` 与 `error.details`）。
- **退出码：** `0` 表示成功，`1` 表示运行时失败，`2` 表示用法错误或安全拒绝（如 `INVALID_USAGE`、`FORCE_REQUIRED`、`CONFIG_SHADOWED`）。
- **排障诊断：** 设置 `NOCOBASE_CLI_DEBUG=1` 可在 stderr 输出脱敏后的底层异常信息。可通过 `pnpm nocobase commands --json` 查询各命令对 `--json`、`--dry-run` 与 `--force` 的支持情况（`dev`、`build`、`start` 等透传命令不输出 JSON 信封）。

## 相关文档

- 在 `cli/commands/` 下编写应用自定义维护命令：[编写应用命令](../app/cli/app-commands.md)
- 将业务接口封装为面向终端用户的应用专属 CLI：[应用专属 CLI](../app/cli/app-cli.md)
- 从插件贡献 CLI 命令、构建钩子与开发态钩子：[开发插件 › CLI 扩展](../plugins/extensions/cli.md)
- 内置配置分区、环境变量映射与 `CONFIG_*` 错误码字典：[配置项参考](configuration.md)
