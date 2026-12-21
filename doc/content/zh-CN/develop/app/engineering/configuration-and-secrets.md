---
title: 应用配置与密钥
metaDescription: 掌握 NocoBase 3 五层配置优先级、运行时配置存储与 config.locked、多版本 secrets.keys、config set --from-env 与 config get --explain，以及在 server/config/index.ts 注册自定义配置分区。
---

NocoBase 3 将类型化的代码默认值（`client/config/` 与 `server/config/`）、部署文件（`config.yml`）、可选的运行时数据库配置存储（`@nocobase/app-plugin-config`）、显式映射的环境变量以及进程内运行时覆盖有机结合。本篇介绍五层优先级模型、密钥与锁定项管理、CLI 检查与修改方法，以及如何前后端打通一个自定义配置分区（`reports.pageSize`）。

## 配置位置与五层优先级

| 位置 | 职责 |
| --- | --- |
| `config.example.yml` | 提交到版本库的配置示例，提示新环境需填写的键与占位符 |
| `config.yml` | 当前部署环境覆盖值（默认文件或由 `APP_CONFIG_FILE` 指定）；可能包含凭据，必须留在 Git 之外 |
| `client/config/` | 客户端代码默认值（`app.ts`、`api.ts`、`auth.ts`）与需代码构造的客户端插件 |
| `server/config/` | 服务端各分区的默认值、环境变量映射、可写规则、校验与 `public` 公开字段 |
| `client/config/index.ts` 与 `server/config/index.ts` | 通过 `defaultAppConfigs()` 汇总各端配置分区并交给运行时 |
| `server/config.ts` | 创建 `AppConfig` 并加载 `config.yml`（或 `APP_CONFIG_FILE`） |

`server/config.ts` 负责文件加载，`server/config/` 存放分区定义。默认模板的 `server/runtime.ts` 和 `client/runtime.ts` 已完成接入，日常只需维护分区文件和 `index.ts`。

### 五层覆盖优先级

服务端配置按以下五层从低到高合并：

```text
1. defaults    （server/config/*.ts 中声明的代码默认值）
2. deployment  （config.yml 或 APP_CONFIG_FILE，以及自定义部署配置源）
3. store       （运行时配置存储，例如 @nocobase/app-plugin-config 提供的数据库存储）
4. env         （各分区 env 中显式声明映射的环境变量）
5. runtime     （启动前通过 config.overrideRuntimeValues() 注入的进程内覆盖）
```

普通对象递归合并，数组与标量由高优先级层整体替换。排查最终生效值时牢记以下规则：

- **环境变量必须显式映射**：只有分区 `env` 中声明的变量才会生效（如 `APP_SERVER_PORT` → `server.port`、`APP_LOG_LEVEL` → `logging.level`），随意命名环境变量不会自动映射为配置路径。
- **YAML 不做变量插值**：`config.yml` 中的 `${NAME}` 会按字面字符串读取，不会被替换；`pnpm nocobase config check` 也会对此发出警告。
- **启动引导分区（bootstrap）**：标记 `bootstrap: true` 的分区（`server`、`database`、`secrets`、`snowflake`、`config`）以及未列入 `writable` 的路径不能写入运行时存储，只能通过 `config.yml` 或环境变量配置。
- **环境变量遮蔽（`lockedByEnv`）**：一旦映射的环境变量被设置，它会同时覆盖 `config.yml` 与运行时 `store`，并在存在期间将该配置项标记为只读（`lockedByEnv`）。

## 主密钥（`secrets.keys`）与安全写入

### 在 `secrets.keys` 中管理主密钥

默认模板的 `server/config/secrets.ts` 调用 `defineSecretsConfig()` 声明 `secrets` 分区，且刻意不在代码中提供默认值：

```ts
// server/config/secrets.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineSecretsConfig,
  type SecretsConfig,
} from '@nocobase/app-server/secrets';

// 主密钥列表（当前密钥排在首位）来自 config.yml 或 SECRETS_KEYS，代码不提供默认值。
const secrets: AppConfigFactory<SecretsConfig> = defineSecretsConfig();

export default secrets;
```

`secrets.keys`（或环境变量 `SECRETS_KEYS`）保存带版本号的主密钥数组（格式 `version:key`，当前生效密钥位于首位），用于加密数据库和运行时配置存储中的敏感值（AES-256-GCM）以及派生模块密钥。

- 新检出项目运行 `pnpm nocobase config init --dialect sqlite` 即可生成 `config.yml` 与首个 `secrets.keys` 密钥。
- 未提供任何配置源（`config.yml` 或 `SECRETS_KEYS`）时 `pnpm dev` 会拒绝启动；缺少 `secrets.keys` 时 `pnpm start` 会立即退出（`pnpm build` 不读取密钥）。
- 升级时必须保留既有 `secrets.keys`，多实例部署的所有节点必须使用完全一致的密钥列表。轮换密钥时，把新的 `version:key` 插入数组首位并保留旧密钥，以确保旧密文仍可解密。

### 使用 `config set --from-env` 安全写入密钥

不要在命令行明文或 Git 中写入密码和密钥，使用 `--from-env` 从当前环境变量读取并写入目标层：

```bash
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

如果把已存在的环境变量名直接传给敏感字段而未带 `--from-env`，CLI 会拦截并提示修正命令（仅当字面值本身就是预期内容时加 `--literal`）。批量写入含密钥配置时，先配置 `secrets.keys`，再通过标准输入传入 JSON：`pnpm nocobase config set --stdin < patch.json`。

读取配置时，`pnpm nocobase config get` 会将敏感项脱敏为 `[redacted]`，对包含内嵌密码的连接串整段掩码，并对重复出现相同密文的其他字段一并脱敏。

## 运行时配置存储与 `config.locked`

注册 `@nocobase/app-plugin-config` 且应用具备默认数据库连接时，运行时配置存储默认启用 `database`（可通过 `config.store.type: none` 或 `APP_CONFIG_STORE=none` 关闭）。在系统设置页面或通过 `--target store` 修改的可写配置会持久化到存储中，并同步给各运行实例（有共享通知器时立即推送，否则在 `config.sync.pollIntervalMs` 轮询周期内生效，默认 30 秒）。

### 使用 `config.locked` 锁定配置项

运维人员可以在 `config.yml` 中通过 `config.locked` 锁定特定可写路径或路径模式，禁止设置页面和 `--target store` 修改：

```yaml
config:
  store:
    type: database
  locked:
    - logging.level
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

也可通过 CLI 使用 `--json-value` 写入数组：

```bash
pnpm nocobase config set --json-value 'config.locked=["logging.level","audit.retentionDays"]' --target file
```

若锁定将原本可写的路径路由回 `config.yml`，而存储中仍存在更高优先级的旧覆盖值，需先移除锁定后再更新或重置该存储覆盖项。切勿直接读写内部存储表（`configEntries`、`configMeta`、`configNodes`）。

### 显式选择写入层并用 `config get --explain` 诊断

修改配置前，先执行 `config get <path> --explain --json` 查明当前生效来源、可写策略与推荐目标层：

```bash
pnpm nocobase config get logging.level --explain --json
```

`--explain --json` 会返回生效 `source`（`defaults`、`deployment`、`store`、`env` 或 `runtime`）、`baseValue` 与 `baseSource`、被更高层遮蔽时的 `storeValue` 与 `shadowedBy`、`status`（`default`、`customized`、`pendingRestart`、`lockedByEnv` 或 `readonly`）、`recommendedTarget`、`storeWritable`，以及 `revisions.file` 与 `revisions.store`。

按运维意图显式指定写入层：

| 目标 | 命令 | 作用层 |
| --- | --- | --- |
| 修改所有实例共享的部署基线 | `pnpm nocobase config set key=value --target file` | `deployment`（`config.yml`） |
| 不重新部署，在线修改可写配置 | `pnpm nocobase config set key=value --target store` | `store` |
| 将在线覆盖项重置回部署基线 | `pnpm nocobase config unset key --target store` | `store` |
| 从 `config.yml` 删除键或整组映射 | `pnpm nocobase config unset path --target file`（整组映射加 `--entry`） | `deployment` |
| 查看已自定义项与多实例同步状态 | `pnpm nocobase config list --status customized` 与 `pnpm nocobase config status --json` | 生效值与集群状态 |
| 在不同环境间迁移运行时覆盖项 | `pnpm nocobase config store export --file overrides.json` 与 `config store import overrides.json` | `store` |

默认 `--target auto` 会把可写且未锁定的路径发往存储、把引导路径写入 `config.yml`（同时混合两类路径时会以 `CONFIG_MIXED_TARGET` 拒绝，需拆分或显式指定 `--target file`）。`set` 和 `unset` 均支持 `--dry-run`、`--if-revision <rev>`（防止 `REVISION_CONFLICT`）和 `--fail-on-shadowed`（被环境变量遮蔽时以退出码 `2` 返回 `CONFIG_SHADOWED`）。写入后务必根据 `takesEffect`（`now`、`restart`、`restartAll`、`shadowed` 或 `unchanged`）判断是否已立即生效。

## 客户端与服务端配置结构

### 在 `config.yml` 中修改已有配置

向已初始化的 `config.yml` 合并修改，保留数据库连接与 `secrets.keys`：

```yaml
client:
  app:
    title: My Reports

i18n:
  defaultLocale: zh-CN

logging:
  level: info
```

`client.app.title` 覆盖 `client/config/app.ts` 中的默认标题（`NocoBase`）；`i18n.defaultLocale` 设置用户尚未保存个人偏好时的默认语言（见[前端多语言](../client/localization.md)）；`logging.level` 控制服务端日志级别（见[支撑工具](../../framework/support-utilities.md)）。

### 客户端配置（`client/config/`）

默认模板在 `client/config/` 中包含 `app.ts`、`api.ts` 和 `auth.ts` 三个分区，并在 `client/config/index.ts` 中通过 `defaultAppConfigs()` 汇总：

```ts
// client/config/app.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

const app: AppConfigFactory<{ title: string }> = defineAppConfig(() => ({
  title: 'NocoBase',
}));

export default app;
```

需要代码构造的插件实例和回调保留在 TypeScript 中，可序列化且随环境变化的值可通过 `config.yml` 的 `client:` 分区覆盖。客户端 ServiceProvider 使用 `this.app.config.get<string>('app.title', 'NocoBase')`（React 组件使用 `useClientApplication().config`）读取，路径不带 `client.` 前缀。不要把 `client.api.baseURL` 当作外部服务地址随意覆盖。

### 服务端配置（`server/config/index.ts`）

`server/config/` 统一组织运行时与插件配置分区（包括 `app.ts`、`api.ts`、`database.ts`、`secrets.ts`、`server.ts`、`session.ts`、`auth.ts`、`authorization.ts`、`api-keys.ts`、`users.ts`、`client.ts`、`i18n.ts`、`logging.ts`、`concurrency.ts`、`message-broker.ts`、`realtime.ts`、`jobs.ts`、`queue.ts`、`scheduler.ts`、`caching.ts`、`drive.ts`、`mailers.ts`、`mail.ts`、`notification.ts`、`push.ts`、`agents.ts`、`snowflake.ts`、`spa.ts` 以及 `defineAuditConfig()`），由 `server/config/index.ts` 中的 `defaultAppConfigs({ ... })` 汇总注册。

模块提供专用工厂（如 `defineApiConfig()`、`defineAppDatabaseConfig()`、`defineAuthConfig()`、`defineSecretsConfig()`）时优先使用以保留其默认值、环境变量映射和校验；应用自有分区使用 `@nocobase/app-server/config` 的 `defineAppConfig()`：

| 字段 | 用途 |
| --- | --- |
| `defaults` | 静态默认值对象，或接收运行时路径与上下文的工厂函数 |
| `env` | 环境变量到分区内字段的显式映射、类型与说明 |
| `validate` | 校验合并后的最终值，通过 `context.error()` 报告字段错误 |
| `public` | 允许通过 `config.public.get()` 下发给浏览器的叶子路径 |

浏览器端通过两套入口读取：`config.get('app.title')` 读取客户端配置，`config.public.get('i18n.defaultLocale')` 读取服务端 `public` 公开字段。两者都会下发到浏览器，绝不要公开数据库密码、会话密钥或邮件凭据。

## 添加自定义配置分区

下面新增经过校验的 `reports.pageSize`（1 到 100 的整数，默认 `20`），映射到 `REPORTS_PAGE_SIZE` 并向前端公开。

### 定义并注册到 `server/config/index.ts`

新增 `server/config/reports.ts`：

```ts
// server/config/reports.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  pageSize: number;
}

const reports: AppConfigFactory<ReportsConfig> = defineAppConfig({
  defaults: { pageSize: 20 },
  env: {
    REPORTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default report page size, from 1 to 100.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    const size = value.pageSize;
    if (
      typeof size !== 'number' ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 100
    ) {
      context.error('pageSize', 'Must be an integer from 1 to 100.');
    }
  },
});

export default reports;
```

在 `server/config/index.ts` 中完成三处接入并保留原有分区：

1. 导入 `import reports from './reports.js';`。
2. 在显式 `AppConfigFactory<{ ... }>` 类型中添加 `reports: ReturnType<typeof reports>;`。
3. 在 `defaultAppConfigs({ ... })` 对象中添加 `reports`。

在 `config.example.yml` 中记录默认值，部署环境可在 `config.yml` 中覆盖：

```yaml
reports:
  pageSize: 30
```

### 在服务端和客户端消费

服务端通过 `config.get<number>('reports.pageSize')` 读取默认值（HTTP 边界仍需独立校验请求参数，见[请求校验与错误处理](../server/validation-and-errors.md)）：

```ts
// server/services/report-options.ts
import type { AppConfigAccessor } from '@nocobase/app-server/config';

export function resolveReportPageSize(
  config: AppConfigAccessor,
  requested?: number,
): number {
  const size = requested ?? config.get<number>('reports.pageSize');
  if (
    typeof size !== 'number' ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 100
  ) {
    throw new Error('Report page size must be an integer from 1 to 100.');
  }
  return size;
}
```

客户端扩展 `PublicAppConfig` 类型声明后，使用 `config.public.get()` 读取：

```ts
// client/types/public-config.d.ts
import '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports: { pageSize?: number };
  }
}
```

```ts
// client/hooks/use-report-page-size.ts
import { useClientApplication } from '@nocobase/app-client';

export function useReportPageSize(): number | undefined {
  return useClientApplication().config.public.get('reports.pageSize');
}
```

## 校验配置与生效方式

启动前离线核对配置清单、环境变量映射与合法性：

```bash
pnpm nocobase config env
pnpm nocobase config manifest --section reports --json
pnpm nocobase config variables --json
pnpm nocobase config check --no-connect
```

在开发环境验证文件写入、环境变量覆盖与非法值拦截：

```bash
pnpm nocobase config set reports.pageSize=30 --target file
pnpm nocobase config get reports.pageSize --explain --json
REPORTS_PAGE_SIZE=40 pnpm nocobase config check --no-connect --json
REPORTS_PAGE_SIZE=0 pnpm nocobase config check --no-connect --json
```

不同配置变更的生效时机不同：

- **运行时存储写入（`--target store`）**：立即生效（`takesEffect: "now"`），或在需要重启时返回 `restart` 与 `restartAll`。
- **修改 `config.yml` 或启动环境变量**：通过 `pnpm nocobase config check` 后重启应用，并刷新浏览器页面。
- **修改 `client/config/` 或 `server/config/` 中的 TypeScript**：开发期通过 `pnpm dev` 重载，生产环境需重新构建发布。
- **初始化专用项与用户个人偏好**：如 `users.initialAdmin` 仅在用户表为空时读取；用户已保存的语言与主题偏好会优先于应用默认值。

完整选项与多实例同步见[配置参考](../../reference/configuration.md)、[命令行参考](../../reference/cli.md)和[多实例与集群适配](cluster-adaptation.md)。模板源码参考：[config.example.yml](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/config.example.yml)、[client/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/client/config/index.ts) 与 [server/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/index.ts)。
