---
title: Reusing and customizing built-in capabilities
metaDescription: See how coding agents reuse NocoBase built-ins from plain business prompts, how to spot-check reuse in System settings, and how to enable or locally customize standard features.
---

When building on NocoBase, you do **not** need to memorize plugin names or mention database tables, APIs, or internal modules in your prompts. Describe what the business needs in plain language and your coding agent reuses the foundation automatically.

## Automatic reuse

NocoBase ships with project conventions and Skills. Describe business rules normally and your coding agent wires them into the right foundation modules:

| What you ask for | Built-in capability reused | What you get in production |
| --- | --- | --- |
| Sales reps see only their own orders; managers see all and approve (sensitive) | [Roles & permissions](../foundation/roles-and-permissions.md) | Permissions appear in System settings and apply across UI, business agents, and CLI—adjustable without code changes |
| Notify the salesperson when an order is approved, with optional email or IM delivery | [Notifications](../foundation/notifications.md) | Alerts land in the top-bar Inbox; admins can edit templates, configure channels, inspect logs, and retry |
| Upload, preview, and permission-check attachments on orders and contracts | [File storage](../foundation/file-storage.md) | Switch from local disk to S3 or OSS later via config without changing business code |
| Check overdue orders every morning and alert owners | [Scheduled jobs](../foundation/schedules.md) | Admins see schedules, run history, manual triggers, retries, and pause toggles in one place |

## Spot-check reuse

In normal development, coding agents wire into built-in capabilities automatically through Skills. Still, **occasional model hallucinations or long-context drift** can cause an agent to skip a built-in module and roll a simplified replacement. A quick glance at **System settings** during acceptance testing catches this without reading code:

| Feature area | Expected built-in reuse | Signal to send back |
| --- | --- | --- |
| **Permissions & scopes** | Pages and operations appear under **Roles & permissions**, and non-admin accounts stay scoped | Only hid a frontend button; no matching business operations in Roles |
| **Notifications** | Template appears under **Notifications › Notification templates** and delivers to the top-bar Inbox | Created a custom notifications table or popup absent from Notification settings |
| **Attachments** | Entry appears under **File storage › Features** with disk and access policy | Writes files directly to an untracked folder outside File storage |
| **Scheduled tasks** | Job appears under **Schedules** with cron rule, run history, and enable toggle | Uses an in-process timer invisible to administrators |

![Business notification templates registered automatically under System settings › Notifications › Notification templates](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

![Attachment tables, storage disks, and access policies registered under System settings › File storage › Features](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

If a feature works on the surface but is missing from System settings, send it back in plain language:

```prompt
The order approval reminder is not wired into the built-in Notifications center. Remove the custom messaging implementation and use the app's built-in notifications so admins can manage templates and channels in System settings.
```

## Enable optional capabilities on demand

Beyond default modules, NocoBase includes optional plugins such as Approvals, Knowledge Base, Template Printing, and Audit Logs. Mention the business need to your coding agent and it enables the right plugin for you; you can inspect enabled and available plugins anytime under [Plugins](../foundation/plugins.md).

## Local customization (Eject)

Built-in capabilities work out of the box without capping customization. When a standard screen or API needs adjustment—such as adding an Employee ID column to the Users table—never edit `node_modules`. Ask your coding agent to customize just that unit:

```prompt
Add an Employee ID field to the Users list and edit drawer by ejecting only the Users management UI, leaving other built-in capabilities upgrading normally.
```

The agent ejects only that page or API route into your repository so you can evolve it freely while the rest of the foundation continues upgrading with NocoBase.

## Next steps

- Inspect enabled, preinstalled, and commercial plugins: [Plugins](../foundation/plugins.md)
- Copy reusable prompts for requirements, verification, and upgrades: [Common prompts](prompts.md)
- Developer guide to `plugin eject` contracts and upgrade compatibility: [Develop › Source customization](../../develop/plugins/delivery/source-customization.md)
