---
title: 承認管理
description: 承認管理の権限を設定し、すべての承認申請を確認し、止まっているものに対応し、終了させ、ToDo を引き継ぎ、アプリのデフォルトの承認通知を設定する方法を説明します。
---

承認管理者は **システム設定 › Approvals** で、アプリのすべての承認と承認申請を確認し、止まっているものに対応します。自分の承認だけを処理する場合は、[承認センター](center.md)で足ります。

## 権限の設定

**システム設定 › Roles & permissions** の **System settings** タブで、ロールが「Approvals」ページを開けるようにし、権限を選びます。承認管理を開くには、「View approval flows」と「View all approvals」の少なくとも一方が必要です。

| したいこと | 必要な権限 |
| --- | --- |
| 承認とバージョンの閲覧 | View approval flows |
| フローの変更、バージョンの使用、承認の有効化 | View approval flows、Manage approval flows |
| この環境の処理者の選択 | View approval flows、Configure approval participants |
| バージョンや承認の削除 | View approval flows、Delete approval flows |
| すべての承認申請の閲覧 | View all approvals |
| 止まっている申請への対応、終了 | View all approvals、Manage approvals |
| ToDo の引き継ぎ（プロフェッショナル版） | View all approvals、Hand over tasks |

- 現在のバージョンの処理者を変更するには、「Manage approval flows」も必要です。
- 「Manage approval flows」はシステム管理者に相当する権限です。システム管理者だけに付与してください。

## すべての承認申請を見る

**Items** タブを開き、ステータス別に承認申請を見ます。承認で絞り込んだり、番号、タイトル、申請者で検索したりできます。**Waiting longest** で並べ替えると、最も長く待っているものが先に表示されます。

行をクリックすると承認申請が開き、詳細と各ステップの意見を確認できます。

![承認管理の「Items」タブ。すべての承認申請と現在のステップがステータス別に表示されている](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items.png)

## 止まっている承認申請に対応する

### 管理者が転送する

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

処理者が対応できないときは、承認申請を開き、**Transfer (administrator)** をクリックして引き継ぐ人を選びます。

### 処理者を指定する

処理者が見つからないときの動作は、エディションによって違います。

- **プロフェッショナル版**: デフォルトではそのステップで止まり、**Needs an assignee** に表示されます。開いて **Assign** をクリックします。
- **コミュニティ版**: 送信や処理のときに失敗したことが表示されます。処理者を補ってからもう一度試します。

その後、再発しないように、該当するロールにメンバーを追加するか、このステップの処理者を変えます。

### 外部との同期を再試行する

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

承認の結果を外部システムに送るとき、何度か試しても成功しないと、アクティビティに「External sync failed」と表示されます。承認の結果には影響しません。

保守担当者に外部システムを復旧してもらってから、承認申請で **Retry external sync** をクリックし、アクティビティに「External sync complete」と表示されることを確認します。このボタンがない場合、そのメッセージは失われてもよいものなので、対応は不要です。

## 承認申請を終了させる

進行中または修正待ちの承認申請を開き、**More actions › Terminate** をクリックして理由を入力します。承認申請はすぐに終了し、申請者に通知が届き、理由はアクティビティに残ります。

## ToDo の引き継ぎ

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

退職や異動のときに、まだ処理していない ToDo をほかの人に渡します。

1. **Tools** タブの **Task handover** を開きます。
2. 引き継ぎ元と引き継ぎ先を選びます。一部の承認だけを引き継ぐ場合は、その承認を選びます。
3. プレビューで ToDo を確認し、確定します。
4. 1 回に引き継げるのは最大 200 件です。残りがある場合は、なくなるまで確定を続けます。

![Task handover。引き継ぎ元と引き継ぎ先を選ぶと、移す ToDo がプレビューされる](https://static-docs.nocobase.com/v3/manual/foundation/approvals-delegate.webp)

次の点に注意してください。

- 引き継がれるのは未処理の ToDo だけです。CC は元の人に残ります。
- 引き継ぎ元に有効な代理の設定があると、ページに表示されます。代理は ToDo と一緒には移らず、自動でも終了しないため、別に対応してください。
- その後の承認もロールで人を探すため、引き継ぎ元のロールも調整してください。
- 引き継ぎ先が同じステップの ToDo をすでに持っていると引き継げません。別の人を選ぶか、その承認を外します。

## デフォルトの通知設定

コミュニティ版もプロフェッショナル版も、アプリのデフォルトの通知を使います。**システム設定 › Notifications › Notification templates** で変更できます。組み込みの通知は 8 種類です。

| 通知 | 受信者 |
| --- | --- |
| New task | 処理者 |
| Copy | CC 受信者 |
| Approved | 申請者 |
| Rejected | 申請者 |
| Returned for changes | 申請者 |
| Terminated | 申請者 |
| Missing assignee（プロフェッショナル版） | 管理者 |
| Reminder（プロフェッショナル版） | 処理者 |

- **チャネル**: デフォルトではアプリ内メッセージ、メール、ブラウザーのプッシュ通知で送ります。CC はデフォルトではメールを送りません。
- **言語**: 受信者ごとに設定された言語で送ります。文面は言語ごとに保存します。
- **フィールド権限**: 受信者がそのステップで見られないフィールドは、通知に表示されません。
- **反映される範囲**: 変更すると、進行中の承認申請にも新しい文面が使われます。**Restore built-in text** で元の内容に戻せます。

プロフェッショナル版では、[フローやノードごとに通知を設定](designer.md#フローの通知を上書きする)できます。
