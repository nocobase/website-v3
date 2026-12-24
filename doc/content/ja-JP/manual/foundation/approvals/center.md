---
title: 承認センター
description: 承認センターで申請し、進み具合を確認し、申請を取り下げまたは取り消し、ToDo を処理し、代理を設定し、CC を確認し、承認申請を印刷、エクスポートする方法を説明します。
---

メインメニューの **Approvals** をクリックすると承認センターが開きます。ログインしているすべてのユーザーが利用でき、自身に関係する承認申請だけが表示されます。メニューの数字は、現在のユーザーが処理待ちの件数です。

| リスト | 内容 |
| --- | --- |
| Waiting for me | 現在のユーザーが処理または修正待ちの承認申請 |
| Started by me | 現在のユーザーが提出した承認申請と下書き |
| Handled by me | 現在のユーザーが処理済みの承認申請 |
| Copied to me | 現在のユーザーに CC された承認申請 |
| Approval delegation（プロフェッショナル版） | 現在のユーザーの委任および代理記録 |

## 申請する

1. **Start an approval** をクリックし、検索するかカテゴリーから承認を探します。
2. フォームに入力し、横に表示されるステップと処理者を確認します。
3. **Submit** をクリックします。

![申請フォーム。右側に、この承認申請が通るステップが表示されている](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form.png)

途中で中断するときは **Save draft** をクリックします。後で **Started by me** から続きを入力したり、削除したりできます。

## 進み具合を確認する

**Started by me** で承認申請を開きます。進捗バーで今どのステップにあり、誰を待っているかが分かり、**Activity** に各自の意見と時刻が表示されます。

- **処理者に催促する**（プロフェッショナル版）: **Remind** をクリックします。同じ承認申請には 1 時間に 1 回までです。
- **差し戻された後に修正する**: **Waiting for me** の **To revise** で開き、修正して **Resubmit** をクリックします。フローは最初から始まります。

承認、却下、差し戻しが行われると申請者へ通知が届きます。

![差し戻された承認申請。ページ上部に差し戻した人と意見が表示されている](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned.png)

### 取り下げと取り消し

**Withdraw**（取り下げ）は、修正するために申請を手元に戻す操作です。**Cancel request**（申請の取り消し）は、申請をやめる操作です。進行中の申請をやめるときは、先に取り下げてから取り消します。

| | 取り下げ | 申請の取り消し |
| --- | --- | --- |
| 使えるとき | 承認の進行中 | 取り下げや差し戻しの後 |
| その後 | 修正して再送信できる | 終了し、再送信できない |
| 確保した業務の枠 | 確保したまま | 解放される |

- デフォルトでは、まだ誰も処理していないときだけ取り下げられます。転送と追加署名も処理に含まれます。取り下げられない場合は、ボタンにマウスを合わせると理由が表示されます。
- 最後の行は、送信した時点で予算や休暇の残日数などを確保する承認に当てはまります。詳しい動作は承認の設定によります。もう送信しない場合は、申請を取り消して枠を解放してください。

![申請者が取り下げた承認申請。ステータスは「Withdrawn」で、修正して再申請することも、申請を取り消すこともできる](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn.png)

## ToDo を処理する

1. **Waiting for me** で承認申請を開き、内容を確認します。
2. **Approval comment** に意見を入力します。
3. 操作を選び、**Next item** をクリックして続けます。

![マネージャーが開いた承認申請。タスクカードに意見欄と Approve、Reject、Return のボタンがある](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler.png)

利用できる操作はノードの種類とフローの設定によって決まります。

**承認ノードの操作**

| 操作 | 結果 |
| --- | --- |
| Approve | 次のステップへ進む、またはほかの承認者を待つ |
| Reject | 承認申請が終了する |
| Return | 申請者または前のステップへ差し戻す |

比率または人数で議決する場合、却下は反対 1 票として扱われ、すぐには終了しません。アプリに[カスタム操作](../../../core/using-plugins/approvals/actions.md)が追加されている場合もあります。次の画像の **Request info** は、前の承認者に質問するための操作です。

**処理ノードの操作**

処理ノードはフォームへの追記や実務対応を行うためのステップであり、承認・却下の判断は行いません。必要な項目を入力して **Complete** をクリックすると次のステップへ進みます。

**共通操作**

**Comment** はすべての段階でメッセージを残すために使え、フローの進行には影響しません。

### 転送と追加署名

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

どちらもタスクカードの **More** にあります。

- **Transfer**: このステップを別の人に任せます。引き継ぐ人を選び、理由を書きます。
- **Add signer**: 別の人と一緒に処理するか、先に意見を聞きます。追加する人を選び、何を確認してほしいかを書きます。

意見を求められたときは、**Agree** または **Disagree** を選んで意見を書きます。最終的には元の処理者が決めます。

![プロフェッショナル版のタスクカード。More メニューに Transfer、Add signer と、サンプルアプリが追加したカスタム操作 Request info がある](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu.webp)

## 承認の代理

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

出張や休暇の前に、その期間に届く承認をほかの人に任せられます。**Approval delegation** を開くと、3 つのタブがあります。

### My delegations

**New delegation** をクリックし、代理人と開始日、終了日を選んで保存します。どちらの日も含まれます。

- 代理人に渡るのは、有効期間中に新しく届いた承認のみです。すでに割り当て済みのものは元の処理者が引き続き対応します。
- 代理を許可していないステップは本人が処理します。
- 代理は 1 段階までです。他者から委任された承認が、さらに別の代理人へ転送されることはありません。
- 始まっていない代理は編集や取り消しができます。始まっている代理は **Change end date** または **End now** で変更します。

![New delegation。代理人、期間、タイムゾーンを選び、下に有効期間のプレビューが表示される](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new.webp)

### Delegated to me

他者から現在のユーザーへ委任された代理が一覧表示されます。代理の承認申請も **Waiting for me** に表示され、通常と同様に処理でき、アクティビティには誰の代理として処理したかが記録されます。

### Delegated approvals と引き戻し

**Delegated approvals** には代理人が扱う承認申請が並び、委任元はいつでも進捗を確認できます。代理期間が終了しても、未処理の承認は自動的には戻りません。

- **委任元が引き戻す**: **Delegated approvals** で **Recall** をクリックし、本人の処理に戻します。
- **代理人が返す**: 代理人がタスクカードの **More** メニューで **Give back** をクリックします。

代理人のアカウントが無効になると、未処理の承認は「Needs an assignee」となり、委任元へ通知が届きます。**Delegated approvals** で **Choose an assignee** をクリックし、本人または別の担当者を選んで処理を続けます。

## CC

CC された承認申請は確認するだけでよく、処理は不要です。**Copied to me** で開いて確認し、コメントもできます。読んだら **Mark as read** をクリックします。開いただけでは既読になりません。

![「Copied to me」リスト。CC された承認申請が未読と既読のタブに分かれている](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc.png)

## 印刷とエクスポート

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

送信済みの承認申請を開き、ヘッダーの **Print** をクリックしてテンプレートを選びます。

- **Standard document**: 印刷する内容を選び、プレビューして **Print** をクリックします。PDF にするには、ブラウザーの印刷画面で「PDF に保存」を選びます。
- **Word テンプレート**: プレビューしてから **Download Word** をクリックすると、内容が入った `.docx` ファイルをダウンロードできます。印刷は Word で行います。

**Standard document** の承認結果は 2 種類から選べます。**Results of each step** は最新の送信だけを、**Full process** は差し戻しや転送も含めたすべての送信を表示します。

![Standard document の印刷プレビュー。左側でテンプレートと印刷する内容を選び、右側にプレビューが表示される](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog.webp)

承認の経過を表計算ソフトで扱うには、**More actions › Export approval record (CSV)** をクリックします。
