---
title: 数据请求、表单与状态管理
metaDescription: 在 NocoBase 3 中使用 useApiClient、URL 持久化列表 Hooks、带 Idempotency-Key 回执的 useSubmission、FeedbackForm，以及兼容 HTTP 与局域网环境的 createUuid 和 copyText 工具。
---

客户目录示例展示搜索、翻页、查看详情和编辑时的数据流转：查询条件跟随 URL，读取结果来自服务端，未提交的字段留在表单中。示例使用真实数据库、应用权限和提交回执；慢请求、写入拒绝和响应丢失通过演示开关触发。[源码与运行方式](#示例源码与运行)在文末。

本文涵盖 `@nocobase/app-client` 导出的 `useApiClient`、`useSubmission`、`resolveListState`、`createUuid` 和 `copyText`，以及生成到应用 `client/hooks/` 中可按业务调整的 `useListData`、`useListLocation`、`useTableUrlState`。界面沿用 shadcn 组件及模板的 `DataTable`、`FeedbackForm`、路由弹窗和抽屉，组件接入见 [UI 组件与交互](ui-components-and-interactions.md)。

## 使用应用的 API Client

### 获取客户端与调用业务接口

组件或 Hook 中调用 `useApiClient()`，普通函数通过参数接收客户端。它已经使用应用的 API 地址和会话配置，页面无需另建客户端或拼接部署前缀。

下面是客户详情读取的最小调用；示例详情页通过后文的 `useListData` 管理这次请求的生命周期。

```ts
import { useApiClient } from '@nocobase/app-client';
import type { Customer } from './api.js';

const api = useApiClient(); // 在组件或 Hook 内调用
const response = await api.request<{ data: Customer }>({
  path: `customerRecord/${encodeURIComponent(id)}`,
  signal,
});
const customer = response.data;
```

`path` 相对于应用 API 根地址，不包含 `/api` 或 `/main`。`request<T>()` 返回整个响应体；这里的 `data` 是业务接口定义的字段。泛型描述预期类型，不会校验运行时响应。`id` 和 `signal` 分别来自路由参数与当前请求的 `AbortController`。

在 **Customer directory** 点击 **Alpine Goods**，抽屉通过 `GET customerRecord/:id` 读取数据库中的记录。这个接口由示例服务端实现，不会因客户端调用自动生成。

![客户详情抽屉显示接口返回的姓名、联系人、邮箱与状态](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/detail.png)

查看源码：[详情页](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/detail.tsx)、[业务接口](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/routes/customers.ts)。通用请求选项见 [HTTP 路由与 Repository 路由](../../framework/http-and-repository-routes.md)。

### 调用 Repository 数据接口

服务端注册 Repository 数据接口后，客户端用 `api.repository<Customer>('customers')` 调用其协议。示例的编辑操作位于 `client/pages/customers/api.ts`：

```ts
const result = await api.repository<Customer>('customers').updateOne({
  filter: { id },
  values,
  idempotencyKey: key,
  signal,
});
return result.record;
```

这里返回的是 Repository 客户端整理后的结果，记录在 `result.record` 中，不能照搬 `request()` 的 `response.data`。`values` 是待保存字段；`key` 与 `signal` 由后文的 `useSubmission` 提供。标准写接口（`createOne`、`updateOne`、`deleteOne`）要求请求头携带 `Idempotency-Key`，并依赖模板已注册的 `SubmissionProvider`。

在详情抽屉点击 **Edit customer**，修改联系人后保存；实际请求为 `POST customers/updateOne`。新建、删除分别使用 `createOne`、`deleteOne`，都传入同一次逻辑提交的操作键。认证、业务操作权限、字段范围和输入校验仍由服务端执行。

![客户编辑弹窗](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/edit.png)

查看源码：[读取与写入封装](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/api.ts)。服务端注册方式见 [HTTP 路由与 Repository 路由](../../framework/http-and-repository-routes.md)。

## 读取列表并将查询状态持久化到 URL

### 使用 useListData 读取与刷新数据

`useListData` 接收请求路径，把读取结果、错误和刷新动作交给页面。以下是 `useCustomerList` 中的核心调用，`query` 包含当前搜索、状态、分页和排序参数：

```ts
import { useListData } from '#hooks/use-list-data';
import type { CustomerList } from './api.js';

const request = useListData<CustomerList>(`customerList?${query}`, { active });
// request.data: { data: Customer[], meta: { total: number } } | undefined
// request.loading / request.error / request.reload()
```

打开列表会读取 `GET customerList`；点击 **Refresh** 重新读取当前查询。数据确实来自数据库，刷新页面后已保存的记录仍然存在。`reload()` 只影响当前 Hook 实例，不会自动刷新其他页面或成为共享查询缓存。

![客户目录列表与分页](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/list.png)

查看源码：[列表 Hook](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts)、[useListData](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-data.ts)。

### 将筛选、分页与排序持久化到 URL 查询参数

将可分享的列表状态（搜索词、筛选条件、`page`、`pageSize`、`sort`、`order`）写入 URL 而非仅存于组件状态，可确保刷新、书签收藏以及从子路由返回时完整恢复视图。`useListLocation()` 返回已提交的 `params`、`setParams` 与 `active`；`readTableUrlState()` 解析分页与排序；`useTableUrlState()` 把表格交互写回 URL，并导出 `TABLE_URL_KEYS` 供祖先查询恢复（`useAncestorSearch`）按白名单复用。

搜索输入框的值先保留在组件局部状态（切勿把 `<Input>` 的 `value` 直接绑定到 URL 参数，否则会打断中文输入法组合），在点击 **Search** 或按回车时写入 URL。更新搜索或状态筛选时，复制原参数并删除 `page` 以回到第一页，同时保留排序和每页条数：

```ts
setParams((old) => {
  const next = new URLSearchParams(old);
  if (value) next.set('q', value);
  else next.delete('q');
  next.delete('page');
  return next;
}, { replace: true });
```

尝试搜索 `Al`、选择 **Active**，再调整每页条数和排序。类似下面的地址可在刷新后恢复同一查询；路径要加在自己应用的挂载路径之后。

```text
/customers?q=Al&status=active&pageSize=5&sort=name&order=desc
```

![按搜索词、状态和排序读取客户](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/query.png)

查看源码：[URL 与列表参数](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts)、[表格 URL 状态](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-table-url-state.ts)。

### 子路由覆盖与返回后恢复

列表进入详情或编辑子路由后，`useListLocation()` 保留列表自己的参数，并返回 `active: false`。把它传给 `useListData` 可暂停后台列表读取；关闭子路由后再恢复。此时 `loading: true` 不一定意味着正在发请求，刷新提示要同时判断 `active`（给 `DataTable` 传入 `loading={active && request.loading}`）。

示例通过带查询字符串的相对链接进入详情，再从详情进入编辑：

```tsx
<RecordLink to={`${customer.id}${search}`}>{customer.name}</RecordLink>
// 详情页内
<Link to={`edit${search}`}>...</Link>
```

从筛选后的列表打开 **Alpine Goods**，编辑并保存，再关闭详情抽屉，搜索、状态、页大小和排序应保持不变。抽屉效果见[获取客户端与调用业务接口](#获取客户端与调用业务接口)；编辑层效果见[调用 Repository 数据接口](#调用-repository-数据接口)。

这些 Hooks 依赖模板路由上下文。独立于模板路由树的页面，需要按自己的 Router 组织参数与激活状态。查看源码：[列表页与 Outlet](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/index.tsx)、[useListLocation](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-location.ts)。

## 处理请求状态与错误

### 加载、空结果与刷新状态

使用 `@nocobase/app-client` 的 `resolveListState(snapshot, rowCount, filtered)` 解析读取快照，并传给 `DataTable` 的 `listState`（卡片列表使用 `ListFeedback`）。`listStateShowsData(state)` 仅在 `ready` 和 `refresh-failed` 时为真，避免把“尚未读到数据”误判为空列表：

| 情况 | 示例行为 |
| --- | --- |
| 首次读取，尚无结果 | 显示加载状态，绝不误显空状态 |
| 成功但没有匹配记录 | 显示 No results，并提供清除筛选操作 |
| 刷新同一查询，已有结果 | 保留当前行，标记正在刷新 |
| 改变查询条件 | 默认等待新查询，不展示上一查询的行 |

展开 **Request demonstrations**，选择 **Slow response (1.6 seconds)** 可观察加载；结果出现后点击 **Refresh**，可以看到保留数据的刷新状态。

![慢请求中的列表加载状态](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/loading.png)

![刷新同一查询时保留行并显示更新提示](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/refreshing.png)

搜索 `NoSuchCustomer`，接口成功但返回零条记录：

![搜索成功但没有匹配结果](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/empty.png)

查看源码：[列表状态映射](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/index.tsx)。演示开关需要启动时设置 `CUSTOMER_DEMO_FAULTS=1`，启用方式见文末。

### 取消旧请求与防止结果乱序

`useListData` 在路径变化或卸载时中止旧读取，并检查请求是否仍属于当前代次；`reload()` 会先同步使旧请求失效，再触发下一次读取。取消请求和拒绝旧结果需要一起处理，单靠后返回的结果覆盖状态会产生竞态。

选择 **Out-of-order responses**，搜索 `A`，随后立即搜索 `Al`。示例让前一次读取延迟 1.8 秒、后一次延迟 0.15 秒，列表应始终停留在 `Al` 的结果。界面结果见[将筛选、分页与排序持久化到 URL 查询参数](#将筛选分页与排序持久化到-url-查询参数)；截图本身不能证明请求顺序，页面测试会控制两次响应的完成顺序并断言旧结果不出现。

查看源码：[请求生命周期](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-data.ts)、[乱序测试](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/client/customers.test.tsx)。中止浏览器请求不代表服务端撤销了已经执行的写操作。

### 请求失败、重试与权限变化

选择 **Read failure**，服务端返回演示用的 503；点击 **Retry** 会切回正常读取。对于同一查询的刷新失败，Hook 保留已有结果并附带错误；401、403、404 则清除旧结果，页面分别解释会话结束、无权访问或记录不可用。

![读取失败与重试入口](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/read-error.png)

使用 `ApiClientError.status`、`reason`、`domain` 映射应用的翻译文案，网络异常另行处理。不要把服务端面向开发者的 `error.message` 直接展示给读者；需要排查时可记录 `requestId`。

权限示例使用原生 **Users** 和 **Permission management**。给一个普通用户分配 **Customer viewer**，用该用户打开列表；管理员保留页面访问权限，撤销客户的查看操作，再由用户点击 **Refresh**。旧记录应消失，直接请求接口也返回 403。编辑员使用 **Customer editor**；角色不会自动分配给所有用户。

![撤销业务查看权限后清除旧客户数据](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/permission.png)

查看源码：[错误映射](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/api.ts)、[服务端授权](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/routes/customers.ts)、[权限浏览器测试](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/playwright/customers.test.ts)。页面访问与数据操作是独立授权；界面隐藏按钮不能替代接口检查。

## 安全提交表单与更新页面

### 使用 useSubmission 与 Idempotency-Key 防止重复提交

每个表单创建一个 `useSubmission({ scope })` 控制器，让所有提交入口（按钮点击、回车、外部弹窗底部栏、确认框）都走同一个 `run(snapshot, execute)`。仅靠禁用按钮或 React Hook Form 的 `isSubmitting` 无法协调多个提交入口，也无法处理响应丢失后的恢复。

`run()` 会先获取同步锁、克隆输入快照，生成格式为 `<13 位 Unix 毫秒>.<UUID>` 的操作键并通过 `Idempotency-Key` 请求头发送，同时默认设置 30 秒前台超时（`timeoutMs`）。把 `form.handleSubmit` 放在 `execute` 内部执行，校验不通过时直接返回且不发送请求：

```tsx
import { useSubmission } from '@nocobase/app-client';

const submission = useSubmission({
  scope: `${session?.user.id}:customers:${id ?? 'new'}`,
});

const submit = async () => {
  const snapshot = { id, ...form.getValues() };
  const saved = await submission.run(snapshot, async (key, signal, input) => {
    let valid = false;
    await form.handleSubmit(() => {
      valid = true;
    })();
    if (!valid) return;
    const { id: recordId, ...fields } = input;
    return saveCustomer(api, fields, recordId, key, signal);
  });
  if (!saved) return; // 已被其他入口锁定或校验未通过。
  onSaved(saved);
};
```

提交契约的核心规则：

- **作用域隔离**：`scope` 区分服务端认证身份、操作类型、目标记录和表单实例；互不相关的表单不可共用同一个 `scope`。
- **区分 `submitting` 与 `pending`**：忙碌按钮（`PendingButton`）、`<fieldset disabled={submission.submitting}>` 和离开保护锁都只读取 `submission.submitting`。不要用 `submission.pending` 锁死页面关闭（结果未知不等于正在提交）。
- **配合 `FeedbackForm`**：使用 `#components/feedback-form` 的 `FeedbackForm` 并传入 `values`、`savedValues`、`submitting={submission.submitting}` 与 `validationErrors={form.formState.errors}`（`useForm` 设置 `shouldFocusError: false`），统一获得错误定位聚焦、表单级错误提示与未保存确认。
- **多步写操作**：需要按步骤重试的多请求操作，使用 `@nocobase/app-client` 的 `deriveSubmissionKey(groupKey, stepLabel)` 派生稳定子键，不要在重试时重新生成随机键。
- **服务端回执保障**：标准 Repository 写接口（`createOne`、`updateOne`、`deleteOne`）在同一数据库事务中提交业务写入与 `mutationReceipts` 回执（24 小时重试窗口），重放时先校验当前权限再返回原响应并附带 `Idempotency-Replayed: true`。有副作用的自定义接口须显式使用 `@nocobase/app-server/router` 的 `executeIdempotentMutation` 接入同一事务。

在新增或编辑弹窗展开 **Submission demonstrations**，选择 **Slow submission (1.6 seconds)**，保存期间连续触发提交。页面应停留在提交中，数据库只发生一次对应写入。

![慢提交时锁定字段与保存操作](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/submitting.png)

查看源码：[编辑与提交控制](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx)、[模板提交服务](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/providers/submission.ts)。

### 失败保留草稿与结果未知时的重试

在新增弹窗填写客户资料，选择 **Reject before saving** 并保存。接口在写入前明确拒绝并释放操作键，字段保持原值；切回 **Normal submission** 后可以修改并重新提交。

![写入被拒绝后保留表单草稿](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/draft.png)

选择 **Lose response after saving** 时，示例先完成真实写入和回执，再返回 503，模拟客户端拿不到可靠结果。此时 `submitting` 已结束，但 `pending` 仍为真：保持原字段，点击 **Retry original submission**，使用原操作键和输入恢复结果。在 `pending` 为真期间，如果修改了快照尝试提交新数据，控制器会抛出 `PendingSubmissionError`，防止静默创建重复记录。

![结果未知时保留原提交并提供恢复入口](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/uncertain.png)

`pending` 不等同于“正在请求”。网络失败、超时（`SubmissionTimeoutError`）和结果不明的 5xx 服务端错误都可能留下待确认操作；不要仅凭失败提示断言未写入。会话存储仅保存操作键和请求的 SHA-256 摘要，绝不持久化密码或完整表单数据。重新加载页面后，控制器可从当前标签页的会话存储恢复操作键和摘要，**不会自动恢复表单草稿**。只有在通过权威业务查询或人工核对确认结果后，才调用 `submission.acknowledgeOutcome('committed' | 'not-committed')` 释放挂起状态，绝不要在通用错误处理中调用它。

查看源码：[表单与恢复提示](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx)、[真实写入后丢失响应的测试](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/server/customers.test.ts)。未提交改动的关闭确认沿用 [UI 组件与交互](ui-components-and-interactions.md)，不把关闭请求当成写入回滚。

### 保存后更新详情与刷新列表

编辑页成功取得保存结果后，通过父路由的 Outlet context 通知刷新，再关闭当前编辑层。详情页传递的刷新动作同时更新自身和后台列表：

```tsx
<Outlet context={{
  reload: () => {
    request.reload(); // 当前详情
    parent.reload();  // 客户列表
  },
}} />
```

在详情抽屉编辑联系人并保存，编辑弹窗关闭，抽屉显示最新内容；关闭抽屉后，列表重新读取保留下来的查询。新增、删除或修改排序字段可能改变记录位置与总数，重新读取比只修改当前行更完整。

![保存后详情抽屉重新读取客户资料](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/saved-detail.png)

保存与刷新要分别处理：写入已经成功而后续读取失败时，显示读取失败和刷新入口，不要提示重新提交写操作。查看源码：[父级刷新动作](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/detail.tsx)、[保存完成后的处理](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx)。

### 删除后校正页码并保留查询条件

删除成功后先刷新当前查询，再将这次成功读取的总数交给 `useTableUrlState`。不要用刷新中的旧总数校正页码，否则可能回到错误的页面。

```ts
const table = useTableUrlState({
  ...tableOptions,
  active,
  revision: request.revision,
  rowCount: !request.loading && !request.error
    ? request.data?.meta.total
    : undefined,
});
```

创建六条带相同名称前缀的客户，搜索这个前缀，每页显示五条，再删除第二页唯一的记录。列表应回到第一页，保留搜索、状态筛选和排序。自动化用例会准备并清理自己的六条记录。

![删除当前页记录前的确认](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/delete.png)

![删除后校正到有效页码并保留筛选结果](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/corrected-page.png)

查看源码：[删除操作](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/delete.tsx)、[总数与页码校正](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts)。

## 兼容 HTTP 与局域网环境的浏览器工具

`crypto.randomUUID()` 和 `navigator.clipboard.writeText()` 等浏览器 API 依赖安全上下文（`HTTPS` 或 `localhost`）。通过普通 `HTTP` 访问局域网 IP 时，`window.isSecureContext` 为 `false`，直接调用会报错或不可用。应统一使用 `@nocobase/app-client` 提供的兼容工具。

### 使用 createUuid 生成 UUID

`createUuid()` 基于 `crypto.getRandomValues` 生成密码学安全的 UUID v4，不依赖 `crypto.randomUUID`，在普通 HTTP 局域网地址下同样可用：

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid();
```

服务端代码仍可直接使用 `node:crypto`。

### 使用 copyText 安全复制文本

在用户点击事件中直接调用 `copyText(text, options?)` 并判断返回的布尔值：

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (value: string, dialogElement?: HTMLElement) => {
  const copied = await copyText(value, { container: dialogElement });
  if (copied) {
    toaster.success(t('actions.copied'));
  } else {
    // 展示可选中的文本框及本地化的手动复制指引。
    setManualCopyValue(value);
  }
};
```

`copyText()` 会优先调用 `navigator.clipboard.writeText()`，在 HTTP 环境或剪贴板权限被拒时自动回退到基于选区的复制方式，并在结束后移除临时文本域、恢复原有焦点与选区。在存在焦点捕获（focus trap）的弹窗或抽屉内复制且触发器不持有焦点时，传入 `{ container: dialogElement }`。返回 `false` 时不要提示“已复制”，也不要用 `navigator.clipboard?.writeText(...)` 静默跳过复制。

## 验证交互与数据结果

### 验证请求、提交与返回流程

先走一遍搜索、翻页、打开详情、编辑、保存和返回，再用演示开关检查失败分支：

- 快速提交 `A`、`Al` 两次搜索，最终只显示 `Al` 的结果。
- 读取失败可重试；普通刷新失败保留当前查询的数据，403 后不再显示旧记录。
- 写入拒绝后草稿不变；响应丢失后重试原提交，数据库只有一条新记录。
- 保存返回后查询条件不变；删除末页唯一记录后页码有效。
- 查看员看不到写操作，直接调用写接口也被拒绝；撤销查看权限后读取返回 403。
- 若页面包含前端 UUID 生成或复制操作，在 `window.isSecureContext` 为 `false` 的普通 HTTP 局域网地址下验证 `createUuid()` 与 `copyText()`。

界面截图用于对照状态；重复写入、权限和持久化要检查接口响应与数据库结果。关闭和离开保护、窄屏操作也包含在示例浏览器测试中。

### 运行测试与构建

在示例应用目录运行：

```bash
pnpm exec vitest run tests/client/customers.test.tsx tests/client/list-recovery.test.tsx tests/client/table-url-state.test.tsx tests/server/customers.test.ts tests/server/authorization-assignment-safety.test.ts tests/database/customers.test.ts
pnpm typecheck
pnpm build
```

页面测试保留真实应用 Hooks，仅替换网络边界；服务端测试使用隔离数据库，验证真实路由、授权、写入和回执；迁移测试验证创建与回滚。浏览器测试连接启动中的示例，按 [README](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/README.md) 设置 `APP_URL`、`E2E_USERNAME`、`E2E_PASSWORD` 后运行：

```bash
pnpm exec playwright test tests/playwright/customers.test.ts
```

## 示例源码与运行

### 完整示例 App 源码

[Customer Directory 完整源码](https://github.com/nocobase/docs-examples-v3/tree/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory)包含列表、详情与编辑路由、真实 API、数据库迁移、演示数据和测试。[README](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/README.md)列出了每种用法的入口、实现文件与预期结果。

示例只维护姓名、联系人、邮箱和状态。延迟、明确拒绝与响应丢失是受开关控制的演示条件；读取、写入、权限判断和提交回执使用真实机制。

### 运行环境与启动方式

使用 Node.js 24 或更高版本和 pnpm 11.11.0，依赖版本由锁文件固定。以下命令用 SQLite 快速启动；它是本示例的运行选择，不是 API Client 或这些 Hooks 的使用前提。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 0db1a6aade41a18757f5a709aacd2df695fcf7f8
cd apps/customer-directory
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
APP_SAMPLE_DATA=true CUSTOMER_DEMO_FAULTS=1 pnpm dev
```

首次配置生成 `config.yml`；按其中的 `users.initialAdmin` 配置登录。打开启动输出的应用地址，在其挂载路径后进入 `/customers`，或点击菜单 **Customer directory**。`APP_SAMPLE_DATA=true` 安装虚构的英文客户数据；写入会持久化，不会在每次启动时重置。普通用户可在 **Users** 中分配 **Customer viewer** 或 **Customer editor** 角色。

需要局域网访问时，按 README 配置 `APP_SERVER_HOST` 和 `APP_PUBLIC_ORIGIN`。演示故障开关只控制附加演示行为；停用它后普通查询和写入仍可使用。
