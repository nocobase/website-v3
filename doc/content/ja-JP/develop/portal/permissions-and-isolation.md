---
title: 権限と境界
metaDescription: NocoBase 3 の統一認可基盤上でポータル権限と安全境界を構築します。5 層アクセスモデル、portalAccess 総スイッチの自動検証、definePortalRoutes によるページ権限、portalSurface 業務リソースと行ポリシー、API キーや Agent 境界および分離方針を解説します。
---

マルチポータルはアプリ本体のアカウント、ロール、統一認可エンジンをそのまま共有し、独自の認証基盤を作る必要はありません。アプリ標準の「ページ権限 × 業務操作権限」モデルの外側に **ポータル総スイッチ** を 1 枚設け、ポータル内の全業務操作を専用の認可領域（`surface`）に分離します。統一認可の基礎は[認可](../app/server/authorization.md)と[認証と認可](../app/client/auth.md)、エンドポイント連携は[サーバー拡張](extensions/server.md)を参照してください。

## 5 層権限モデルとポータル総スイッチ

ポータルへのアクセスは次の 5 層で段階的に保護され、各層は相互に代替しません。

| 層 | 識別子と仕組み | 役割 |
| --- | --- | --- |
| **ポータル管理設定** | `pageAccess('settings.portals')` と `multiPortal.management`（`read`、`install`、`uninstall`） | **システム設定 › ポータル** での一覧閲覧、インストール（`risk: 'sensitive'`）、有効化または無効化、アンインストール（`risk: 'high'`）を制御 |
| **ポータル総スイッチ** | `portalAccess(portalId)` | オフ時はポータルを非表示にし、すべてのページと業務操作を遮断（人、API キー、Agent のすべてに適用） |
| **クライアントページ権限** | `definePortalRoutes` 内の `pageAccess('<key>')`、またはロールへ付与する `portalAllPagesAccess(portalId)` | ブラウザ上のナビゲーション表示と URL 遷移を制御（自然人専用であり、API キーと Agent は保持不可） |
| **ポータル業務操作** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | サーバー業務 API の実行と画面操作ボタンの表示を制御 |
| **行レベルデータポリシー** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | 複数ポータルがサービスやデータベースを共有しても許可レコードとフィールドを分離 |

サーバーで `portalCenterService.register(...)` を呼び出すと、マルチポータルプラグインが専用領域 `portalSurface(portalId)`（`portal:<portalId>`）を自動登録し、次の 4 箇所で総スイッチと利用可能状態を自動検証します。ポータル開発者が自前で総スイッチ判定を書く必要はありません。

1. **ポータルルート入口**（`/portals/<key>`）：`PortalGate` がインストールと有効状態、総スイッチ、および 1 つ以上の閲覧可能ページの有無を検証し、満たさない場合はポータル全体を遮断します。
2. **マイポータル一覧**（`GET /api/portalCenter/myPortals`）：サーバーがインストール済み、有効、ホスト認可済み、総スイッチ保持のポータルだけを返し、クライアント側でさらに閲覧可能ページが 1 件以上あるポータルに絞り込みます。
3. **API ディスパッチャ**（`/api/portals/<key>/*`）：ポータルのルートハンドラへ転送する前に認証、インストール状態、総スイッチ、有効状態、ホスト利用資格を一括検証します。
4. **領域の `beforeAuthorize` フック**：`/api/portals/<key>` 内外の HTTP ルート、API キー、アプリ内 Agent、バックグラウンドジョブ、`snapshot()` のいずれの経路でも、その領域の操作認可前にホスト利用資格、インストール状態、有効状態、`portalAccess(portalId)` を検証します。無効化、未インストール、または利用資格外のポータルは、無制限管理者（`root`）であってもアクセスが拒否されます。

## クライアントページ権限の宣言

`client/routes.ts` で `@nocobase/app-plugin-multi-portal/client/routes` から `definePortalRoutes`、`pageAccess`、`actionAccess` をインポートし、`{ manifest, layout?, routes }` 形式でページ権限を宣言します。

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // authz を省略すると親ルートの pageAccess('materials') を継承
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // アクション系子ページは業務操作権限を再利用し、ページチェックボックスを増やさない
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // 'materials' キーを共有し、ロールエディタでは 1 つのチェックボックスに統合される
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // ポータルに入れる全メンバーに公開（総スイッチの制御は継続）
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

ページ権限の展開と継承ルールは次のとおりです。

- **個別ページと「すべてのページ」への自動展開**：`definePortalRoutes` は `pageAccess('<key>')` を `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`（`portalAllPagesAccess(portalId)` は `pageAccess('portal:<portalId>/*')`）にコンパイルします。これにより個別ページの付与と、今後追加されるページも含む **すべてのページ** の両方に対応します。
- **ページキーの共有**：複数ページに同じ `pageAccess('<key>')` を指定すると、ロールエディタ上で 1 つのチェックボックスに統合されます。
- **アクション画面での操作権限再利用**：新規作成や編集のダイアログ、子画面は新しいページキーを作らず、`actionAccess('<resource>', '<action>')` をそのまま指定します。
- **継承とトップレベルの既定値**：子ルートが `authz` を省略すると親ルートの権限を継承します（ネストしたページでは祖先ルートすべてを通過する必要があります）。トップレベルルートが `authz` を省略した場合は既定で `pageAccess('<name>')` が適用されます。
- **公開ページと OR 配列**：`authz: 'skip'` はポータルに入れる全メンバーへ開放されます（総スイッチは必要で、ナビゲーションに含まれる場合はロールエディタ上でチェック済みかつロック状態で表示されます）。配列 `[checkA, checkB]` を指定すると、いずれか 1 つを満たせば開けます。

> [!WARNING]
> 公開済みの `pageAccess('<key>')` キー名を変更しないでください。ページキーを改名すると、既存ロールに保存されている該当ページの付与が失われます。

画面コンポーネント内では `useCan(MATERIALS.create)` でボタン表示を制御し、実際の認可は必ずサーバー API 側で強制します。

## サーバー業務リソースとデータポリシーの宣言

### 共有権限定数とリソース登録

`shared/access.ts` に総スイッチ、認可領域、業務操作をまとめて定義し、クライアントとサーバーの両方から参照します。

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

サーバーの `server/providers/portal-provider.ts` の `boot()` でポータルを登録し（同時に `portalSurface(PORTAL_ID)` が自動登録されます）、`authz.resources.define(...)` でその領域に業務リソースを宣言します。`usedOn` に `portal:<portalId>/<key>` 形式のページ ID を渡すと、操作だけ有効で対応ページが未開放の場合にロールエディタが警告を表示できます。

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

### ルートガードと行レベルデータポリシー

`server/routes.ts` ではディスパッチャによるポータル検証の後、メインアプリと同様に `authz.guard(...)` と `c.var.authz.policy(...)` で業務操作と行範囲を強制します。

```ts
// server/routes.ts（抜粋）
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

サーバー API で `type: 'page'` を検証してはいけません。ポータルの設定管理や運用操作の API は、業務領域とは切り離して `surface: 'settings'` の独立リソースとして定義してください。

### ロールと権限エディタでの自動表示

上記を登録すると、**ロールと権限 › ポータル** タブにポータル切替、総スイッチ、そして **ページへのアクセス** と **業務操作** の 2 つのサブタブが自動で表示されます。業務操作についてクライアント側での追加登録は不要です（管理画面の操作は[マルチポータルマニュアル](../../manual/platform/multi-portal.md)を参照）。

- **総スイッチをオフにしても選択状態を保持**：総スイッチをオフにすると即座にアクセスを遮断しつつ、既存のページと操作のチェック状態はグレーアウトで保持され、再度オンにするとそのまま復元されます。
- **アクション単位のデータ範囲**：業務操作はメインアプリと同一のテーブル形式で描画され、各アクションが自身のレコード範囲を保持します（リソースの `recordAccess` とコレクションが対応する範囲キーのみ提示）。保存済みのカスタムフィルターは維持され、複数テーブルの範囲が異なる操作は読み取り専用でそのまま保存されるため、意図せず別テーブルの権限を広げてしまうことはありません。
- **稼働していないポータルの状態分離**：無効、未インストール、インストール中、アップグレード中、アンインストール中、失敗状態のポータルは切替欄に名称と状態のみ表示され、リソース一覧は露出しません（`GET /api/portalCenter/module-options` はロールエディタと API キーエディタのいずれにも名称と状態のみ返します）。既存の付与は維持され、ホスト側で失効扱いとなった付与は下部に一覧表示して削除できます。

## スコープ付き API キー、アプリ内 Agent、プレフィックス外エンドポイント

人以外の呼び出し主体には次の権限境界が適用されます。

- **スコープ付き API キー**：エディタではポータル総スイッチと **業務操作** のみが選択でき、ページ権限および `multiPortal.management` 管理権限は付与できません。リクエストのたびに発行者の現在権限とリアルタイムに積集合が評価され、リソースごとのレコード範囲は発行者に追従するか、発行者が閲覧可能なレコードから最大 `100` 件まで明示選択できます。
- **アプリ内 Agent**：ページ権限を持たず、`surface: 'settings'` のアクションも継承しません。カスタムモードでは `agentDefault: true` の操作が既定で選択され、ツール呼び出し時も `portalSurface` の `beforeAuthorize` フックによりポータル稼働状態と総スイッチが必須となります。
- **要注意および高リスク操作**：`risk: 'sensitive'` と `risk: 'high'` の操作は一括選択の対象外であり、明示的に付与する必要があります。`multiPortal.management`（インストールとアンインストール）は `portalAccess` とは完全に独立しています。
- **`/api/portals/<key>` 外のエンドポイントや Agent ツール**：`portalSurface(portalId)` に定義された業務操作を検証する限り、どのエンドポイントや Agent ツールであっても領域の `beforeAuthorize` フックにより利用資格、稼働状態、総スイッチの検証が自動で適用されます。`/api/portals/<key>` 外のエンドポイントでスコープ付き API キーを受け入れる場合は、認証ミドルウェアに `authenticationToken.required({ scopedKeys: true })` を明示指定してください（未指定時は `403 SCOPED_KEY_FORBIDDEN` で拒否されます）。

## ランタイム分離とアーキテクチャ上のセキュリティ境界

マルチポータルは単一の NocoBase アプリケーションプロセス内で動作し、ランタイム、認証基盤、ロール、既定の主データベース接続を共有します（選定基準は[ポータルを書くべき場面](start/when-to-write.md)を参照）。

- **アプリ内でのデータ分離**：行およびフィールド単位の分離は `c.var.authz.policy(...)` と `.withPolicy(policy)` で徹底し、スキーマや接続認証情報を分けたい場合はポータル専用のデータベース接続を利用します（[データベース拡張](extensions/database.md)および[ライフサイクルとホスト](lifecycle-and-host.md)を参照）。
- **物理的または強い分離が必要な場合**：プロセス分離、独立したユーザー体系、独立デプロイ、厳格なテナント分離が求められる要件では、マルチポータルではなく[マルチアプリ](../../manual/platform/multi-app.md)または[マルチテナント](../../manual/platform/multi-tenant/overview.md)を採用してください。

リリース前に、`root` 以外の通常業務ロールを持つアカウントで次を検証してください。

1. `portalAccess` をオフにすると **マイポータル** から消え、`/portals/<key>` と `/api/portals/<key>/*` の直接アクセスが拒否されること。再度オンにするとページと操作の選択が復元されること。
2. `portalAccess` がオンでもページ権限が 0 件の場合、`/portals/<key>` のアクセスが拒否されること。
3. ページ権限のみでは画面が開けても API が `403` を返し、業務操作のみでは画面が開けず API 呼び出しには行ポリシーが適用されること。
4. ポータルを無効化またはアンインストールした直後から、無制限管理者や既存 API キーを含む全リクエストが拒否されること。

## 関連ドキュメント

- ポータル API ルートとサービスでの権限ガードとデータポリシー適用：[サーバー拡張](extensions/server.md)、[クライアント拡張](extensions/client.md)
- ポータルのインストール、無効化、アンインストール状態遷移とホスト連携：[ライフサイクルとホスト](lifecycle-and-host.md)
- マルチポータル、マルチアプリ、マルチテナントの分離境界と選定基準：[ポータルを書くべき場面](start/when-to-write.md)、[マニュアル › マルチポータル](../../manual/platform/multi-portal.md)
