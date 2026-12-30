---
title: 設定
metaDescription: "NocoBase 3 のブラウザー側 2 系統設定を解説。app.config.public.get() でサーバー公開設定を読み取り、client/config/ と ClientAppConfig でフロントエンド専用のコードフックや既定値を宣言する方法、既定テンプレートのシェル設定とサーバー側 client セクションによる上書き境界をまとめています。"
---

ブラウザー側の画面を開発していると、コンポーネント内に直接ハードコードすべきでない 2 種類の設定によく直面します。

1. **サーバーから公開される機能スイッチやしきい値**（現在の環境で特定モジュールが有効かどうか、1 ページあたりの既定表示件数など）：運用者が `config.yml` や環境変数、管理画面で管理し、フロントエンドはサーバーのシークレットや内部接続情報をブラウザーへ漏らさずに読み取り専用で安全に参照したい設定です。
2. **ブラウザー側でのみ存在するコードレベルの設定**（タイトル整形用のコールバック関数、Better Auth クライアントプラグイン配列、アプリシェルのタイトル、ロゴ、サイドバーレイアウトの既定値など）：関数やオブジェクトインスタンスを含むため YAML には書けませんが、フロントエンド全体で統一的に読み取り、必要に応じて上書きできる必要があります。

機密情報の漏えいを防ぎつつ性質の異なる 2 種類を混同しないため、NocoBase 3 は `ClientApplication` の `app.config` に厳密に分離された 2 つの読み取りチャネルを用意しています。

| 読み取り API | データ元と適用範囲 | 代表例 |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | サーバー各セクションで `public: true` を付けて公開した読み取り専用設定、およびランタイム付与の `i18n.defaultLocale`、`app.displayName`、`app.version` | `feature.enabled`、`feature.pageSize`、`i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | クライアント既定設定（プラグインの `defineClientPlugin({ config })` とホストの `client/config/index.ts`）に、サーバー側 `server/config/client.ts` によるシェル項目の実行時上書きを重ねた値 | `feature.formatTitle`、`app.title`、`api.baseURL`、`layout.sidebarVariant` |

チャネルの選び方はシンプルです。**運用者や管理者が `config.yml`、環境変数、管理画面から変更したいパラメーター（バックエンドとフロントエンドのどちらで使うかを問わず）は、すべて [サーバー › 設定](../server/configuration.md) で定義して `public: true` を付けます**。JSON や YAML にシリアライズできないフロントエンド専用のコードフックとアプリシェル自身の既定値だけを `client/config/` に置きます。

## 初期 HTML に注入される 2 系統の構造

サーバーが SPA の初期 HTML を返す際、2 つのチャネルは `<script id="nocobase-runtime-config" type="application/json">` に分けてシリアライズされます。以下は実際の稼働環境での注入例です（`feature.pageSize` を管理画面から `25` へ変更し、サンプルプラグイン `example` を導入済み）。

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase 設定デモアプリ",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "ja-JP" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

次のように役割が明確に分かれています。

- `config` チャネルにはサーバー側 `client.*` のシェル外観上書きと実行時に解決されたマウントパス（`app.basePath`、`api.baseURL`）のみが入り、ブラウザー側の `client/config/` とマージされて `app.config.get()` から参照されます。
- `public` チャネルには `public: true` を明示した項目と公開メタ情報のみが含まれます。`public` を付けていない `timeoutMs` や、`secret: true` の `apiSecret`、`secrets.keys` は決して HTML に出力されません。

## サーバー公開設定を読み取る（`app.config.public`）

[サーバー › 設定](../server/configuration.md) の `feature` セクションの続きとして、`server/config/feature.ts` で `enabled` と `pageSize` に `public: true` を付けたあと、クライアント側でモジュール拡張により `PublicAppConfig` 型を宣言します（独立ファイル `client/config/public.ts` に書いても、同セクションの `client/config/feature.ts` に `ClientAppConfig` とまとめて書いてもかまいません）。

```ts
// client/config/feature.ts（PublicAppConfig 型宣言部分）
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

任意の React コンポーネントやクライアントサービスから `useClientApplication()` 経由で読み取ります。

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // 既定値を渡せば、サーバー側で未公開でも追加の has() チェックなしで静かにフォールバックする
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

利用時は次の 2 つの保護動作に注意してください。

- **サーバー公開項目に `app.config.get()` を使わない**：公開済みパスに対して誤って `app.config.get()` を呼ぶと、開発モードでは `app.config.public.get()` を使うよう促すエラーが送出され、本番モードでは `undefined` または既定値が返ります。
- **既定値を省略した読み取りは開発時に警告される**：第 2 引数を省略して `app.config.public.get('feature.enabled')` を呼び、サーバー側で該当パスが公開されていない場合、開発モードでは `public: true` の付け忘れに気付けるよう警告が出力されます。

## ブラウザー専用のコードレベル設定を宣言する（`client/config/`）

コールバック関数、オブジェクトインスタンス、クライアントプラグイン配列などを含むコードレベル設定（例：表示タイトル整形フック `formatTitle(item)`）をフロントエンドで一元管理したい場合は、`client/config/` 配下にセクションファイルを作成し、`ClientAppConfig` のモジュール拡張で `PublicAppConfig` と同等のパス補完と型安全を得ます。

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

`client/config/index.ts` の `defaultAppConfigs({ ... })` に追加します（既定テンプレートのシェルセクションはそのまま保持します）。

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

これで任意のコンポーネントやクライアントサービスから、セクション全体またはサブパスを型安全に読み取れます。

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

クライアント側の `defineAppConfig((runtime) => ...)` はランタイムコンテキストを受け取り（`resolveAppUrl()` により任意のサブパス配備へ対応可能）、サーバー側のような `env`、`secret`、データベース `writable` 機能は持ちません。独自の `config` を同梱したクライアントプラグインを導入している場合、ホスト側で同名ファイルを作成する必要があるのは既定のフックやパラメーターを上書きしたいときだけです（詳細は [プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md) を参照してください）。

## 既定テンプレートの `client/config/` 構成とサーバー側上書き

既定テンプレートの `client/config/` には役割の異なる 2 種類のファイルが置かれており、前者のグループのみが `AppConfig` マージの対象です。

| 分類 | ファイル | 役割と反映仕組み |
| --- | --- | --- |
| **シェル設定セクション（`defaultAppConfigs` に参加）** | `app.ts`、`api.ts`、`auth.ts`、`shell.ts`、`index.ts` | アプリシェルの既定設定（`app`、`api`、`auth`、`systemSettings`、`layout`）を宣言。外観とレイアウト項目はサーバー側 `server/config/client.ts` から実行時に上書き可能 |
| **静的ナビゲーションとアイコン定義** | `app-menu.ts`、`settings-menu.ts`、`header-menu.ts`、`menu-icons.ts` | フロントエンドレイアウトが直接インポートする静的コード設定。メインメニュー、設定メニュー、ヘッダーアクション、カスタムアイコン対応を制御し、`AppConfig` には入らない（詳細は [ページとメニュー](pages-and-menus.md) を参照） |

5 つの組み込みシェルセクションの担当範囲は次のとおりです。

- `app`（`app.ts`）：アプリタイトル、ロゴのバリエーション（`light`、`dark`、`mark`、`markDark`）、`favicon`、背景ウォーターマーク。
- `api`（`api.ts`）：`resolveAppUrl('/api')` により現在のマウントプレフィックスに合わせた API ベース URL を解決。
- `auth`（`auth.ts`）：Better Auth クライアントオプションとカスタム認証器のブラウザー側パラメーター。
- `systemSettings`（`shell.ts`）：システム設定入口の配置（`sidebar`、`header`、`none`）と全体スイッチ（`enabled`）。
- `layout`（`shell.ts`）：サイドバー様式（`sidebar`、`floating`、`inset`）とサイドバーフッター設定（`sidebarFooter`）。

### サーバー側 `client` セクションによる実行時上書き

既定テンプレートは `server/config/client.ts` でサーバー側の `client` セクション（宣言済み全フィールドが `writable`、`apply: 'live'`、`liveMode: 'read-on-use'`）を定義しており、HTML 応答時に最終マージ値を `<script id="nocobase-runtime-config">` の `config` チャネルへ注入して、クライアント側の `client/config/app.ts` と `client/config/shell.ts` の同名既定値を上書きします。

管理者が「システム設定 › 外観」でアプリ名、ブランドロゴ、既定カラーモード、ナビゲーションレイアウトを変更すると、保護された API を通じてサーバー側 `client.*` セクションへ保存され、即座に反映されます。

![システム設定 › 外観：アプリ名、既定言語、ブランドロゴ、テーマプリセットをオンライン編集し、保存後に server/config/client.ts の実行時ストアへ書き込んで初期 HTML で client/config/ の既定値を上書きする画面](/assets/develop/configuration/app-client-appearance-zh.png)

- **`config.yml` または「システム設定 › 外観」でオンライン上書きできるパス**：`app.title`、`app.defaultColorScheme`、`app.defaultTheme`、`app.logo.{light,dark,mark,markDark}`、`app.favicon`、`app.watermark`、`personalSettings.openMode`、`systemSettings.entry`、`layout.sidebarVariant`（プロフェッショナル版とエンタープライズ版では `layout.sidebarFooter.{title,subtitle,href}` も追加）。
- **エディション境界**：コミュニティ版では `server/config/client.ts` にカスタムフッター項目が宣言されずシェルでも無視されます。カスタムのサイドバーフッター文言とリンクはプロフェッショナル版とエンタープライズ版で利用できます。
- **機密パラメーターや業務・プラグイン設定を `client` セクションに入れない**：`client.*` は平文でフロントエンド HTML へ注入されるため、アプリシェルの外観とレイアウト専用です。業務やプラグインの実行時設定は各サーバー設定セクションで宣言し、必要な項目だけ `public: true` で公開してください。

## 関連ドキュメント

- サーバー設定の宣言、環境変数、オンラインライブ更新：[サーバー › 設定](../server/configuration.md)
- プラグイン両端のゼロテンプレート設定と上書き：[プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md)
- クライアントコンテナ、プロバイダー、HTML 注入の仕組み：[サービスとコンテナ](services-and-container.md)、[設定読み込みの仕組み](../../framework/configuration-loading.md)
- 組み込み設定セクションと `client.*` 辞典：[設定リファレンス](../../reference/configuration.md)
