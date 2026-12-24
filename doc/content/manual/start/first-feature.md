---
title: Build your first business feature
metaDescription: Describe a Sales Orders module in plain language to your coding agent, then verify the UI, database schema, role permissions, and notifications in the running app.
---

Once your app is running, open your coding agent in the project directory and describe your first feature in plain business terms. The walkthrough below uses **Sales Orders** to show the loop from request to verification.

## Request and build

### Describe the business rules and review the plan

Focus on **who uses the feature, what data it tracks, and what permissions or notifications apply**. You do not need to name database tables, API paths, or built-in plugins. Ask the agent for a plan first:

```prompt
Build a Sales Orders feature:
- Each order tracks an order number, customer, order amount, discount percentage, status (Draft, In approval, Approved, Shipped, Completed), salesperson, branch, and order date.
- Support status tabs, search by order number or customer, and filtering by branch.
- Sales reps can create orders and only view or edit their own orders; sales managers can view all orders and approve them (mark approval as sensitive).
- When an approval decision is made, send an in-app notification to the salesperson.

Share the design plan first and wait for my confirmation before writing code.
```

### Let the coding agent implement it

Check the proposed fields, role scopes, and sensitive action guards, then confirm. The agent reads `AGENTS.md` and the project's Skills to generate migrations, APIs, UI pages, permission rules, notification wiring, and tests—reusing NocoBase's built-in shell, authentication, authorization, and inbox automatically.

## Verify in the running app

Always verify in the browser instead of relying only on the agent's summary:

### Check the business page and database schema

1. Refresh the app and open **Orders** from the left menu. Verify the table, status tabs, search, branch filter, and **New order** flow.

![Orders page mounted in the main menu with status tabs, search, branch filter, and New order action](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. Open **System settings › Database**, select the `orders` table, and confirm the primary key, unique order number, defaults (`draft`, `0`), and field types match the plan.

![Inspecting the orders table logical definition, primary key, unique index, and defaults in Database explorer](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### Check roles and row-level data scopes

Open **System settings › Roles & permissions** and select the sales rep role (`sales_rep`):

- Under **Page access**, confirm **Orders** is allowed and admin settings stay off.
- Under **Business operations**, verify **Orders › View** is scoped to **Records I Own**, **Edit** follows **Same as view**, and **Approve** is marked **Sensitive** and unchecked.

![Verifying Orders operations and Records I Own scope for the sales_rep role under Business operations](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

Sign in with a real sales rep account to confirm **System settings** is hidden, only their own orders appear, and they cannot approve or open someone else's order.

### Confirm built-in notifications

Open **System settings › Notifications › Notification templates** to verify the new alert template is registered automatically. Trigger an approval decision, then sign in as the salesperson and check the top-bar **Inbox** to confirm the message arrives with a working link.

## Next steps

- Learn how to iterate with HTML prototypes, concrete feedback, and cross-model reviews: [Continuous development and collaboration](../agent/workflow.md)
- See how to verify built-in reuse and customize standard pages locally: [Reusing and customizing built-in capabilities](../agent/built-in-capabilities.md)
- Keep reusable templates on hand: [Common prompts](../agent/prompts.md)
