---
title: 开发第一个功能
metaDescription: 以客户管理（customers）模块为例，从零走通 NocoBase 3 一条完整业务链路：数据库迁移与示例数据、权限资源与服务端接口、前端页面与多语言、应用 CLI 与 MCP 暴露，以及测试与契约检查。
---

本教程以 **客户管理（`customers`）** 模块为例，串联 NocoBase 3 应用开发的完整闭环：建表迁移 → 注册权限与服务端接口 → 搭建前端页面与多语言 → 暴露给应用 CLI 与 MCP → 编写测试并通过全套门禁检查。

## 准备工作

- 已按[创建并启动应用](../../../manual/start/create-and-start.md)创建一个本地 NocoBase 3 应用并完成 `pnpm nocobase config init`。
- 已熟悉应用目录边界与注册入口（见[项目结构](project-structure.md)）。
- 示例涉及的所有新建文件与登记点如下，便于对照：

| 层次 | 新建文件 | 登记入口 |
| --- | --- | --- |
| 数据库 | `database/main/migrations/202612180001_create_customers.ts`<br>`database/main/seeds/202612180001_customers_sample.ts` | 自动加载 |
| 共享常量 | `shared/access.ts` | 前后端共同导入 |
| 服务端 | `server/providers/customers.ts`<br>`server/routes/customers.ts` | `server/providers/index.ts`<br>`server/routes/index.ts` |
| 前端 | `client/pages/customers/index.tsx`<br>`client/pages/customers/create-dialog.tsx` | `client/routes.ts` |
| 多语言 | 更新 `client/locales/{en-US,zh-CN}.ts`<br>更新 `server/locales/{en-US,zh-CN}.ts` | 已在 `locales/index.ts` 注册 |
| 测试 | `tests/database/customers-migration.test.ts`<br>`tests/server/customers.test.ts`<br>`tests/client/customers-page.test.tsx` | Vitest 自动发现 |

## 1. 创建数据表迁移与示例数据

数据表结构一律通过迁移维护，并在迁移中声明业务唯一键约束，避免仅靠应用层“先查后插”产生并发脏数据。

### 编写表结构迁移

新建 `database/main/migrations/202612180001_create_customers.ts`，确保 `name` 与文件名一致并补齐可回滚的 `down()`：

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_customers',
  async up({ builder }) {
    await builder.createCollection('customers', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('code', { length: 32 }).notNull();
      collection.string('name', { length: 100 }).notNull();
      collection.string('status', { length: 16 }).notNull().defaultTo('active');
      collection.string('email', { length: 120 }).nullable();
      collection.string('ownerId', { length: 64 }).nullable();
      collection.unique('code');
      collection.index('status');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('customers');
  },
});
```

执行迁移使表结构生效：

```bash
pnpm nocobase db apply
```

### 添加可选示例数据

新建 `database/main/seeds/202612180001_customers_sample.ts`，使用 `sample: true` 标记为仅开发/演示按需导入的示例数据，并通过固定 ID 和 `exists()` 保持幂等（不要覆盖用户已编辑的记录）：

```ts
import { defineSeed } from '@nocobase/db';

const SAMPLE_CUSTOMERS = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    code: 'C-1001',
    name: 'Acme Corp',
    status: 'active',
    email: 'ops@acme.example',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    code: 'C-1002',
    name: 'Northwind Traders',
    status: 'lead',
    email: 'sales@northwind.example',
  },
] as const;

export default defineSeed({
  name: '202612180001_customers_sample',
  sample: true,
  async run(task) {
    const customers = task.repository('customers');
    for (const item of SAMPLE_CUSTOMERS) {
      if (await customers.exists({ filter: { id: item.id } })) continue;
      await customers.createOne({ values: { ...item, ownerId: null } });
    }
  },
});
```

在本地导入示例数据：

```bash
pnpm nocobase db sample
```

> [!NOTE]
> 生产环境不会运行 `sample: true` 的种子；系统运行必需的初始化数据应写在普通种子（不设 `sample: true`）中。更多迁移规则见[数据库迁移](../database/migrations-and-seeds.md)。

## 2. 注册权限资源与服务端接口

先在 `shared/access.ts` 统一声明页面与业务操作权限标识，让前端路由、按钮显隐、服务端权限目录与路由守卫共享同一份定义：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const CUSTOMERS_PAGE = pageAccess('customers');
export const CUSTOMERS_VIEW = actionAccess('customers', 'view');
export const CUSTOMERS_CREATE = actionAccess('customers', 'create');
```

### 在 ServiceProvider 中声明权限资源

新建 `server/providers/customers.ts`，在 `boot()` 阶段将 `customers` 注册到权限目录。注册后，管理员即可在 **系统设置 › 角色与权限** 中为角色勾选页面访问与业务操作，并配置行级数据范围：

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export default class CustomersProvider extends ServiceProvider<Application> {
  public readonly name = 'app/customers';

  public override async boot(): Promise<void> {
    const ns = manifest.name;
    this.app.container.resolve(authorizationToken).resources.define({
      id: 'customers',
      title: { ns, key: 'customers.title' },
      collection: 'customers',
      usedOn: ['customers'],
      actions: {
        view: {
          title: { ns, key: 'customers.actions.view' },
          defaultFor: ['customers'],
        },
        create: {
          title: { ns, key: 'customers.actions.create' },
          requires: ['view'],
        },
      },
    });
  }
}
```

在 `server/providers/index.ts` 的导出数组末尾追加 `CustomersProvider`（保留模板自带的 `SubmissionProvider` 等条目）：

```ts
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
```

如果某个敏感操作只允许自然人在界面执行（拒绝 API 密钥与在线 Agent 调用），可在对应操作上补充 `humanOnly: { ns, key: '...' }`。

### 编写服务端路由与行级数据策略

新建 `server/routes/customers.ts`。注意三点契约：

- 每条路由自行声明 `auth.required(...)` 与 `authz.guard(...)`，顺序位于 `describeRoute(...)` 和 `apiValidator(...)` 之前；
- 列表查询和总数统计必须都绑定 `repository('customers').withPolicy(policy)`，让行级数据范围与字段限制真实生效；
- 路由路径不写 `/api` 与部署前缀 `/main`，由 `defineApiRoutes` 自动挂载到 `/api/customers`。

```ts
import { randomUUID } from 'node:crypto';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import {
  databaseManagerToken,
  isUniqueConstraintViolation,
  type FilterBuilder,
} from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { CUSTOMERS_CREATE, CUSTOMERS_VIEW } from '../../shared/access.js';

const CustomerStatus = z.enum(['lead', 'active', 'inactive']);
const CustomerSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  status: CustomerStatus,
  email: z.string().nullable(),
  ownerId: z.string().nullable(),
});
const ListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: CustomerStatus.optional(),
});
const CreateInput = z.strictObject({
  code: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(100),
  status: CustomerStatus.optional(),
  email: z.string().trim().email().max(120).nullable().optional(),
});
const IdempotencyHeader = z.object({
  'idempotency-key': z.string().min(1),
});

const agentReadSecurity = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

export const customerRoutes: AppRouteContribution<Application> =
  defineApiRoutes((app) => {
    const router = new Hono<AuthEnv & AuthorizationEnv>();
    router.onError(apiErrorHandler);

    const database = app.container.resolve(databaseManagerToken);
    const connection = database.connection();
    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);

    router.get(
      '/',
      auth.required({ scopedKeys: true }),
      authz.guard(CUSTOMERS_VIEW),
      describeRoute({
        tags: ['Customers'],
        operationId: 'customersList',
        summary: 'List customers',
        description: 'Requires customers/view.',
        security: agentReadSecurity,
        ...cliRoute({
          command: 'customers list',
          action: 'customers/view',
        }),
        responses: { 200: listResponse(CustomerSchema), ...apiErrorResponses },
      }),
      apiValidator('query', ListQuery),
      async (c) => {
        const { q, status } = c.req.valid('query');
        const policy = await c.var.authz.policy(CUSTOMERS_VIEW);
        const repo = connection.repository('customers').withPolicy(policy);
        const filter =
          q || status
            ? {
                filter: (f: FilterBuilder) =>
                  f.and([
                    ...(q ? [f.string('name').includes(q)] : []),
                    ...(status ? [f.string('status').eq(status)] : []),
                  ]),
              }
            : {};
        const [rows, total] = await Promise.all([
          repo.findMany({ ...filter, limit: 100 }),
          repo.count(filter),
        ]);
        return c.json({ data: rows, meta: { total } });
      },
    );

    router.post(
      '/',
      auth.required({ scopedKeys: true }),
      authz.guard(CUSTOMERS_CREATE),
      describeRoute({
        tags: ['Customers'],
        operationId: 'customersCreate',
        summary: 'Create a customer',
        description: 'Requires customers/create and an Idempotency-Key header.',
        security: agentReadSecurity,
        ...cliRoute({
          command: 'customers create',
          action: 'customers/create',
        }),
        responses: { 200: dataResponse(CustomerSchema), ...apiErrorResponses },
      }),
      apiValidator('header', IdempotencyHeader),
      apiValidator('json', CreateInput),
      async (c) => {
        const input = c.req.valid('json');
        const userId = c.get('auth')!.user.id;
        try {
          const result = await executeIdempotentMutation({
            connection,
            key: c.req.header('idempotency-key')!,
            principal: `${app.appName}:${userId}`,
            operation: 'customers/create',
            input,
            authorize: async () => {
              await c.var.authz.require(CUSTOMERS_CREATE);
            },
            authorizeReplay: async () => {
              await c.var.authz.require(CUSTOMERS_CREATE);
            },
            execute: async (tx) => {
              const policy = await c.var.authz.policy(CUSTOMERS_CREATE);
              const created = await tx
                .repository('customers')
                .withPolicy(policy)
                .createOne({
                  values: {
                    id: randomUUID(),
                    code: input.code,
                    name: input.name,
                    status: input.status ?? 'active',
                    email: input.email ?? null,
                    ownerId: userId,
                  },
                });
              return created.record;
            },
          });
          c.header('Idempotency-Replayed', String(result.replayed));
          return c.json({ data: result.data });
        } catch (error) {
          if (isUniqueConstraintViolation(error)) {
            throw new ApiError({
              status: 'ALREADY_EXISTS',
              reason: 'CUSTOMER_CODE_TAKEN',
              domain: 'customers',
              message: 'A customer with this code already exists.',
              cause: error,
            });
          }
          throw error;
        }
      },
    );

    return new Hono().route('/customers', router);
  });
```

### 接入幂等写入与标准错误

上面的 `POST /customers` 展示了 NocoBase 3 写接口的两条标准约定：

- **幂等写入**：通过 `executeIdempotentMutation` 绑定调用方 `Idempotency-Key`、`principal` 与输入摘要，网络超时重试时直接重放首次结果并标记 `Idempotency-Replayed: true`，不会产生重复客户。
- **标准错误**：在事务外部捕获 `isUniqueConstraintViolation(error)`，抛出标准 `ApiError`（`status: 'ALREADY_EXISTS'`、`reason: 'CUSTOMER_CODE_TAKEN'`），由 `apiErrorHandler` 自动映射为 HTTP 409；前端根据 `error.reason` 展示对应多语言提示。

最后在 `server/routes/index.ts` 的导出数组末尾追加 `customerRoutes`（保留模板自带的 `manifest`）：

```ts
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
```

## 3. 创建前端页面、导航与多语言

前端页面与导航菜单均由路由声明驱动，不需要修改应用壳或侧边栏源码。

### 注册页面路由与访问权限

在 `client/routes.ts` 的 `defineAppRoutes([...])` 末尾追加客户模块路由与新建弹窗子路由（保留原有首页和认证路由不动）：

```ts
import { Building2 } from 'lucide-react';
import { CUSTOMERS_PAGE } from '../shared/access.js';

// 追加到 defineAppRoutes([...]) 中：
{
  name: 'customers',
  path: '/customers',
  auth: 'required',
  authz: CUSTOMERS_PAGE,
  navigation: { title: 'navigation.customers', icon: Building2 },
  componentLoader: () => import('./pages/customers/index.js'),
  children: [
    {
      name: 'customers-new',
      path: 'new',
      presentation: { kind: 'dialog', title: 'customers.create.title' },
      componentLoader: () => import('./pages/customers/create-dialog.js'),
    },
  ],
},
```

> [!NOTE]
> `componentLoader` 中的相对路径必须使用 `.js` 后缀（ESM 解析规则），路径内部不要手写 `/main` 基路径。

### 复用组件构建列表与表单

新建列表页 `client/pages/customers/index.tsx`，复用 `#components/page-container`、`#components/page-header`、`#components/data-table` 与 `useCan`：

```tsx
import { listStateShowsData, resolveListState } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { PlusIcon } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { DataTable } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { useListData } from '#hooks/use-list-data';
import { CUSTOMERS_CREATE } from '../../../shared/access.js';

export interface Customer {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: 'lead' | 'active' | 'inactive';
  readonly email: string | null;
}

export const CUSTOMERS_SCOPE = 'customers:list';

export default function CustomersPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const { can: canCreate } = useCan(CUSTOMERS_CREATE);
  const request = useListData<{ data: Customer[]; meta: { total: number } }>(
    'customers',
    { keepPreviousData: true, scopes: [CUSTOMERS_SCOPE] },
  );

  const listState = resolveListState(
    {
      data: request.data,
      error: request.error,
      isPending: request.loading && !request.data,
    },
    request.data?.data.length ?? 0,
    false,
  );
  const rows = listStateShowsData(listState) ? request.data?.data : undefined;

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      { accessorKey: 'code', header: t('customers.fields.code') },
      { accessorKey: 'name', header: t('customers.fields.name') },
      { accessorKey: 'status', header: t('customers.fields.status') },
      {
        accessorKey: 'email',
        header: t('customers.fields.email'),
        cell: ({ row }) => row.original.email ?? '—',
      },
    ],
    [t],
  );

  return (
    <PageContainer>
      <PageHeader
        title={t('customers.title')}
        description={t('customers.description')}
        actions={
          canCreate ? (
            <Button
              nativeButton={false}
              render={<Link to={{ pathname: 'new', search: location.search }} />}
            >
              <PlusIcon data-icon='inline-start' />
              {t('customers.create.action')}
            </Button>
          ) : undefined
        }
      />
      <DataTable
        columns={columns}
        data={rows ?? []}
        listState={listState}
        onRetry={request.reload}
      />
      <Outlet />
    </PageContainer>
  );
}
```

新建子路由弹窗 `client/pages/customers/create-dialog.tsx`，使用 `RouteDialog`、`FeedbackForm`、`PendingButton` 与 `useSubmission`（自动管理 `Idempotency-Key` 并在重试时复用同一个键）：

```tsx
import {
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Button } from '#components/ui/button';
import { Field, FieldGroup, FieldLabel } from '#components/ui/field';
import { Input } from '#components/ui/input';
import { announceDataChange } from '#hooks/use-data-changes';
import { CUSTOMERS_SCOPE, type Customer } from './index.js';

interface CustomerFormValues {
  code: string;
  name: string;
  email: string;
}

const INITIAL_VALUES: CustomerFormValues = { code: '', name: '', email: '' };

export default function CreateCustomerDialog(): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const { close } = useRouteOverlay();
  const { session } = useAuthentication();
  const formId = useId();
  const submission = useSubmission({
    scope: `${session?.user.id}:customers:new`,
  });
  const form = useForm<CustomerFormValues>({ defaultValues: INITIAL_VALUES });
  const [error, setError] = useState<unknown>();

  const handleSubmit = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        form.getValues(),
        async (key, signal, values) =>
          api.request<{ data: Customer }>({
            path: 'customers',
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              code: values.code.trim(),
              name: values.name.trim(),
              email: values.email.trim() || null,
            },
          }),
      );
      if (!result) return;
      announceDataChange({ scopes: [CUSTOMERS_SCOPE] });
      toaster.show({
        type: 'success',
        title: t('customers.create.success', { name: result.data.name }),
      });
      await navigate({ pathname: '..', search: location.search });
    } catch (failure) {
      setError(failure);
    }
  };

  return (
    <RouteDialog
      title={t('customers.create.title')}
      className='sm:max-w-lg'
      footer={
        <>
          <Button
            variant='outline'
            disabled={submission.submitting}
            onClick={() => void close()}
          >
            {t('actions.cancel')}
          </Button>
          <PendingButton
            type='submit'
            form={formId}
            busy={submission.submitting}
            pendingLabel={t('customers.create.saving')}
            disabled={!session}
          >
            {t('customers.create.submit')}
          </PendingButton>
        </>
      }
    >
      <FeedbackForm
        id={formId}
        values={form.getValues}
        savedValues={INITIAL_VALUES}
        error={error}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${formId}-code`}>
              {t('customers.fields.code')}
            </FieldLabel>
            <Input id={`${formId}-code`} required {...form.register('code')} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${formId}-name`}>
              {t('customers.fields.name')}
            </FieldLabel>
            <Input id={`${formId}-name`} required {...form.register('name')} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${formId}-email`}>
              {t('customers.fields.email')}
            </FieldLabel>
            <Input id={`${formId}-email`} type='email' {...form.register('email')} />
          </Field>
        </FieldGroup>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

### 补齐多语言文案

分别更新以下 4 个语言文件（不要修改 `client/locales/system/`）：

- **`client/locales/en-US.ts`**（`zh-CN.ts` 同步补充对应中文）：扩展 `navigation` 时**先展开 `...systemEnUS.navigation`**（直接覆盖会丢失系统默认菜单项），再新增 `customers` 分组：

  ```ts
  const enUS = {
    ...systemEnUS,
    ...fileUi,
    navigation: {
      ...systemEnUS.navigation,
      customers: 'Customers',
    },
    customers: {
      title: 'Customers',
      description: 'Manage customer accounts and contact details.',
      fields: {
        code: 'Code',
        name: 'Name',
        status: 'Status',
        email: 'Email',
      },
      create: {
        action: 'New customer',
        title: 'Create customer',
        submit: 'Create',
        saving: 'Creating...',
        success: 'Created {{name}}',
      },
    },
  };
  ```

- **`server/locales/en-US.ts`**（`zh-CN.ts` 同步补充对应中文）：补充权限目录引用的文案键。其余服务端语种受 `AppServerResource` 类型约束，漏键会在 `pnpm typecheck` 阶段直接报错：

  ```ts
  const enUS = {
    customers: {
      title: 'Customers',
      actions: {
        view: 'View customers',
        create: 'Create customers',
      },
    },
  };
  ```

## 4. 暴露给应用 CLI 与 MCP

在 NocoBase 3 中，**应用 CLI 与 MCP 服务器共享同一套路由元数据**，无需为两者各自再写一套适配层。

### 声明 CLI 命令元数据

回顾第 2 步 `server/routes/customers.ts` 的两个路由，我们已经加入了三处声明：

1. `auth.required({ scopedKeys: true })`：允许使用受限 API 密钥调用（默认 `false` 仅允许浏览器会话）；
2. `security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]`：允许浏览器会话、API 密钥和在线 Agent 运行令牌；
3. `...cliRoute({ command: 'customers list', action: 'customers/view' })`：将路由注册到 `/api/cli/manifest` 清单与 `/api/mcp` 工具目录。

如果某条路由不希望被应用 CLI 或 MCP 暴露，在 `describeRoute` 中展开 `...cliRoute(false)`，或将对应权限操作标记为 `humanOnly` 即可自动排除。

### 通过 CLI 与 MCP 验证调用

启动开发服务后，可以通过两条路径直接验证：

- **验证应用 CLI**：
  1. 确认 `GET /main/api/cli/manifest` 返回的 `commands` 中包含 `customers:list` 与 `customers:create`；
  2. 如果 `package.json` 已配置 `nocobase.cli`，运行 `pnpm nocobase cli link` 并在登录或配置受限 API 密钥后执行 `<bin> customers list --json`，检查返回与当前用户角色、行级数据范围一致。
- **验证 MCP**：
  1. 在系统设置或配置中开启 `agents.mcp`；
  2. 为具有 `customers/view` 和 `agents.mcpClient/use` 权限的账号创建受限 API 密钥；
  3. 外部 MCP 客户端连接应用 `/main/api/mcp` 后，即可自动发现并调用 `customers list` / `customers create`，且全程受同一套权限与行级策略约束。

详细配置见[应用 CLI](../ai-and-cli/app-cli.md) 与 [MCP 服务](../ai-and-cli/mcp.md)。

## 5. 编写测试并运行完整校验

不要把“页面能打开”等同于功能正确。新功能需要补齐迁移、接口权限与前端页面三层测试。

### 迁移、接口与页面测试

1. **迁移升降级测试**（`tests/database/customers-migration.test.ts`）：使用 `@nocobase/app-testing/server` 的 `describeMigration` 验证 `up()` 建表与 `down()` 清理：

   ```ts
   import path from 'node:path';
   import { describeMigration } from '@nocobase/app-testing/server';

   describeMigration('202612180001_create_customers', {
     sources: [
       {
         packageName: 'customers-test',
         directory: path.resolve(
           import.meta.dirname,
           '../../database/main/migrations',
         ),
       },
     ],
     up: async ({ expectCollection }) => {
       await expectCollection('customers').toHaveField('code', {
         type: 'string',
         nullable: false,
       });
       await expectCollection('customers').toHaveField('status', {
         type: 'string',
         nullable: false,
       });
     },
     down: async ({ expectCollection }) => {
       await expectCollection('customers').not.toExist();
     },
   });
   ```

2. **接口与权限矩阵测试**（`tests/server/customers.test.ts`）：使用 `createAppTest` 启动隔离数据库实例，至少覆盖匿名 `401`、仅有页面权限无操作权限 `403`、仅 `view` 权限可读不可写、重复 `code` 返回 `409 ALREADY_EXISTS`、`Idempotency-Key` 重放，以及 `/cli/manifest` 中可见命令：

   ```ts
   import { randomUUID } from 'node:crypto';
   import {
     DEFAULT_ADMIN_CREDENTIALS,
     signIn,
   } from '@nocobase/app-plugin-authentication/testing';
   import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
   import { pageAccess } from '@nocobase/authorization/core';
   import { definePermissionSet } from '@nocobase/authorization/permission-sets';
   import { createAppTest } from '@nocobase/app-testing/server';
   import { expect } from 'vitest';
   import { createStandaloneServer } from '../../server/standalone.js';

   const test = createAppTest({
     createServer: createStandaloneServer,
     connections: ['main'],
     config: {
       app: { publicOrigin: 'http://localhost' },
       auth: {
         secret: 'test-auth-secret-at-least-32-characters',
         trustedOrigins: ['http://localhost'],
         emailAndPassword: { disableSignUp: false },
       },
     },
   });

   test('enforces customers permissions, uniqueness and idempotency', async ({
     app,
     testApp,
     request,
   }) => {
     expect((await request('/customers')).status).toBe(401);

     // 仅有页面访问权限而无操作权限时，调用业务接口必须返回 403
     const member = {
       email: 'sales-member@example.test',
       password: 'test-member-password',
       name: 'Sales Member',
     };
     await request('/auth/sign-up/email', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
       },
       body: JSON.stringify(member),
     });
     const memberSession = await signIn(testApp, member);
     const sets = app.container.resolve(authorizationToken).permissionSets;
     const pageOnly = definePermissionSet('customers-page-only')
       .grant(pageAccess('customers'))
       .build();
     await sets.create(pageOnly);
     await sets.assign({
       permissionSet: pageOnly.key,
       subject: { type: 'user', id: memberSession.user.id },
     });
     expect((await memberSession.fetch('/customers')).status).toBe(403);

     const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
     const key = `${Date.now()}.${randomUUID()}`;
     const payload = { code: 'C-2001', name: 'Contoso Ltd' };

     const first = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': key,
       },
       body: JSON.stringify(payload),
     });
     expect(first.status).toBe(200);

     // 相同 Idempotency-Key 重试返回首次结果，不触发唯一键冲突
     const replay = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': key,
       },
       body: JSON.stringify(payload),
     });
     expect(replay.status).toBe(200);
     expect(replay.headers.get('Idempotency-Replayed')).toBe('true');

     // 新 Key 使用重复 code 返回 409
     const duplicate = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
       },
       body: JSON.stringify(payload),
     });
     expect(duplicate.status).toBe(409);

     // 验证 cli/manifest 已自动收录声明的命令
     const manifest = await admin.fetch('/cli/manifest');
     expect(await manifest.json()).toMatchObject({
       data: {
         commands: expect.arrayContaining([
           expect.objectContaining({
             id: 'customers:list',
             action: 'customers/view',
           }),
         ]),
       },
     });
   });
   ```

3. **前端页面测试**（`tests/client/customers-page.test.tsx`）：参考模板自带的 `tests/client/page-harness.test.tsx`，使用 `@nocobase/app-testing/client` 的 `renderWithApp` 与 `answerApi`，验证有/无 `customers/create` 权限时新建按钮的显隐、列表渲染与报错重试。

同时，在模板自带的 `tests/client/client-routes.test.ts` 中补上新增页面路由对应的权限声明。

### 运行静态与契约检查

在项目根目录依次运行专题校验与全量门禁：

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm nocobase locales check
pnpm check
```

`pnpm check` 会串行执行依赖检查（`check:packages`）、OpenAPI 校验、Oxlint + UI 规范检查（`lint`）、格式检查、类型检查、全部 Vitest 测试（含模板内置的 `authorization-assignment-safety.test.ts` 安全守卫）与生产构建。

## 结果验证

启动开发服务 `pnpm dev` 并打开应用（如 `http://127.0.0.1:13000/main/`）：

1. 使用管理员登录后，左侧导航栏出现 **Customers** 入口，进入后可见示例客户 `Acme Corp` 与 `Northwind Traders`。
2. 点击新建打开 `/customers/new` 弹窗，提交新客户后列表自动刷新；使用重复 `code` 提交时返回错误提示而非 500。
3. 打开 **系统设置 › 角色与权限**，可在业务操作中看到 **Customers**（`view` / `create`）及其数据范围配置；将普通用户授予不同角色后，页面入口、按钮显隐与接口返回均符合预期。

**完成的标志**：上述界面与权限验证全部通过，且 `pnpm nocobase authorization check`、`pnpm nocobase locales check` 与 `pnpm check` 均以退出码 `0` 通过。

## 下一步

- 系统掌握避坑红线与工程约定：[最佳实践](best-practices.md)
- 了解如何让 Coding Agent 稳定遵循这些契约：[Agent 协作开发](agent-engineering.md)
- 深入单项能力：查阅[数据库迁移](../database/migrations-and-seeds.md)、[服务端路由](../server/routes-and-apis.md)、[权限接入](../server/auth-permissions-and-data-scopes.md)
