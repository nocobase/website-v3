---
title: 権限と分離
metaDescription: NocoBase 3 の統一認可基盤上でマルチポータルの権限を実装します。portalAccess 総スイッチ、portalSurface 分離、definePortalRoutes のページ権限、サーバーデータポリシー、API キー・Agent 境界を解説します。
---

マルチポータルはアプリ本体のアカウント・ロール・統一認可エンジンをそのまま共有します。アプリの「ページ権限 × 操作権限」モデルの外側に **ポータル総スイッチ** を 1 枚設け、ポータル内の全操作を専用の `surface` に分離します。認可の基礎は[認可](../app/server/authorization.md)と[認証と認可](../app/client/auth.md)を参照してください。

## 権限レイヤーとポータル総スイッチ

ポータルへのアクセスは 5 つの境界で段階的に保護されます。

| 境界 | 識別子と仕組み | 役割 |
| --- | --- | --- |
| **ポータル管理設定** | `pageAccess('settings.portals')` と `multiPortal.management`（`read` / `install` / `uninstall`） | **システム設定 › マルチポータル** での閲覧、インストール（`risk: 'sensitive'`）、アンインストール（`risk: 'high'`）を制御 |
| **ポータル総スイッチ** | `portalAccess(portalId)` | オフ時はポータルを非表示にし、ページと業務操作をすべて遮断（人・API キー・Agent のすべてに適用） |
| **ポータルページ権限** | `definePortalRoutes` 内の `pageAccess('<key>')` | ブラウザ上のナビゲーションと URL 遷移を制御（本質的に `humanOnly`、キー・Agent は保持不可） |
| **ポータル業務操作** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | ポータル画面のボタンとバックエンド API を制御 |
| **行レベルデータポリシー** | `c.var.authz.policy(action)` → `.withPolicy(policy)` | 複数ポータルがデータベースやサービスを共有しても許可レコードとフィールドを分離 |

サーバーで `portalCenterService.register(...)` を呼ぶと、マルチポータルプラグインが専用領域 `portalSurface(portalId)`（`portal:<portalId>`）を自動登録し、次の 4 箇所で総スイッチを自動検証します。ポータル開発者が自前でスイッチチェックを書く必要はありません。

1. **ポータルルート入口**（`/portals/<key>`）：無効状態、総スイッチ未付与、または閲覧可能ページが 0 件の場合はポータル全体を拒否します。
2. **マイポータル一覧**（`GET /api/portalCenter/myPortals`）：インストール済み・有効・総スイッチ保持・1 ページ以上アクセス可能なポータルだけを返します。
3. **API ディスパッチャ**（`/api/portals/<key>/*`）：ハンドラ到達前に認証、インストール・有効状態、`portalAccess(portalId)` を一括検証します。
4. **領域の `beforeAuthorize` フック**：HTTP ルート、API キー、アプリ内 Agent、バックグラウンドジョブ、`snapshot()` のいずれの経路でも操作認可前にライセンス・有効状態・総スイッチを検証します。無効化されたポータルは `unrestricted` 管理者であっても拒否されます。

## 共有識別子とサーバーリソースの宣言

`shared/access.ts` で `@nocobase/authorization/core` と `@nocobase/app-plugin-multi-portal/shared` を使い、総スイッチ・領域・業務操作を宣言します。

```ts
import { actionAccess } from '@nocobase/authorization/core';
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS_VIEW = actionAccess('inventory.materials', 'view');
export const MATERIALS_CREATE = actionAccess('inventory.materials', 'create');
```

サーバーの `Provider.boot()` でポータル登録とあわせて `surface: INVENTORY_SURFACE` を指定してリソースを登録します（`usedOn` には `portal:<portalId>/<key>` 形式のページ ID を指定します）。

```ts
portals.register({ ...portalFromPackage(manifest), defaultInstalled: false });

authz.resources.define({
  id: 'inventory.materials',
  surface: INVENTORY_SURFACE,
  title: { key: 'operations.materials', ns: PORTAL_ID },
  collection: 'invMaterials',
  recordAccess: ['allRecords', 'customFilter'],
  usedOn: [`portal:${PORTAL_ID}/materials`],
  actions: {
    view: { title: { key: 'actions.view', ns: PORTAL_ID }, agentDefault: true },
    create: { title: { key: 'actions.create', ns: PORTAL_ID }, requires: ['view'] },
  },
});
```

**ロールと権限 › マルチポータル** にはポータル切替、上部の総スイッチ、そして **ページアクセス**（個別ページおよび「すべてのページ」）と **業務操作**（メインアプリと同構造のテーブル）の 2 つのサブタブが自動で表示されます。総スイッチをオフにしても既存のチェック状態は保持され、アクセス全体がブロックされます。

## ポータルページルートの宣言

クライアントルートでは `definePortalRoutes` と標準の `pageAccess('<key>')` / `actionAccess(...)` を使用します（旧来のポータル独自記法や専用ラッパーは不要です）。

```ts
import { pageAccess } from '@nocobase/authorization/core';
import { definePortalRoutes } from '@nocobase/app-plugin-multi-portal/client';
import { MATERIALS_CREATE } from '../shared/access.js';

export default definePortalRoutes([
  {
    name: 'materials',
    path: 'materials',
    authz: pageAccess('materials'),
    navigation: { title: 'nav.materials' },
    componentLoader: () => import('./pages/materials/index.js'),
    children: [
      {
        name: 'materialDetail',
        path: ':id',
        componentLoader: () => import('./pages/materials/detail.js'),
      },
      {
        name: 'materialCreate',
        path: 'create',
        authz: MATERIALS_CREATE,
        componentLoader: () => import('./pages/materials/create.js'),
      },
    ],
  },
]);
```

- `definePortalRoutes` は `pageAccess('<key>')` を `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]` に自動展開し、個別ページ付与と「すべてのページ」の両方に対応させます。
- 詳細子ルートは `authz` 省略で親を継承し、作成・編集などのアクション子ルートは `actionAccess(...)` を再利用します。ポータル内全員へ開くページには `authz: 'skip'` を明示します（総スイッチは引き続き有効です）。
- コンポーネント内では `useCan(MATERIALS_CREATE)` でボタンを制御し、`usePortalApi()` で `/api/portals/<key>/*` を呼び出します。

## 業務 API の保護とデータ分離

画面の非表示はサーバー認可の代わりになりません。`/api/portals/<key>/*` のディスパッチャを通過した後のハンドラでは、メインアプリと同じく `authz.guard(...)` と `c.var.authz.policy(...)` で操作と行範囲を強制します。

```ts
router.get(
  '/materials',
  authz.guard(MATERIALS_VIEW),
  async (c) => {
    const policy = await c.var.authz.policy(MATERIALS_VIEW);
    const repo = db.repository('invMaterials').withPolicy(policy);
    const [rows, total] = await Promise.all([repo.findMany({ limit: 100 }), repo.count()]);
    return c.json({ data: rows, meta: { total } });
  },
);
```

サーバー API は `type: 'page'` を検証しません。ポータルのインストール・有効化・設定などの管理 API は必ず `surface: 'settings'` の独立リソースとして分離します。

## API キーとアプリ内 Agent の境界

- **ページ権限は保持しない**：ページ権限（`page:*`）はブラウザ上の人専用であり、API キーおよび Agent エディタではポータルの「ページアクセス」サブタブが自動的に除外されます。
- **総スイッチと操作権限の両方が必要**：スコープ付き API キーやアプリ内 Agent がポータル業務 API を呼ぶには、`portalAccess(portalId)` と該当操作権限の両方が必要であり、所有者または対話ユーザーの権限・行範囲との交差が適用されます。
- **高リスク操作の明示付与**：`risk: 'sensitive'` や `risk: 'high'` 操作はテンプレートや全選択で自動チェックされません。ポータルのインストール・アンインストールは `multiPortal.management` で別管理され、`portalAccess` からは付与されません。

## 検証チェックリスト

root 以外の通常ロールを持つアカウントで次を確認します。

1. `portalAccess` をオフにするとマイポータルから消え、`/portals/<key>` と `/api/portals/<key>/*` への直接アクセスが拒否されること。再度オンにするとページ選択が復元されること。
2. `portalAccess` がオンでもページが 1 つも付与されていない場合、`/portals/<key>` のアクセスが拒否されること。
3. ページ権限のみでは画面は開けても API が `403` を返し、操作権限のみでは API が行ポリシー付きで動作しつつ画面が開けないこと。
4. ポータルを無効化またはアンインストールした直後から、管理者や既存 API キーを含むすべてのリクエストが拒否されること。
