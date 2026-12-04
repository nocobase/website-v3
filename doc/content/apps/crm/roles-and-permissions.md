---
title: Roles and permissions
description: NocoCRM's built-in roles, what each role can see and do, and how an administrator assigns and adjusts roles.
---

What a person can see and do in NocoCRM depends on their roles. A person can have several roles, and their permissions add up.

## Built-in roles

| Role | Records | Sales capabilities |
| --- | --- | --- |
| **Salesperson** | Views all records, creates records, edits the records they own. Can delete only their own approval drafts and withdrawn requests. | **Send WhatsApp messages** |
| **Sales manager** | Views and edits all records. Deletes the records they created. | **Assign records to others**, **Decide approvals**, **Export records**, **Send WhatsApp messages** |
| **Administrator** | Everything, including all settings. | All |

**Records** means viewing, creating, editing and deleting leads, opportunities, companies, contacts, tasks and approvals; **Sales capabilities** are operations granted separately from records.

Both sales roles can open every CRM page, mail and WhatsApp, but not the CRM's settings. A person with no role can sign in but sees no CRM data.

Whatever the role, Approval review's analysis is shown only to the approvers, and Task preparation only to the task's owner and participants.

## Add members and assign roles

1. Open **System settings › Users** and select **New user**, or select **Invite users** to send an invitation link, which is valid for 7 days.
2. Choose the person's roles in the user form.

People cannot sign up on their own. A person who still owns, has created or needs to approve CRM records cannot be deleted; disable them instead.

![The Users page showing the demo team and their roles](/assets/apps/crm/users.png)

## Change a role's permissions

Open **System settings › Roles & permissions**. For each role, set what it can do with **Leads**, **Opportunities**, **Companies**, **Contacts**, **Tasks** and **Approvals**: **View**, **Create**, **Edit** and **Delete**, each with **All Records** or **Records I Own** (Delete can also be **Records I Created**). **Sales capabilities** holds the four capabilities listed in the table above.

![The Roles & permissions page with the System administrator role selected](/assets/apps/crm/roles.png)

The pages a role can open are set separately from what it can do with records. **Permission check** shows what a person can do and why.

The sales roles are created only once, when NocoCRM is installed. You can change or delete them, and a deleted role is not created again.

## Owners and approvers

- The owner of a new record is the person who created it. To make someone else the owner, you need the **Assign records to others** capability, and the owner must be an enabled sales user.
- Approvers are set in **System settings › Approval process**; see [Approval process](settings.md#approval-process). Approvers need the **Decide approvals** capability.
