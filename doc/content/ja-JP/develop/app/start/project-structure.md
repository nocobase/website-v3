---
title: プロジェクト構成
metaDescription: "業務アプリ開発の視点から NocoBase 3 のディレクトリ構成を整理します。業務コード、テンプレート骨格、自動生成物と実行データの区別、ページや API、サービス、設定、テストの配置と登録エントリ、HMR や自動再起動、検証コマンド、依存パッケージ配置とインポート規約を解説します。"
---

NocoBase 3 アプリを作成して初期化すると、そのまま編集できるフロントエンドとバックエンド一体のソースプロジェクトが手に入ります。最初からテンプレートの内部実装をすべて読み通す必要はありません。**業務コードをどこに書き、どうアプリへ接続し、変更後にどう起動して検証するか**を押さえれば、すぐに機能開発を始められます。

> [!NOTE]
> テンプレートはバージョンとともに進化し、アプリごとに有効化されているプラグイン構成も異なります。人が読むときも Agent がコードを編集するときも、**現在のリポジトリにある実際の `package.json`、`client/plugins.ts`、`server/plugins.ts`、`server/config/index.ts`、`.agents/skills/` を一次情報源**として扱ってください。

## プロジェクトディレクトリを把握する

### トップレベルディレクトリの全体像

既定テンプレート `@nocobase/app-template-default` を例にすると、作成と初期化が完了したルートディレクトリは次の構成になります（プロフェッショナル版やエンタープライズ版では対応するプリインストールプラグインとドライバーが加わりますが、ディレクトリ規約は同一です）。

```text
my-app/
├── client/                # React フロントエンドソース（ページ、コンポーネント、ルート、多言語）
├── server/                # Node.js / Hono サーバーソース（API、サービス、設定定義）
├── database/              # 接続ごとのマイグレーションとシード（既定接続は main）
├── cli/                   # CLI プラグイン登録（必要に応じて cli/commands/ を作成）
├── tests/                 # 自動テストとテストヘルパー
├── public/                # 静的アセット（画像やアイコンなど、そのまま配信）
├── ai/                    # アプリ CLI に同梱して配布する業務 Skill
├── scripts/               # ビルドと UI 規約チェック用スクリプト
├── AGENTS.md              # Coding Agent が起動時に自動参照するプロジェクト規約インデックス
├── .agents/
│   ├── rules/             # プロジェクト独自で保守する詳細ルール（Git 管理対象）
│   └── skills/            # 依存パッケージから自動同期される公式 Skills（生成物のため編集不可）
├── config.example.yml     # Git にコミット可能な設定サンプル（実シークレットは含めない）
├── config.yml             # ローカル環境設定とシークレット（初期化時に生成、Git 管理外）
├── components.json        # shadcn コンポーネントライブラリ設定
├── package.json           # 依存関係、スクリプト、# サブパスインポート、nocobase メタデータ
├── pnpm-lock.yaml         # 固定された依存バージョン（Git 管理対象）
├── storage/               # 実行データ（アップロードファイル、ログ、ローカル DB ファイルなど）
├── dist/                  # pnpm build で生成される本番ビルド成果物
└── node_modules/          # インストール済み依存パッケージ
```

`shared/`（クライアントとサーバーで共有する権限定数や純粋な型定義）、`server/services/`（独立した業務サービス）、`cli/commands/`（アプリ固有のローカル CLI コマンド）、`packages/`（ローカルワークスペースパッケージ）はいずれも**必要になったときに作成**すればよく、空ディレクトリを先に作っておく必要はありません。

### 業務エリア、テンプレート骨格、自動生成物

プロジェクトを開いたら、まずすべてのディレクトリを「編集してよいか、どう扱うか」で 3 種類に分けて捉えます。

| 区分 | 主なディレクトリとファイル | アプリ開発時の扱い方 |
| --- | --- | --- |
| **日常の業務エリア** | `database/main/{migrations,seeds}/`、`server/{routes,providers,services,config,locales}/`、`client/{pages,components,hooks,locales}/`、`client/routes.ts`、`client/config/settings-menu.ts`、`shared/`、`tests/` | **業務コードの大半をここに書きます**。自由に追加、変更、削除でき、フレームワークのアップグレードとも疎結合に保てます |
| **テンプレート骨格エリア** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`、`server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`、`scripts/`、`vite.config.ts`、`tsconfig*.json` | アプリ自身のソースなので本当に必要な場合は**編集可能**です。ただしテンプレート更新時の手動マージ競合を避けるため、まずは標準拡張ポイント（ルートの `navigation`、`settings-menu.ts`、`plugin eject`）を優先してください。変更した場合はコメントと `.agents/rules/` に理由を残します |
| **自動生成物と実行データ** | `database/<conn>/collections/`、`.agents/skills/`、`client/overrides/index.ts`、`server/overrides/index.ts`、`client/locales/system/`、`node_modules/`、`dist/`、`config.yml`、`storage/` | **自動生成物は絶対に手動編集しないでください**。コマンドで上書きされたりチェックが失敗したりします。`database/<conn>/collections/` は `db apply` / `collections generate` が保守する読み取り専用スナップショットなので、スキーマ変更は必ず新規マイグレーションで行います。`storage/`、ローカル SQLite ファイル、`config.yml` は実行データとシークレットであり、**キャッシュ感覚で削除しないでください** |

> [!NOTE]
> `client/components/ui/` には shadcn 規約でコマンド導入した基本コンポーネントを置き、直接の手修正は避けます。アプリ独自の再利用コンポーネントは `client/components/` に配置してください。プラグインやシステムの文言を変更したい場合は `client/locales/system/` を編集せず、`client/locales/en-US.ts` や `zh-CN.ts` で該当キーを上書きします。

## 機能を実装するときコードはどこに書くか

画面を持つ一般的な業務機能では、作業の 80% が次の **5 つのコア配置**に収まります。

1. **テーブル作成マイグレーション**：`database/main/migrations/`
2. **業務 API**：`server/routes/` → `server/routes/index.ts` に登録
3. **権限とサービス**：`server/providers/` → `server/providers/index.ts` に登録
4. **フロントエンドページとメニュー**：`client/pages/<feature>/` → `client/routes.ts` に登録
5. **UI および権限の多言語文言**：`client/locales/` と `server/locales/`

### 開発タスク別のディレクトリと登録エントリ

**ページ、ルート、サービスのファイルを新規作成しただけでは有効になりません**。必ず対応する登録エントリへ接続します。

| 実装したい内容 | コードの配置先 | アプリへの登録方法 |
| --- | --- | --- |
| テーブルの新規作成や変更 | `database/main/migrations/` | タイムスタンプ付きで命名し、`pnpm nocobase db apply` で順次適用 |
| 初期データやデモ用データの用意 | `database/main/seeds/` | 通常シードは `db apply` で実行、`sample: true` のサンプルデータは `db sample` で投入 |
| クライアントとサーバーで共有する権限キーと定数 | 必要に応じて `shared/` を作成 | `server/` と `client/` の双方から直接インポート |
| HTTP / API エンドポイントの追加 | `server/routes/` | `server/routes/index.ts` のエクスポート配列に追加 |
| 権限カタログ、業務サービス、定期ジョブの登録 | `server/providers/`（純粋ロジックは `server/services/` も可） | `server/providers/index.ts` のエクスポート配列に追加 |
| 業務設定項目と環境変数マッピングの追加 | `server/config/` | `server/config/index.ts` の `defaultAppConfigs` に登録 |
| 業務ページとナビゲーションメニューの追加 | `client/pages/<feature>/` | `client/routes.ts` の `defineAppRoutes` に追加 |
| システム設定や個人設定メニューの構成 | `client/config/settings-menu.ts` | `systemSettingsMenu` または `personalSettingsMenu` をエクスポート |
| プラグインの特定ページや API の局所カスタマイズ | `client/overrides/`、`server/overrides/` | `pnpm nocobase plugin eject` を実行してファイルと `index.ts` を自動生成 |
| 多言語文言の追加や対応言語の追加 | `client/locales/`、`server/locales/` | 対象言語ファイルにキーを追加。新言語追加時は両側の `locales/index.ts` にも登録 |
| アプリ専用のローカル CLI コマンド追加 | 必要に応じて `cli/commands/` を作成 | `pnpm nocobase` 実行時に自動検出 |
| 画像やアイコンなどの静的ファイル追加 | `public/` | ページやスタイルから直接参照 |

### ページ、API、サービス、プラグインをアプリへ接続する

最も使用頻度の高い 3 つの登録エントリの最小構成は次のとおりです（**必ず既存エントリの末尾に追加し、ファイル全体を上書きしないでください**）。

```ts
// 1. server/routes/index.ts — アプリルートを追加（テンプレート既定の manifest などは保持）
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
export default routes;
```

```ts
// 2. server/providers/index.ts — ServiceProvider を追加（テンプレート既定のエントリは保持）
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
export default serviceProviders;
```

```ts
// 3. client/routes.ts — defineAppRoutes([...]) の末尾に追加（ホーム、認証、設定シェルルートは保持）
{
  name: 'customers',
  path: '/customers',
  auth: 'required',
  authz: CUSTOMERS_PAGE,
  navigation: { title: 'navigation.customers', icon: Building2 },
  componentLoader: () => import('./pages/customers/index.js'),
}
```

ディレクトリ構成の補足ルールを 2 点押さえておきます。

- **ページの粒度**：子ルートを持たない単一ページは 1 ファイルでも構いません。ダイアログやドロワーの子ルートや、そのページ専用のサブコンポーネントがある場合は `client/pages/<feature>/index.tsx` のディレクトリ構成にして専用コードを閉じ込め、複数モジュールで共有するものだけを `client/components/` へ置きます。`client/extensions/` に配置された UI ソースもアプリから直接インポートできます。
- **プラグインの組み込み**：有効なプラグインは `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` に登録されます（配列の順序が寄与の優先順位になります）。日常の有効化や無効化は `pnpm nocobase plugin register` / `unregister` を使い、3 つのマニフェストを手動編集しないでください。

### テストディレクトリとテストケースの配置

すべてのテストはルートの `tests/` 配下に集約し、**`*.test.ts` を業務ソースファイルの隣に混在させないでください**。

| ディレクトリ | テスト対象 |
| --- | --- |
| `tests/database/` | マイグレーションの適用とロールバック（`describeMigration`）および DB 制約 |
| `tests/server/` | サーバー API、業務ルール、冪等書き込み、権限マトリクス（`createAppTest`） |
| `tests/client/` | 画面インタラクション、権限に応じたボタン表示切替、エラー状態（`renderWithApp`） |
| `tests/project/` | プロジェクトレベルのガード（`AGENTS.md` インデックス検証やプラグイン上書き整合性など） |
| `tests/playwright/` | ブラウザー E2E テスト（必要に応じて追加） |
| `tests/fixtures/`、`tests/helpers/`、`tests/setup/` | 共通テストデータ、ヘルパー関数、テスト環境セットアップ |

## ローカル開発と日常サイクル

### 開発サーバーの起動と主なデバッグモード

アプリルートで `pnpm dev` を実行します。

```bash
pnpm dev
```

通常のフルスタック開発モードでは Hono サーバーが Vite をリバースプロキシします（既定の入口ポートは `13000`、使用中なら自動加算、既定のマウントパスは `/main/`）。**アクセス先や共有する URL は、必ずターミナルに表示された `Local:` のアドレスを基準にしてください**。

コード変更時の自動更新と再起動は次のとおり動作するため、通常は手動で何度も再起動する必要はありません。

| 変更した箇所 | `pnpm dev` の挙動 |
| --- | --- |
| `client/` のページ、コンポーネント、多言語文言 | Vite の HMR によりブラウザーへ即時反映 |
| `server/` のサーバーコードまたは `config.yml` | ローカルバックエンドのみ自動再起動。外側の入口ポートは維持（新規接続は最大 30 秒待機） |
| `.env` または `.env.local` | `pnpm dev` 全体を再起動し、環境変数とポートを再読み込み（新しい `Local:` URL を確認） |
| `package.json` または `pnpm-lock.yaml` | インストール完了後の静寂を数秒待ってからローカルバックエンドを 1 回自動再起動 |
| `database/main/migrations/` の新規マイグレーション | 既定接続 `main` に対して起動および再起動時に自動適用。必要に応じて `pnpm nocobase db apply` も単独実行可能 |

主なデバッグパターンと停止時の注意事項は次のとおりです。

- **同一ディレクトリでの単一インスタンス制限**：同じアプリルートで起動できる `pnpm dev` は 1 つだけです。重複起動はロック保護によって拒否されます。
- **LAN 内やスマートフォン実機での確認**：既定では `127.0.0.1` のみにバインドされます。LAN 公開時は待ち受けアドレスを明示的に開放し、`app.publicOrigin`（または `APP_PUBLIC_ORIGIN`）にブラウザーで実際に開く `プロトコル + ホスト + ポート`（`/main` は含めない。含めるとログイン時に `403 INVALID_ORIGIN` が発生）を設定します。
  ```bash
  APP_VITE_DEV_HOST=0.0.0.0 APP_SERVER_HOST=0.0.0.0 pnpm dev
  ```
- **リモートの検証バックエンドへ接続してフロントエンドを調整**：`PROXY_TARGET_URL` には**リモートアプリのマウントベースパスまで含める必要があります**（`/api` は含めない）。このモードではローカルの Hono サーバーを起動せず、Vite が直接ローカル入口になります（既定ポート `5173`。LAN 公開は `APP_VITE_DEV_HOST=0.0.0.0` のみ指定）。
  ```bash
  PROXY_TARGET_URL=https://staging.example.com/main pnpm dev
  ```
- **ローカルサンプルデータの読み込み**：`APP_SAMPLE_DATA=true pnpm dev` で起動するか、データベース準備後に `pnpm nocobase db sample` を単独実行します。
- **開発サーバーを安全に停止する**：フォアグラウンドでは `Ctrl+C` を使います。バックグラウンドプロセスの場合は現在のアプリディレクトリに属することが明確な PID だけに終了シグナルを送り、同一マシン上の別サービスやランナーを誤停止する恐れがあるため **`pkill -f` や `killall` は絶対に使わないでください**。

### 日常でよく使うコマンド

`pnpm dev`、`build`、`start` および品質スクリプト以外の管理と検証コマンドは、すべて `pnpm nocobase <topic> <command>` で実行します（**グローバルの `nocobase` を直接実行しないでください**。また `pnpm nocobase` の実行に **`pnpm dev` の起動は不要**です）。変更内容ごとの即座の検証コマンドを対応表で確認できます。

| 行った変更 | 実行するコマンド | 合格の目安 |
| --- | --- | --- |
| マイグレーションやシードの追加、修正 | `pnpm nocobase db apply`（未マージブランチのやり直しは `db redo`、サンプル投入は `db sample`） | 終了コード `0`、未適用バッチがすべて `completed` |
| `config.yml` または `server/config/` の変更 | `pnpm nocobase config check` / `config get <path> --explain` | 必須項目の欠落や意図しない環境変数による上書き（`shadowed`）がない |
| `package.json` 依存関係の追加、削除、移動 | `pnpm check:packages` | 終了コード `0`、フロントエンドとバックエンドの依存配置が適切 |
| API ルートやスキーマの追加、変更 | `pnpm nocobase openapi check` | 終了コード `0`、すべてのルートに完全な宣言がある |
| 権限カタログやルートガードの追加、変更 | `pnpm nocobase authorization check` | 終了コード `0`、権限カタログとページおよび API ガードが整合 |
| クライアントやサーバーの多言語ファイル変更 | `pnpm nocobase locales check` | 終了コード `0`、クライアントとサーバーの対応言語リストが一致 |
| プラグイン上書きファイルの eject または更新 | `pnpm nocobase plugin eject --check` / `--status` | 上書きディレクトリと `overrides/index.ts` が一致 |
| 業務コード修正後のローカル確認 | `pnpm test` / `pnpm lint` / `pnpm typecheck`（自動整形は `pnpm fix`） | 対象テストおよび Oxlint と UI 規約チェックが通過 |
| マージや納品前の一括品質ゲート | `pnpm check` | 依存配置、OpenAPI、Lint、フォーマット、型、全テスト、ビルドを順次通過 |
| 利用可能な全コマンドと引数の確認 | `pnpm nocobase commands --json` | アプリおよび全プラグインのコマンド一覧を JSON で出力 |

## 依存関係、インポート、拡張の規約

### サードパーティパッケージのインストール：dependencies と devDependencies

フロントエンドコードはビルド時に Vite によってすべてバンドルされる一方、**サーバー、データベース、CLI のコードはバンドルされません**。`pnpm build` は `package.json` の `dependencies` をそのまま参照して `dist/package.json` を生成するため、パッケージは必ず実行環境に応じて配置します。

| 配置先 | 対象範囲 | 代表例 |
| --- | --- | --- |
| **`dependencies`** | `server/`、`database/`、`cli/` から実行時に直接 `import` するパッケージ、登録して有効化したプラグイン、`@nocobase/db` と使用中のデータベースドライバー、`@nocobase/i18n` | `@nocobase/app-server`、`hono`、`zod`、有効化済みプラグイン、使用中の DB ドライバー |
| **`devDependencies`** | `client/` のみで使用するフロントエンドライブラリ、`import type` のみのパッケージ、ビルドや Lint やテストツール、**プリインストール済みだが未登録のプラグイン**および未使用のデータベースドライバー | `react`、`lucide-react`、`@tanstack/react-table`、`vitest`、`oxlint`、未登録の任意プラグイン |

> [!WARNING]
> `shadcn` などの CLI でフロントエンドコンポーネントを追加すると、既定で新規パッケージが `dependencies` に入ることがあります。追加後に純粋なフロントエンド依存を `devDependencies` へ戻し（`@nocobase/i18n` は `dependencies` に残す）、`pnpm check:packages` で検証してください。

### プラグインの有効化とローカルワークスペースパッケージ

- **プリインストールプラグインの有効化**：アプリテンプレートは `devDependencies` に複数の任意プラグイン（ナレッジベース、テーブルビュー、テンプレート印刷など）をプリインストールしています。有効化する際は `pnpm nocobase plugin register <短縮名>` を実行すると、依存の配置替え、クライアント、サーバー、CLI の 3 箇所の登録更新、`.agents/skills/` の同期が自動で行われます。一時停止は `plugin unregister <短縮名>`、完全アンインストールは `plugin remove <短縮名>` を使います。
- **ローカルワークスペースパッケージへの拡張**：新規作成した単一アプリのルートには `pnpm-workspace.yaml` がありません。複数モジュールで共有するローカルパッケージ、アプリ内プライベートプラグイン、独立した UI アセットを保守したくなったら、ルートに**必要に応じて `packages/` ディレクトリと `pnpm-workspace.yaml`**（`packages: ['packages/*']` を宣言）を作成し、標準の pnpm workspace として管理できます。

### インポートパスとファイル命名の規約

- **フロントエンドのサブパスインポート**：テンプレートは標準の `package.json#imports` として `#components/*`、`#components/data-table`、`#hooks/*`、`#lib/*`、`#extensions/*`、`#pages/*` を提供しています。**`@/` エイリアスや TypeScript の `paths` は使用しません**。
- **サーバーの相対パス**：`server/` と `database/` には `#` エイリアスがなく、ファイル間のインポートには必ず相対パスを使用します。
- **ESM では `.js` 拡張子が必須**：プロジェクトは `"type": "module"` を有効にしているため、元ファイルが `.ts` でも `.tsx` でも相対パスインポートには `.js` 拡張子を付けてください（例：`import('./pages/customers/index.js')`）。

## 次のステップ

- テーブル作成から画面、CLI と MCP、テストまで一気通貫のサンプルを追う：[最初の機能を開発する](first-feature.md)
- 本番運用でつまずきやすいポイントと安全ラインを確認する：[ベストプラクティス](project-structure.md)
- `AGENTS.md`、ライブ契約チェック、品質ゲートを活かした協働手法を学ぶ：[Agent との協働開発](project-structure.md)
