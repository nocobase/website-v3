---
title: ポータル開発リファレンス
metaDescription: ポータルのマニフェスト、生成コマンドのオプション、プラグインの公開 API、HTTP エンドポイントとエラーコードを確認できます。
---

## ポータルのマニフェスト

ポータル情報はポータルパッケージの `package.json` の `nocobase` フィールドに記述します。アプリの起動時に検証されます。

| フィールド | 説明 |
| --- | --- |
| `name` | パッケージ名（例：`@nocobase/app-portal-inventory`）。ポータル ID、翻訳の名前空間、権限のスコープとして使われます。 |
| `nocobase.title` | 空でない名前。文字列または `{ "en-US": "Inventory", "zh-CN": "库存" }` のような言語別のオブジェクトで指定します。 |
| `nocobase.description` | 名前と同じ形式の説明。空でも構いません。 |
| `nocobase.portal.key` | `/portals/<key>` の末尾。省略すると、パッケージ名からスコープと `app-portal-` 接頭辞を除いた値になります。 |
| `nocobase.portal.icon` | 指定できるアイコンは `FlaskConical`、`ShieldAlert`、`Monitor`、`ClipboardCheck`、`Leaf`、`Package`、`Warehouse`、`Bot`、`LayoutGrid`、`ShoppingCart`、`Users`、`Boxes` です。 |
| `nocobase.portal.tone` | テーマの `--chart-<tone>` に対応する配色。1～5 の整数です。 |

- `key` はアプリ内で一意とし、小文字で始め、小文字・数字・単独のハイフンで 40 文字以内にします。公開後に変更すると既存リンクが切れます。付与済みの権限には影響しません。
- 名前と説明は現在の言語、英語の順に取得します。名前はさらにパッケージ名にフォールバックします。説明がどちらの言語にもない場合は非表示です。
- ポータル管理、マイポータル、切り替えメニュー、ロール編集画面でこの名前と説明が使われます。

## 生成コマンドのオプション

アプリのルートで `pnpm create @nocobase/portal@beta <name> [options]` を実行します。`<name>` からパッケージ名 `@nocobase/app-portal-<name>` が決まります。

| オプション | 説明 |
| --- | --- |
| `--title <locale=text>` | 名前。言語ごとに 1 回指定します。言語指定のない値は英語です。省略時は `<name>` から英語名が生成されます。 |
| `--description <locale=text>` | 名前と同じ形式の説明。空でも構いません。 |
| `--key <key>` | ポータル URL の末尾。マニフェストの `key` と同じ規則です。 |
| `--icon <name>` | アイコン。既定値は `LayoutGrid` です。 |
| `--tone <1-5>` | 配色。既定値は `1` です。 |
| `--dry-run --json` | ファイルを書き込まず結果をプレビューします。最終的なマニフェストの項目は `result.nocobase` に表示されます。 |
| `--no-install` | ソースのみ生成し、依存関係はインストールせず、続けて実行するコマンドを表示します。 |

- 対応言語は `en-US`、`zh-CN`、`zh-TW`、`ja-JP`、`de-DE`、`es-ES`、`fr-FR`、`pt-BR`、`vi-VN`、`id-ID` です。
- 最初の `=` が言語とテキストの区切りです。英語の値に `=` を含めるには `en-US=A=B` と書きます。
- 名前には空でない 1 行の文字列を使います。同一オプション内の言語重複、未対応言語、使用済みのキー、不正な引数は書き込み前にエラーになります。
- 既存ディレクトリは上書きされません。サービスの起動やデータベースの変更も行われません。

## client/routes

`@nocobase/app-plugin-multi-portal/client/routes` からインポートします。

| 名前 | 説明 |
| --- | --- |
| `definePortalRoutes({ manifest, layout?, routes })` | ポータルのページを宣言し、戻り値をクライアントプラグインの `routes` に渡します。引数とルートの項目は以下を参照してください。 |
| `placePortalActions(manifest, resources)` | 業務リソースをロールの**マルチポータル**タブに表示します。クライアントプラグインの `serviceProviders` に追加します。サーバー側は `placeActions` です。 |

### definePortalRoutes

| 引数 | 説明 |
| --- | --- |
| `manifest` | ポータルの `package.json`。 |
| `layout` | レイアウトを遅延読み込みする関数（例：`() => import('./layout.js')`）。省略時はプラグインの `PortalLayout` を使用します。 |
| `routes` | ポータルのページルート。 |

生成されるルートは `/portals/<key>` で、各ページはその子ルートです。ポータルに入りページを開く条件は[ページの権限](develop-a-portal.md#ページの権限)を参照してください。

### ルートのフィールド

| フィールド | 説明 |
| --- | --- |
| `name` | ポータル内で一意のページ名。英字、数字、`.`、`_`、`-` を使用できます。`portal` は予約名です。既定の権限キーにもなります。 |
| `path` | トップレベルではポータル、子ページでは親ページからの相対パス。`''`（ホーム）は 1 つだけ指定でき、子を持てません。 |
| `componentLoader` | ページコンポーネントをデフォルトエクスポートするモジュールの遅延ローダー。 |
| `navigation` | `{ title, icon?, order? }` を指定するとポータルのメニューに表示されます。`title` は翻訳キー、`icon` は `lucide-react` のコンポーネント、`order` は同階層の順序です。アプリのメニューには入りません。 |
| `breadcrumb.title` | ヘッダーのタイトルの翻訳キー。`navigation.title` がなければ権限項目の表示名にも使います。 |
| `group` | 権限キー。同じ `group` のページは権限項目を共有します。 |
| `access: 'own'` | 子ページを独立した権限項目にします。省略時は親の権限を継承します。 |
| `authz` | 既定のチェックを置き換え、権限設定では項目を表示しません。`'skip'` はポータルに入れる人にこのページを許可します。 |
| `presentation` | ページの表示方法。`defineAppRoutes` と同じです。 |
| `children` | 子ページの配列。 |

- `name`、`path`、`componentLoader`、`navigation`、`breadcrumb`、`presentation`、`children` は `defineAppRoutes` と同じです。ポータルのページはログイン必須で、`auth` は宣言できません。
- パスは `/` で開始できず、`..`、`?query`、`#`、`*` を含められません。ページに `parent`、`layout`、`auth` は指定できません。
- メニューはパラメーターを含まないパスを開きます。例えば `stock/:warehouse?` のリンク先は `stock` です。
- 任意パラメーターには `?` を付けます。`stock/:warehouse?` は `stock/:warehouse` と `stock` の両方を登録します。任意パラメーターが複数あり値が 1 つなら、一番左のパラメーターに割り当てられます。
- 子ページを開くには、そのページ自身とすべての上位ページの権限が必要です。
- 公開後に `name` や `group` を変えると対応する既存の権限が無効になります。`module` は非推奨です。同じ値の `group` に置き換えれば既存の権限を維持できます。

## client/layout

`@nocobase/app-plugin-multi-portal/client/layout` からインポートします。

### PortalLayout のプロパティ

| プロパティ | 説明 |
| --- | --- |
| `logo` | ポータルのロゴ。サイドバー上部、またはサイドバーがない場合はヘッダーに表示します。 |
| `navigation` | メニューの位置。`'sidebar'`（既定）はデスクトップでは折りたたみ、モバイルではドロワーに対応します。`'top'` はヘッダーの横ナビゲーションです。項目はルートの `navigation` から生成します。 |
| `sidebar` | 生成メニューを置き換えるサイドバー項目 `{ path, title, icon?, end? }`。 |
| `topNav` | ヘッダーの横ナビゲーションをカスタマイズします。項目の形式は `sidebar` と同じです。 |
| `switcher` | ポータル切り替えメニュー。通常は `<PortalSwitcher />`。 |
| `headerActions` | アプリのヘッダーボタン。省略時はすべて共有します。`{ include: [...] }`、`{ exclude: [...] }`、`false` で調整できます。 |
| `userMenu` | アカウントメニュー。既定は `PortalUserMenu`。独自のノードを渡すことも `false` で非表示にすることもできます。 |
| `children` | コンテンツ領域。既定では現在のページを表示します。全ページを共通のコンテナで囲むには `<PortalOutlet />` を使います。 |

独自項目の `path` はアプリのベースパスを除いたポータルのフルパス、`title` は翻訳済みの文字列、`icon` は `lucide-react` コンポーネントです。`end` を指定すると URL が完全一致した場合だけ強調されます。権限のないページは自動的に非表示になります。

### コンポーネント

| 名前 | 説明 |
| --- | --- |
| `PortalLayout` | ポータルのレイアウト。上のプロパティ表を参照してください。 |
| `PortalOutlet` | 現在のページ。`PortalLayout` の `children` でコンテンツを囲む場合に使います。 |
| `PortalSwitcher` | メンバーのポータルを一覧表示し、現在のポータルを示します。**マイポータルに戻る**も選べます。 |
| `PortalUserMenu` | アバター、言語切り替え、個人設定、ログアウトを含むメニュー。 |
| `PortalHeaderActions` | ページ権限で絞り込まれたアプリのヘッダーボタン。 |
| `MyPortals` | マイポータル画面。読み込み中、空、アクセス拒否、エラーの各状態に対応します。 |
| `PortalCard`、`PortalIcon` | ポータルのカードとアイコン。 |

### フックと関数

| 名前 | 説明 |
| --- | --- |
| `usePortal()` | 現在のポータル、ページ、メンバーに付与された権限。 |
| `usePortalText(portal)` | 現在の言語でのポータル名と説明。 |
| `useMyPortals()` | メンバーが少なくとも 1 ページを開けるポータルについて `{ portals, status, retry }` を返します。`status` は `loading`、`ready`、`denied`、`error` のいずれかで、再試行可能な場合だけ `retry` があります。各項目の `isCurrent` は現在のポータルかを示し、`href` はホームを開ければホーム、開けなければ必須パラメーターのない最初の許可ページを指します。 |
| `usePortalApi(manifest?)` | `request`、`stream`、`portalQueryKey(...parts)` を提供するクライアント。パスは `/api/portals/<key>` からの相対指定です。ポータル外ではポータルの `package.json` を渡します。`repository()` は使えません。 |
| `isPortalAccessFailure(error)` | ポータル API の入口のチェックで拒否されたエラーかを判定します。 |
| `portalAccessFailureKind(error)` | 拒否の種類。セッション期限切れ、ポータルアクセス権なし、未インストールのいずれかです。 |

`portalQueryKey(...parts)` は `['portal', <key>, <ユーザー ID>, ...parts]` を返します。[ページから API を呼び出す](develop-a-portal.md#ページから-api-を呼び出す)を参照してください。

## shared、server、server/http

以下のインポートパスの先頭には `@nocobase/app-plugin-multi-portal/` を付けます。

| 名前 | インポート元 | 説明 |
| --- | --- | --- |
| `portalFromPackage(manifest)`  |  `shared` | ポータルの `package.json` を検証し、登録と seed で使う記述子を返します。 |
| `portalCenterServiceToken`  |  `server` | `app.container.resolve()` でマルチポータルサービスを取得するトークン。メソッドは次の表を参照してください。 |
| `seedPortalInstallation(context, manifest, false)`  |  `server` | ポータルの初期 seed でインストール状態を記録します。 |
| `definePortalApiRoutes({ manifest, createRouter })`  |  `server/http` | ポータル API を定義し、戻り値をサーバープラグインの `routes` に追加します。パスと命名規則は[ポータル API を定義する](develop-a-portal.md#ポータル-api-を定義する)を参照してください。 |
| `PortalApiEnv`  |  `server/http` | Hono の環境型。ハンドラーでは `c.var.portal` で現在のポータルを取得し、`c.var.authz` で業務権限を確認します。 |

### マルチポータルサービスのメソッド

| メソッド | 説明 |
| --- | --- |
| `register({ ...portal, defaultInstalled, dependencies? })` | プロバイダーの `register()` でポータルを登録します。`portal` は `portalFromPackage(manifest)` の戻り値で、`dependencies` は先にインストールするポータルのパッケージ名です。 |
| `placeActions(manifest, resources)` | 業務リソース `[{ type, id }]` をロールの**マルチポータル**タブに配置します。プロバイダーの `boot()` で呼び出します。 |
| `requirePortalAccess(context, portalId)` | `/api/portals/<key>` 配下にないポータル専用 API で、アクセス権とインストール状態を確認します。 |
| `registerPolicy(policy)` | ポータルをホストまたは統合するアプリでポリシーを登録します。戻り値の項目は下表のとおりです。 |
| `ensureInstalled(portalId)` | サーバーでインストールします。インストール済みならすぐに戻ります。失敗時は `status` と `errorStep` を確認し、原因を解消して再度呼ぶと履歴から再開します。 |
| `setEnabled` | サーバーでポータルを有効化・無効化します。`accessState` API と同じ操作です。 |

ホストのポータルポリシーは次のフィールドを返します。

| フィールド | 説明 |
| --- | --- |
| `entitled` | ポータル管理、ロールと API キーの選択肢に表示するか、メンバーが入れるかを決めます。`false` にするとアクセスを閉じますが、付与済みの権限は保持します。 |
| `canInstall` | 新規インストールの可否。既定は `entitled` と同じです。 |
| `canManage` | 画面からのインストール、有効化・無効化、設定変更の可否。既定は `entitled` と同じです。 |

ポリシーを登録しなければ管理とインストールは既定の動作のままです。ホスト統合の詳細はプラグイン付属の `docs/integration.md` を参照してください。

## HTTP API

### ポータルのエンドポイント

各ポータルは `definePortalApiRoutes` で `/api/portals/<key>/…` に独自の API を定義します。呼び出し前に認証、インストール状態、ポータルへのアクセス権、最後に有効状態とホストポリシーによる許可を順に確認します。[エラーコード](#エラーコード)を参照してください。ページ権限は判定に使いません。

`/api/portals` はマルチポータル専用です。他のプラグインは配下に API を登録できません。

### マルチポータルのエンドポイント

| エンドポイント | 説明 |
| --- | --- |
| `GET /api/portalCenter/myPortals` | インストール済みかつ有効で、現在のメンバーがアクセス権を持つポータルを返します（`portalsListMyPortals`）。ページによる絞り込みはなく、`href` も返しません。メンバー向け一覧には `useMyPortals()` を使います。 |
| `PUT /api/portalCenter/portals/{id}/accessState` | `{ enabled, revision }` と `Idempotency-Key` ヘッダーで有効化・無効化します。ポータル管理のインストール権限が必要で、操作者が記録されます。 |
| その他の管理 API | 閲覧、インストール、アンインストールのうち操作に対応する権限が必要です。形式はアプリの API ドキュメントを参照してください。 |

`{id}` はポータルパッケージ名を `encodeURIComponent` でエンコードした値です。管理 API にはユーザーセッションが必要で、API キーは使用できません。

## エラーコード

| ステータス | `domain` / 理由コード | 意味 |
| --- | --- | --- |
| `401`  |  `portalCenter` / `PORTAL_AUTHENTICATION_REQUIRED` | 未認証またはセッション期限切れ。 |
| `404`  |  `portalCenter` / `PORTAL_NOT_AVAILABLE` | ポータルが存在しないか、未インストールです。 |
| `403`  |  `portalCenter` / `PORTAL_ACCESS_DENIED` | アクセス権がない、API キーのスコープ外、ポータルが無効、またはホストポリシーによる拒否。 |
| `404`  |  `app` / `ROUTE_NOT_FOUND` | ポータルに該当する API がありません。 |

ポータル固有のエラーにも `portalCenter` ドメインを使い、`INVENTORY_MATERIAL_NOT_FOUND` のように他のポータルやマルチポータルと重複しない理由コードを付けます。
