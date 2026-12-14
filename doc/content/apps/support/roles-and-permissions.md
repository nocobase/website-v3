---
title: "Roles and permissions"
description: What NocoSupport's two roles, Agent and Supervisor, can do, how to give members roles, how customers' portal accounts differ from staff accounts, and disabling and deleting accounts.
---

NocoSupport comes with two business roles: **Agent** works on tickets and customers, and **Supervisor** can also manage settings, the Agent page and Insights. New members get no role automatically; an administrator gives them one explicitly.

## The two roles

| What they can do | Agent | Supervisor |
| --- | --- | --- |
| View, create and work on every ticket; reply, write notes, merge tickets | ✓ | ✓ |
| Assign tickets to others | | ✓ |
| Delete tickets (only those entered by staff with no approvals) | | ✓ |
| View, create and edit companies and contacts; give contacts portal access | ✓ | ✓ |
| Delete companies and contacts | | ✓ |
| View the services a company bought | ✓ | ✓ |
| Add, change and delete the services a company bought | | ✓ |
| Create tasks; work on tasks they own or created | ✓ | ✓ |
| Work on and delete every task | | ✓ |
| Start approvals; decide approvals assigned to them; delete approvals they started | ✓ | ✓ |
| Handle waiting mail and form requests | ✓ | ✓ |
| Read the knowledge base and suggest changes | ✓ | ✓ |
| Edit and manage the knowledge base, manage external documents and the help center | | ✓ |
| [Insights](insights.md), the [Agent page](agents.md), running evaluations | | ✓ |
| [Business configuration](settings.md): service catalog, tags, assignment rules, connections, ticket push | | ✓ |
| [Workflow management](workflows.md) | | ✓ |

Binding chat groups is day-to-day work, and can be given to the Agent role on its own, without the permission to set up connections.

## Assign roles

NocoSupport has no self-registration. Administrators create accounts or send invitations in **System settings › Users**, and give each person the **Agent** or **Supervisor** role. A person can have several roles, and their permissions add up.

To change what a role can do, or to create a role, go to **System settings › Roles & permissions**. The role editor lists the actions and data scopes for each business object (tickets, companies, tasks and so on), and which pages each role can open.

> [!NOTE]
> Do not give business roles to "all signed-in users", and do not broaden the platform's built-in member role. Unchecking a permission in one role does not take back the same permission granted by another role.

## Customer accounts

Customer contacts sign in to the [customer portal](customer-portal.md). Your team opens their accounts on the contact, and they have no staff permissions: they see only their own tickets, plus their colleagues' tickets when their company turns on "Share tickets". A customer account cannot open your team's pages, and a staff account that opens the portal only sees "This page is for customers".

A customer's portal account cannot be deleted; you can only turn off **Portal sign-in** on the contact.

## Disable and delete member accounts

When a member leaves the team, disable their account in Users.

An account cannot be deleted while it still owns open tickets or unfinished tasks, or is the owner of companies or contacts; hand these to someone else first. There is no button to delete an account in the interface; when you need to, delete it through the API.
