---
title: テナントアプリの開発と対応
metaDescription: テナントごとに独立アプリを稼働させる NocoBase マルチテナント基盤向けに、マウントパス非依存設計、Platform SSO、安全なマイグレーション、マルチポータル構成、リリースパッケージ作成を解説します。
---

NocoBase のマルチテナントは**テナントごとに独立したアプリを稼働させる（app-per-tenant）**モデルを採用しています。テナントアプリは 1 つの独立した NocoBase 3 アプリとしてビルドおよび配布され、顧客ごとに専用インスタンスが開通されます。開発や対応を始める前に [マルチテナントの概要](overview.md) と [子アプリの開発とパッケージング](../apps/develop-sub-apps.md) を確認してください。

## テナントアプリとマルチテナントプラットフォームの関係

プラットフォーム側は `@nocobase/app-plugin-deployment`、`@nocobase/app-plugin-multi-app`、`@nocobase/app-plugin-identity-provider` を組み合わせてインスタンスとプラットフォーム認証を管理し、テナントアプリ側は `@nocobase/app-plugin-platform-sso`（および必要に応じて `@nocobase/app-plugin-multi-portal`）を統合します。

| 層 | プラットフォーム側の責務 | 各テナントインスタンス側の責務 |
| --- | --- | --- |
| 認証と権限 | プラットフォームアカウント、テナント管理者割り当て、OIDC クライアント資格情報、SSO スイッチ | ローカルユーザーテーブル、セッション、業務ロール、ページと操作の権限、データ範囲、ローカル復旧管理者 |
| 実行とデータ | バージョンパッケージ、デプロイノード、インスタンスライフサイクル、バックアップ、ポータルライセンス | 独立したデータベース、`storage/` ディレクトリ、実行時設定ストア、顧客の業務データすべて |
| 配布 | 不変の `dist.tar.gz` 受け入れ、テストテナント検証、テナント単位のアップグレード実行 | アプリコード、データベースマイグレーション、シード、任意のモジュール式ポータルパッケージ |

単一用途で `pnpm nocobase deploy` を使う一般的な子アプリ（[子アプリの開発とパッケージング](../apps/develop-sub-apps.md)）と比べ、テナントアプリは単一の不変リリースラインで多数の独立顧客インスタンスを支えます。そのためすべてのバージョンパッケージはマウントパス非依存であり、`NOCOBASE_TENANT_ID` を宣言し、アップグレード時に既存顧客データを壊さず、環境固有のシークレットやサンプルデータを含めないことが必須です。

## プロジェクト構成、マウントパス、`app.publicOrigin` の衛生管理

### Enterprise の `tenant` 機能から初期化する

利用権限を取得済みの `tenant` テンプレートでプロジェクトを作成するか、既存の Enterprise アプリで `tenant` 機能を有効化します。

```bash
# 方法 1：tenant テンプレートから直接プロジェクトを作成
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# 方法 2：既存の Enterprise プロジェクトで tenant を有効化
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

方法 2 を使う前に、`tenant` を含む Enterprise テンプレートのバージョンへアプリをアップグレードしてください。プレビューで競合が表示された場合は、競合をマージしてから `--apply` を実行します。

`tenant` には `sub-app` のプラットフォームログイン機能が含まれており、プラットフォームが発行するテナントライセンスも同期します。`NOCOBASE_TENANT_ID` とライセンス関連の変数は宣言済みのため、後述の手順に従って改めて宣言しないでください。アプリに既存の `NOCOBASE_TENANT_ID` の宣言がある場合も削除してください。削除しないと、宣言の重複によりアプリを起動できません。

テナントアプリ内でポータルをモジュール単位で販売する場合は、`tenant` を有効化した**あとで** `multi-portal` を有効化します（`pnpm app:enable multi-portal --apply`）。

### ルート、静的資産、コールバックを再配置可能に保つ

`pnpm build` は再配置可能な成果物を出力します。Vite は相対アセット URL（`./`、またはビルド時指定の `CDN_BASE_URL`）を生成し、サーバーはプラットフォームがインスタンス起動時に注入する `APP_BASE_PATH` と `APP_PUBLIC_ORIGIN` で配信します。

同じアーカイブがどのテナント用パスプレフィックスでも動作するよう、クライアントとサーバー全体でパス設計を守ってください。

- **`/main`、テナントスラッグ、単一ホスト URL をハードコードしない**：ルート定義、リンク、API 呼び出し、リダイレクト、サーバー側コールバックのすべてで固定パスを避けます。
- **クライアントのルートと URL**：ページルートはアプリルート相対（例：`/orders`、`/settings/storage`）で宣言し、HTTP 通信には `useApiClient()`（ポータル内は `usePortalApi()`）、実行時 URL には `@nocobase/app-client` の `resolveAppUrl()`、`public/` 配下の静的資産には `resolveAssetUrl()` を使います。
- **サーバーの外部リンクとコールバック**：生の HTTP ヘッダーや固定の `/main` ではなく、`app.config.get('app.publicOrigin')`（`APP_PUBLIC_ORIGIN`）と `app.config.get('app.publicBasePath')`（`APP_BASE_PATH`）から組み立てます。
- **クロスオリジン依存を避ける**：ブラウザー側でプラットフォームの Cookie に依存したり、プラットフォームドメインへ直接クロスオリジン API 呼び出しを行ったりしてはいけません。

### `NOCOBASE_TENANT_ID` と実行時変数の宣言

`pnpm build` は各セクションの `env` マッピングを `dist/variables.json` に、設定ルールを `dist/config-manifest.json` に出力します。

- **`NOCOBASE_TENANT_ID` を宣言する**：ローカル開発を妨げないよう `required: false` 付きでサーバー設定の `env` にマッピングします。マルチテナントプラットフォームはアップロード時に `NOCOBASE_TENANT_ID` の宣言を確認し、未宣言のバージョンからのテナント開通を拒否します。実行時に `NOCOBASE_TENANT_ID` が設定されていると、バックアップ CLI は PostgreSQL のバックアップと復元を対象テナントのスキーマに限定します。
- **シークレットと実行時データをソースとアーカイブから除外する**：`config.yml`、`.env`、`storage/`、稼働中インスタンスの認証情報をリポジトリや `dist.tar.gz` に入れないでください。`DB_*`、`SECRETS_KEYS`、`INITIAL_ADMIN_*`、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH`、`PLATFORM_*`、`NOCOBASE_TENANT_ID` は開通時にプラットフォームがインスタンスごとに注入します。

## Platform SSO、テナント内権限、ローカル復旧

### `@nocobase/app-plugin-platform-sso` を接続する

テナントアプリに `@nocobase/app-plugin-platform-sso` の 3 要素が登録されていることを確認します（`sub-app` プリセットでは既定で設定済みです）。

1. **サーバーとクライアントのプラグイン登録**：`server/plugins.ts` に `@nocobase/app-plugin-platform-sso/server` を、`client/plugins.ts` に `@nocobase/app-plugin-platform-sso/client` の `platformSso()` を登録し、ヘッダーの `app-switcher` にスタイルが当たるようプラグインの `client` ディレクトリをアプリの Tailwind スキャン対象へ含めます。
2. **プラットフォーム設定ファクトリー**：`server/config/index.ts` の `platform` セクションに `@nocobase/app-plugin-platform-sso/config` の `definePlatformConfig()` を登録します。`PLATFORM_URL` と `PLATFORM_SSO_*`（`ISSUER`、`IDENTITY_NAMESPACE`、`CLIENT_ID`、`CLIENT_SECRET`、`APP_ID`、`ACCOUNT_LINKING_MODE`）をマップし、安全なフィールド（`platform.url`、`platform.sso.enabled`、`platform.sso.providerId`、`platform.sso.appId`、`platform.sso.accountLinkingMode`）だけを公開してシークレットは一切送りません。
3. **ネイティブ認証へのマージ**：`platformAuthOptions(runtime, { admitSubject })`（または `@nocobase/app-plugin-platform-sso/server/host-auth` の `withPlatformAuth(localAuth, (runtime) => ({ admitSubject, admitLinkTarget }))`）をネイティブ認証設定にマージします。Better Auth の OAuth Proxy プラグインはコールバック直接登録と競合するため削除してください。

アカウントリンクモードは既定の `isolated`（`PLATFORM_SSO_ACCOUNT_LINKING_MODE=isolated`）を維持します。`(providerId, accountId)` と合成アドレス `sso.invalid` で紐づけるため、プラットフォーム側のプロフィール変更でローカルユーザーが乗っ取られません。`email` モードを明示採用する場合は、`@nocobase/app-plugin-authentication/server` の `authTransactionConnection()` 経由で参照する `admitLinkTarget(userId, subject)` を実装し、管理者や復旧アカウントへの紐づけを拒否してください。プロフィール項目でプラットフォームユーザーを識別してはいけません。

### プラットフォーム認証とテナント業務権限を分離する

Platform SSO が証明するのは「誰がサインインしたか」だけであり、テナント内の業務ロールは自動付与されません。

- テナント管理者の付与はプラットフォーム側のテナント管理者設定で制御されます。顧客従業員のアカウント、業務ロール、ページ権限、操作権限、データ範囲はすべて各テナントのデータベース内で管理します。
- すべての業務 API ルートにサーバー側の認証と `authz.guard(...)` や `authz.policy(...)` を個別に実装します。UI 上でメニューやボタンを隠すだけでは認可になりません。
- メールアドレス、ユーザー名、プラットフォームロールの一致を根拠にテナント管理権限を与えてはいけません。

### ローカル管理者による復旧と安全なサインアウトを維持する

プラットフォームが一時到達不能になった場合や SSO を無効化した場合でも、テナントは復旧できる必要があります。

- `<テナントベースパス>/login?auth=local` のローカルサインインを有効のまま保ち、テナントのローカル管理者が緊急ログインできるようにします。
- ローカルサインアウト後は `@nocobase/app-plugin-platform-sso/client` の `platformSignOutPath`（`/login?signedOut=1`）へ遷移させ、有効なプラットフォームセッションによる自動再ログインループを防ぎます。
- PKCE、ID トークン検証、HTTPS 証明書検証を弱めず、テナント側に非 HTTPS 許可スイッチを作らないでください（制御下の HTTP 許可はプラットフォーム側のみで設定します）。

詳細なトラブルシューティングと上書き可能な SSO ルートは [プラットフォーム統一ログイン（Platform SSO）](../apps/platform-sso.md) を参照してください。

## テナント単位のデータベースマイグレーションと安全なアップグレード

1 つのバージョンパッケージで多数の独立した顧客データベースを順次アップグレードするため、すべての変更は**新規テナント開通**と**既存の全サポートバージョンからのアップグレード**の両方で安全に完了する必要があります。基本規約は [マイグレーションとシード](../../app/database/migrations-and-seeds.md) を参照してください。

### 自動マイグレーションと前方互換のスキーマ進化

- **`main` 接続の起動時自動実行を維持する**：既定の `main` 接続は `schemaManagement: 'managed'`、かつ `migrations.autoRun: true` と `seeds.autoRun: true` が既定値です。これによりプラットフォームは開通時とバージョンアップ時に未適用タスクを自動実行します。
- **公開済みマイグレーションは不変とする**：一度アップロードしたバージョンに含まれるマイグレーションは、整形だけでも SHA-256 チェックサムが変わり既存テナントでチェックサム不整合を起こします。修正やデータ補完は必ず新しいタイムスタンプのマイグレーションを追加してください。
- **破壊的変更は拡張と縮小（expand-and-contract）で行う**：既存列の改名や構造変更では、まず NULL 許容の新列を追加してデータを補完し、コード移行後の別リリースで制約強化や旧列削除を行います。アプリコードの差し戻しでは実行済みマイグレーションは戻らないため、ロールバックはアップグレード前バックアップの復元に依存します。
- **マイグレーションを自己完結させる**：実行時のモデル定義や動的レジストリーをインポートせず、Collection Builder でスキーマ操作を明示記述します。

### べき等なシードと本番環境からのサンプルデータ除外

- **通常シードには動作必須のレコードのみ**：システム辞書や必須ルールなど不可欠な初期データだけを通常シードに置き、既存キーを確認してから挿入してテナント管理者の編集を上書きしないようにします。
- **デモ用データは `sample: true` で分離する**：ローカル確認や営業デモ向けのサンプルシードには必ず `sample: true` を付けます。

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010001_demo_records',
  sample: true,
  async run(context) {
    // app.sampleData または APP_SAMPLE_DATA が true のときのみ実行
  },
});
```

本番環境とプラットフォーム管理テナントでは `app.sampleData`（`APP_SAMPLE_DATA`）を未設定または `false` に保ち、顧客環境へデモ行が入らないようにします。

### データベースドライバー、スキーマ分離、バックアップ互換性

- **対応ドライバーを `dependencies` に昇格する**：プラットフォームはバージョンパッケージに同梱されたドライバーからデータベース方言を選択できます（`GET /deployment/versions/{id}/setup`）。対応する公式ドライバーはビルド前に `devDependencies` から `dependencies` へ移してください（`pnpm build` がオフラインで検証します）。
- **テナントスキーマ分離を守る**：PostgreSQL や KingbaseES で `NOCOBASE_TENANT_ID` を使う場合、テーブル、ビュー、パーティション、制約をすべて設定済みスキーマ内に収め、他スキーマへの参照を避けます。
- **バックアップ機能を確認する**：PostgreSQL や KingbaseES の有効化、バックアップ、復元の前に App Host は `node dist/cli/index.js backup capabilities --json` を実行し、`schemaBackup: true` と `schemaRestore: true` を要求します。`@nocobase/app-cli`、`@nocobase/app-server`、`@nocobase/backup` は揃えて更新してください。

## 任意：テナントアプリ内でのマルチポータル構成

顧客ごとに業務モジュールを個別ライセンスしたい場合（例：設備管理と試薬管理を顧客ごとに選択）、`@nocobase/app-plugin-multi-portal` で各モジュールをポータルとして構成します。

1. `sub-app` を有効化したプロジェクトで `pnpm app:enable multi-portal --apply` を実行し、各モジュールを `packages/app-portal-<name>/` として作成し、`package.json` に `nocobase.portal` メタデータを宣言します。
2. サーバー側で `defaultInstalled: false` として登録し、ページは `definePortalRoutes()`、API は `/api/portals/<key>` 配下の `definePortalApiRoutes()` で定義し、`database: { connections: { main: {} } }` を使います。
3. 別ポータルのテーブルやサービスに依存する場合は登録時に `dependencies` を明記し、すべてのポータルディレクトリをアプリの Tailwind スキャン対象へ含めます。
4. すべてのポータルパッケージをアプリルートの実行時 `dependencies` に保ちます。インポート時に `@nocobase/app-plugin-deployment` が `nocobase.portal` を持つルート実行時依存を走査し（`artifact.portalPackages`）、プラットフォームの **Portal catalog** へ自動登録します。

これにより、アプリを再ビルドせずにプラットフォーム側からポータルの表示情報編集、よく使う組み合わせの作成、テナントごとのポータル付与と取り消しを行えます。ポータル実装の詳細は [ポータルの開発](../multi-portal/develop-a-portal.md) を参照してください。

## リリースアーカイブのパッケージングと公開

内容を変更してビルドする前に `package.json` の `version` を上げます（ビルドメタデータなしの厳密な SemVer）。プラットフォーム上のバージョンは不変のため、同じバージョン番号で異なる内容を再アップロードすると失敗します。

テナントアプリのルートで、デプロイノードの OS、CPU アーキテクチャ、libc、Node.js メジャーバージョンに合わせてビルドします（例：Linux x64、Node.js 24）。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

プロジェクトにポータルアーカイブ検証スクリプト（`check:portal-archive` など）がある場合はアップロード前に実行します。

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

生成される `storage/exports/dist.tar.gz` には `dist/`（本番 `dist/node_modules`、`dist/variables.json`、`dist/config-manifest.json` を含む）、`config.example.yml`、任意の Docker ファイルが含まれ、実行時設定、データベース、ストレージデータは含まれません。

プラットフォームへの送信方法は 2 通りです。

- **手動アップロード**：プラットフォームの **Apps & versions → Upload version package** から送信します。
- **CI からの自動プッシュ**：**System settings → API keys** で対象アプリ向けのキーを発行し、`x-api-key` とタイムスタンプ付き UUID の `Idempotency-Key` を付けて `POST <プラットフォーム URL>/api/deployment/artifacts/import` へ送信します。

送信直後のバージョンは **Testing** 状態になります。まず **Test** テナントを開通またはアップグレードして動作を確認し、問題なければ **Release to production tenants** で本番テナントへ公開します。アップロード手順、CI プッシュ例、ポータルカタログ管理、テナント展開は [テナントアプリバージョンの公開](publish-versions.md) と [テナントの開通、管理、アップグレード](tenant-lifecycle.md) を参照してください。一般的なビルドオプション（`CDN_BASE_URL` や `dist retarget` を含む）は [ビルド、デプロイ、アップグレード](../../app/engineering/build-and-upgrade.md) を参照してください。

## リリース前のローカル検証チェックリスト

新しいバージョンパッケージをプラットフォームへ送る前に、ローカルで次を確認します。

1. **静的チェックとテスト**：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm nocobase config check --no-connect`、`pnpm nocobase authorization check`（定義されていれば `pnpm openapi:check` も）を実行し、エラーがないことを確認します。
2. **アーカイブとマニフェスト確認**：`pnpm build --target <プラットフォーム> --node-version 24 --tar` を実行し、`tar -tzf storage/exports/dist.tar.gz` に `.env`、`config.yml`、`storage/` が混入していないこと、`dist/variables.json` に `NOCOBASE_TENANT_ID` があること、`dist/package.json` の `dependencies` に必要なデータベースドライバーがあること、および PostgreSQL や KingbaseES 向けに `node dist/cli/index.js backup capabilities --json` が通ることを確認します。
3. **マルチポータル確認（使用時）**：各ポータルが `nocobase.portal` を宣言し実行時 `dependencies` に含まれることを確認し、用意されていれば `pnpm check:portal-archive storage/exports/dist.tar.gz` を実行し、未インストールポータルの `/api/portals/<key>/*` が `404` を返すことを確認します。
4. **既定以外のベースパス確認**：`/tenant-preview` などの既定以外の `APP_BASE_PATH` と `APP_PUBLIC_ORIGIN` でビルド済みサーバーを起動し、`GET <APP_BASE_PATH>/api/healthz` が `ok: true` を返し、画面表示、リロード、静的資産、API、WebSocket が `/main` 前提なしで動作することを確認します。
5. **新規およびアップグレードのマイグレーション演習**：空データベースと前バージョンデータベースの複製双方で `pnpm nocobase db apply` を実行し、チェックサム不整合がないこと、顧客の既存設定やデータが保持されること、`APP_SAMPLE_DATA` 未設定時にデモデータが投入されないことを確認します。
6. **認証と権限境界の確認**：`<APP_BASE_PATH>/login?auth=local` でのローカル復旧ログイン、`/login?signedOut=1` へのサインアウト（自動再ログインなし）、匿名 `401`、無権限 `403` を確認します。プラットフォームへアップロードしたあとは、本番リリース前に **Test** テナントで実際の Platform SSO ログイン、アプリ切替、ポータル認可を検証してください。
