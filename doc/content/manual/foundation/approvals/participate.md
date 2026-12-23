---
title: Start and handle approvals
description: Start approvals, save drafts, follow progress, handle to-dos, set up delegation, view copies and print requests in the approval center.
---

Click **Approvals** in the main menu to open the approval center. Everyone who is signed in can use it, and each person sees only the requests they started, handled or were copied on. The number on the menu is how many are waiting for you.

| List | What it contains |
| --- | --- |
| Waiting for me | Requests it is your turn to handle, and under To revise, requests you withdrew or that were returned to you |
| Handled by me | Requests you approved, rejected, returned or completed |
| Started by me | Requests and drafts of your own |
| Copied to me | Requests copied to you |
| Approval delegation (Pro) | Your delegations, and the requests your delegate handles |

![The Started by me list, showing the applicant's requests and their status](/assets/manual/foundation/approvals/center-mine.png)

## Start

1. Click **Start an approval** and search for the approval or find it by category.
2. Fill in the form. The panel beside it shows which steps the request will go through and who handles them.
3. Click **Submit**.

![The start form, with the steps this request will go through on the right](/assets/manual/foundation/approvals/start-form.png)

Not finished yet? Click **Save draft**, then continue or delete it later in Started by me.

## Follow up

Open the request in Started by me. The progress bar shows which step it is at and who it is waiting for, and Activity on the right shows each person's comment and time.

| What you want | What to do |
| --- | --- |
| Take the request back | Click **Withdraw**. Approvers no longer handle it, and it becomes "Withdrawn, to revise". If you cannot, hover over the button to see why |
| Remind the handler (Pro) | Click **Remind**, at most once an hour |
| Revise it after withdrawing or a return | Open the same request under To revise in Waiting for me, make your changes and click **Resubmit**; the flow starts over |
| Drop it for good | After withdrawing or a return, click **Cancel request**. The request ends and can no longer be changed or submitted |

![A request the applicant withdrew: it is waiting to be revised, and can be changed and resubmitted, or canceled](/assets/manual/foundation/approvals/document-withdrawn.png)

![A returned request, with who returned it and their comment at the top](/assets/manual/foundation/approvals/document-returned.png)

You are notified when a request is approved, rejected or returned.

## Handle

1. Open the request in Waiting for me and check the content.
2. Enter your **Approval comment**.
3. Choose an action, then click **Next item** to continue.

![A request opened by the manager, with a comment box and the Approve, Reject and Return buttons on the task card](/assets/manual/foundation/approvals/document-handler.png)

Which actions you can use depends on the approval's settings:

| Action | Result |
| --- | --- |
| Approve | Moves to the next step; when several people approve together, it waits for the others as the rules require |
| Reject | Ends the request; when voting by ratio or count, it counts as one vote against |
| Return | Goes back to the applicant or an earlier step for changes |
| Complete | Moves on once you have filled in what is asked |
| Transfer (Pro) | Someone else handles this step |
| Add signer (Pro) | Someone else handles it with you, or gives an opinion first |
| Comment | Leaves a message without affecting the flow |

When returning, choose who it goes back to:

![The return dialog, where you can return to the applicant or the manager review step and enter a comment](/assets/manual/foundation/approvals/return-dialog.png)

Transfer and Add signer are under **More**:

![The Pro task card: the More menu holds Transfer, Add signer and the example's custom action Request info](/assets/manual/foundation/approvals/task-more-menu.webp)

- **Transfer**: choose who takes over and explain why.

  ![The Transfer dialog: choose who takes over and add a note](/assets/manual/foundation/approvals/transfer-dialog.webp)

- **Add signer**: choose who to add and say what they should confirm.

  ![The Add signer dialog: choose the signer and enter a comment](/assets/manual/foundation/approvals/add-signer-dialog.webp)

- **When someone asks for your opinion**: choose **Agree** or **Disagree** and explain. The original handler makes the decision.

The application may also offer [custom actions](../../../core/using-plugins/approvals/actions.md), such as Request info in the screenshot, which asks an earlier reviewer a question.

## Delegation

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Before you travel or take leave, let someone else handle your approvals:

1. In the approval center sidebar, click **Approval delegation**, then **New delegation**.
2. Choose the delegate and the start and end dates; both days are included.
3. Save.

![New delegation: choose the delegate, dates and time zone, with a preview of the period below](/assets/manual/foundation/approvals/delegation-new.webp)

Once it takes effect:

- Approvals that arrive during this period go to the delegate, and the activity shows they acted on your behalf.
- Approvals already waiting for you stay with you.
- Steps that do not allow delegation still need you.

Edit or cancel it in My delegations, and see what your delegate handles in Delegated approvals:

![My delegations on the Approval delegation page: one upcoming delegation that can be edited or canceled](/assets/manual/foundation/approvals/delegations.webp)

## Copies

Requests copied to you are for your information and need no action. Open them in Copied to me; you can also comment.

When you have read one, click **Mark as read**. Opening it does not change its read status.

![The Copied to me list, with requests under the Unread and Read tabs](/assets/manual/foundation/approvals/center-cc.png)

## Print

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Open a submitted request and click **Print** in the header:

1. Choose a template. You can preview and print the **Standard document** directly. For a Word template, preview it, click **Download Word** and print it from Word.
2. With the Standard document, choose what to print: form contents, attachments, approval results and comments.
3. Approval results come in two forms:
   - **Results of each step**: the result, comment, handler and time of each step in the latest submission. If the request was returned before, a line below the table says so.
   - **Full process**: every submission, including returns and transfers.
4. Click **Print**. To save a PDF, choose "Save as PDF" in the browser's print window.

On a phone, choose the template and contents first, then tap **Preview**. **Back to options** keeps your choices.

![Print preview of the Standard document, with templates and contents on the left and the preview on the right](/assets/manual/foundation/approvals/print-dialog.webp)

![Preview of a Word template; the filled-in Word file can be downloaded](/assets/manual/foundation/approvals/print-word.webp)

If a template is missing, the request may not be in a status it is available for, or you may not be among the people who can print it. Approval administrators set up templates in the designer; see [Print templates](designer.md#print-templates).

To work with the approval history in a spreadsheet, click **More actions › Export approval record (CSV)**.
