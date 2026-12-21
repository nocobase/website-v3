---
title: 最初の機能を開発する
metaDescription: "顧客管理（customers）モジュールを題材に、NocoBase 3 の一連の開発サイクルをゼロから通して体験します。データベースマイグレーションとサンプルデータ、権限リソースとサーバー API、フロントエンド画面と多言語化、アプリ CLI と MCP 公開、テストと契約チェックまで解説します。"
---

このチュートリアルでは、**顧客管理（`customers`）** モジュールを題材にして NocoBase 3 アプリ開発の完全なループを一通り体験します。テーブル作成マイグレーション → 権限とサーバー API の登録 → フロントエンド画面と多言語化 → アプリ CLI と MCP への公開 → テスト実装と一括品質ゲート通過まで順番に進めます。

## 事前準備

- [アプリを作成して起動する](../../../manual/start/create-and-start.md)に沿ってローカルに NocoBase 3 アプリを作成し、`pnpm nocobase config init` まで完了していること。
- ディレクトリ境界と登録エントリを把握していること（[プロジェクト構成](project-structure.md)を参照）。
- 本チュートリアルで新規作成および登録するファイルの一覧は次のとおりです。

| レイヤー | 新規ファイル | 登録エントリ |
| --- | --- | --- |
| データベース | `database/main/migrations/202612180001_create_customers.ts`<br>`database/main/seeds/202612180001_customers_sample.ts` | 自動読み込み |
| 共有定数 | `shared/access.ts` | クライアントとサーバー双方からインポート |
| サーバー | `server/providers/customers.ts`<br>`server/routes/customers.ts` | `server/providers/index.ts`<br>`server/routes/index.ts` |
| クライアント | `client/pages/customers/index.tsx`<br>`client/pages/customers/create-dialog.tsx` | `client/routes.ts` |
| 多言語 | `client/locales/{en-US,zh-CN}.ts` を更新<br>`server/locales/{en-US,zh-CN}.ts` を更新 | `locales/index.ts` に登録済み |
| テスト | `tests/database/customers-migration.test.ts`<br>`tests/server/customers.test.ts`<br>`tests/client/customers-page.test.tsx` | Vitest が自動検出 |

## 1. テーブルマイグレーションとサンプルデータの作成

テーブル構造は必ずマイグレーションで管理し、アプリケーション側の「存在確認してから挿入」だけに頼って並行リクエストで重複データが生じないよう、マイグレーション内で一意制約を宣言します。

### テーブル構造マイグレーションを書く

`database/main/migrations/202612180001_create_customers.ts` を新規作成し、`name` をファイル名と一致させ、ロールバック可能な `down()` も実装します。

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

マイグレーションを適用してテーブルを作成します。

```bash
pnpm nocobase db apply
```

### 任意のサンプルデータを追加する

`database/main/seeds/202612180001_customers_sample.ts` を作成します。開発やデモ時に明示的に投入するデータであることを示す `sample: true` を付け、固定 ID と `exists()` によって冪等性を保ちます（ユーザーが編集済みのレコードを上書きしないようにします）。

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

ローカル環境にサンプルデータを投入します。

```bash
pnpm nocobase db sample
```

> [!NOTE]
> 本番環境では `sample: true` のシードは実行されません。システム稼働に必須の初期データは通常シード（`sample: true` を付けない）として記述してください。マイグレーションの詳細ルールは[マイグレーションとシードデータ](../database/migrations-and-seeds.md)を参照してください。

## 2. 権限リソースとサーバー API の登録

まず `shared/access.ts` にページ権限と業務操作権限の識別子をまとめて定義し、フロントエンドルート、ボタンの表示制御、サーバー権限カタログ、ルートガードが同じ定義を共有できるようにします。

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const CUSTOMERS_PAGE = pageAccess('customers');
export const CUSTOMERS_VIEW = actionAccess('customers', 'view');
export const CUSTOMERS_CREATE = actionAccess('customers', 'create');
```

### ServiceProvider で権限リソースを宣言する

`server/providers/customers.ts` を新規作成し、`boot()` 内で `customers` を権限カタログに登録します。登録後は管理者が **システム設定 › ロールと権限** からロールごとにページアクセスと業務操作を付与し、行レベルデータ範囲を設定できるようになります。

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

`server/providers/index.ts` のエクスポート配列の末尾に `CustomersProvider` を追加します（テンプレート既定の `SubmissionProvider` などは残します）。

```ts
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
```

もし高リスクな操作を画面上の人手操作のみに制限したい場合（API キーやオンライン Agent からの呼び出しを拒否したい場合）は、該当アクション定義に `humanOnly: { ns, key: '...' }` を指定します。

### サーバールートと行レベルデータポリシーを書く

`server/routes/customers.ts` を新規作成します。次の 3 つの契約を守ってください。

- 各ルートに `auth.required(...)` と `authz.guard(...)` を明示し、`describeRoute(...)` および `apiValidator(...)` より前に配置する。
- 一覧取得と総件数カウントの両方に `repository('customers').withPolicy(policy)` を適用し、行レベルデータ範囲とフィールド制限を確実に反映させる。
- ルートパスには `/api` やデプロイプレフィックス `/main` を含めない。`defineApiRoutes` によって自動的に `/api/customers` へマウントされる。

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

### 冪等書き込みと標準エラーの組み込み

上記の `POST /customers` は、NocoBase 3 における書き込み API の 2 つの標準規約を示しています。

- **冪等書き込み**：`executeIdempotentMutation` に呼び出し元の `Idempotency-Key`、`principal`、入力ダイジェストを紐付けることで、通信タイムアウトによる再試行時は初回結果をそのまま返却し `Idempotency-Replayed: true` を付与するため、顧客が重複登録されません。
- **標準エラー**：トランザクション外で `isUniqueConstraintViolation(error)` を捕捉し、標準の `ApiError`（`status: 'ALREADY_EXISTS'`、`reason: 'CUSTOMER_CODE_TAKEN'`）を送出します。`apiErrorHandler` が自動的に HTTP 409 へ変換し、フロントエンドは `error.reason` に応じて適切な多言語メッセージを表示できます。

最後に `server/routes/index.ts` のエクスポート配列末尾へ `customerRoutes` を追加します（テンプレート既定の `manifest` は保持します）。

```ts
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
```

## 3. フロントエンド画面、ナビゲーション、多言語の作成

フロントエンドの画面とナビゲーションメニューはルート宣言から駆動されるため、アプリシェルやサイドバーのソースを直接編集する必要はありません。

### ページルートとアクセス権限の登録

`client/routes.ts` の `defineAppRoutes([...])` 末尾に、顧客一覧ルートと新規作成ダイアログの子ルートを追加します（既存のホームルートや認証ルートはそのまま残します）。

```ts
import { Building2 } from 'lucide-react';
import { CUSTOMERS_PAGE } from '../shared/access.js';

// defineAppRoutes([...]) の末尾に追加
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
> `componentLoader` の相対パスは ESM 解決ルールに従い必ず `.js` 拡張子を付けてください。また、ルート `path` の中に `/main` ベースパスを手書きしてはいけません。

### 既存コンポーネントを再利用して一覧とフォームを構築する

一覧ページ `client/pages/customers/index.tsx` を作成し、`#components/page-container`、`#components/page-header`、`#components/data-table`、`useCan` を再利用します。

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

続いて子ルートダイアログ `client/pages/customers/create-dialog.tsx` を作成し、`RouteDialog`、`FeedbackForm`、`PendingButton`、`useSubmission`（`Idempotency-Key` を自動管理し再試行時も同一キーを再利用）を使用します。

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

### 多言語文言を補完する

次の 4 つのロケールファイルを更新します（`client/locales/system/` は編集しないでください）。

- **`client/locales/en-US.ts`**（`zh-CN.ts` にも同様に訳文を追加）：`navigation` を拡張する際は**最初に `...systemEnUS.navigation` を展開**し（直接上書きするとシステム既定のメニュー項目が失われます）、その上で `customers` グループを追加します。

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

- **`server/locales/en-US.ts`**（`zh-CN.ts` にも同様に訳文を追加）：権限カタログが参照するキーを追加します。ほかのサーバー言語ファイルは `AppServerResource` 型で制約されているため、キー漏れがあると `pnpm typecheck` 時に即座にエラーになります。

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

## 4. アプリ CLI と MCP に公開する

NocoBase 3 では、**アプリ CLI と MCP サーバーが同一のルートメタデータを共有**するため、それぞれ個別にアダプター層を書く必要はありません。

### CLI コマンドメタデータを宣言する

ステップ 2 の `server/routes/customers.ts` にある 2 つのルートには、すでに 3 つの宣言を組み込んであります。

1. `auth.required({ scopedKeys: true })`：スコープ付き API キーでの呼び出しを許可（既定値 `false` ではブラウザーセッションのみ許可）。
2. `security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]`：ブラウザーセッション、API キー、オンライン Agent の実行トークンを許可。
3. `...cliRoute({ command: 'customers list', action: 'customers/view' })`：ルートを `/api/cli/manifest` のコマンド一覧および `/api/mcp` のツールカタログへ登録。

特定のルートをアプリ CLI や MCP に公開したくない場合は、`describeRoute` に `...cliRoute(false)` を展開するか、対応する権限アクションを `humanOnly` に指定すれば自動的に除外されます。

### CLI と MCP から呼び出しを検証する

開発サーバー起動後、次の 2 経路から動作を確認できます。

- **アプリ CLI の検証**：
  1. `GET /main/api/cli/manifest` のレスポンスに含まれる `commands` に `customers:list` と `customers:create` が載っていることを確認します。
  2. `package.json` で `nocobase.cli` を設定済みであれば `pnpm nocobase cli link` を実行し、ログインまたはスコープ付き API キー設定のうえで `<bin> customers list --json` を実行し、ユーザーのロールと行レベルデータ範囲に沿った結果が返ることを確認します。
- **MCP の検証**：
  1. システム設定または設定ファイルで `agents.mcp` を有効にします。
  2. `customers/view` と `agents.mcpClient/use` 権限を持つアカウント向けにスコープ付き API キーを作成します。
  3. 外部 MCP クライアントをアプリの `/main/api/mcp` に接続すると、`customers list` / `customers create` が自動検出され、同一の権限と行レベルポリシーのもとで呼び出せます。

詳細な設定手順は[アプリ CLI クライアントの提供](../ai-and-cli/app-cli.md)と[MCP サービス連携](../ai-and-cli/mcp.md)を参照してください。

## 5. テストの作成と完全チェックの実行

「画面が開いた」ことと機能が正しいことは別です。新しい機能にはマイグレーション、API 権限、フロントエンド画面の 3 層テストを揃えます。

### マイグレーション、API、ページのテスト

1. **マイグレーション適用とロールバックのテスト**（`tests/database/customers-migration.test.ts`）：`@nocobase/app-testing/server` の `describeMigration` で `up()` のテーブル作成と `down()` の削除を検証します。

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

2. **API と権限マトリクスのテスト**（`tests/server/customers.test.ts`）：`createAppTest` で分離されたデータベースインスタンスを起動し、未ログイン `401`、ページ権限のみで操作権限なし `403`、`view` のみで書き込み不可、重複 `code` で `409 ALREADY_EXISTS`、`Idempotency-Key` リプレイ、および `/cli/manifest` へのコマンド収録を最低限カバーします。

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

     // ページ閲覧権限のみで操作権限がない場合、業務 API は 403 を返す必要がある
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

     // 同じ Idempotency-Key の再試行は初回結果を返し、一意制約エラーを起こさない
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

     // 新しい Key で重複 code を送ると 409 を返す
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

     // cli/manifest に宣言済みコマンドが自動収録されていることを確認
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

3. **フロントエンドページのテスト**（`tests/client/customers-page.test.tsx`）：テンプレート同梱の `tests/client/page-harness.test.tsx` を参考に、`@nocobase/app-testing/client` の `renderWithApp` と `answerApi` を使って、`customers/create` 権限の有無による新規作成ボタンの表示切替、一覧描画、エラー時の再試行を検証します。

あわせて、テンプレート同梱の `tests/client/client-routes.test.ts` にも新しいページルートの権限宣言を追記します。

### 静的チェックと契約チェックを実行する

プロジェクトルートで個別チェックと一括品質ゲートを順番に実行します。

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm nocobase locales check
pnpm check
```

`pnpm check` は、依存配置チェック（`check:packages`）、OpenAPI 検証、Oxlint と UI 規約チェック（`lint`）、フォーマット、型チェック、全 Vitest テスト（テンプレート内蔵の `authorization-assignment-safety.test.ts` 安全ガードを含む）、本番ビルドを順に実行します。

## 結果の確認

`pnpm dev` で開発サーバーを起動し、アプリを開きます（例：`http://127.0.0.1:13000/main/`）。

1. 管理者アカウントでサインインすると、左ナビゲーションに **Customers** が表示され、サンプル顧客 `Acme Corp` と `Northwind Traders` を確認できます。
2. 新規作成ボタンをクリックして `/customers/new` ダイアログを開き、新しい顧客を登録すると一覧が自動更新されます。重複する `code` で送信したときは 500 ではなく適切なエラーメッセージが表示されます。
3. **システム設定 › ロールと権限** を開くと、業務操作に **Customers**（`view` / `create`）と行レベルデータ範囲設定が表示されます。一般ユーザーに異なるロールを割り当てたとき、メニュー表示、ボタン表示、API レスポンスがいずれも想定どおり動作することを確認します。

**完了の目安**：上記の画面確認および権限確認がすべて通り、`pnpm nocobase authorization check`、`pnpm nocobase locales check`、`pnpm check` がすべて終了コード `0` で通過していること。

## 次のステップ

- よくある落とし穴と開発規約を体系的に学ぶ：[ベストプラクティス](best-practices.md)
- Coding Agent にこれらの契約を安定して守らせる方法を知る：[Agent との協働開発](agent-engineering.md)
- 個別トピックを掘り下げる：[マイグレーションとシードデータ](../database/migrations-and-seeds.md)、[HTTP ルートと API](../server/routes-and-apis.md)、[認証、権限、行レベルデータ範囲](../server/auth-permissions-and-data-scopes.md)
