---
title: 通知
metaDescription: NocoBase が対応する 5 つの通知チャネル（アプリ内・メール・Feishu/DingTalk ボット・SMS・ブラウザー通知）と、テンプレート、配信履歴、個人設定、受信箱を解説します。
---

**通知**は、システムや業務イベント発生時にアプリ内受信箱、メール、チャットボット、SMS、ブラウザー通知でメンバーへ単方向アラートを届け、個人の受信設定と受信箱ワークスペースを提供します。個人の業務メール送受信や顧客スレッド管理を担う[メール](mail.md)とは役割が分離されています。

- **管理画面**：**System settings › Notifications**（`/main/settings/notifications`）
- **個人設定**：**Personal settings › Notifications**（`/main/me/notifications`）
- **受信箱**：上部バーの受信箱アイコンおよび `/main/inbox`

## 対応する通知チャネル

| チャネル | 主な設定 | 補足 |
| --- | --- | --- |
| **アプリ内通知** | 標準組み込み | **WebSocket リアルタイム配信**で上部バー受信箱と `/main/inbox` へ即時反映（ポーリング不要で未読数更新）、業務ショートカット操作に対応 |
| **メール** | **SMTP** または **Resend** の認証情報と送信元 | パスワード再設定や招待メールと共通。リンク生成のため `app.publicOrigin` を設定 |
| **Feishu / DingTalk ボット** | Webhook URL と任意の署名キー | 対象グループチャットへテキスト・リンクを送信 |
| **SMS** | Alibaba Cloud / Tencent Cloud の署名・テンプレート ID・認証情報 | `title` と `body` を含む事前承認済みテンプレートが必要 |
| **ブラウザー通知** | **Runtime configuration** で VAPID 秘密鍵と連絡先を設定 | タブを閉じていても通知可能。鍵変更時は再購読が必要 |

**System settings › Notifications › Channels** でチャネルの追加・編集・停止・テストを行えます（テスト送信は **Delivery logs** に記録）。`config.yml` 定義のチャネルも画面で上書き・復元でき、環境変数由来の項目は読み取り専用です。

![System settings › Notifications の Channels タブ：組み込み受信箱やブラウザー通知の状態と配信数を表示](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## テンプレート・配信履歴・実行設定

- **Notification templates**：業務側で登録されたテンプレート、チャネル方針（必須・既定オン・既定オフ・送信側選択）、直近 7 日の送信数を確認できます。編集可能なテンプレートは言語ごとに件名・本文・変数を調整してプレビューできます。

![System settings › Notifications の Notification templates タブ：カテゴリ別のテンプレートとチャネル方針を表示](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Delivery logs**：ステータス（失敗・再試行中・結果不明・待機中・受理済み）、チャネル、期間で配信単位の明細を確認します。失敗は理由を添えて再試行でき、**結果不明** は宛先チャネルを確認してから再送判断します。
- **Runtime configuration**：再試行回数（既定 `1` 回）、再試行間隔（既定 `5` 秒）、ユーザー単位のレート制限、Web Push の VAPID 設定を調整し、現在のキューバックエンドを確認します。

## 個人設定と受信箱

- **個人設定（`/main/me/notifications`）**：カテゴリごとに任意チャネルのオン／オフを切り替え（必須通知は固定）、HTTPS 環境でブラウザー通知デバイスを登録・管理します（iOS / iPadOS は Safari でホーム画面に追加してから有効化）。
- **受信箱（`/main/inbox`）**：**Pending** / **Unread** / **All** で整理し、既読化、対象レコードへの移動、承認・却下などのインライン操作を行えます。

![受信箱ワークスペース：左で未処理・未読を絞り込み、右で本文確認と業務ページへの移動を実行](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## 管理権限

[ロールと権限](roles-and-permissions.md)では、ページアクセス権と **View**、**Manage**（テスト・再試行・文面編集、機密操作）、**Configure**（チャネルと実行設定の変更、機密操作）を分離して管理します。

## 自然言語で Coding Agent に業務通知を組み込ませる

```prompt
購買承認に 2 つの通知を追加してください：
1. 申請時に承認者へ通知（アプリ内必須、メール既定オン、ブラウザー通知既定オフ）。詳細ページへのリンクと受信箱からの承認／却下ボタンを付ける。
2. 承認・却下後に申請者へアプリ内とメールで通知する。
同一イベントの重複送信を防ぎ、管理者がシステム設定から言語別に文面を調整できるようにする。
```

## 関連ドキュメント

- 個人・チームメールボックス：[メール](mail.md)
- 通知管理権限の割り当て：[ロールと権限](roles-and-permissions.md)
- 開発者向けリファレンス：[開発 › 通知](../../core/using-plugins/notifications/notification.md) · [プロバイダー](../../core/using-plugins/notifications/providers.md) · [アプリ内通知](../../core/using-plugins/notifications/in-app.md) · [Web Push](../../core/using-plugins/notifications/web-push.md)
