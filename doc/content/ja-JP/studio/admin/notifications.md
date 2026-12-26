---
title: 通知設定
metaDescription: Studio の config.yml で SMTP・Resend メールサービス、HTTPS による Web Push、Feishu・DingTalk グループボットチャネルを設定します。
---

Studio は、タスクが受け入れ待ちに入ったとき、エージェントから確認事項が届いたとき、あるいは承認が必要になったときに、関係するメンバーへタイムリーに通知して開発の停滞を防ぎます。標準で使えるアプリ内通知に加え、メール送信サービス、Web Push、グループボットチャネルはサーバー側の `config.yml` で一元設定します。

| 通知方式 | サーバー側の設定要件 | 主な用途 |
| --- | --- | --- |
| アプリ内通知 | 追加設定不要 | 「マイタスク」のバッジ件数、通知音、ブラウザーのデスクトップ通知 |
| メール | `config.yml` に `app.publicOrigin` と `mailers` を設定 | チーム招待メールの送信、パスワード再設定フロー |
| Web Push（ブラウザープッシュ通知） | HTTPS、`app.publicOrigin`、`push` を `config.yml` に設定 | ブラウザーを閉じている間やスマートフォンがロック中でも、タスクやセッションの通知を受信 |

メンバーが「個人設定 › 通知」で通知音やデスクトップ通知を有効にし、スマートフォンや PC ブラウザーでプッシュ通知を購読する手順は、[メンバーとロール](members-and-roles.md#personal-settings)を参照してください。

![個人設定の通知ページでアラートとプッシュ購読を有効にする画面](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## メールサービスの設定

メンバー招待メールとパスワード再設定メールを送信するには、`config.yml` に公開アクセス URL の `app.publicOrigin`（スキーム、ホスト名、任意のポートのみ。`/main` は含めない）と、メール送信設定の `mailers` の両方を構成する必要があります。`mailers` のみ設定して `app.publicOrigin` が未設定の場合、Studio はメールを送信しません（その場合でも管理者は招待ダイアログから招待リンクを手動コピーして共有できます）。

### SMTP の設定例

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- ポート番号、暗号化方式（`secure`）、送信元アドレス（`from`）は、利用するメール事業者の仕様に合わせて設定してください。
- 本番環境では、SMTP パスワードを環境変数 `MAILERS_SYSTEM_PASSWORD` で注入することを推奨します。環境変数マッピングの一覧は[設定項目リファレンス](../reference/config.md)を参照してください。

### Resend の設定例

Resend を使用する場合は、上記の `mailers` ブロックを以下の構成に置き換えます（SMTP 用のフィールドを混在させないでください）。

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

招待メールとパスワード再設定メールは既定でどちらも `mailers.default` を使用します。用途ごとに別のメーラーを使い分けたい場合は、`config.yml` で `users.invitations.mailer` と `auth.passwordReset.mailer` を個別に指定できます。

### 設定の反映と送信確認

`config.yml` を保存し、コンテナから読み取れる権限があることを確認したうえで、Studio コンテナを再作成して設定を反映します。

```bash
docker compose up -d --force-recreate studio
```

次の 2 点でメール送信経路が正常に機能するか検証します。

1. 「設定 › メンバーと権限 › メンバー」からテスト用メールアドレス宛てに招待を送信し、メールが届くこと、およびリンク先が正しい Studio URL になっていることを確認します。
2. 一度サインアウトし、ログイン画面の「パスワードを忘れた場合」からリセットメールが届き、新しいパスワードを設定できることを確認します。

> [!NOTE]
> 画面に「送信済み」と表示されても、リクエストを受け付けたことを意味するだけで受信トレイへの到達を保証するものではありません。メールが届かない場合は、送信元アドレスの認可設定、迷惑メールフォルダー、およびサーバーログを確認してください。なお、パスワードやリセットリンクを含むログ抜粋を公開の場へ貼り付けないようご注意ください。

## Web Push の設定

Web Push は標準の VAPID プロトコルに基づいており、ブラウザーのタブを閉じていたりスマートフォンがロックされていたりしても、対応が必要な通知を逃さず受け取れます。有効化には次の 2 つの前提条件が必要です。

1. **HTTPS での公開**：`app.publicOrigin` は外部から到達可能な `https://` オリジンである必要があります。社内 LAN 向けの `http://` アドレスではプッシュ購読を登録できません（`localhost` はローカル開発テストのみ有効）。
2. **永続的な VAPID 秘密鍵と連絡先の設定**：32 バイトの P-256 秘密鍵（base64url または 64 文字の 16 進数形式）を用意し、`config.yml` の `push.privateKey`（または環境変数 `WEB_PUSH_PRIVATE_KEY`）に設定します。あわせて `push.contact` に運用担当者のメールアドレス（`mailto:`）または HTTPS URL を指定してください。

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # サーバーからブラウザーのプッシュゲートウェイへの接続にプロキシが必要な場合：
  # proxyUrl: socks5://proxy.example.com:1080
```

`push.privateKey` が未設定の場合、メンバーは個人の通知設定画面でデバイスを購読できません。設定が反映されると、ホーム画面への追加（PWA）に対応するスマートフォンやデスクトップブラウザーでは、アプリアイコン上に未対応件数のバッジも表示されます。メンバーは「個人設定 › 通知」から購読済みデバイスへテストプッシュを送り、ゲートウェイとの疎通を確認できます。

> [!WARNING] プッシュ秘密鍵を安全に長期保管してください
> `push.privateKey` を変更すると、それまでに登録されたすべてのデバイス購読が無効になり、全メンバーが再購読する必要が生じます。この鍵は `secrets.keys` とともに確実にバックアップ・保管し、コードリポジトリにはコミットしないでください。

## グループボットとその他のチャネル

`config.yml` の `notification.channels` では、標準のアプリ内チャネル（`type: in-app`）およびメールチャネル（`type: email`）に加え、Feishu（`feishu-webhook`）と DingTalk（`dingtalk-webhook`）のグループボット Webhook チャネルを宣言できます。

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # mailers を設定してもメール通知チャネルは自動作成されません。必要な場合は明示的に宣言してください：
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

現在の Studio の業務通知は既定でアプリ内通知、メール、Web Push を使用します。拡張やカスタム構成でこれらのチャネルを利用する場合は、[設定項目リファレンス](../reference/config.md)のフィールド定義を参照してください。
