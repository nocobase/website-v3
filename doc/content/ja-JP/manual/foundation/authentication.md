---
title: 認証
metaDescription: NocoBase が対応するログイン方式（パスワード、標準搭載の 2FA、ソーシャルログイン、OIDC、プロフェッショナル版の Feishu/DingTalk/WeCom、パスキー、LDAP）と、オンラインでの管理、セッション設定、個人アカウントの保護を解説します。
---

**認証**は、アプリにアクセスする人の本人確認を担います。パスワード、標準搭載の二要素認証（2FA）、ソーシャルログイン、企業向けシングルサインオン（OIDC）、業務プラットフォームでのログイン（Feishu / Lark、DingTalk、WeCom。プロフェッショナル版以上）、パスキー、LDAP に対応し、セルフ登録、メールによるパスワード再設定、複数デバイスのセッション管理も備えています。ログイン後に見られるページやデータは[ロールと権限](roles-and-permissions.md)で、メンバーのアカウントは[ユーザー](users.md)で管理します。

- **管理画面**：**System settings › Authentication**（`/main/settings/authentication`）
- **個人設定**：**Personal settings › Account & security**（`/main/me/security`）
- **エディション**：パスワード、二要素認証（2FA）、ソーシャルログイン、シングルサインオン（OIDC）、パスキー、LDAP、コマンドラインからのログイン、API キーはコミュニティ版から利用できます。Feishu / Lark、DingTalk、WeCom でのログインと、同じアプリを使った通知は、プロフェッショナル版以上で利用できます。

## 対応するログイン方式

| 区分 | 対応方式 | 有効化方法 |
| --- | --- | --- |
| **最初から有効** | **メールとパスワード**（メールまたはユーザー名）、**コマンドラインからのログイン**（[アプリ CLI](cli-and-mcp.md) 用に `/device` で承認）、**[API キー](api-keys.md)** | そのまま利用でき、オンラインで切り替え可能（単独でログインできる方式を 1 つ以上残す必要があります） |
| **標準搭載（オンラインで設定）** | **二要素認証（2FA）**（認証アプリ + 使い切りのバックアップコード）、**ソーシャルログイン**（GitHub、Google、Microsoft、Apple、GitLab、Discord、Slack、WeChat、LINE）、**シングルサインオン（OIDC）**（Okta、Microsoft Entra ID など） | **Authenticators** タブでオンにするか、 **`+`** から追加します。保存するとすぐに反映され、再起動は不要です |
| **プリインストール済みプラグイン** | **パスキー**（コミュニティ版に同梱）、**Feishu / Lark**、**DingTalk**、**WeCom**（プロフェッショナル版以上に同梱） | プラグインを有効にして再起動し、**Authenticators** タブで設定します |
| **必要に応じて追加** | **LDAP / Active Directory**（ディレクトリのグループをロールに対応付け、接続テスト）、**重要な操作の前の再確認**（SMS コードと二重確認） | 必要なときにプラグインを追加し、Coding Agent に組み込みを任せます |

## ログイン方式をオンラインで管理する

**System settings › Authentication** には、**Authenticators** と **Sessions & security** の 2 つのタブがあります。**Authenticators** タブでは、左の一覧と右の設定画面で、すべてのログイン方式をまとめて管理できます。変更やオン・オフはすぐに反映され、ログイン中のメンバーには影響しません。

![System settings › Authentication：1 ログイン方式とセッションのタブ、2 ログイン方式の一覧と追加ボタン、3 設定画面とすぐに反映されるスイッチ、4 パスワード・登録・再設定のタブ](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **ログイン方式とセッションのタブ**：**Authenticators** ですべてのログイン方式を管理し、**Sessions & security** でログインの有効期間、セッションの保存先、ログイン回数の制限を調整します。
2. **ログイン方式の一覧と追加ボタン**：各項目の左の点で、オンかオフかがわかります。一覧の上の **`+`** から、ソーシャルログイン、OIDC、パスキー、業務プラットフォームを追加できます。同梱のプラグインがまだ有効でない場合は、コピーして使える 1 行のコマンドが表示されます。自分で追加した方式は、項目の右のメニューから削除できます（通知チャネルで使用中の場合は、先に関連付けを解除します）。
3. **設定画面とスイッチ**：上部のスイッチはすぐに反映されます。誰もログインできなくなるのを防ぐため、単独でログインできる最後の方式はオフにも削除もできません。OIDC と業務プラットフォームでは、保存前に **Test connection** で接続を確認でき、コールバック URL も画面からコピーできます。
4. **メールとパスワードの設定**：**Email & password** を選ぶと、**Sign-in & password**（ユーザー名でのログイン、パスワードの長さ）、**Registration & invitations**（セルフ登録、登録後の自動ログイン、メール確認）、**Password recovery**（メールでの再設定と送信元の選択）の 3 つのタブで調整できます。デプロイ側で固定された項目は読み取り専用です。

- **二要素認証（2FA）を有効にする**：左の一覧で **Two-factor authentication** を選び、スイッチをオンにします。必要に応じて **Name in the authenticator app** と **Trust devices for (days)**（`0–365`、既定は `30`）を調整できます。再起動は不要です。全員に強制されることはなく、メンバーが **Account & security** で各自設定します。SSO、ソーシャルログイン、LDAP、パスキーでのログインでは、この確認は行われません。
- **ログインページに自動で反映**：オンにした外部サービスとパスキーは、ログインページに自動で表示されます。ほかのログイン方式がある状態で **Email & password** をオフにすると、パスワードの入力欄は表示されなくなります。

## Feishu、DingTalk、WeCom でログインする

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

Feishu / Lark、DingTalk、WeCom のプラグインは、プロフェッショナル版とエンタープライズ版に同梱されていますが、最初は有効になっていません。

### 有効にして設定する

1. アプリのディレクトリで、使用するプラットフォームのコマンドを実行します（**System settings › Authentication** で **`+`** をクリックし、表示されたコマンドを Coding Agent に渡すこともできます）。

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. アプリを再起動します。
3. **System settings › Authentication** に戻り、 **`+`** からプラットフォームを選びます。認証情報を入力し、画面の案内に沿ってコールバック URL を登録します。**Test connection** に成功したら **Add and turn on** をクリックします。すぐに利用できます。

![System settings › Authentication での Feishu / Lark の設定：1 接続テストとオン・オフの切り替え、2 コールバック URL、3 プラットフォームとアプリの認証情報、4 クライアント内での自動ログイン](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### 各プラットフォームで申請する権限

**Feishu / Lark**

Feishu / Lark の開発者コンソールでアプリの **Permissions & Scopes** を開き、ユーザー権限とアプリ権限をそれぞれ有効にします（2 種類の権限は互いに独立しています）。変更後は新しいバージョンを公開し、利用できる範囲を設定してください。

| 権限 | スコープ | 必須 | 用途 |
| --- | --- | --- | --- |
| ユーザーのメールアドレスの取得 | `contact:user.email:readonly` | はい | ユーザー権限。ログイン時に実際のメールアドレスを登録 |
| ユーザーの user ID の取得 | `contact:user.employee_id:readonly` | ユーザー識別子に `user_id` を選ぶ場合 | ユーザー権限。`user_id` を取得 |
| アプリとしてメッセージを送信 | `im:message:send_as_bot` | ダイレクトメッセージで通知する場合 | アプリ権限。ボット機能も有効にする必要があります |
| 電話番号またはメールによるユーザー ID の取得 | `contact:user.id:readonly` | 任意 | アプリ権限。通知時に、未連携のメンバーを電話番号で特定 |

**DingTalk**

DingTalk の開発者コンソールでアプリの権限管理を開き、次の権限を有効にします。あわせて連絡先の権限範囲とアプリの公開範囲も設定し、変更後はバージョンを公開してください。

| 権限 | スコープ | 必須 | 用途 |
| --- | --- | --- | --- |
| 連絡先の個人情報の読み取り | `Contact.User.Read` | はい | ブラウザーでのログイン時に名前、画像、メールアドレスを取得 |
| メンバー情報の読み取り | `qyapi_get_member` | マイクロアプリでの自動ログインまたは通知に使う場合 | マイクロアプリでメンバーの詳細を取得し、連携済みアカウントに通知 |
| メールなどの個人情報 | `fieldEmail` | 任意 | マイクロアプリでの自動ログイン時に、新しいユーザーの実際のメールアドレスを取得 |
| 電話番号によるメンバー情報の取得 | `qyapi_get_member_by_mobile` | 任意 | 業務通知の送信時に、未連携のメンバーを電話番号で特定 |
| 従業員の電話番号 | `fieldMobile` | 任意 | 上の権限とあわせて、電話番号での特定に使用 |

**WeCom**

WeCom の管理コンソールで **App Management › Apps** から自社開発アプリを開き、次の項目を設定します。

| 設定項目 / 権限 | 必須 | 用途 |
| --- | --- | --- |
| 公開範囲 | はい | ログインとアプリメッセージの受信ができるメンバーと部門を限定 |
| 信頼できる IP | はい | サーバー（またはプロキシ）の送信元 IP を許可。未設定の場合はエラー `60020` になります |
| 機密項目（メール、企業メール、画像） | 任意 | クライアント内でのログイン時に、メンバーの同意を得て実際のメールアドレスと画像を登録 |
| 連絡先の参照権限 | 任意 | 通知時に、未連携のメンバーを確認済みの電話番号またはメールアドレスで特定 |

### 共通のルール

- **複数のアプリと自動ログイン**：同じプラットフォームに複数の認証設定を追加できますが、クライアント内での自動ログインを有効にできるのは、プラットフォームごとに 1 つだけです。
- **新しいユーザーとアカウントの連携**：**New users** で **Create a user**（既定。DingTalk では、自社組織のメンバーだけがログインできるように **CorpId** の入力も必要）または **Only linked users may sign in** を選びます。メールアドレスが同じでもアカウントは自動で統合されません。既存のメンバーは、先に別の方法でログインしてから **Account & security** で連携します。認証設定の名前や主要な識別項目を変更すると、既存の連携は解除されます。
- **通知でも同じ認証情報を利用**：設定が済んだら、[通知](notifications.md)で Feishu のダイレクトメッセージ、DingTalk の業務通知、WeCom のメッセージチャネルを追加できます。同じ認証情報が使われるため、シークレットを再入力する必要はありません。

## パスキー（Passkey）

パスワードの代わりに、指紋、顔、ハードウェアセキュリティキーでログインできます。最初は有効になっていないため、先にプラグインを有効にします。

1. アプリのディレクトリで次のコマンドを実行します。

```bash
pnpm nocobase plugin register auth-passkey
```

2. アプリを再起動します。
3. **System settings › Authentication** で **`+`** をクリックし、**Passkey** を追加してオンにします。

![System settings › Authentication でのパスキーの設定：1 パスキーの項目、2 オン・オフの切り替え、3 ブラウザーに表示される名前](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- ブラウザーでパスキーを使えるのは、HTTPS または `localhost` でアクセスした場合だけです（IP アドレスでは使えません）。パスキーでログインするときは、二要素認証のコードを入力する必要はありません。
- オンにすると、メンバーは **Personal settings › Account & security** で自分のパスキーを追加、名前変更、削除できます。ほかのログイン方式を 1 つ以上残す必要があり、パスキーだけにすることはできません。

ログインページには、オンになっている方式が自動で表示されます（外部サービスとパスキーが合わせて 3 つ以上になると、アイコンだけの表示になります）。

![ログインページ：1 アカウントとパスワードの入力欄、2 Feishu・DingTalk・WeCom のボタン、3 パスキーでのログイン](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## セッションとセキュリティの設定

**System settings › Authentication › Sessions & security** で、セッションとログインの保護を管理します。

- **セッション**：**Stay signed in for**（ログインの有効期間）、**Refresh interval**（更新間隔）、**Stored in**（保存先。データベースまたはキャッシュのみ）、**Cookie cache** を調整します。
- **ログイン回数の制限**：制限のオン・オフを切り替え、**Time window**（集計する時間）と **Requests per window**（時間内の最大リクエスト数）を設定します。
- **鍵、Cookie、ログインできないアカウント**：署名鍵の状態、Cookie の安全性、外部サービスのトークンの暗号化状態に加え、**Disabled users**（無効なユーザー）と **Service accounts**（サービスアカウント）の数を確認できます。
- **重要な操作の前の再確認**：検証プラグインを有効にすると、機密データのエクスポートや重要なアカウントの無効化などの前に、もう一度本人確認を求められます。

## 個人のセキュリティとログイン中のデバイス

メンバーは **Personal settings › Account & security**（`/main/me/security`）で、自分のセキュリティ設定を管理します。

- **プロフィールとパスワード**：表示名とパスワードを変更します。パスワードの変更時に、ほかのデバイスから同時にログアウトすることもできます。
- **外部アカウント**：利用できる企業 SSO、Feishu / DingTalk / WeCom、ソーシャルアカウントを確認し、連携または解除します（ログイン方法が 1 つしかない場合は解除できません）。
- **二要素認証とパスキー**：管理者がオンにすると表示されます。QR コードを読み取って認証アプリを登録し、バックアップコードを保存または再発行できます。パスキーは **Add passkey** をクリックし、指紋、顔、画面ロック、セキュリティキーの案内に沿って登録します。
- **ログイン中のデバイス**：ブラウザーとコマンドラインの有効なセッションを確認し、個別にログアウトするか、**Sign out of all other devices** でほかのすべてのデバイスからログアウトします。

![Personal settings › Account & security：1 外部アカウントの連携、2 二要素認証、3 パスキーの管理、4 ログイン中のデバイス](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## 管理権限

[ロールと権限](roles-and-permissions.md)では、認証ページへのアクセス権と、設定の **View** および **Configure**（機密操作）の権限が分かれています。どちらもブラウザーでログインしている場合にのみ有効で、API キーでは操作できません。

## 自然言語で Coding Agent に認証を組み込ませる

```prompt
プリインストール済みの Feishu とパスキーのプラグインを有効にして、終わったら管理画面で次に何を設定すればよいか教えてください。
```

```prompt
社内の Active Directory でログインできるようにしてください。Sales-East グループは営業担当のロールに対応付け、パスワードでのログインも予備として残してください。
```

## 関連ドキュメント

- メンバーのアカウント管理、招待の送信、管理者によるセッションの失効：[ユーザー](users.md)
- メール送信と Feishu、DingTalk、WeCom の通知チャネルの設定：[通知](notifications.md)
- スクリプトや外部連携用の認証情報の発行：[API キー](api-keys.md)
- 開発者向けの認証設定と拡張ガイド：[開発 › 認証](../../develop/app/server/authentication.md)
