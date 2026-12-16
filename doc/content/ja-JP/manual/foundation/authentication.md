---
title: 認証
metaDescription: NocoBase 3 の認証基盤を解説：System settings で有効なログイン方式・登録ポリシー・パスワード復旧要件・セッション設定を確認し、Personal settings でパスワード変更と端末管理を行う方法を紹介します。
---

**認証**基盤は `@nocobase/app-plugin-authentication` プラグイン（Better Auth ベース）により提供され、「現在のリクエストが誰か」を判定します。ログイン方式、セッション維持、CLI デバイス認証、SSO、多要素認証を担い、ログイン後に何ができるかは[ロールと権限](roles-and-permissions.md)で制御します。

- **管理者向け確認画面**：**System settings › Accounts & permissions › Authentication**（`/settings/authentication`、有効設定と設定元を読み取り専用表示）
- **メンバー向けセルフサービス**：**Personal settings › Account › Account & security**（`/me/security`、全サインインユーザー利用可能）

## System settings：有効設定一覧と 4 つのタブ

認証ポリシーはアプリ全体のセキュリティを左右するため、アプリ設定（`config.yml`・環境変数・`server/config/auth.ts`）で管理され、デプロイや再起動時に反映されます。**System settings › Authentication** では現在有効な値・設定元（`config.yml` / `env` / `Code` / `Default`）・要確認アラートをシークレット非表示で一覧確認できます。

![System settings › Accounts & permissions › Authentication で要確認アラート、有効なログイン方式一覧、設定元、および OIDC・ソーシャル・2FA・パスキーの有効化ガイドを確認する](/assets/manual/foundation/authentication-settings.png)

上部の **要確認バナー（items need attention）** は本番で抜けやすい設定（`app.publicOrigin` 未設定によるメールリンク／コールバック URL 生成不可、パスワード復旧オフなど）を自動指摘します。下部は以下の 4 タブです。

### 1. Sign-in methods（ログイン方式）

標準有効および追加可能なログイン方式と、組み込みの **How to enable** ガイドを表示します。

- **標準で有効**：
  - **Password**：メールまたはユーザー名＋パスワード（`emailAndPassword · username()`）。
  - **Command line sign-in**：[アプリ CLI](../agent/app-cli.md) 向けのブラウザ `/device` 承認ログイン（`deviceAuthorization() · bearer()`）。
  - **API keys**：スクリプト・CI・外部連携向けの `x-api-key` 認証（`apiKey()`、詳細は[API キー](api-keys.md)）。
- **必要に応じて有効化**：
  - **Single sign-on（OIDC）**：`genericOAuth()` で Feishu、DingTalk、WeCom、Okta、Microsoft Entra ID などの企業 IdP と連携。
  - **Social accounts**：`socialProviders` で Google、GitHub、Microsoft ログインを追加。
  - **Two-factor authentication / Passkeys**：公式 Better Auth プラグイン（`twoFactor()` / `passkey()`）とマイグレーションを追加して有効化。
  - **LDAP・プラットフォーム SSO**：オプションの `@nocobase/app-plugin-auth-ldap` で LDAP / Active Directory と連携可能。Enterprise の[マルチアプリ](../platform/multi-app.md)構成ではプラットフォーム IdP／SSO プラグインにより親・子アプリ間の統合ログインを実現します。

### 2. Registration（登録）

新規メンバーの参加ポリシーを表示します。

- **Self-registration（自己登録）**：初期状態は許可（`auth.emailAndPassword.disableSignUp`）。社内業務アプリでは自己登録をオフにし、[ユーザー](users.md)画面からの招待リンク経由のみに限定するのが一般的です。オフにするとログイン画面の登録導線が消え、サーバー側でも直接登録リクエストを拒否します。
- **メール認証と登録後自動ログイン**：システムメーラー設定済みの環境でメール確認を必須化できます。

### 3. Password & recovery（パスワードと復旧）

パスワード文字数（初期値 `8–128` 文字）、ユーザー名形式、および **Forgot password（メールによる再設定）** の 3 条件を表示します。**以下 3 つすべてが揃った場合のみ**ログイン画面にセルフ復旧が表示されます。

1. `auth.passwordReset.enabled` が有効であること
2. 有効なシステムメーラー（`mailers`）が設定されていること
3. リセットリンク生成用の公開 URL `app.publicOrigin` が設定されていること

未有効時は管理者が[ユーザー](users.md)画面からパスワードをリセットします。

### 4. Sessions & security（セッションとセキュリティ）

- **セッション有効期間**：初期値 `7 日`、アクティブ利用時は最大 1 日に 1 回自動延長。
- **保存先と強制失効**：既定でデータベース保存（クラスター環境では共有ストレージ対応）され、管理者が[ユーザー](users.md)画面から対象ユーザーの全セッションを即時失効可能。
- **Cookie と鍵管理**：既定で `HttpOnly`・`SameSite=Lax`。本番では全インスタンス共通の永続鍵 `secrets.keys`（現行鍵を変更すると全員再ログインが必要）と HTTPS 向け信頼オリジンを設定します。

## Personal settings：Account & security

すべてのサインインユーザーは右上メニューから **Personal settings › Account › Account & security**（`/me/security`）を開き、自分の認証セキュリティを管理できます。

![Personal settings › Account & security でログイン情報、パスワード変更、ブラウザと CLI のログイン端末一覧と一括サインアウトを確認する](/assets/manual/foundation/account-security.png)

- **ログイン情報とパスワード変更**：ユーザー名・メールの確認（変更は管理者へ依頼）および本人パスワードの変更。
- **Signed-in devices（ログイン済み端末）**：稼働中のブラウザ・アプリ CLI セッションを一覧確認し、個別端末の **Sign out** や **Sign out of all other devices** による他端末一括切断が可能。
- **外部アカウント連携**：OIDC やソーシャルログイン設定済みの場合、ここで紐付け・解除を管理します。

## エージェント協働時の活用

招待専用化、企業 OIDC 連携、2FA／パスキー導入などを行う際は、ローカルエージェントへ目的を伝えるだけで対応できます。

```prompt
アプリを招待専用（自己登録オフ）に変更し、Feishu OIDC シングルサインオンを設定してください。
既存のパスワードログイン、CLI デバイス認証、API キーは維持し、ログイン画面のボタンと整合させたうえで System settings › Authentication に警告が残らないことを確認してください。
```

エージェントは `nocobase-app-plugin-authentication` Skill に従ってサーバー／クライアント設定を対で更新し、既存拡張を壊さずにマイグレーションを追加します。再起動後、**System settings › Authentication** で状態とアラートを確認して検収できます。

## 関連ドキュメント

- メンバー招待・パスワードリセット・セッション強制失効：[ユーザー](users.md)
- スクリプト・CI・外部システム向け認証キー：[API キー](api-keys.md)
- デバイス承認ログインで外部コーディングエージェントを接続：[アプリ CLI](../agent/app-cli.md)
- 開発者向けの認証構成・拡張ガイド：[開発 › 認証](../../core/using-plugins/authentication/sign-in.md)
