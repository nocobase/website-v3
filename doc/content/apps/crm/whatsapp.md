---
title: WhatsApp
description: Connect your WhatsApp Business numbers to NocoCRM, link conversations to leads and contacts, and reply from the CRM.
---

NocoCRM receives the messages sent to your WhatsApp Business numbers, links each conversation to a lead or a contact, and lets your team reply within WhatsApp's 24-hour window. The agents also read these conversations when they follow up.

![The WhatsApp page showing conversations awaiting a reply](https://static-docs.nocobase.com/v3/apps/crm/whatsapp.webp)

## Connect a number

An administrator connects numbers through a Meta app:

1. Open **System settings › WhatsApp**.
2. On the **Setup** tab, enter the Meta app's **App secret** and save it.
3. On the **Numbers** tab, select **Add number**, enter the **Phone number ID**, **WhatsApp Business Account ID** and **Access token**, and choose the **Connection mode**:
   - **Coexistence** (recommended): the number stays in the WhatsApp Business app on the phone. Replies sent from the app are synced to the CRM, and earlier chats are imported once.
   - **Cloud API only**: the number can no longer be used in the phone app.
4. Back on **Setup**, under **Webhook**, copy the **Callback URL** and **Verify token** into the Meta app and subscribe to `messages`. For a coexistence number, also subscribe to `smb_message_echoes` and `history`.

You can connect several numbers. The list shows each number's quality rating, messaging limit and last delivery, and **Check** tests its connection. **Processing** on the **Setup** tab shows whether deliveries are being processed and lets you retry failed ones. A number that has conversations cannot be removed. If it is only a test number, an administrator can first choose **Delete conversation** in each conversation's menu and then remove the number. A deleted conversation cannot be recovered, so do not do this with real customer conversations.

![The WhatsApp page in System settings, listing the connected numbers](https://static-docs.nocobase.com/v3/apps/crm/whatsapp-settings.webp)

## Link conversations to records

When a customer's phone number matches exactly one lead or one contact, the conversation is linked automatically. Other conversations go under **Unlinked**. Open one of them to:

- **Link to record**: link the conversation to a lead or a contact. A contact's messages also show on their company and opportunities.
- **New lead**: create a lead from the chat and link it.
- **Not a customer** or **Mark as spam**, and **Restore** to undo either.

With several numbers, filter the list by number with **All numbers**.

## Reply

Within 24 hours of the customer's last message, you can type a message or attach a file of up to 20 MB. The reply box shows how much of the window is left, and each message shows whether it has been sent, delivered and read. Replying needs the **Send WhatsApp messages** permission, which both sales roles have.

Until someone replies, the conversation shows **Awaiting reply** and the number of messages received since the team last replied.

## WhatsApp on a record

The **WhatsApp** tab of a lead, contact, company or opportunity shows its conversations, and the number on the tab counts the messages. When there are several contacts, switch between them at the top. **Open conversation** opens the conversation to reply. Each conversation adds a line to the timeline and counts as contact with the customer.

![A company's WhatsApp tab showing a contact's conversation](https://static-docs.nocobase.com/v3/apps/crm/company-whatsapp.webp)

30 minutes after the customer's last message, the lead and the customer's open opportunities are followed up; see [Lead follow-up](lead-follow-up.md) and [Opportunity follow-up](opportunity-follow-up.md). Follow-ups read up to 30 messages from the last 180 days.

People who can see a record can see its conversations. Unlinked conversations are visible to everyone who can open the WhatsApp page.

## Not yet supported

- Sending template messages outside the 24-hour window. For a coexistence number, reply on the phone instead.
- Messaging a customer known only by a username.
- Assigning a conversation to a particular person, and notifications of new messages.
