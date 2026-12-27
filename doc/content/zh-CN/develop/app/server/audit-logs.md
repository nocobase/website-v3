---
title: 审计日志
metaDescription: "面向服务端开发者的 NocoBase 3 审计日志指南：掌握基于 describeAudit() 的路由声明式埋点（单目标、新建取主键、跨表多目标与脱敏安全边界），以及配置与开发自定义 audit.transports 传输驱动的完整契约。"
---

NocoBase 3 的业务审计由独立核心库 `@nocobase/audit`（无 `@nocobase/app-server/audit` 子路径）提供，在服务端采用清晰的两段式架构：

- **采集层（埋点）**：通过路由声明式中间件 `describeAudit()` 与内置自动覆盖，将关键写操作收敛为结构化、已脱敏的 `AuditEvent`（不提供在业务服务中手工调用 `audit.log()` 的写法）；
- **输出层（`audit.transports`）**：将每条 `AuditEvent` 并行扇出到 `config.yml` 配置的一个或多个传输目标——开源内置 `file`、企业版 `database`，以及你自定义的 `AuditTransportDriver`。

默认模板已装配审计运行链路，但**在 `config.yml` 配置至少一个 `audit.transports` 目标之前不会采集任何事件**。

> [!TIP]
> 排查运行故障、输出调试信息与 HTTP 请求流水请使用 [日志](logging.md)；管理员在 **系统设置 › 审计日志** 中查询记录、调整保留期与下载 Excel 导出，见 [审计日志](../../../manual/foundation/audit-logs.md)。

## 一、如何埋点：路由声明式审计

### 先分清哪些免埋点、哪些需要自己埋

开启任意传输目标后，以下操作已由框架自动留痕，无需重复声明：

- **标准数据写入接口**：`defineRepositoryApiRoutes` 生成的 `createOne`、`updateOne`、`deleteOne`（强制 `captureBody: false`，查询接口自动排除）；
- **运行时配置变更**：通过配置存储执行的配置修改与重启（`resource: 'config'`）；
- **官方插件关键写操作**：认证、用户、权限、API 密钥、定时任务等官方插件已内置 `describeAudit()` 声明。

其余**自定义业务写路由**由开发者按需挂上 `describeAudit()`。此外还有三项辅助控制：

- **显式排除**：在不需要审计的路由上挂载 `describeAudit(false)`（优先级高于 Repository 默认规则与 `autoDetect`）。
- **按需全局探测**：`audit.autoDetect` 默认为 `false`；设为 `true` 后，框架还会自动采集所有已声明 `operationId` 且未隐藏的 `POST`、`PATCH`、`PUT`、`DELETE` 路由。
- **幂等重放自动去重**：配合 [路由](routes.md) 中的 `executeIdempotentMutation()`，返回 `2xx` / `3xx` 且响应头带 `Idempotency-Replayed: true` 的重试请求会自动跳过写入。

### 四类高频埋点写法

#### 1. 操作前已知主键：`target(c)`

退款、状态变更、删除等路径已携带主键的操作，使用 `target(c)` 声明前置目标：

```ts
// server/routes/orders.ts（聚焦审计声明，认证、授权与校验完整写法见路由与授权文档）
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Refund an order',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **为何写在 `authz.guard()` 后面仍能记录 `403` 的目标主键**：`describeAudit()` 本质是挂载在路由上的声明标记，外层审计中间件会在进入鉴权守卫之前统一读取声明并执行 `target(c)`，即使请求被拦截或抛异常也会保留前置目标。

#### 2. 操作后才产生主键：`resolveTargets(result, c)`

新建资源或发起异步任务时，操作成功后才知道记录主键，用 `resolveTargets` 补充目标（签名固定为 `(result, context) => AuditTarget | AuditTargets | undefined`，返回对象而非数组；回调抛错时自动回退保留 `target()` 结果）：

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// 方式 A：允许捕获正文时，直接用 auditRecordKey 从响应 JSON 读取主键，并对敏感字段脱敏
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Create an order',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// 方式 B：接口响应含密钥等敏感内容（captureBody: false）时，改用 Hono 上下文变量传递主键
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. 关联与多记录操作：`{ source, targets }`

当一次操作围绕源对象影响多条目标记录（如轮转密钥、给角色批量赋权）时，返回 `AuditTargets` 对象：

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. 多语言操作名、动态声明与多层叠加

- **多语言 `operationName`**：既可传静态字符串，也可传 `{ ns, key, defaultValue? }`（自动拆分为 `operationName` 与 `operationNameI18n`），命名空间 `ns` 填应用或插件包名，并同时在 `server/locales/`（导出翻译）与 `client/locales/`（界面展示）维护词条，详见 [多语言](i18n.md)。省略 `action` / `resource` 时依次回退至权限动作、OpenAPI `operationId` / 首标签或路由路径。
- **动态声明与叠加合并**：`describeAudit` 支持传入函数 `(c) => AuditRouteOptions | false | undefined`，按请求参数决定是否采集或返回不同元数据；同一路由挂载多个 `describeAudit()` 时按顺序合并，后者非 `undefined` 字段覆盖前者且 `redact` 规则逐层累加。

### 埋点安全、事务边界与主体识别

- **独立于业务事务**：审计在请求结束后异步投递，**不参与业务数据库事务**。业务回滚照样记下失败或被拒尝试，审计写入异常也绝不会拖慢或回滚主接口。
- **结果判定与 `authenticationAttempt: true`**：HTTP `200..399` 记为 `outcome: 'success'`，`401` / `403` 记为 `'denied'`，其余状态码或未捕获异常记为 `'failure'`。登录、双因素校验、密码重置等凭证校验接口务必配置 **`authenticationAttempt: true`**：校验失败时统一记为 `'failure'`，强制置主体为 `anonymous`、清空 `roles`、擦除目标 `key` 并跳过正文捕获，防止泄露口令或暴露账号枚举信息。
- **正文默认不捕获与两级脱敏**：仅当应用级 `audit.captureBody` 与路由级 `captureBody` 至少一处为 `true` 且**均未显式设为 `false`** 时才读取 JSON 正文（应用级 `audit.captureBody: false` 为全局总闸）。写入前自动遮盖密码、令牌、密钥、`authorization`、Cookie、OTP 等敏感字段与字符串中的 `Bearer` / `Basic` / JWT 及 URL 查询串与 Webhook 令牌，并与 `audit.redact` / 路由级 `redact: { fields, paths }` 叠加（`paths` 命名段自动穿透数组，如 `members.mobile`）；原始正文超 `256 KiB` 或快照超 `16 KiB` 自动截断。
- **主体与真实 IP**：框架自动识别 `anonymous`、`user`、`apiKey` 与 `agentRun` 四类 `AuditActor`；客户端真实 IP 复用 [认证](authentication.md) 的 `auth.advanced.ipAddress.trustedProxies` 与 `ipAddressHeaders`。若应用引入自定义非标准认证头，可在 `ServiceProvider.boot()` 通过 `auditServiceToken` 补充主体解析器：

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 二、配置与扩展 `audit.transports`

### 多目标扇出与开箱即用驱动

`config.yml` 中的 `audit.transports` 是以目标名为键的**对象映射**（不是数组）。配置多个目标时，协调器会为每个目标并行投递独立的 `structuredClone(event)` 副本，方便同时落盘本地文件、数据库与外部 SIEM：

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # 启用企业版插件后可并行写入数据库（严禁传 options）
    history:
      driver: database
```

- **开源内置 `file` 驱动**：按 UTC 日期与 `maxFileSizeMB`（默认 `50`）轮转写入 JSON Lines 文件（`<stem>.<YYYY-MM-DD>.<000000>.jsonl`），启动与轮转后按 `retentionDays` 自动清理过期归档。相对 `path` 以 `storage/` 为基准且不可越出存储根目录（也支持绝对路径）。**每个文件路径必须由单实例独占**，多进程共享同一文件会导致分段交错损坏；集群环境请改用企业版 `database` 驱动，或各节点独立路径交由外部采集器汇总。
- **企业版 `database` 驱动（`@nocobase/app-plugin-audit`）**：按需安装插件后，在 `server/plugins.ts` 用 `defineServerPlugins([...])` 注册 `@nocobase/app-plugin-audit/server`（如需管理界面，在 `client/plugins.ts` 调用 `@nocobase/app-plugin-audit/client` 默认导出的 `audit()`），执行数据库迁移并在 `config.yml` 配置 `driver: database` 即可。使用该驱动需注意四点：
  1. `driver: database` **严禁配置 `options`**（传任意键都会在启动期报错），单应用只配一个 `database` 目标；
  2. 保留期读自运行时配置 `audit.retentionDays`，插件通过 [后台任务](jobs.md) 每日 UTC `03:00` 清理超期日志与导出文件；
  3. 异步 Excel 导出强制要求 [文件存储](file-storage.md) 中存在 `visibility: 'private'` 且无公开 `url` 的私有磁盘（多实例集群应使用共享 S3 / OSS，见 [集群部署概览](../../../manual/operations/cluster/overview.md)）；
  4. 插件在 [授权](authorization.md) 中注册 `audit.logs` 的 `read`、`export`（`risk: 'sensitive'`）与 `manage`（`risk: 'high'`，显式授权的作用域 API 密钥可调用，跟随调用方的 Agent 默认排除）。二次开发可复用 `@nocobase/app-plugin-audit/server/tokens`（`auditStoreToken`、`auditExportsToken`）与 `route-kit`，或用 `pnpm nocobase plugin eject audit --list` 弹出接管页面与接口。

### 驱动收到的 `AuditEvent` 数据契约

开发自定义传输驱动对接外部 SIEM、Kafka、ClickHouse、对象存储或 Webhook 前，先了解 `write(event, { signal })` 收到的标准化事件结构（均已通过脱敏与体积截断）：

```ts
// 从 @nocobase/audit 导出
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // 标量主键或复合主键对象
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // ISO 8601 UTC 时间戳
  readonly request?: unknown;  // 仅启用 captureBody 时存在
  readonly response?: unknown; // 仅启用 captureBody 时存在
  readonly metadata?: unknown; // 配置变更等内部事件可能附带
}
```

### 三步扩展自定义 `AuditTransportDriver`

#### 第一步：实现驱动工厂

实现 `AuditTransportDriver` 接口，在 `createTransport(options, context)` 中同步校验配置，在 `write()` 中透传 `signal` 并用合规机器码 `error.code` 报告故障：

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('webhook audit driver requires an https endpoint.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Audit webhook rejected event.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### 第二步：在路由装配前注册驱动

在自定义 `ServiceProvider` 的 `register()` 或 `boot()` 阶段解析 `auditServiceToken` 注册驱动（必须在路由中间件安装前完成，驱动名仅允许字母数字开头，可含 `_`、`.`、`-`，最长 64 字符）：

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### 第三步：在 `config.yml` 中启用

将驱动名配置到 `audit.transports` 下即可，可与内置 `file` 或企业版 `database` 并行双写：

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### 编写生产级驱动必须遵守的 5 条契约

1. **同步校验、延迟异步建连**：`createTransport(options, context)` 必须是同步函数，遇到缺失必填项或格式非法时直接抛错即可阻止应用带病启动；需要建立连接池或初始化远端会话时，应延迟到首次 `write()` 并复用单例 Promise。`context` 提供 `{ name, paths: { storageDir }, report? }`。
2. **遵守 `1` 秒单次写入超时与 `AbortSignal`**：`AuditCoordinator` 对每次 `write()` 强加 **`1` 秒**截止时间并中止 `signal`。驱动必须透传 `signal` 并在取消时尽快释放网络或磁盘 I/O，避免慢目标长期占用在途槽位。
3. **应对每目标 `64` 条并发背压**：每个目标最多同时允许 **`64` 条**在途写入，超出后新事件会被直接丢弃并计入告警。高吞吐或高延迟的远程目标（如 HTTP SIEM、对象存储、Kafka）建议在驱动内部做**轻量内存批量缓冲**（`write()` 快速入队并返回，后台按条数/时间窗批量发送），在 `close()` 中尽力刷出剩余缓冲。
4. **安全报错，绝不泄漏事件原文**：`write()` 抛错时，协调器只提取符合机器码格式（大写标识如 `EACCES` / `WEBHOOK_TIMEOUT` 或纯数字如 `503`，长度不超过 32）的 `error.code`，其他情况一律归为 `UNKNOWN`，并按每目标每 `60` 秒节流输出到 `audit` 日志器，**绝不打印 `error.message`**。驱动主动调用 `context.report?.(message)` 时也切勿拼接事件内容或凭据。
5. **`close()` 排空预算与停机顺序**：应用停机时，协调器先中止在途写入，再给每个目标 **`1` 秒**预算执行 `close()`。若在自定义应用中手动组装 `server/app.ts`，务必将 `AuditProvider` 放在驱动注册 Provider、数据库 Provider 与 `addRuntimeContributions(runtime)` **之后**注册（与默认模板保持一致），确保停机时先排空审计传输再关闭底层连接。

## 附录：`audit` 配置项速查

配置分层与 `config.locked` 锁定机制详见 [配置](configuration.md)：

| 配置项 | 默认值 | 生效方式 | 说明 |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | 在线热生效（`read-on-use`） | 整数 `7..3650` 天，映射自 `AUDIT_RETENTION_DAYS`；数据库清理实时读取，文件目标仅启动时继承 |
| `audit.enabled` | `true` | 需重启 | 总开关；仅在存在至少一个 `transports` 目标时激活采集 |
| `audit.autoDetect` | `false` | 需重启 | 设为 `true` 时额外自动采集带 `operationId` 且未隐藏的写路由 |
| `audit.captureBody` | 未设置（关） | 需重启 | 全局正文捕获开关；设为 `false` 时覆盖所有路由级 `captureBody: true` |
| `audit.redact` | 无 | 需重启 | 应用级脱敏规则（`{ fields?, paths? }`），与内置及路由级规则叠加 |
| `audit.transports` | 无 | 需重启 | 命名目标映射（`<name>: { driver, options? }`），同一事件并行投递至全部目标 |

## 相关文档

- [日志](logging.md)：结构化运行日志、HTTP 访问日志与 Pino 脱敏配置
- [路由](routes.md)：自定义业务接口、Repository 数据路由与幂等写入
- [认证](authentication.md)：身份识别、作用域 API 密钥与信任代理 IP 解析
- [授权](authorization.md)：页面与操作权限、`risk` 分级与 API 密钥 / Agent 权限边界
- [配置](configuration.md)：配置文件分层、`AUDIT_RETENTION_DAYS` 环境变量与 `config.locked` 锁定
- [后台任务](jobs.md)：异步导出执行器、每日清理定时任务与企业版 Redis 后端
- [文件存储](file-storage.md)：配置私有本地或 S3 / OSS 磁盘以支持审计导出
- [服务 Token 索引](../../reference/service-tokens.md)：`auditServiceToken` 等核心与插件服务 Token 速查
- [审计日志](../../../manual/foundation/audit-logs.md)：管理员在系统设置中查询、筛选、导出与调整保留期的操作指南
