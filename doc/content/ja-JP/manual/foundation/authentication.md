---
title: 認証
metaDescription: NocoBase が対応するログイン方式（パスワード、企業 SSO、ソーシャル、2FA、パスキー、CLI、API キー）、登録・パスワード復旧・セッション保護と端末管理を解説します。
---

**認証**は訪問者の本人確認を担い、標準のパスワードログインから企業 SSO、ソーシャルログイン、二要素認証（2FA）、パスキー（Passkey）まで段階的に拡張でき、セルフ登録、メールによるパスワード再設定、複数端末セッション管理を備えます。ログイン後のアクセス制御は[ロールと権限](roles-and-permissions.md)、アカウント管理は[ユーザー](users.md)が担当します。

- **管理画面**：**System settings › Authentication**（`/main/settings/authentication`）
- **個人設定**：**Personal settings › Account & security**（`/main/me/security`）

## 対応するログイン方式

| 区分 | 対応方式 | 有効化方法 |
| --- | --- | --- |
| **標準組み込み** | **ID / メール + パスワード**、**CLI デバイスログイン**（[アプリ CLI](cli-and-mcp.md) 用に `/device` で承認）、**[API キー](api-keys.md)** | そのまま利用可能 |
| **必要に応じ追加** | **企業 SSO**（Feishu、DingTalk、WeCom、Okta、Microsoft Entra ID などの OIDC / SAML）、**LDAP / Active Directory**（ロールマッピングと管理画面での接続テスト対応）、**ソーシャルログイン**（Google、GitHub、Microsoft）、**二要素認証（2FA）**（主要認証アプリ + ワンタイムリカバリーコード）、**パスキー（Passkey）**（指紋・顔認証・ハードウェアセキュリティキー） | Coding Agent へ設定・コード追加を依頼し再デプロイ（2FA・パスキーはマイグレーションも実行） |

![System settings › Authentication：1 方式・ポリシーのタブ、2 標準・追加方式の一覧、3 ログイン画面の表示構成](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **方式・ポリシーのタブ**：**Sign-in methods** で各方式の状態を確認し、**Registration / Password & recovery / Sessions & security** でポリシーをオンライン変更します（環境変数やデプロイ設定で固定された項目は読み取り専用）。
2. **標準・追加方式の一覧**：各方式の設定元と状態を表示。追加方式は **How to enable / Add provider** から Coding Agent 向けプロンプトをそのままコピーできます。
3. **ログイン画面の表示構成**：実際のログインページに出るフォームと外部ログインボタンを一覧確認できます。

## 登録・パスワード復旧・セッション方針

- **登録**：セルフ登録、登録後自動ログイン、メール認証の切替と、招待・認証メールに使う[通知](notifications.md)メールチャネルを選択します。
- **パスワードと復旧**：文字数下限／上限と、メールによるパスワード再設定を有効化します。
- **セッションとセキュリティ**：ログイン維持期間、更新間隔、セッション保存先（DB またはキャッシュのみ）、ログイン頻度制限を設定し、無効化アカウント数を確認します。さらに**機密操作前の再認証**にも対応し、データ出力・アカウント停止・重要設定変更の直前に本人再確認を求められます。

## 個人アカウントのセキュリティと端末管理

**Personal settings › Account & security**（`/main/me/security`）では、パスワード変更（他端末同時サインアウト可）、稼働中のブラウザー／CLI セッション確認と個別サインアウト、SSO やソーシャルアカウントの紐付け解除を行えます。

![Personal settings › Account & security：パスワード変更とログイン済み端末の管理画面](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## 管理権限

[ロールと権限](roles-and-permissions.md)でページアクセス権と `authentication.settings` の **View / Configure**（機密操作）を分離しており、いずれもブラウザーセッション限定（API キー不可）です。

## 自然言語で Coding Agent に SSO や 2FA を組み込ませる

```prompt
このアプリに Feishu SSO ログインを追加してください。「ユーザー」で招待済みのメンバーだけが連携してログインできるようにし（自動アカウント作成は禁止）、ログイン画面に Feishu ログインボタンを表示してください。
```

## 関連ドキュメント

- メンバー招待・アカウント停止・管理者によるセッション失効：[ユーザー](users.md)
- パスワード再設定や招待のメールチャネル設定：[通知](notifications.md)
- スクリプトや外部連携向け認証キー：[API キー](api-keys.md)
- ログイン後のページアクセス、業務操作、行レベルデータ権限の設定：[ロールと権限](roles-and-permissions.md)
- 開発者向けリファレンス：[開発マニュアル › 認証](../../develop/app/server/authentication.md)
