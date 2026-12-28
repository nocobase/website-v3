---
title: ライフサイクルとホスト
metaDescription: "NocoBase 3 ポータルの 6 状態インストール状態マシンとライフサイクルロック、start(onStop) による常駐リソース解放、ホスト PortalPolicy とプログラム制御、plugin eject によるポータルセンター拡張を解説します。"
---

ポータルはホストアプリと一緒にビルドおよびデプロイされ、インストール、アップグレード、有効化または無効化、アンインストールは実行中ビルドに登録済みのコードパッケージに対して機能します。管理画面での操作手順は[マルチポータル利用ガイド](../../manual/platform/multi-portal.md)を参照してください。このページでは開発者とホスト統合向けに、実行時の状態マシン、リソース解放、ホストポリシー（`PortalPolicy`）、ポータルセンターのソースカスタマイズを解説します。

## インストール状態マシン、アクセス状態、ライフサイクルロック

### 6 つのライフサイクル状態と独立した有効フラグ

登録済みポータルは 6 つのインストール状態を持ち、`installed` とは独立したアクセス制御フラグ `enabled` を併せて保持します。

| 状態 / フィールド | 意味と動作 |
| --- | --- |
| `uninstalled` | 未インストールまたはアンインストール済み。画面入口も業務 API も利用不可 |
| `installing` | インストール受理済み。依存確認、未実行マイグレーションとシードの適用、またはリソース起動を実行中 |
| `installed` | インストール完了。ホストのライセンス許可と `enabled !== false` を満たせば権限のあるメンバーが利用可能 |
| `upgrading` | インストール済みポータルがアプリ再起動時に新しいマイグレーションやシードを適用中 |
| `uninstalling` | 登録済みランタイムリソースを停止し、ポータル入口を閉鎖中 |
| `failed` | 直近のライフサイクル操作が失敗。ポータルは利用不可のまま `errorStep` を記録 |
| `enabled`（アクセス状態） | `installed` と独立。無効化すると全入口と業務アクションを即時拒否しつつ、インストール状態、稼働中リソース、権限、業務データ、マイグレーション履歴を保持 |

利用可能になるのは、インストールが完了し、有効化されており、かつホストのエンタイトルメントを満たすポータルだけです。未完了または失敗状態のポータルは有効化されません。

### インストール、アップグレード、アンインストールと失敗時の再試行

すべてのライフサイクル遷移は `portalCenterServiceToken` の `withLifecycleLock(...)` が取得する共有ロック内で直列実行されます。

- **インストール**：`dependencies` の前提ポータルがすべてインストール済みであることを検証し、宣言された全名前付き接続で未実行マイグレーションとシードを実行（[データベース拡張](extensions/database.md)）したうえで、`start(onStop)` を呼び出してリソースを起動します。
- **再起動時のアップグレード**：アプリ再起動時、追加されたマイグレーションとシードは既に `installed` のポータルだけに適用され、受理済みで未完了だった操作も復旧されます。コード追加だけで未インストールポータルが自動インストールされることはありません。
- **アンインストール**：登録済みの `onStop` コールバックを逆順で実行して常駐リソースを停止し、`installed` を `false` にして入口を閉じますが、**業務データ、設定レコード、DB タスク履歴はすべて保持**されます。パッケージ削除やスキーマのロールバックは行いません。依存側ポータルがインストール済みの場合、前提ポータルのアンインストールはブロックされます。
- **失敗記録と安全な再試行**：途中で失敗すると `status` が `failed` になり、`errorStep` に失敗フェーズ（`dependencies`、`stop`、`database`、`start`）が記録されます。不足依存、DB 接続、タスクエラー、起動失敗を修正したあと、正規の再試行経路から実行すれば各接続の実行履歴をもとに途中から再開されます。**内部の `portal*` テーブルを手動編集したり、実行履歴やチェックサムを消去したりしないでください。**

## `start(onStop)` で常駐ランタイムリソースを管理する

タイマー、購読、バックグラウンドリスナー、永続接続などの常駐リソースは、`portalCenterService.register(...)` の省略可能な `start(onStop)` コールバックで取得します。`register()` 内で直接バックグラウンド処理を開始してはいけません。

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // 途中失敗でも確実に解放されるよう、リソース取得前に onStop を登録する
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **リソース取得前に `onStop` を登録する**：`start()` 途中で例外が発生した場合、アンインストール時、およびサーバーのグレースフルシャットダウン時に、登録されたクリーンアップが後入れ先出し（LIFO）順で実行されます。
- **`register()` に実行時副作用を置かない**：`register()` は未インストールを含む全ポータルの読み込み時に実行されます。`start(onStop)` に閉じ込めることで、インストール完了後にのみ開始し、アンインストール時に確実に停止できます。

### マルチプロセス構成におけるロックとプロセス内リソースの境界

- **プロセス間で共有される状態**：ライフサイクルロック（デフォルトデータベース上のロックテーブル）とインストール状態、マイグレーション履歴は同じデフォルト DB を共有する全プロセスで共有され、同時インストールや二重実行を防ぎます。
- **プロセス単位のリソース境界**：`start(onStop)` が管理するのは、それが実行されたプロセス内のリソースだけです。複数レプリカや別ワーカープロセスで新規インストール済みポータルのプロセス内リスナーを有効にする必要がある場合は、ワーカーのデプロイや再起動フローと連携して起動を調整します。

## ホストポリシー（`PortalPolicy`）とプログラムによるライフサイクル制御

サブスクリプション、ライセンス、課金状態などに応じてポータルの表示可否、インストール可否、管理操作可否をホスト側で制御したい場合は、`PortalPolicy` とプログラム用ライフサイクル API を使用します。

### 読み取り専用の `PortalPolicy` を登録する

ホストアプリの `ServiceProvider.register()` 内（マルチポータルプラグインのサービス登録後、かつ DB タスク実行前）で `registerPolicy` を 1 回だけ呼び出します（重複登録はエラーになります。プロバイダー登録順は[サービスとコンテナ](../app/server/services-and-container.md)を参照）。

```ts
// ホストアプリの server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

コールバックは**純粋な読み取り専用**に保ち、データベース起動フェーズでも動作するようにします。進行中のトランザクションと整合させるため、ホスト側の状態参照には必ず引数で渡された `connection` を使用してください。

| 判定フラグ | 既定値 | 効果 |
| --- | --- | --- |
| `entitled` | 必須 | 管理カタログおよびロールや API キー設定画面への表示可否を決定します。実際のメンバー利用にはインストール済み、`enabled !== false`、および権限付与も必要です |
| `canInstall` | `entitled` と同じ | 管理 API、DB タスク、ホスト同期による**新規インストール**の許可を制御します（`entitled` が `true` のときのみ有効） |
| `canManage` | `entitled` と同じ | インストール状態、有効または無効切替、ポータル設定への対話的な書き込みを制御します。対話的インストールには `canInstall` と `canManage` の両方が必要です |
| `canUninstall` | 省略時は `canManage` に追従 | 明示的に `false` を返すと、他の管理更新が許可されていても対話的アンインストールを拒否します |

`PortalPolicy` を登録しない場合、アプリは既定のカタログとインストール動作を維持します。`/api/portals/<key>/*` ディスパッチャーやポータル認可サーフェスを含むすべてのサーバーエントリポイントが操作ごとにポリシーを再評価します（[権限と境界](permissions-and-isolation.md)および[サーバー拡張](extensions/server.md)）。

### 猶予期間の読み取り専用制御と失効処理

契約満了前の「読み取り専用猶予期間」を適用する場合は、次の組み合わせを使います。

- **猶予期間中**：`entitled: true`、`canInstall: false`、`canManage: false` を返します。権限を持つメンバーの閲覧と、ロール管理権限を持つ管理者による対象ポータルのロール編集は継続できます。新規インストールと対話的な管理変更は拒否されますが、既にインストール完了済みのポータルは再起動や `ensureInstalled` で復旧できます。あわせて、保護対象の業務書き込みコマンド（同等のバックグラウンド処理エントリを含む）のサーバー入口でホスト側の読み取り専用ルールを検証します。
- **失効または取消後**：`entitled: false` を返します。ポータルは管理カタログとメンバー入口から即時に外れ、直接の業務 API 呼び出しも認可サーフェスとディスパッチャーで拒否されます。保存済みのロール権限と `enabled` 状態は保持されるため、更新後にライセンスを戻せばそのまま利用を再開できます。

### プログラムによるインストール同期、アクセス状態 API、初期 DB プリインストール

ホスト統合では次の 4 つの正規エントリを利用できます。

- **権限付与後のインストール同期**（`ensureInstalled`）：管理型ホストではポータルを `defaultInstalled: false` で登録します。ホスト側でライセンス付与をコミットしたあと、**トランザクションおよびライフサイクルロックの外側**から `await portals.ensureInstalled(portalId)` を呼び出します。内部で共有ライフサイクルロックを取得し、既にインストール済みならそのまま返し、未インストールなら資格検証、マイグレーション、シード、起動を実行します。戻り値の `status` と `errorStep` を確認し、原因解消後やロック競合時はそのまま再試行できます。
- **プログラムからの有効または無効切替**（`setEnabled`）：`withLifecycleLock` を取得したうえで、DB トランザクション内から `portals.setEnabled(id, { enabled, revision }, tx, subject)` を呼び出します。

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **アクセス状態管理 HTTP エンドポイント**：`PUT /api/portalCenter/portals/{id}/accessState`（`{id}` は `encodeURIComponent` でエンコード）に JSON ボディ `{ enabled, revision }` と `Idempotency-Key` ヘッダーを送ります。`multiPortal.management` の `install` アクションとホストの `canManage` 許可が必要です。冪等レシートはホストテンプレートが所有する `mutationReceipts` テーブルに保存されるため、そのマイグレーションを削除しないでください。無効化すると全メンバー、API キー、Agent のアクセスを遮断しつつ、インストール状態、稼働リソース、権限、業務データ、マイグレーション履歴を維持します。再同期しても保存済みの `enabled` 状態は上書きされません。
- **スタンドアロン環境の新規 DB プリインストール**：新規データベースの初回初期化時に基本ポータル群をプリインストールしたい場合は、各ポータル定義を `defaultInstalled: false` のまま保ち、ホスト固有の初期化シード内で `seedPortalInstallation(context, portalId, true)` を呼び出します。既存 DB ではこの初期化シードは再実行されないため、将来のアップグレードで追加されたポータルは管理者が明示的にインストールするまで未インストールのまま保たれます（[シードとサンプルデータ](../app/database/seeds.md)）。

## ポータルセンターのページと API をカスタマイズする（`plugin eject`）

ホストアプリでポータルセンターの標準ページや管理エンドポイントを独自に調整したい場合は、`nocobase plugin eject` を使って必要なユニットだけを取り出し、残りの機能は `@nocobase/app-plugin-multi-portal` パッケージから継続取得できます（共通ルールは[ソースコードカスタマイズ](../plugins/delivery/source-customization.md)を参照）。

まずマルチポータルプラグインが公開するイジェクト可能ユニットを確認します。

```bash
pnpm nocobase plugin eject multi-portal --list
```

クライアント側 3 ページ、サーバー側 5 オペレーションが宣言されています。

| 対象 | イジェクト可能ユニットキー | 用途 |
| --- | --- | --- |
| クライアントページ | `myPortals` | メンバー向けのマイポータル一覧ページ |
| クライアントページ | `workbenchRedirect` | 旧入口からマイポータルへの互換リダイレクトページ |
| クライアントページ | `portalCatalog` | 管理者向けのシステム設定 › ポータル一覧ページ |
| サーバー API | `portalsCatalogue` | 管理カタログ一覧の取得 |
| サーバー API | `portalRoleModuleOptions` | ロールと API キー編集画面向けのポータル選択肢取得 |
| サーバー API | `portalsListMyPortals` | ログイン中メンバーが利用可能な稼働中ポータル一覧の取得 |
| サーバー API | `portalsInstallation` | ポータルのインストールまたはアンインストール |
| サーバー API | `portalsUpdateAccessState` | ポータルの有効化または無効化 |

たとえばマイポータル画面と対応 API を同時に取り出すには次を実行します。

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

取り出したファイルを編集する際は、アップグレード耐性を保つため次の 2 点を守ってください。

- **内部実装を複製せず公開エクスポートを再利用する**：
  - クライアントページでは `@nocobase/app-plugin-multi-portal/client/pages` の `MyPortalsView`、`useMyPortals`、`PortalCatalog`、`MY_PORTALS_PATH` を再利用します。
  - サーバーエンドポイントでは `@nocobase/app-plugin-multi-portal/server/route-kit` の `portalCenterServiceToken`、`info`、`mutation`、`requirePermission`、`requestPortalLocale` およびスキーマ群（`ModuleOptionsQuery`、`PortalParams`、`enabledInput`、`installationInput`、`installationView`）を再利用します。
- **公開契約を保ち整合性チェックを実行する**：ルートの HTTP メソッド、パス、`operationId`、認証と認可のガードを維持したまま編集し、完了後にチェックコマンドとテストを実行して検証します（[テスト](delivery/testing.md)）。

```bash
pnpm nocobase plugin eject --check
```

## 関連ドキュメント

- ポータルアクセス制御、レコードポリシー、停止時のアクセス拒否仕様：[権限と境界](permissions-and-isolation.md)
- ライフサイクル連動の DB マイグレーション、失敗復旧、アンインストール時保持：[データベース拡張](extensions/database.md)
- 汎用 `nocobase plugin eject` 規約とアップグレード互換性検証：[ソースコードカスタマイズ](../plugins/delivery/source-customization.md)
- ポータルのインストール、停止、アンインストール、再導入の検証チェックリスト：[テスト](delivery/testing.md)
