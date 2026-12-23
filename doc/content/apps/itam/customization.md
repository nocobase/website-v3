---
title: Customization
description: "Adapt NocoITAM to your business: what you can change in the interface, and which code to touch when you change pages, permissions, flows and agents."
---

Many adjustments can be made in the interface without changing code. When code does need to change, we recommend handing it to a coding agent, which works out the details and checks by following `AGENTS.md` in the repository. To change fields or add tables, see [Data model](data-model.md#change-the-data-model).

**What you can change in the interface**

| What to change | Where |
| --- | --- |
| A few more things to record about one kind of asset | **Reference data › Categories**: edit the category's **Extended fields** |
| Standard equipment for new employees | **Reference data › Departments**: the **Onboarding kits** of each department and position |
| Number formats, reminder days, currency and time zone | **System settings › Business settings**; see [Business settings](settings.md) |
| Who may approve purchase orders and disposals | **System settings › Business settings › General**; see [Who may approve](settings.md#who-may-approve) |
| MDM connections and review rules | **System settings › Business settings › MDM**; see [Connect Intune and Jamf](device-sync.md) |
| Each person's roles, and what each role can do | **System settings › Users** and **System settings › Roles & permissions**; see [Roles and permissions](roles-and-permissions.md) |
| Company rules, standard equipment, budgets and replacement cycles | **System settings › AI › Business guidance**, which every agent follows |
| How the AI works | **System settings › AI › Skills**, and each agent's skills and instructions on its page in **Agents**; changes apply immediately |
| When the background agents run on their own, and which forms offer AI organise | The switches in **Agents** |
| Which model is used | Each agent's page in **Agents**; by default the system's default chat model from **System settings › AI › Model services** |
| The language the AI writes in | **AI working language** in **System settings › Business settings › General** |
| The columns, sort and filter a list opens with | **Table settings** on the list; see [Table settings](devices.md#table-settings) |

A built-in skill you have changed is no longer updated by upgrades; unchanged ones are updated to the new content when the new version starts.

**Rules before you change code**

- **Text goes through translation**: every string in the interface lives in `client/locales/`, one file for each of the 12 languages. See [Localization](../../core/developing-apps/localization.md).
- **APIs own their security**: a new `/api` API does its own sign-in and permission checks, is declared in the API document, and uses the standard error structure. Business logic goes in the services in `server/providers/itam/`. See [HTTP routes and APIs](../../core/developing-apps/apis-and-services.md) and [Authentication, permissions and data scopes](../../core/developing-apps/authentication-and-permissions.md).
- **Tests go in `tests/`**: test an API signed in, signed out and without permission.

**Add a page**

1. Create the page component in `client/pages/itam/` and export it as the default; see [Pages, routes and navigation](../../core/developing-apps/pages-routes-and-navigation.md).
2. Declare the route and its place in the menu in `client/routes.ts`. A page with a menu item automatically becomes a page grant, identified by the route name.
3. When the page needs server data, add an API in `server/routes/itam/` and put the business logic in a service.
4. Let the IT roles see the page: role grants on existing systems are not rewritten, so either add the page to `ADDED_PAGES` in `server/providers/itam/reconcile-grants.ts`, which adds it on start, or have an administrator tick it in **System settings › Roles & permissions**.

**Adjust permissions and flows**

- **A new business operation**: add it to the `actions` of the table in `server/providers/itam/collections.ts`, and add the text of its grant title. The role settings page lists the operations it can grant from this.
- **Statuses and transitions**: defined in `server/lifecycles/`. Existing records refer to version 1 of a definition; to change statuses, transitions or conditions, add a new version rather than changing version 1.
- **Approval flows**: the approvals of purchase orders and disposals run on the Approvals plugin, with the flows defined in `approvals/purchase-order` and `approvals/disposal`. The keys of the flows and the names of the functions they use are saved with every approval, so do not rename them. An administrator has to turn on a new version of a flow in **System settings › Approvals**.
- **The two business roles' default permissions**: the seed data writes them once, at the first installation, and later starts do not rewrite them. After changing permissions, run `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`. Do not grant business permissions to every signed-in user, and do not broaden the built-in Member role.

**Change the agents**

| What to change | Where |
| --- | --- |
| The initial content of the built-in skills | `ai/skills/<name>/SKILL.md`. When you change a skill that has already shipped, add the hash of the replaced version to `server/providers/itam-agents/shipped-skills.ts`, so that installed skills no one has changed are updated automatically |
| Asset Steward's instructions and tools | `server/providers/itam-agents/`: the base instructions in `preset.ts`, the working method in `skill.ts`, the tools in `assistant.ts`, the queries in `reads.ts` |
| The background agents' default instructions (rewritable on each agent's page) | The shared rules in `server/providers/itam-agents/work-agents.ts`; the approval assistant in `server/providers/itam/approval-review.ts`, MDM difference follow-up in `device-sync-followup.ts` |
| AI organise, diagnoses and reading documents | `server/providers/itam/ai-reading.ts` |
| The operations a plan can contain | `server/providers/itam/ai-writes.ts` and `server/routes/itam/ai-records.ts` |

The approval assistant and MDM difference follow-up each have a set of evaluation cases (`server/providers/itam/evals/`). Before you change a skill or instructions, or switch models, call `POST /api/itam/ai/evals/approval-review` or `POST /api/itam/ai/evals/device-sync` with an account that has the business settings permission. It runs every case with the current default chat model and returns how many passed and the problems in each case.

However you change it, whatever an agent writes goes through a plan or a suggestion and runs only after a person confirms it; an agent also sees exactly the data the current user sees. For more, see [Agents](agents.md).
