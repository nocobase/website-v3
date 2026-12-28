---
title: 最初のプラグインを書く
metaDescription: 既存の NocoBase 3 アプリ内で @nocobase/create-plugin を使ってお知らせプラグインのひな形を作成し、API・画面・メニュー・多言語・テスト・アプリ登録・ビルドまで一気通貫で実装します。
---

このページでは、既存の NocoBase 3 アプリ内に「お知らせプラグイン」をゼロから作成・実装します。左メニューからお知らせ画面を開き、プラグイン提供の API を呼んで一覧表示する例で、Client と Server をまたぐ作成・実装・テスト・登録・ビルドの一連の流れを体験します。

最初は固定データ 1 件で全体をつなぎ、動作確認後に[プラグイン構成](plugin-structure.md)や各拡張ガイドを参照して DB テーブル・権限・設定へ広げていきます。

## 1. ひな形を作成して UI コンポーネントを追加する

[アプリの作成と起動](../../../manual/start/create-and-start.md)に沿って依存インストール・起動確認済みの App を用意してください。**以下のコマンドはすべて App ルートで実行し、パスも App ルート基準です。**

`@nocobase/create-plugin` に必要な能力を `--with` で指定してひな形を生成します。まず `--dry-run --json` で生成ファイルとルート変更を確認してから、外して実行します。

```bash
# 生成計画を事前確認（書き込みなし）
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# 作成して依存を同期
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

ジェネレーターが次を自動構成します。

- `packages/app-plugin-announcements/` を生成し（初期バージョン `3.0.0-beta.0`、ローカルプラグインは既定で `private: true`）、選択能力から `./client`・`./server` エントリーと `oxlint.config.ts`・`vitest.config.ts`・`tsconfig.json` を出力します。
- `pnpm-workspace.yaml` へ対象ディレクトリを追加し、App ルートの `package.json` へ `"@nocobase/app-plugin-announcements": "workspace:*"` を追記して、App のインストール済みバージョンと整合する依存を解決・インストールします。
- 短い名前 `announcements` は `@nocobase/app-plugin-announcements` になります。独自スコープを使う場合は `@my-company/app-plugin-announcements` のように完全名を指定してください（配置先は `packages/app-plugin-announcements/` のままです）。全 12 能力の対応は[プラグイン構成](plugin-structure.md)、全 CLI オプションは[CLI リファレンス](../../reference/cli.md)を参照してください。

生成された `client/plugin.ts`・`server/plugin.ts`・両 `index.ts` はそのまま維持します。続いて NocoBase UI Library からページコンテナとヘッダーをプラグイン自身の `client/components/` へ追加します。

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

プラグインの `package.json` を確認し、実行時に使うクライアント側パッケージ（`react` や shadcn が追加した `cn` 等）を `peerDependencies` へ配置し、サーバー用の `hono` は `dependencies` に残します。変更後は App ルートで `pnpm install` を実行してロックファイルを同期してください。

## 2. お知らせ API を実装する

画面と API で型を共有するため、`packages/app-plugin-announcements/shared/announcement.ts` を作成します。

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

OpenAPI レスポンススキーマ用に `packages/app-plugin-announcements/server/routes/schemas.ts` を作成します。

```ts
import type { ApiSchema } from '@nocobase/app-server/router';

export const announcementSchema: ApiSchema = {
  type: 'object',
  required: ['id', 'title', 'content'],
  properties: {
    id: { type: 'string', description: 'Announcement ID.' },
    title: { type: 'string', description: 'Announcement title.' },
    content: { type: 'string', description: 'Announcement body.' },
  },
};
```

`packages/app-plugin-announcements/server/routes/index.ts` の空配列を次へ置き換えます。

```ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { Announcement } from '../../shared/announcement.js';
import { announcementSchema } from './schemas.js';

const announcements: Announcement[] = [
  { id: 'welcome', title: 'Welcome', content: 'Your first plugin is ready.' },
];

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(() => {
    const router = new Hono();
    router.get(
      '/announcements',
      describeRoute({
        operationId: 'announcementsList',
        summary: 'List public announcements',
        tags: ['Announcements'],
        security: [],
        responses: { 200: listResponse(announcementSchema) },
      }),
      (context) =>
        context.json({
          data: announcements,
          meta: { total: announcements.length },
        }),
    );
    return router;
  });

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];
export default routes;
```

`defineApiRoutes()` は App の API プレフィックス配下へマウントされるため、パスは `/announcements` のみ記述します。本例は公開固定データのため `security: []` を明示していますが、社内データへ拡張する際は必ずサーバー側に認証・認可ガードを追加してください。

## 3. お知らせ画面を作成する

`packages/app-plugin-announcements/client/pages/announcements.tsx` を作成します。

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import type { Announcement } from '../../shared/announcement.js';

export default function AnnouncementsPage(): ReactElement {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-announcements');
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.request<{ data: Announcement[] }>({ path: 'announcements' }).then(
      ({ data }) => {
        if (active) setItems(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      {failed ? (
        <p role='alert'>{t('error')}</p>
      ) : items === null ? (
        <p role='status'>{t('loading')}</p>
      ) : items.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul className='space-y-4'>
          {items.map((item) => (
            <li key={item.id} className='rounded-lg border p-4'>
              <h2 className='font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm text-muted-foreground'>
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
```

- `useApiClient()` はホスト App の API クライアントを再利用します。`path` は API ルートからの相対指定とし、オリジンや `/main/api` をハードコードしないでください。
- `useTranslation('@nocobase/app-plugin-announcements')` のようにプラグインパッケージ名を明示すると、ルートサブツリー外で再利用しても確実に翻訳を引けます。
- `#components/*` はプラグイン自身の `package.json#imports` で解決されます。

## 4. メニューと言語リソースを登録する

`packages/app-plugin-announcements/client/routes.ts` を置き換えます。

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'announcements',
      path: '/announcements',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title' },
      componentLoader: () => import('./pages/announcements.js'),
    },
  ]),
];
export default routes;
```

`navigation` がサイドバー項目を追加し、`componentLoader` が画面を遅延読み込みします（パスに `/main` などのマウント接頭辞は含めません）。`auth: 'required'` はサインイン必須、`authz: 'skip'` はこの入門例で個別の画面権限を省略する指定です。

ひな形の `client/locales/` には `en-US` を型基準とした 12 言語分のファイルが用意されています。`packages/app-plugin-announcements/client/locales/en-US.ts` を編集します。

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'Announcements',
  loading: 'Loading announcements…',
  empty: 'No announcements yet.',
  error: 'Could not load announcements. Please refresh to try again.',
};
export type AnnouncementsResource = LocaleResource<typeof enUS>;
export default enUS;
```

`packages/app-plugin-announcements/client/locales/ja-JP.ts` を編集します。

```ts
import type { AnnouncementsResource } from './en-US.js';

const jaJP: AnnouncementsResource = {
  title: 'お知らせ',
  loading: 'お知らせを読み込んでいます…',
  empty: 'お知らせはまだありません。',
  error: 'お知らせの読み込みに失敗しました。再読み込みしてください。',
};
export default jaJP;
```

このローカル入門例では 2 言語のみ有効にするため、`packages/app-plugin-announcements/client/locales/index.ts` を次のように整え、未翻訳の他言語ファイルを削除します（公開プラグインでは全 12 言語を揃えてください）。

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'ja-JP': () => import('./ja-JP.js'),
};
export default locales;
```

## 5. テストを書いてプラグイン検証を実行する

ひな形の空ルート検証テストを、実際の動作テストへ置き換えます。

`packages/app-plugin-announcements/tests/server/routes.test.ts` を更新します。

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('returns public announcements without credentials', async () => {
    const router = await apiRoutes.createRouter(undefined);
    const response = await router.request('/announcements');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 'welcome',
          title: 'Welcome',
          content: 'Your first plugin is ready.',
        },
      ],
      meta: { total: 1 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Announcements', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      (await router.request('/announcements', { method: 'POST' })).status,
    ).toBe(404);
  });
});
```

`packages/app-plugin-announcements/tests/client/routes.test.ts` を更新します。

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('declares the page and menu', () => {
    expect(routes).toMatchObject([
      {
        parent: 'app',
        routes: [
          {
            name: 'announcements',
            path: '/announcements',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'title' },
          },
        ],
      },
    ]);
  });
});
```

読み込み中・表示・空状態・エラー表示を検証する `packages/app-plugin-announcements/tests/client/page.test.tsx` を追加します。

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'ja-JP',
};

describe('announcements page', () => {
  it('requests the API and displays announcements', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi((call) => {
        expect(call).toMatchObject({ method: 'GET', path: 'announcements' });
        return {
          data: [{ id: 'one', title: 'Test announcement', content: 'Hello!' }],
          meta: { total: 1 },
        };
      }),
    });
    expect(await screen.findByText('Test announcement')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'お知らせ' })).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(
      await screen.findByText('お知らせはまだありません。'),
    ).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'お知らせの読み込みに失敗しました',
    );
  });
});
```

フォーマットとプラグインの総合チェック（Oxlint・Prettier・TypeScript・Vitest・ビルド）を実行します。

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. App へ登録して動作とビルドを確認する

ワークスペース依存の追加だけでは実行時に読み込まれないため、App へ明示登録します（既にローカル依存済みなので `--no-install` を指定します）。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

CLI が既存の登録を保持したまま `client/plugins.ts` と `server/plugins.ts` へエントリーを追記します。開発サーバーを起動・再起動して確認します。

```bash
pnpm dev
```

サインイン後、サイドバーの **お知らせ** を開きます（既定マウントパス `/main` の場合）。

| 確認箇所 | 期待される結果 |
| --- | --- |
| `/main/announcements` | `Welcome` と `Your first plugin is ready.` が表示される |
| `/main/api/announcements` | 未認証でも `{ data, meta: { total: 1 } }` が返る |
| 表示言語の切替 | メニューと UI 文言が切り替わり、API データはそのまま表示される |

最後に App ルートで本番ビルドを実行し、ローカルプラグインが `dist/vendor/` へ組み込まれることを確認します。

```bash
pnpm build
```

## 次のステップ

- 全体ディレクトリ構成、全 12 種類の `--with` 能力対応、エクスポートと依存分類ルールを把握する：[プラグイン構成](plugin-structure.md)
- DB テーブル、サーバー認可、カスタム設定、CLI コマンドを追加する：[データベース拡張](../extensions/database.md)、[サーバー拡張](../extensions/server.md)、[クライアント拡張](../extensions/client.md)、[設定拡張](../extensions/configuration.md)
- 複数アプリへの配布とバージョン公開を行う：[ビルドと公開](../delivery/build-and-publish.md)
