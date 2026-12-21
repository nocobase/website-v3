---
title: ビジネスサービス、ServiceProvider、権限宣言
metaDescription: ServiceToken と ServiceProvider で NocoBase 3 プラグインの Server サービスとライフサイクルを管理し、権限カタログ登録、既定アクセス、データスコープポリシーを実装します。
---

プラグインでは再利用可能なドメインロジックを `server/services/` に置き、公開契約と元の `ServiceToken` を `server/tokens.ts` で定義し、依存性注入、ライフサイクル管理、認可リソースカタログの登録を `server/providers/` で行います。

サービスコンテナの基礎とアプリ側のサービス設計は [サービスコンテナと ServiceProvider](../../framework/service-container.md)、[フレームワーク概要とランタイム](../../framework/overview-and-runtime.md)、[サービスと Provider](../../app/server/services-and-providers.md) を参照してください。アプリ全体の認可モデルとデータルールは [認証、権限、データスコープ](../../app/server/auth-permissions-and-data-scopes.md) および [認可とデータルール](../../app/capabilities/authorization-and-data-rules.md) で扱っています。

## エージェントを使う場合

```text
お知らせテキストのプレビュー処理をプラグインの Server サービスとして切り出し、
元の Token と ServiceProvider で遅延シングルトン登録して API と CLI へ公開してください。
Provider の boot でプラグインの権限カタログを登録し、保護ルートで操作権限と行ポリシーを適用してください。
```

## プラグインサービスと ServiceProvider を作る

### 1. 契約と元の Token を定義する

`@nocobase/app-plugin-announcements`（パスはプラグインルート基準、`@nocobase/service-provider` と `@nocobase/app-server` は `peerDependencies` に維持）で `server/tokens.ts` を追加します。

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

この Token と契約型を `server/index.ts` からエクスポートします。利用側は必ずこの同一オブジェクトをインポートします。同じ文字列で `createServiceToken()` を作り直すと別 ID になり解決できません。

### 2. HTTP に依存しないドメイン実装を書く

`server/services/preview.ts` を作成します。

```ts
import type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from '../tokens.js';

export class DefaultAnnouncementPreviewService implements AnnouncementPreviewService {
  public preview(text: string): AnnouncementPreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

サービスは Hono コンテキスト、HTTP ステータス、パス、再試行ポリシーに依存させず、HTTP ルート、CLI、バックグラウンドジョブから共通利用できるようにします。`databaseManagerToken` などの依存は Provider で解決してコンストラクター注入し、呼び出し単位のユーザー情報、認可ポリシー、トランザクションはシングルトンのフィールドではなくメソッド引数で渡します。

### 3. Provider で登録して Server ライフサイクルに従う

`server/providers/preview.ts` を作成します。

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export interface AnnouncementPreviewApplication {
  readonly container: ServiceContainer;
}

export class AnnouncementPreviewProvider extends ServiceProvider<AnnouncementPreviewApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }
}
```

`server/providers/index.ts` にコンストラクター配列を集約し（配列内でインスタンス化しない）、`server/plugin.ts` の `serviceProviders` に渡します。`server/index.ts` では既定のプラグインエクスポートを残したまま公開契約をエクスポートします。

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from './tokens.js';
```

`ServiceContainer` は既存インスタンス用の `container.instance(token, value)` と同期遅延ファクトリー用の `container.singleton(token, factory)` を持ちます。Server の起動順序は次のとおりです。

```text
全 Provider の register
→ ロケールリソースの登録
→ 全 Provider の boot
→ 全ルート提供の作成とマウント
→ 全 Provider の start
→ 全 Provider の ready
```

| フェーズ | 適切な処理 | 禁止事項と避けるべき前提 |
| --- | --- | --- |
| `register()` | インスタンスや遅延ファクトリーの同期登録 | 非同期 I/O、通信、タイマー、スキーマ変更 |
| `boot()` | 非同期内部準備、権限カタログ登録、依存検証 | 他 Provider の `start()` 完了を前提にすること |
| `start()` | ワーカー、リスナー、接続、タイマーの起動 | 新しいコンテナバインディングの登録 |
| `ready()` | 全 Provider 起動後の内部サービス遷移 | 外部 HTTP サーバーがすでに待ち受け済みと仮定すること |
| `shutdown()` | この Provider が生成したリソースのみ停止して待機 | 未使用の遅延サービス生成やホスト共有サービスの終了 |

`shutdown()` では必ず `this.app.container.resolveIfCreated(token)` を使って未生成のシングルトンを誤って作らないようにし、`DatabaseManager`、ロガー、キューなどホスト所有のサービスは閉じないでください。

### 4. サービス契約の利用と検証

- **HTTP ルート**：入力検証後に `app.container.resolve(announcementPreviewToken).preview(text)` を呼び `{ data }` で返します（[ルートと HTTP API](routes-and-apis.md)）。
- **CLI コマンド**：`this.withApp(async ({ app }) => ...)` 内で同じ Token を解決します（アプリ側で Server エントリが登録済みである必要があります。[CLI 拡張](../delivery/cli-extensions.md)）。
- **他プラグイン**：提供元プラグインを `peerDependencies` に宣言し、`./server` エクスポートから元の Token をインポートします（[マニフェストと公開エントリ](../start/manifest-and-exports.md)）。

`tests/server/service-provider.test.ts` で遅延生成と同一性を確認します。

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';

import { announcementPreviewToken } from '../../server/index.js';
import { AnnouncementPreviewProvider } from '../../server/providers/preview.js';

it('registers one lazy service behind the public Token', () => {
  const container = new ServiceContainer();
  expect(() => container.resolve(announcementPreviewToken)).toThrow();
  new AnnouncementPreviewProvider({ container }).register();
  expect(container.resolveIfCreated(announcementPreviewToken)).toBeUndefined();
  const service = container.resolve(announcementPreviewToken);
  expect(service.preview('  欢迎 👋  ')).toEqual({ text: '欢迎 👋', length: 4 });
  expect(container.resolve(announcementPreviewToken)).toBe(service);
});
```

## プラグイン権限カタログの登録

プラグインは独自の権限テーブルを作らず、ホストアプリの認可サービスへ登録します。画面ルート、ロール設定、サーバー API、API キー、エージェントの権限を一貫させるため次の手順で宣言します。

### 1. レイヤー間でアクセス定数を共有する

`@nocobase/authorization/core` を使い、`shared/access.ts` から `pageAccess(...)` と `actionAccess(...)` の定数をエクスポートします。

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const DELIVERY_SETTINGS_PAGE = pageAccess('settings.delivery');
export const DELIVERY_CONFIG_READ = actionAccess('delivery.configuration', 'read');
export const DELIVERY_CONFIG_MANAGE = actionAccess('delivery.configuration', 'manage');
```

ページ権限（`pageAccess`）はブラウザーナビゲーションと `useCan` 専用であり、Server API や API キーの判定には使いません。

### 2. Provider の `boot()` で操作を登録する

Server Provider の `boot()` で `authorizationToken` を解決し、`authz.resources.define(...)` で各リソースを一度だけ定義します。

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export class DeliveryPermissionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-delivery/permissions';

  public override boot(): void {
    const authz = this.app.container.resolve(authorizationToken);
    const label = (key: string) => ({
      ns: '@nocobase/app-plugin-delivery',
      key,
    });

    authz.resources.define({
      id: 'delivery.configuration',
      surface: 'settings',
      title: label('permissions.configurationTitle'),
      usedOn: ['settings.delivery'],
      actions: {
        read: {
          title: label('permissions.read'),
          defaultFor: ['settings.delivery'],
        },
        manage: {
          title: label('permissions.manage'),
          requires: ['read'],
          humanOnly: label('permissions.manageHumanOnlyReason'),
        },
      },
    });
  }
}
```

対象に応じたリソース形状を選びます。

- **スイッチ型リソース**（レコードなし）：`collection` を省略し、`read` や `manage` などを定義します（`surface: 'settings'` の単一設定に標準使用）。
- **単一コレクションリソース**：`collection: 'orders'` を指定し、標準操作 `view`、`create`、`edit`、`delete` を定義します（`approve` などの業務動詞には `on: 'update'` を指定可能）。
- **複数テーブルリソース**：`collections: { order: 'orders', buyer: 'buyers' }` とスロット単位の `scopes`、`fields`、`relations` を定義し、スコープ付き API キーでレコード選択を許す場合は曖昧さをなくすため `objectSlot: 'order'` を明示します。
- **メタデータ**：`title`、`description`、`humanOnly` の理由はローカライズ記述子で指定します。`usedOn`、`defaultFor`、`requires` は画面との紐付け、推奨付与、依存関係を示すメタデータであり、実行時の付与チェックそのものを代替しません。

## 既定アクセスと認可ポリシーの適用

### ルートで操作ゲートとデータポリシーを適用する

認証ミドルウェアの後、`apiValidator()` の前に `authz.guard(check)` を置きます。`authz.guard()` は操作可否の判定のみを行うため、ハンドラー側で必ずデータポリシーを適用します。

- **スイッチ操作**：`await ctx.require(check)` を呼び出します。
- **単一コレクション**：`const policy = await ctx.policy(check)` を取得し、`db.repository('orders').withPolicy(policy)`（またはトランザクションリポジトリ）へ渡します。
- **複数コレクション**：`const policies = await ctx.policies(check)` を取得し、トランザクション内で各スロットへ適用します。
- **自動生成の単一コレクション CRUD**：`authz.database.authorizeRepository` で保護します。
- **委任バックグラウンド処理**：`authz.for(identity)` で対象ユーザー用の認可コンテキストを作ります。

### 行選択、既定アクセス、ルール合成

操作ゲートを通過したあと、アクセス可能な行は次の順で決定されます。

1. **既定アクセス（default access）**、ロール単位の行範囲、**共有ルール（sharing rules）** の**和集合**を取る（対応するルールプラグインが導入されている場合）。
2. **制限ルール（restriction rules）** および **スコープ付き API キー** のオブジェクト制限（`keyScope.objects(id)`）との**積集合**を取る。
3. 個人依存の `defineRecordAccess` 戦略には `.personal()` を付けます。作成操作には既存行範囲がないため、参照する関連レコードを独立して検証します。
4. 編集可能な初期権限シードは `definePermissionSet` で定義し、`.grant(pageAccess(...))` と `.grant(actionAccess(...), { scope })` を分けて記述します。

### API キー、エージェント、ホスト拡張、監査イベント

- **スコープ付きキーとエージェント**：`humanOnly` でない対象エンドポイントにのみ `authentication.required({ scopedKeys: true })` を許可し、機密セッション操作は `requireSignInSession()` で保護します。エージェントは自身の許可リスト、呼び出し元ユーザー、任意キーの積集合で動作し行範囲も継承するため、管理設定は既定で未選択に保ち `agentDefault` を慎重に使います。
- **ホスト認可の拡張**：`authz.subjects.add`（検証済みサブジェクト）、`authz.surfaces.register` と `beforeAuthorize`（独自サーフェス）、`authz.permissionSets.protect`（保護権限セット）、`authorizationSettingsToken`（ロール編集タブやチェック対象）を使用します。
- **監査イベント**：重要な更新ルートに `@nocobase/audit` の `describeAudit()`（`action`、`target`、`resolveTargets`、任意の `captureBody`、機密フィールドとパスの `redact`）を付与します。監査配信はレスポンス後に非同期で走り、業務トランザクションを妨げません。

### 権限宣言と実行時ポリシーを検証する

アプリルート（またはプラグイン workspace では `--dir <plugin-directory>` 付き）で静的検証を実行し、プラグインチェックおよび本番ルートテストと合わせて確認します。

```bash
pnpm nocobase authorization check
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

英語と中国語のラベル、シード参照、サーフェス境界を確認し、実 `createRouter()` テストで拒否ロール、行制限ユーザー、推測 ID、スコープ付き API キー、`humanOnly` 拒否、エージェント呼び出しを網羅します。設定画面の権限設計は [プラグイン設定とシステム設定](../delivery/configuration-and-settings.md) も参照してください。
