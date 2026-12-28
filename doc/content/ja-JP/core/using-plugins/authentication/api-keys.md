---
title: "API キー"
description: "API キーを発行・取り消し、連携の権限を制限します。"
deprecated: true
---

## 機能

`@nocobase/app-plugin-api-keys` は、スクリプトや連携を API キーで認証します。リクエストには `x-api-key` ヘッダーを付けます。個人のキーは所有するメンバーとして動作し、キー自身の `permissions` とメンバーの現在の権限の共通部分に制限されます。システムのキーは独立したサービスアカウントとして動作し、キーに付与された権限で API にアクセスします。

プラグインは **個人設定 › Integrations › Personal API keys**（`/me/api-keys`）と **システム設定 › Accounts & permissions › API keys**（`/settings/api-keys`、**System keys**、**Review member keys**、**Key rules** の 3 つのタブ）を自動で登録します。業務の API が範囲を限定したキーを受け入れるかどうかは、ルートのオプションで決まります。

## シナリオと例

### 例：読み取り専用のレポートのスクリプト

1. 認可の仕組みで、レポートの業務に付与できる操作、レコードの範囲、または読み取り専用のテンプレートを宣言し、レポートの API が範囲を限定したキーを明示的に受け入れるようにします。
2. メンバーが **個人設定 › Integrations › Personal API keys** を開き、レポートの読み取り権限と有効期限を選んで、作成時に返されたシークレットを保存します。
3. スクリプトはそれを `x-api-key` で送ります。
4. 許可された読み取り、拒否される書き込みと範囲外のレコード、取り消し後の拒否を検証します。

範囲を限定したキーの有効な権限は、ユーザーの現在の権限とキーの `permissions` の共通部分です。`auth.required()` を使う業務の API は、`auth.required({ scopedKeys: true })` で範囲を限定したキーを明示的に許可し、そのうえで認可の仕組みまたは範囲のポリシーで操作をチェックします。明示的に許可していない API は `403 SCOPED_KEY_FORBIDDEN` を返します。

**開発用のプロンプト**（アプリのディレクトリで作業するコーディングエージェント向け）：

```prompt
レポートの API に、API キーによる読み取り専用のアクセスを組み込んでください。メンバーが個人の API キーで、操作とレコードの範囲を指定した有効期限付きの読み取り専用のキーを発行し、外部のレポートのスクリプトから呼び出せるようにしてください。
```

**完了の条件**：スクリプトが許可されたレポートのレコードだけを読み取り、書き込みと無効になったキーのリクエストが拒否されること。

## 主な仕組みと実装

以下は、この例での組み込みの領域と、想定される画面の変化です。開発作業を記述したもので、実際のファイル構成はアプリに合わせてください。

| 組み込みの領域 | コードまたは設定の変更 | 画面と動作の変化 |
| --- | --- | --- |
| 認証の設定とプラグインの配列 | `apiKey()`、`apiKeyClient()`、マイグレーションを組み合わせる | キーによる認証、組み込みの管理ページ、管理の API が有効になる |
| 認可のリソースとテンプレートの宣言 | 認可のプラグインで、業務の操作、レコードの取得元、または読み取り専用のテンプレートを宣言する | 個人とシステムのキーの作成ページに、対応する権限の選択肢が表示される |
| レポートの API | ルートで `auth.required({ scopedKeys: true })` を使い、データのポリシーを適用する | スクリプトは許可された操作とレコードの範囲にだけアクセスできる |

### 組み込み

両方のランタイムを登録し、マイグレーションを適用します。さらに、`/server` の `apiKey()` をサーバーの認証の設定に、`/client` の `apiKeyClient()` をクライアントの認証の設定に追加します。先に既定のテンプレートの既存の設定を確認してください。

サーバーで登録するだけではテーブルが作られるだけで、Better Auth のキーのエンドポイントは有効になりません。マイグレーションなしの `apiKey()` には使うテーブルがありません。組み込みのページを無効にするには `apiKeys({ routes: false })` を渡し、ページをカスタマイズするには `routeComponentOverrides` または `pnpm nocobase plugin eject api-keys --list` を使います。

### キーを発行して使う

キーの管理には、サインインしたセッションが必要です。キーでほかのキーを作成、変更、削除することはできません。個人のキーは `/api/apiKeys` で管理します。作成とローテーションには、ロールに `personalApiKeys/create` の権限が必要です。

| エンドポイント | 用途 |
| --- | --- |
| `GET /api/apiKeys/grantable` | 現在のユーザーが付与できる権限、テンプレート、有効期限の設定（旧来の `GET /api/apiKeys/scopeOptions` と権限グループの `scope` は非推奨） |
| `POST /api/apiKeys` | `permissions` に基づいてキーを作成し、シークレットを一度だけ返す |
| `GET /api/apiKeys` | 所有するキーと権限の範囲を、シークレットなしで一覧表示する |
| `POST /api/apiKeys/:keyId/rotate` | シークレットをローテーションし、古いものを無効にする |
| `DELETE /api/apiKeys/:keyId` | キーを取り消す |

システムのキーと全体の管理の API には、`apiKeys/read`（閲覧）と `apiKeys/manage`（変更）の権限が必要です。

- **System keys**：`/api/systemApiKeys` で、作成、一覧、権限の変更、ローテーション、有効化と無効化、削除、変更履歴の閲覧（`GET /api/systemApiKeys/:identityId/events`）を行います。
- **Review member keys と Key rules**：`/api/apiKeys/members` でメンバーの個人のキーを確認または取り消し、`GET` / `PUT /api/apiKeys/rules` で **Key rules** を読み取り、保存します。

`/main` にマウントしたアプリでは次のようにします。

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/main/api/swagger
```

キーとアプリのアドレスは置き換えてください。API ドキュメントにアクセスできても、そこに記載されたすべてのエンドポイントへのアクセスが付与されるわけではありません。

## AI 開発の制約と検証

### プラグイン固有の開発の制約

- キーの管理にはサインインしたセッションを使ってください。キーでほかのキーは管理できません。
- 業務の API は `auth.required({ scopedKeys: true })` で明示的に許可し、操作の認可とレコードの範囲を強制してください。
- ローテーション後に古いシークレットが無効になること、所有者が権限を失ったとき、期限切れ、取り消し後の呼び出しを検証してください。

### 境界

**Same as me**（範囲なし、`permissions: null`）の個人のキーは既定で拒否され、`403 SAME_AS_ME_DISABLED` を返します。使うには、アプリの設定で `apiKeys.allowSameAsMe: true` を設定するか、**システム設定 › Accounts & permissions › API keys › Key rules** で有効にします。ユーザーが権限を失ったり無効になったりすると、その個人のキーにも同じく影響します。**Key rules**（`PUT /api/apiKeys/rules`）を保存すると、`apiKeys.maxScopedKeyDays` などのアプリの設定より優先され、その後に作成またはローテーションしたキーに適用されます。

関連：[認証](sign-in.md)、[権限管理](../authorization/permissions.md)、[プラグインを管理する](../../developing-apps/manage-plugins.md)。

これらはあなたの組み込みの検収の要件であり、実機での検証が完了したことを示すものではありません。実際の変更、実行したチェック、未検証の項目をエージェントに報告させてください。プロジェクトのガイダンス、スキル、共通のチェックについては [アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける) と [テスト](../../developing-apps/testing-and-acceptance.md) を参照してください。

出典：[公開のプラグインの入口と実装](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-api-keys)。
