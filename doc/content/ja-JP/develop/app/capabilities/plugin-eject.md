---
title: プラグインソースの上書き
metaDescription: pnpm nocobase plugin eject で NocoBase 3 プラグインの特定ページや API ルートを client/overrides/ と server/overrides/ へ取り出し、生成される overrides/index.ts の境界を守りながら --status、--merged、--check、--sync、--remove で差分管理と安全なアップグレードを行う方法を解説します。
---

プラグインの設定オプションや翻訳の上書きだけでは要件を満たせない場合、`pnpm nocobase plugin eject` を使うと対象のクライアントページまたはサーバー API ルートだけをアプリ内の固定ディレクトリへコピーして置き換えられます。取り出していない残りのファイルは、引き続きプラグイン更新を自動で受け取れます。

プラグイン開発者としてイジェクト可能なユニットを宣言する方法は [イジェクト可能なユニットの宣言](../../plugins/delivery/ejectable-units.md) を参照してください。

## 適切なカスタマイズ方法を選ぶ

| 要件 | 推奨される方法 |
| --- | --- |
| ラベル、見出し、メッセージの文言変更 | `client/locales/` または `server/locales/` で翻訳キーを上書き（[クライアントの多言語対応](../client/localization.md)） |
| 既定の挙動、メニュー配置、スロットの調整 | プラグインのファクトリオプション（`users()`、`agents()`、`department()` など）や拡張フックおよびスロットを利用 |
| 特定プラグインページのレイアウトや API ハンドラーの改変 | `pnpm nocobase plugin eject <plugin> <unit...>` を実行 |
| フレームワークルート、キャッチオール配下（`/api/auth/*` など）、イジェクト非対応ルートの置き換え | `server/overrides/_app/` に手書きルート上書きモジュールを作成（ページは `routeComponentOverrides`） |
| 複数アプリで再利用する機能や独立した業務モジュールの追加 | アプリ固有ページとルート、または専用プラグインを作成（[プラグイン管理](plugin-management.md)） |

プラグインのルートを `client/routes.ts` や `server/routes/` に二重定義する（起動時に重複エラーになります）、アドホックなミドルウェアで包む、`node_modules/` を直接編集するといった方法は使わないでください。

## 上書きディレクトリ構成と生成ファイルの境界

| パス | 役割と管理主体 |
| --- | --- |
| `client/overrides/<package>/...` | プラグインからイジェクトしたクライアントページ |
| `server/overrides/<package>/...` | プラグインからイジェクトしたサーバー API ルート |
| `server/overrides/_app/...` | イジェクト対象外ルート向けの手書き API ルート上書き |
| `client/overrides/index.ts`、`server/overrides/index.ts` | **コマンドが自動生成する登録モジュール（手動編集禁止）** |

既定テンプレートでは、これら 2 つの生成モジュールがコンポジションルートに組み込まれています。

- `client/runtime.ts` が `client/overrides/index.js` を `defineAppRuntime({ routeComponentOverrides })` に渡します。
- `server/runtime.ts` が `server/overrides/index.js` を `defineAppRuntime({ apiRouteOverrides })` に渡します。

`plugin eject` はディスク上のコピー群を唯一の真実源として扱い、`client/overrides/index.ts` と `server/overrides/index.ts` を常に全体再生成します。

## イジェクト可能なユニットを探して取り出す

プラグイン名には短縮名（`users`、`agents` など）または完全なスコープ付きパッケージ名（`@nocobase/app-plugin-department` など）を指定できます。

```bash
# プラグインが公開するイジェクト対象（クライアントはルート名、サーバーは operationId）を一覧表示
pnpm nocobase plugin eject users --list

# ファイルを書き込まずに変更予定を確認
pnpm nocobase plugin eject users settingsUsers usersListUsers --dry-run

# ユニットを取り出して overrides/index.ts を再生成
pnpm nocobase plugin eject users settingsUsers usersListUsers
```

`package.json` の `nocobase.ejectable` を宣言しているプラグインだけがイジェクトに対応します（未宣言のパッケージは `EJECT_MANIFEST_MISSING` を返します）。このコマンドは `package.json` とソースファイルだけを読み取り、プラグインコードは実行しません。

イジェクト時に CLI は次の処理を行います。

1. 対象ソースを `client/overrides/<package>/...` または `server/overrides/<package>/...` にコピーします。
2. 1 行目にパッケージ名、バージョン、元ファイルパス、元ファイルの 12 桁 SHA-256 ハッシュ、ユニット名を記録した追跡ヘッダーを付与します。
   ```ts
   // Ejected from @nocobase/app-plugin-users@3.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: settingsUsers
   ```
3. プラグイン公開エントリーへの相対インポートをパッケージ指定子へ書き換え、共通キットやヘルパーが将来のプラグイン更新に追従できるようにします。
4. クライアント側のコピーにアプリ未解決の `#` インポートがある場合は警告を表示します。
5. `client/overrides/index.ts` や `server/overrides/index.ts` を再生成します。

## イジェクト済みコピーと手書き上書きの編集ルール

### イジェクト済みコピーのルール

- **1 行目のヘッダーを残す**：`--status`、`--check`、`--merged`、`--sync` は `// Ejected from ...` 行を読み取ります。削除や手動書換はしないでください。
- **公開エントリー経由で部品を再利用する**：変更は最小限にとどめ、プラグインの page-kit、フック、route-kit を公開サブパスからインポートし続けることでアップグレードの恩恵を保ちます。
- **クライアントページの翻訳**：既存プラグイン文言には `useTranslation('<package>')` を残し、アプリ独自の追加文言には `@nocobase/i18n/client` の `APP_NS` を使って `t('orders.phone', { ns: APP_NS })` のように呼び出します。`renderWithApp()` を使うテストでは `namespace` にプラグインパッケージ名を指定し、`application: { namespace: packageMetadata.name, resources: locales }` を渡します。
- **サーバールートの契約**：HTTP メソッド、パス、ミドルウェア順（認証と認可を `describeRoute()` と `apiValidator()` より前）を維持し、コピー内で別ルートを追加登録しないでください。入出力項目を増やす場合はプラグインの Zod スキーマを `.extend()` で拡張し、追加の DB 書き込みは同一トランザクション内で行います。サーバーでは `#` エイリアスが使えないため、アプリ共通コードは相対パスでインポートします。
- **ページと API を対で取り出す**：ページに新しい表示項目や入力項目を追加する場合は、対応するサーバールートもあわせてイジェクトします。

### イジェクト非対応ルートの手書き上書き

フレームワークのルート、キャッチオール配下の単一パス（`/api/auth/*` など）、またはイジェクト宣言を持たないプラグインルートを上書きする場合は、次の手順で行います。

1. `server/overrides/_app/` 配下にエンドポイントごと 1 つの `.ts` ファイルを置き、同一のメソッド、パス、インラインミドルウェアを持つ `defineApiRoutes()` をデフォルトエクスポートします。
2. `pnpm nocobase plugin eject --sync` を実行し、`server/overrides/index.ts` に登録します。

イジェクト非対応ページの差し替えには、`client/runtime.ts` で生成済みリストとあわせて `routeComponentOverrides` を指定します（[ページ、ルート、ナビゲーション](../client/pages-routes-and-navigation.md)）。

## 差分確認、同期、安全なアップグレード

### `plugin eject` コマンド一覧

| コマンド | 役割 |
| --- | --- |
| `pnpm nocobase plugin eject <plugin> --list` | イジェクト可能なクライアントページ、サーバールート、取り出し済み状態を表示 |
| `pnpm nocobase plugin eject <plugin> <unit...> [--dry-run]` | 指定ユニットをコピーして `overrides/index.ts` を更新 |
| `pnpm nocobase plugin eject --status` | 全コピーの記録バージョンと SHA-256 を導入済みプラグインと比較（`upstream-changed`、`source-missing`、`not-installed`、`malformed`、`upstream unchanged`） |
| `pnpm nocobase plugin eject <plugin> <unit...> --merged [--dry-run]` | 上流変更を手動マージしたあと、ヘッダーを導入済みバージョンとハッシュへ更新 |
| `pnpm nocobase plugin eject --check` | コピー、`overrides/index.ts`、導入済みプラグインに不整合があれば `EJECT_CHECK_FAILED` で失敗 |
| `pnpm nocobase plugin eject --sync [--dry-run]` | ディスク上のコピーと `server/overrides/_app/` から `client/overrides/index.ts` と `server/overrides/index.ts` を再生成 |
| `pnpm nocobase plugin eject <plugin> <unit...> --remove [--dry-run]` | ユニット登録を外し、他ユニットと共有していなければコピーを削除してプラグイン管理へ戻す |

### イジェクト済みコピーがある場合のアップグレード手順

イジェクトしたファイルはプラグイン更新時に自動追従しません。プラグインやテンプレートを更新したら（[本番ビルドとテンプレートのアップグレード](../engineering/build-and-upgrade.md)）、次の手順で整合を取ります。

1. アプリを起動する前に `pnpm nocobase plugin eject --status` を実行します。
2. `upstream-changed` と出た各コピーについて、1 行目に記載された `node_modules/<package>/<source>` と差分を比較し、アプリの独自変更を保ったまま上流の修正をマージします。
3. マージしたユニットごとに `pnpm nocobase plugin eject <plugin> <unit...> --merged` を実行します。
4. `pnpm nocobase plugin eject --check`、`pnpm typecheck`、テスト一式を実行して通過を確認します。

### 起動時チェックとテストのガード

- **起動時の整合エラー**：上流プラグインでルートが改名または削除された場合は `overrides nothing`（新ユニットをイジェクトして移行するか `--remove` で削除）、同じルートを二重上書きした場合は `is overridden twice` で起動が停止します。
- **標準の上書きテスト**：既定テンプレートには `tests/project/plugin-overrides.test.ts`（`--check` を実行）と `tests/server/plugin-route-overrides.test.ts`（全上書き API へ匿名リクエストを送り `401` を検証。意図的に公開するルートは `publicRoutes` に記載）が含まれています。
- **縮小ランタイムのテスト**：一部プラグインだけでサーバーを起動するテストでは、`tests/helpers/reduced-runtime.ts` の `runtimeWithoutPlugins()` を使って未導入プラグイン向けの上書きも除外します。
