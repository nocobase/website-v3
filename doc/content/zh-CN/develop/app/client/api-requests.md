---
title: 接口请求
metaDescription: "在 NocoBase 3 客户端使用 useApiClient 调用业务、流式与 Repository 接口，结合内置 TanStack Query、模板 useListData 与 resolveListState 同步 URL 列表状态，并通过 useSubmission、FeedbackForm、useToaster、createUuid 与 copyText 构建可靠的表单提交与局域网兼容交互。"
---

NocoBase 3 客户端内置了 `@nocobase/api-client`、TanStack Query、URL 同步列表工具与带幂等回执的提交控制器，使列表查询、跨视图刷新、表单防重提交和错误提示保持一致的工程契约。

## 使用 API Client 发起请求

### 调用业务接口、流式响应与 Repository 接口

在组件中通过 `useApiClient()` 解析全局单例 `apiClientToken`（`@nocobase/app-client`）。默认已配置 `baseURL`（`config.get('api.baseURL') ?? resolveAppUrl('/api')`）、`credentials: 'include'`，并在每次请求动态附加 `Accept-Language: i18n.getLocale()`。

`ApiClient` 提供三类调用入口：

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. 业务自定义路由（默认 GET、Accept: application/json；传 json 自动加 Content-Type）
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. 流式响应（默认 Accept: text/event-stream；非 2xx、204 或无 body 时抛 ApiClientError）
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. Repository 数据接口（POST /<collection>/<action>，自动解包 response.data）
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany 返回的 RemoteRepositoryQuery 既是 PromiseLike<Order[]> 也是 NDJSON AsyncIterable<Order>
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// 大批量流式读取（Accept: application/x-ndjson）；切勿对同一查询对象混用 await 与 for await 或迭代两次（抛 QUERY_ALREADY_CONSUMED）
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// 写操作支持 idempotencyKey（映射为 Idempotency-Key 头）与 ifVersion 乐观并发校验
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Priority shipment' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` 完整覆盖 9 个动作：`findMany`、`findOne`、`aggregate`、`groupBy`、`count`、`exists`、`createOne`、`updateOne`、`deleteOne`，并可搭配 `@nocobase/repository-input` 的构建函数（`buildFilter`、`buildSelect`、`buildSort`、`buildAggregate`、`buildCreateValues`、`buildUpdateValues`）使用。

### ApiClientError、Toast 反馈与路径解析工具

- **`ApiClientError` 字段**：非 2xx 响应抛出 `ApiClientError`，包含 `status`、`payload`、`reason`（`payload.error.reason`）、`domain`、`requestId`（优先 `x-request-id` 头或 `payload.error.requestId`）与 `retryAfter`（`retry-after` 头）。
- **标准 Toast 报告结果**：使用 `useToaster()`（仅提供 `show(options)` 与 `close(id)`，**没有 `toaster.success()` / `toaster.error()` 快捷方法**），错误场景配合 `errorToastOptions(error)` 自动透传 `requestId`：

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// 成功反馈
toaster.show({ type: 'success', title: t('orders.saved') });

// 失败反馈
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **路径解析工具**：`@nocobase/app-client` 导出 `resolveAppBase()`（从 `<script id="nocobase-runtime-config">` 读取子路径前缀）、`resolveAppUrl(path)`（生成完整应用路径）与 `resolveAssetUrl(path)`（兼容 CDN 静态资源前缀）。

## 读取数据、列表状态与 URL 同步

### TanStack Query 与模板 useListData 跨视图刷新

`<AppClientProviders>` 在路由最内层自动挂载 `<QueryClientProvider>`，默认配置 `APP_QUERY_DEFAULTS` 为 `{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`，并在切换登录会话时自动重置缓存。业务页面可直接结合 `useQuery`、`useApiClient` 与 [实时订阅](realtime.md) 的 `refreshRealtimeQueries`。

同时，默认模板提供了轻量的 `#hooks/use-list-data` 与 `#hooks/use-data-changes`，原生支持**跨视图数据同步**（无需再手工通过 `<Outlet context={{ reload }} />` 层层传递刷新回调）：

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// 列表页与详情页声明共同的 scopes
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// 详情弹窗或子页保存成功后广播变更：单 scope 视图直接用 results 替换数据，重叠列表按需 merge 或 reload（非激活页在返回时延迟刷新）
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` 在收到 `401`、`403` 或 `404` 时会自动清空旧 `data`，避免页面残留无权或已删记录。

### 使用 resolveListState 映射完整列表状态

`@nocobase/app-client` 的 `resolveListState(snapshot, rowCount, filtered)` 将加载、空数据、无匹配结果、未登录（`401`）、无权限（`403`）、加载失败、刷新失败与就绪收敛为 8 种确定状态（`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`），并配套 `listStateShowsData(state)` 与 `#components/list-feedback` 的 `<ListFeedback>`。

**注意快照字段差异**：`resolveListState` 期望 `ListSnapshot`（`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`）。接入 TanStack Query 时可直接传入查询返回值；接入模板 `useListData`（返回 `{ data, loading, error }`）时，**必须显式映射 `isPending`**：

```ts
import { resolveListState } from '@nocobase/app-client';

// 搭配 TanStack Query：直接传入
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// 搭配模板 useListData：显式映射 isPending
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### 将筛选、分页与排序持久化到 URL

默认模板提供 `#hooks/use-list-location`（基于 `useRouteSearches()` 返回 `{ params, setParams, active }`）与 `#hooks/use-table-url-state`：

- `useTableUrlState` 自动读写 `TABLE_URL_KEYS`（`['page', 'pageSize', 'sort', 'order', 'orderBy']`），支持 `sortFormat: 'sort-order' | 'orderBy'` 与 `defaultSorting`。
- 当删除末页最后一条记录导致页码越界时，它会自动校正页码并保留筛选参数；为防异常循环，同一上下文最多自动校正 2 次，超过后返回 `ListRecoveryError`。
- 详情子页通过 `useAncestorSearch(pathname, publicKeys)` 在返回父列表时完整恢复父页查询条件。

## 安全提交表单与交互反馈

### 使用 useSubmission 与 Idempotency-Key 防止重复提交

在写操作表单中使用 `@nocobase/app-client` 的 `useSubmission({ scope, timeoutMs? })`（默认超时 `30_000` ms），通过 `createOperationKey()` 与 `@noble/hashes/sha2.js`（兼容 HTTP 局域网，无需 HTTPS `crypto.subtle`）生成稳定指纹，并将 `{ key, digest }` 持久化到 `sessionStorage`（不存储表单明文值）：

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // 务必在调用 submission.run() 之前完成客户端表单校验！
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

服务端默认模板的 `server/providers/submission.ts` 已启用 `repositoryIdempotencyToken`（`required: true`，自动校验浏览器会话写请求的 `Idempotency-Key` 并按小时清理过期回执）。多步骤复合写入可通过 `deriveSubmissionKey(key, label)` 为每步派生确定子键。

### 恢复语义、失败保留草稿与结果确认

使用 `useSubmission` 必须掌握三项边界规则：

1. **校验必须在 `run()` 之前执行**：`execute` 正常返回（包括提前 `return undefined`）会立即清空 `pending` 并删除 `sessionStorage` 中的回执键。因此切勿把客户端表单校验写在 `execute` 内部并以 `return` 退出，否则在结果未知后的恢复重试中会意外丢失原幂等键。
2. **`recovering` 与 4xx 清理例外**：回调第 4 个参数 `recovering: boolean` 指示当前是否在重放上次结果未知的提交。当抛出 `ApiClientError` 时，仅当 **`!recovering` 且 `400 <= status < 500` 且 `reason` 不在 `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']`** 时才会自动清理 `pending`；其他错误（超时 `SubmissionTimeoutError`、5xx、断网或恢复态 4xx）均保留 `pending` 与当前表单草稿，等待用户重试或调用 `submission.acknowledgeOutcome('committed' | 'not-committed')` 确认结果。
3. **冲突保护**：存在未决 `pending` 时若用户修改了输入再强行提交，会抛出 `PendingSubmissionError`，提示先确认前一次提交结果。

### 使用 FeedbackForm 与 usePendingFeedback

- **`<FeedbackForm>`（`#components/feedback-form`）**：封装 `@nocobase/app-client` 的 `FormFeedback` 与 `formFeedbackErrors`，自动绑定 `error.payload.error.fieldViolations` 到对应字段（仅当字段仍可访问且值未变更时显示）、按 DOM 顺序聚焦首个错误控件（并触发 `field.reveal?.()`）、通过 `values` 与 `savedValues` 对接 `RouteOverlay` 的自动放弃修改确认，并在提交中派发 `nocobase:form-submit` 阻止误关浮层。
- **`usePendingFeedback(busy, identity?)` 与 `<PendingButton>`**：在请求耗时超过 `300ms` 后才显示加载动画避免闪烁，超过 `10,000ms` 时置 `longWaiting: true` 展示长等待提示；`identity` 变化时同步重置状态。

## 兼容 HTTP 与局域网环境的浏览器工具

浏览器原生 `crypto.randomUUID()` 与 `navigator.clipboard.writeText()` 仅在安全上下文（HTTPS 或 `localhost`）可用，在局域网 IP 的 HTTP 环境会直接失败。统一使用 `@nocobase/app-client` 导出的兼容工具。

### 使用 createUuid 生成 UUID

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // 基于 crypto.getRandomValues，HTTP 局域网可用
```

### 使用 copyText 安全复制文本

`copyText(text, { container? })` 优先调用 `navigator.clipboard.writeText`，在 HTTP 环境下自动同步降级为受控 `<textarea>` + `document.execCommand('copy')`（默认挂载到当前打开的 `dialog` / `[role="dialog"]` 避免焦点逃逸，并恢复原有焦点与选区）：

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## 验证与测试

验证接口请求与表单交互时，建议覆盖以下核心断言：

1. **查询与 URL 同步**：搜索、筛选、排序与翻页写入 URL 查询参数，进入详情再返回父页时查询条件保持不变；末页记录全删后页码自动回退。
2. **列表状态机**：分别模拟 `401`、`403`、`500`、空数据与带筛选无结果，确认 `resolveListState` 返回预期状态且 `401/403` 清空缓存数据。
3. **幂等提交与恢复**：模拟 `503 REQUEST_TIMEOUT` 或响应丢失，确认保留 `pending` 与草稿、重试复用同一 `Idempotency-Key`、成功后清空 `sessionStorage` 回执。
4. **HTTP 局域网兼容**：在非安全上下文单测中验证 `createUuid()` 与 `copyText()` 降级路径正常工作，且提示通过 `toaster.show(...)` 呈现。

## 相关文档

- 编写服务端自定义路由、Zod 校验与 `executeIdempotentMutation` 幂等写接口：[路由](../server/routes.md)
- 统一响应信封、错误码、分页参数与 `Idempotency-Key` 协议规范：[HTTP API 规范](../../reference/http-api.md)
- 结合实时主题事件自动刷新 TanStack Query 列表与详情缓存：[实时订阅](realtime.md)
- 前端会话状态监听与调用前后的权限边界控制：[认证与授权](auth.md)
