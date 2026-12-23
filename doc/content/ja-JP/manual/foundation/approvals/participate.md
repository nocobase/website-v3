---
title: 承認の申請と処理
description: 承認センターで承認を申請し、下書きを保存し、進み具合を確認し、ToDo を処理し、代理を設定し、CC を確認し、承認申請を印刷する方法を説明します。
---

メインメニューの **Approvals** をクリックすると承認センターが開きます。ログインしている人は誰でも使え、自分が申請した、処理した、または CC された承認申請だけが表示されます。メニューの数字は、あなたの処理を待っている件数です。

| リスト | 内容 |
| --- | --- |
| Waiting for me | あなたが処理する番の承認申請。**To revise** には、あなたが取り下げた、または差し戻された承認申請が表示される |
| Handled by me | あなたが承認、却下、差し戻し、完了した承認申請 |
| Started by me | あなたが送信した承認申請と下書き |
| Copied to me | あなたに CC された承認申請 |
| Approval delegation（プロフェッショナル版） | あなたが設定した代理と、代理人が処理する承認申請 |

![「Started by me」リスト。申請者が送信した承認申請とそのステータスが表示されている](/assets/manual/foundation/approvals/center-mine.png)

## 申請

1. **Start an approval** をクリックし、検索するかカテゴリーから承認を探します。
2. フォームに入力します。横に、通るステップと処理者が表示されます。
3. **Submit** をクリックします。

![申請フォーム。右側に、この承認申請が通るステップが表示されている](/assets/manual/foundation/approvals/start-form.png)

途中で中断するときは **Save draft** をクリックします。後で **Started by me** から続きを入力したり、削除したりできます。

## 進み具合の確認

**Started by me** で承認申請を開きます。進捗バーで今どのステップにあり、誰を待っているかが分かり、右側の **Activity** に各自の意見と時刻が表示されます。

| したいこと | 方法 |
| --- | --- |
| 申請を取り下げる | **Withdraw** をクリックする。承認者は処理しなくなり、ステータスは「Withdrawn, to revise」（取り下げ、修正待ち）になる。使えない場合は、ボタンにマウスを合わせると理由が表示される |
| 処理者に催促する（プロフェッショナル版） | **Remind** をクリックする。1 時間に 1 回まで |
| 取り下げや差し戻しの後に修正する | **Waiting for me** の **To revise** で同じ承認申請を開き、修正して **Resubmit** をクリックする。フローは最初から始まる |
| 申請をやめる | 取り下げや差し戻しの後に **Cancel request** をクリックする。承認申請は終了し、修正も送信もできなくなる |

![申請者が取り下げた承認申請。修正待ちで、修正して再申請することも、申請を取り消すこともできる](/assets/manual/foundation/approvals/document-withdrawn.png)

![差し戻された承認申請。ページ上部に差し戻した人と意見が表示されている](/assets/manual/foundation/approvals/document-returned.png)

承認、却下、差し戻しのときは通知が届きます。

## 処理

1. **Waiting for me** で承認申請を開き、内容を確認します。
2. **Approval comment** に意見を入力します。
3. 操作を選び、**Next item** をクリックして続けます。

![マネージャーが開いた承認申請。タスクカードに意見欄と Approve、Reject、Return のボタンがある](/assets/manual/foundation/approvals/document-handler.png)

使える操作は承認の設定で決まります。

| 操作 | 結果 |
| --- | --- |
| Approve | 次のステップへ進む。複数人で承認するときは、ルールに従ってほかの人を待つ |
| Reject | 承認申請が終了する。比率または人数で決めるときは反対 1 票になる |
| Return | 申請者または前のステップに戻し、修正してもらう |
| Complete | 求められた内容を入力すると次のステップへ進む |
| Transfer（プロフェッショナル版） | このステップを別の人が処理する |
| Add signer（プロフェッショナル版） | 別の人と一緒に処理する、または先に意見を聞く |
| Comment | コメントを残すだけで、フローには影響しない |

差し戻すときは、誰に戻すかを選びます。

![差し戻しダイアログ。申請者またはマネージャー承認のステップを選び、意見を入力できる](/assets/manual/foundation/approvals/return-dialog.png)

Transfer と Add signer は **More** にあります。

![プロフェッショナル版のタスクカード。More メニューに Transfer、Add signer と、サンプルアプリが追加したカスタム操作 Request info がある](/assets/manual/foundation/approvals/task-more-menu.webp)

- **Transfer**: 引き継ぐ人を選び、理由を書きます。

  ![Transfer ダイアログ。引き継ぐ人を選び、メモを入力する](/assets/manual/foundation/approvals/transfer-dialog.webp)

- **Add signer**: 追加する人を選び、何を確認してほしいかを書きます。

  ![Add signer ダイアログ。追加する人を選び、意見を入力する](/assets/manual/foundation/approvals/add-signer-dialog.webp)

- **意見を求められたとき**: **Agree** または **Disagree** を選んで意見を書きます。最終的には元の処理者が決めます。

アプリに[カスタム操作](../../../core/using-plugins/approvals/actions.md)がある場合もあります。画像の **Request info** は、前の承認者に質問するための操作です。

## 代理

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

出張や休暇の前に、承認の処理をほかの人に任せられます。

1. 承認センターの左側で **Approval delegation** をクリックし、**New delegation** をクリックします。
2. 代理人と開始日、終了日を選びます。どちらの日も含まれます。
3. 保存します。

![New delegation。代理人、期間、タイムゾーンを選び、下に有効期間のプレビューが表示される](/assets/manual/foundation/approvals/delegation-new.webp)

代理が始まると次のようになります。

- 期間中に新しく届いた承認は代理人が処理し、アクティビティにあなたの代理であることが表示されます。
- すでにあなたに届いている承認は、引き続きあなたが処理します。
- 代理を許可していないステップは、あなた本人が処理します。

**My delegations** で変更や取り消しができ、**Delegated approvals** で代理人が処理する承認申請を確認できます。

![Approval delegation ページの My delegations。開始前の代理が 1 件あり、編集や取り消しができる](/assets/manual/foundation/approvals/delegations.webp)

## CC

CC された承認申請は確認するだけでよく、処理は不要です。**Copied to me** で開いて確認し、コメントもできます。

読んだら **Mark as read** をクリックします。開いただけでは既読になりません。

![「Copied to me」リスト。CC された承認申請が未読と既読のタブに分かれている](/assets/manual/foundation/approvals/center-cc.png)

## 印刷

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

送信済みの承認申請を開き、ヘッダーの **Print** をクリックします。

1. テンプレートを選びます。**Standard document** はそのままプレビューして印刷できます。Word テンプレートはプレビューしてから **Download Word** をクリックし、Word で印刷します。
2. **Standard document** では、フォームの内容、添付ファイルの一覧、承認結果、コメントから印刷する内容を選びます。
3. 承認結果は 2 種類から選べます。
   - **Results of each step**: 最新の送信での各ステップの結果、意見、処理者、日時。以前に差し戻されたことがある場合は、表の下にその旨が表示されます。
   - **Full process**: 差し戻しや転送も含めた、すべての送信の過程。
4. **Print** をクリックします。PDF にするには、ブラウザーの印刷画面で「PDF に保存」を選びます。

スマートフォンでは、先にテンプレートと印刷する内容を選び、**Preview** をタップします。**Back to options** で戻っても選んだ内容は残ります。

![Standard document の印刷プレビュー。左側でテンプレートと印刷する内容を選び、右側にプレビューが表示される](/assets/manual/foundation/approvals/print-dialog.webp)

![Word テンプレートのプレビュー。内容が入った Word ファイルをダウンロードできる](/assets/manual/foundation/approvals/print-word.webp)

テンプレートが見つからない場合は、承認申請がまだそのテンプレートを使えるステータスになっていないか、あなたが印刷できる人に含まれていない可能性があります。テンプレートは承認管理者がデザイナーで設定します。[印刷テンプレート](designer.md#印刷テンプレート)を参照してください。

承認の経過を表計算ソフトで扱うには、**More actions › Export approval record (CSV)** をクリックします。
