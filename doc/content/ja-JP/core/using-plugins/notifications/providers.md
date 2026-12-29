---
title: "通知チャネル"
description: "メール、Feishu グループボット、DingTalk グループボット、SMS の通知チャネルを設定します。"
deprecated: true
---

## 機能

`@nocobase/app-plugin-notification-providers` は、[通知](notification.md) にメール、Feishu グループボット、DingTalk グループボット、SMS のチャネルを追加し、チャネルの種類ごとに設定フォームのフィールドを宣言します。チャネルは **システム設定 › Communications › 通知** でその場で設定できます。

### チャネルの種類

| `type` | 用途 | メッセージと設定の要点 |
| --- | --- | --- |
| `email` | アプリの送信サービス（`mailers`。SMTP または Resend）でメールを送る | 推奨の方法です。`mailer` で名前付きの送信サービスを参照し、省略すると `mailers.default` に従います。メッセージにはメールアドレス、`subject`、`text` または `html` が必要です |
| `feishu-webhook` | Feishu グループボットの Webhook にメッセージを送る | `text` と、任意の完全な HTTP(S) の `target`。任意の `secret` に対応します（画面のラベルは **署名シークレット**） |
| `dingtalk-webhook` | DingTalk グループボットの Webhook にメッセージを送る | `text` と、任意の完全な HTTP(S) の `target`。任意の `secret` に対応します（画面のラベルは **署名シークレット**） |
| `sms` | Alibaba Cloud SMS（`aliyun`）または Tencent Cloud SMS（`tencent`）でテンプレートの SMS を送る | SMS の署名、審査済みのテンプレート、クラウドの認証情報が必要です。アプリのユーザーへの送信やテストには、確認済みの電話番号を提供する確認のプラグインを有効にする必要があります |
| `smtp` / `resend` | 旧来のインラインのメールチャネル（互換のためだけに残り、新規作成では選べない） | `email` と同じで、認証情報をチャネルの下に直接書く |

複数のチャネルが、それぞれ独立した認証情報で同じ種類を共有できます。`type` を優先してください。古い別名の `provider` を両方指定する場合は、一致している必要があります。

## シナリオと例

### 例：業務の通知と運用のアラートを分ける

**システム設定 › Communications › 通知** で、メールチャネル（`system-email` など）と Feishu グループボットのチャネル（`ops-feishu` など）を追加します。デプロイで固定する認証情報は、`config.yml` か環境変数の対応付けで提供できます。アプリのユーザー向けの業務の通知には `notify()` を使い、運用のアラートは `notification.send()` で `ops-feishu` に送ります。

メールはアドレスまたはアドレスの配列を受け付けます。グループボットの Webhook では、設定が宛先を決めるため `to` は拒否されます。Feishu と DingTalk には公式の HTTPS の Webhook のホストが必要で、リダイレクトはたどりません。

**開発用のプロンプト**（アプリのディレクトリで作業するコーディングエージェント向け）：

```prompt
業務のメールの通知と、運用の Feishu グループへのアラートを分けて組み込んでください。業務の承認は通知テンプレートで関係するメンバーにメールを送り、運用の異常は Feishu グループボットでアラート用のグループに送って、システム設定のテストボタンで 2 つのチャネルを確認できるようにしてください。
```

**完了の条件**：テストのメールと Feishu グループへのアラートがそれぞれ指定の宛先に届き、誤った認証情報による失敗を **配信ログ** で特定できること。

## 主な仕組みと実装

以下は、この例での組み込みの領域と、想定される画面の変化です。開発作業を記述したもので、実際のファイル構成はアプリに合わせてください。

| 組み込みの領域 | コードまたは設定の変更 | 画面と動作の変化 |
| --- | --- | --- |
| サーバーのプラグインと通知の設定 | Server のチャネルのプラグインを登録し、ページで追加するか `config.yml` でチャネルを宣言する | **システム設定 › Communications › 通知 › チャネル** でチャネルをその場で管理し、テストできる |
| server/config/mailers.ts と環境変数 | デプロイで認証情報を固定する場合は、`mailerEnvironment` で変数を対応付ける | 環境変数で設定したフィールドは、ページで読み取り専用になる |
| 業務の通知のきっかけ | 業務の通知は `notify()`、グループのアラートは `send()` を呼ぶ | 2 種類のメッセージがそれぞれの宛先に届く |

### チャネルを設定する

Server プラグインは通知のプラグインのあとに登録します。**システム設定 › Communications › 通知** のページでその場で追加するほか、`config.yml` で `mailers` と `notification.channels` を宣言することもできます。

```yaml
mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    from: notifications@example.com
notification:
  channels:
    system-email:
      type: email
      # mailer: system
```

YAML の値はリテラルで、`${...}` は展開されません。既定のテンプレートは `server/config/mailers.ts` で `mailerEnvironment('system', 'MAILERS_SYSTEM')` を使い、`MAILERS_DEFAULT` と `MAILERS_SYSTEM_*`（`MAILERS_SYSTEM_PASSWORD`、`MAILERS_SYSTEM_API_KEY` など）を対応付けます。`SMTP_PASSWORD` と `RESEND_API_KEY` は、旧来のインラインのメールチャネルにだけ使われます。

## AI 開発の制約と検証

### プラグイン固有の開発の制約

- チャネルの名前と `type` を区別してください。YAML は環境変数のプレースホルダーを認証情報に展開しません。
- テストを通すために無効にするのではなく、公式の Webhook のホストとリダイレクトの検証を保ってください。
- 制御したテスト用の宛先を使い、認証の失敗、受信者の形式、配信の記録を確認してください。

### 検証と拡張

**テスト** ボタン、業務の流れ、またはサーバーからの送信でチャネルを検証し、[配信ログ](notification.md) を調べます。設定の保存に成功しても、配信に成功したことにはなりません。

独自のチャネルの種類を追加するには、`ChannelInstance` を実装して `registry.registerChannelType()` で登録します。その種類を設定ページに表示して `notify()` に参加させるには、クラスで `fields`、`label`、`summarize()`、`diagnose()`、`settingsEntry`、`resolveUsers()`、`compose()` を宣言します。[アプリ内通知](in-app.md) と [Web プッシュ](web-push.md) は別のプラグインで提供されます。メンバーの個人のメールボックスを接続するには [メールボックス](mail.md) を使います。

これらはあなたの組み込みの検収の要件であり、実機での検証が完了したことを示すものではありません。実際の変更、実行したチェック、未検証の項目をエージェントに報告させてください。プロジェクトのガイダンス、スキル、共通のチェックについては [アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける) と [テスト](../../developing-apps/testing-and-acceptance.md) を参照してください。

出典：[公開のプラグインの入口と実装](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-providers)。
