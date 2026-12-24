---
title: プラットフォーム SSO と統一権限
metaDescription: ホスト型・外部子アプリのプラットフォーム SSO を構成し、子アプリの業務権限とローカル復旧ログイン、plugin eject によるルート上書き、ホスト型アプリのプロキシアドレス変更を管理します。
---

プラットフォーム SSO は、各子アプリのデータベース、ネイティブアカウント、セッション、業務ロール、ローカル復旧ログインを独立させたまま、Main のプラットフォーム ID と接続します。

## プラットフォーム ID と子アプリのアカウント

SSO は本人確認を行い、子アプリでの操作権限は決めません。有効なプラットフォームユーザーは、別途アプリメンバーを登録せずに有効な接続を使えます。子アプリはアカウントの紐付けと業務権限を保持します。

Main の管理者も子アプリの管理者には自動でなりません。同名、同メールアドレス、Main のロールだけで管理権限を付けないでください。

![一般のプラットフォームユーザーは SSO で子アプリのホームを開けますが、管理メニューは付与されません。](https://static-docs.nocobase.com/v3/core/multi-app/hd-child-sso-home.png)

## ホスト型インスタンスの自動ログイン接続

`sub-app` には Platform SSO のサーバー、設定、クライアント統合が含まれます。作成時に SSO を有効にすると、Main が個別の資格情報を発行・注入し、実行が有効になってからアクセスを許可します。

client ID や secret の手動コピーは不要です。他のアプリは先にプラグイン統合と再ビルドが必要で、スイッチだけでは不足するプラグインを追加できません。

## 入口と SSO のスイッチ

インスタンス詳細の **Platform access** には 2 つの独立したスイッチがあります。

| 設定 | 効果 |
| --- | --- |
| Platform entry | プラットフォーム経由でのアクセスを制御 |
| Platform SSO | プラットフォーム ID による統一ログインを制御 |

入口を無効化しても稼働やデータは保持されます。ホスト型インスタンスの SSO を無効化すると入口はローカルログインを使うため、事前にローカルアカウントを確認します。再有効化では保持された設定を使いますが、未設定の外部アプリは統合が必要です。

無効化は全システムからの一括ログアウトではありません。既存セッションは後続のアクセス確認で拒否されます。接続解除は資格情報を撤回し、再接続するホスト型インスタンスには新しい資格情報のデプロイが必要です。

## 発行されたログイン設定を確認する

**Platform-issued credentials** に issuer、client ID、アプリ ID、秘密情報の発行状態を表示します。issuer は認証パスを含む ID サービス URL であり、Main のホーム URL ではありません。

カードでは編集できません。他のインスタンスにコピーしたり、secret をフロントエンド、ソース、画像に含めたりしないでください。

![プラットフォーム入口と SSO は個別に切り替えます。発行済みの資格情報はプラットフォームが管理します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-platform-access.png)

## 子アプリの業務権限を設定する

空の子アプリテンプレートにはユーザー・ロール管理ページの準備がありますが、既定では登録されません。業務機能の開発時にプロジェクトのアプリ開発ガイドに従い、`client/routes.ts` で `client/pages/settings/routes.ts` のルートを有効にし、新しい版をビルドしてデプロイします。そのため、作成直後のテンプレートには Permission management の入口がありません。

子アプリのローカル管理者でロール、ページ、操作、データ範囲を設定します。営業担当者が自分の顧客だけを扱い、システム管理に入れないことなどを確認します。

ホーム画面はログインだけで開ける場合があり、業務権限の設定済みを意味しません。独自機能ではボタン非表示だけでなくサーバー側の権限検証が必要です。

## ローカル管理者ログインを残す

子アプリの入口に続けて `login?auth=local` を開きます。例は `https://apps.example.com/customer-dev/login?auth=local` です。Main ではなくそのインスタンスの管理者を使います。

[初期管理者を保存する](artifacts-instances-and-hooks.md#初期管理者を保存する)を済ませ、SSO 障害時にも使えるようにします。ログアウト直後に再ログインされるなら、ログイン処理が `signedOut=1` を保持することを確認します。

![子アプリではプラットフォームログインとローカルアカウントのログインを併用できます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-child-local-login.png)

## ログイン・切り替え・権限を検証する

1. 一般ユーザーがワークベンチから SSO で入れることを確認します。
2. 切り替えメニューを実際に開き、一覧、切り替え、Main への戻りを確認します。ホーム表示だけでは一覧を取得しません。
3. 許可された業務操作のみ実行でき、管理 API に入れないことを確認します。
4. ローカル管理者の復旧ログインを確認します。ローカルユーザーに架空のプラットフォーム一覧を返さないでください。
5. プラットフォームユーザーや入口の無効化が、新規ログインと後続のアクセス確認に反映されることを確認します。

![アプリ切り替えメニューからプラットフォームのワークベンチへ戻れます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-switcher.png)

## プラグインルートの上書き

子アプリ側の `@nocobase/app-plugin-platform-sso` と Main 側の `@nocobase/app-plugin-identity-provider` は、どちらも `pnpm nocobase plugin eject` で対象のサーバー API ルートをアプリ側へコピーして上書きできます。

### 子アプリ側の Platform SSO ルート

子アプリでは `platformSsoApplications`、`platformSsoConfig`、`platformSsoPolicyReceipt` を上書きできます。

```bash
pnpm nocobase plugin eject platform-sso --list
pnpm nocobase plugin eject platform-sso platformSsoConfig
```

- ディレクトリエンドポイント（`platformSsoApplications`）のアプリセッション確認を維持します。
- ポリシー受領エンドポイント（`platformSsoPolicyReceipt`）のホスト型デプロイ用 Bearer 認証を維持します。
- ログイン前の構成エンドポイント（`platformSsoConfig`）は公開のままにします。
- `PlatformLogin` を組み込むログインページはホスト側が所有します。ブラウザー入口のリダイレクトとネイティブ Authentication コールバックは API 上書き一覧の対象外です。

### Main 側の Identity Provider ルート

Main では `identityAccess`、`identityApplications`、`identityMyApps` を上書きできます。

```bash
pnpm nocobase plugin eject identity-provider --list
pnpm nocobase plugin eject identity-provider identityMyApps
```

- ログイン中ユーザー自身のアプリ一覧を返す `identityMyApps` のセッション確認を維持します。
- 2 つのプロトコルエンドポイント（`identityAccess` と `identityApplications`）の機密クライアント Basic 認証を維持します。クライアントの欠落や不一致は `401`、対象クライアントが扱えない subject は `403` を返します。
- OpenID Connect コールバックはネイティブ Authentication に属し、ホストは `/identity/login` ルートとエクスポートされた `IdentityLogin` コンポーネントの使用を所有します。

## ホスト型アプリのプロキシアドレス変更

Main のドメインや issuer を変更する前に、インストール済み Platform SSO と Identity Provider の統合ガイドに従って ID 名前空間とコールバックを扱い、既存ユーザーが新規 ID と見なされないようにします。

同一プラットフォーム上でホスト型アプリのアドレスを明示的に許可して移動する場合は、アクティベーション用トランザクション内でバインディングと一緒に `@nocobase/app-plugin-identity-provider` の `moveApplicationClient(tx, appId, actorId, clientId, from, to, identityNamespace)` を呼び出します。元の ID 名前空間を指定し、子アプリのランタイム側でも維持することで、既存のクライアント、シークレット、コールバックプロバイダーをそのまま保てます。

## コールバックとログイン障害を調べる

| 症状 | 確認 |
| --- | --- |
| `SSO_REDIRECT_NOT_ALLOWED` | HTTPS を使うか、管理された HTTP origin を Main に追加して再起動する。[開発・内部ネットワークで HTTP を使う](main-app-and-nodes.md#開発内部ネットワークで-http-を使う)を参照 |
| コールバック不一致 | origin、base path、登録 URL を照合。provider ID を推測しない |
| issuer 不一致 | discovery、トークン、子アプリの設定でプロトコルと認証パスを一致させる |
| ログインできるが操作できない | 子アプリの業務権限を設定する |
| 切り替えが表示されない | 実際の版、クライアント統合、プラットフォーム URL を確認する |
| 子アプリが 404、リアルタイム接続が失敗 | プロキシの子アプリパスと WebSocket 対応を確認する |
