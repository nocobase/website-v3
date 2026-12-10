---
title: Roles and permissions
description: NocoITAM's built-in roles, what each role can do, the business rules everyone follows, and how to add members and adjust a role's permissions.
---

NocoITAM gives accounts only to the IT team. Employees are people on the register: they can hold devices, seats and stock, but they do not sign in. What someone can see and do in NocoITAM depends on their roles; a person can have several roles, and their permissions add up.

| Role | What it can do |
| --- | --- |
| **System administrator** | Everything: all settings, users and roles, and the model services, skills and usage in **System settings › AI**. Only this role can delete devices, and it can delete records regardless of their business status (as long as no other record still depends on them). |
| **IT Asset Manager** | All the work on the register, including approving purchase orders and disposals and deleting records. |
| **IT Support** | The same as IT Asset Manager, but cannot approve or delete. |

IT Support and IT Asset Managers can open the same pages. Both can see costs and product keys, maintain reference data and people (including marking people as left), view reports, scheduled tasks and the asset management settings, and edit the business guidance and the agents' switches. The administrator account created at installation (`nocobase`) also holds the IT Asset Manager role, so that the first account of a new system can be chosen as an approver or owner.

A person with no role can sign in but sees no register data.

Whatever the role, these rules apply to everyone:

- A purchase order, disposal or repair is moved forward by its **owner**: only the owner can complete it or hand it over to someone else.
- Only the approvers named in a request can approve it; the [approval assistant](approval-review.md)'s suggestions are also shown only to the approvers.
- When you choose an owner or an approver, only accounts that hold a business role such as IT Asset Manager or IT Support, and have not left, are listed.
- When a person is marked as left, the user account linked to them is deactivated automatically, and restored if the leave is undone. The last system administrator and your own account are never deactivated.

**Add members and assign roles**

1. Open **System settings › Users** and click **New user**; or click **Invite users** and enter email addresses. Each address receives a link to create an account, valid for seven days.
2. Choose the person's roles in the form.
3. If the person is also a person on the register, fill in **Linked user account** on their person record to pair the person with the account.

People cannot sign up on their own.

**Adjust a role's permissions**

Open **System settings › Roles & permissions** and edit a role. For each role you can set:

- The pages it can open, arranged by the menu structure.
- The business operations it can perform, listed by object: for example assigning, returning, transferring, lending, reserving, correcting the status of and exporting devices; submitting, approving, ordering and receiving purchase orders; assigning seats and viewing keys of entitlements; and marking people as left.
- The configuration items it can use, such as the asset management settings and scheduled tasks.

Which pages a role can open is set separately from what it can do with records. Hiding a page does not take away an operation permission: every API checks permissions on its own.

The two business roles are created only once, at installation, and your changes to them are kept; when you upgrade, pages added in the new version are added to both roles automatically.

> [!NOTE]
> Do not give the business roles to every signed-in user for convenience, and do not broaden the platform's built-in Member role. When someone needs access, assign them a role explicitly in Users.
