# Approvals guide verification (2026-12-20, updated 2026-12-23)

The guide describes the next plugin release. The sections "Guide restructure" and "Next release" are the current record; the sections after it record the earlier runs on the published packages, and their screenshots have been replaced.

## Guide restructure (2026-12-22)

The guide now leads with what readers want to do and leaves commands to the developer reference. The operations page was never published and has been removed; what developers need from it (external writes) is in `core/using-plugins/approvals/hooks.md`, and its former URLs lead to the overview.

### Sources

- nocobase/nocobase3-pro `f147d886e` (the head of nocobase3-pro#532 before it was merged; submodule nocobase/nocobase `9015f4c37d1`), running the example package from docs-examples-v3 `5d8a124` on a fresh SQLite database.
- `agent-create-request`, `agent-designer-request` and `agent-reply` show a real conversation on the preview of commit `f147d88`. `agent-reply` keeps the top 1195 of 1800 pixel rows, because the end of the reply contains an internal preview address. Nothing in the pictures was changed.
- `agent-review-*` show the expense claim example, not the result of that conversation. The numbered frames were added afterwards. The change summary contains a few Chinese texts because the example's zh-CN locale file is part of the change.

### Checked in the running application

- V1 and V2 of the example were imported with no unknown or missing people.
- **Run tests** in the designer on V2: 3 passed, 0 failed.
- Word template: the sample was downloaded from the designer and uploaded again, 29 variables were recognized, and availability was limited to approved requests.
- **Print** on an approved request: the Standard document and the Word template both show a preview.

### Merged printing and version wording (2026-12-23)

- Source: nocobase3-pro `develop` `9d622ec5f`, which contains nocobase3-pro#532 (`625a8e1c2`) and nocobase3-pro#542 (`add797514`), with submodule nocobase/nocobase `c13feb09862`, which contains nocobase#12457 (`38723593c1b`). A new application on a fresh SQLite database ran the example package from docs-examples-v3 `3123e46`.
- Recaptured there: `use-version`, `enable-version`, `git-deliveries`, `agent-review-changes`, `designer-assignee`, `designer-basic`, `designer-print`, `designer-print-template`, `print-dialog`, `print-word` and `task-more-menu`.
- Printing was tried on a request that had been returned, resubmitted and approved. Chromium printed the Standard document to PDF with **Results of each step** and with **Full process**; the second lists both submissions. The PDF contains only the document.
- **Download Word** gives a valid `.docx` file with every variable filled in. Both prints and the download appear in the request's history.
- On a phone-sized screen, the options come first; **Preview** shows the document and **Back to options** keeps the choices.
- The ways to choose people in `designer.md` were compared with the **Add people** menu on an editable version.
- Permissions of Agents: from the source of both plugins and the Agents plugin, and the README of Approvals Pro.
- docs-examples-v3#19 is merged as `3123e46257239b0e93dac66ae5ea7091bddb4d24`. The 27 links to the example, 9 per language, are pinned to it.

### Commands, people, permissions and withdrawal (2026-12-23)

- Community source: nocobase/nocobase `v3` `1e2ef262c9`. A new application on a fresh SQLite database, run in development and from its `pnpm build` output.
- Pro source: nocobase3-pro `develop` with the open pull requests nocobase3-pro#544 (`5f54a323`) and nocobase3-pro#560 (`ceb5c346`) merged locally. The Pro application commands were compared with nocobase3-pro#554 at `10be79ee` (its submodule at `062ab889b3`), running on a fresh SQLite database.
- Commands: compared with `pnpm nocobase approvals --help` in the source directory and in `dist/` (only `check`), in a Pro application, and with `nocobase-app approvals --help` from the CLI packed by the build, signed in to the Community application.
- Pro application commands: `nocobase-app approvals --help`, signed in with an API key holding every approval permission, lists 38 commands, the same as the Community and Pro lists in `cli.md` together. `approvals options --json` returns `actionExtensions`, and `approvals data options --json` returns the connections, tables and fields. In Pro, `people list` is refused with only "View all approvals" and "Manage approvals"; it needs "Configure approval participants".
- Agents in Pro (decided on 2026-12-23: a person carries out high-risk approval actions): the command manifest at `10be79ee` offers `import`, `settings update`, `delete`, `versions enable`, `versions delete`, every `documents` command, `tasks list` and `handover` to people only, and `preview-handover` to people and Agents. The plugin's `tests/server/agents.test.ts` passes; it expects `AGENT_NOT_ALLOWED` when an Agent executes a handover.
- Equipment purchase with role handlers: `check --offline`, `check`, `test` (below, at and above 50,000), `approvals build` and `pnpm build` pass.
- The same package with `department.leaders` (`from: "subject"`) or `department.subjectSuperiors` as the first handler: `check` passes, while `check --offline` and `test` report `FEATURE_UNAVAILABLE`. The `department.leaders` package also imports into the Pro application, and the options in `designer.md` match its **Add people** menu.
- Permissions: a role with only the Approvals page, or only "View approval flows", gets Access denied; with both it opens the Flows tab.
- Withdrawal: withdrawn and returned requests are under To revise in Waiting for me. In package tests, `withdraw` leaves the document `returned` and does not run `afterEnd`; `cancel` ends it and runs `afterEnd`.
- Recaptured on the Community application: `center-pending`, `document-handler`, `document-returned`, `center-mine`, `center-cc`, `admin-items` and `return-dialog`; `document-withdrawn` is new. The package ran without its custom action, which the application did not register.

The next section replaces what this one says about `people list` in Pro and about the wording of a withdrawn request.

### Merged Pro and Community changes (2026-12-23)

- Pro source: nocobase3-pro `develop` `37f40d602`, which contains nocobase3-pro#544, #554, #560 and #564, with submodule nocobase/nocobase `c84ea534e`, which contains nocobase#12508. Community source: `c84ea534e`. Each application was new, on a fresh SQLite database, with the example package from docs-examples-v3 `3123e46`.
- Pro application commands, from the CLI packed in that application: an API key with every approval permission lists the same 38 commands as `cli.md`. `people list` works with "Configure approval participants", "Manage approvals" or "Hand over tasks", each tried with its own key, and is refused with only "View approval flows".
- Agents in Pro: `tests/server/agents.test.ts` and `tests/server/management-env.test.ts` pass. An Agent with "View all approvals" and "Hand over tasks" can look up people and preview a handover; executing it and using a version return `AGENT_NOT_ALLOWED`.
- Withdrawal in Pro: a request was withdrawn, changed, resubmitted, withdrawn again and canceled. The statuses read "Withdrawn" and "Canceled", the approver has no action while it is withdrawn, and the Standard document prints "Withdrawn".
- **Preview users** was tried with an applicant who leads a department: the head of the department above is found, and the reason is shown.
- Recaptured in the Pro application: `designer-assignee`, `designer-actions`, `designer-basic`, `designer-flow`, `designer-print`, `designer-print-template`, `git-deliveries`, `compare-versions`, `use-version`, `enable-version` and `agent-review-*` (the numbered frames were added afterwards).
- Recaptured in the Community application: `center-pending`, `center-mine`, `center-cc`, `start-form`, `document-handler`, `document-returned`, `document-withdrawn`, `return-dialog`, `admin-flows`, `admin-items` and `version-history`.

### External services (2026-12-23)

- Pro source: nocobase3-pro `develop` `37f40d602` (contains nocobase3-pro#533). Community source: nocobase/nocobase `v3` `8e25633ea43` (contains nocobase#12414). The provider, hook, fixture and case in `core/using-plugins/approvals/hooks.md` were added to the example package as printed; only the comments in the hook are translated.
- Pro: `approvals check --offline`, `approvals check`, `approvals test` (5 of 5) and `approvals build` pass.
- `ctx.fn` on an `async` function and `ctx.enqueue` on a `sync` one report `HOOKS_TYPE`; `ctx.enqueue` in `beforeStart` reports `HOOKS_TYPE` and `HOOKS_FUNCTION_NOT_READONLY`. A failing `ctx.fn` gives `HOOK_FAILED` and keeps the to-do, with or without `try/catch`.
- Community: `ctx.enqueue` reports `FEATURE_UNAVAILABLE` offline and online; the hook with only `ctx.fn` passes the checks and its cases.
- Running Pro application against a local mock service: one failure was retried after about 1 second with the same key; an optional call was tried once; with the service down there were three attempts (about 1 and 2 seconds apart), and **Retry external sync** appeared for the administrator but not for the applicant. The manual retry used the same key. A slow and a refusing `ctx.fn` left the request running, and approving again sent the same key.
- `approvals documents retry-external-sync` works with "View all approvals" and "Manage approvals"; repeating it returns `ACTION_NOT_ALLOWED`.
- From the source and the plugin's tests, not tried: the 5-minute interruption, a new key after a failed submission, and the refusal of Agents.
- Not covered: a real external service, several application instances with Redis, and databases other than SQLite.
- `external-sync-failed` was captured in this application.

### Not verified

- `agent-create-request` still shows "Enable a version to accept submissions"; the application now shows "Enable the approval to accept submissions". It is a real conversation, so replacing it needs an environment with a model service.
- Granting an Agent "Manage approval flows" and a new conversation with it: no Agent or model service was available.
- Printing on paper or from Safari, and opening the downloaded file in Word.
- The prompts for installing Pro and for merging an exported package were not run with an Agent.
- Installing Approvals Pro from the registry: its latest release, `3.0.0-beta.1`, contains none of these changes.

Times in the downloaded Word file use the server's time zone, while the page and the Standard document use the reader's. This is how the plugin behaves at this commit; the guide does not mention it.

## Next release (2026-12-22)

### Sources

- nocobase/nocobase `v3` `9e916830959` (Community application) and `9015f4c37d1` (the submodule used by Pro; approvals and departments behave the same in both).
- nocobase/nocobase3-pro `develop` `4b496e701`.
- docs-examples-v3 `5d8a124222b5b7590e03315f93de3ded39924d77`, `apps/approvals-expense-claim`: approval package, seed, demo and capture scripts. The published example still pins the released packages.

Two applications were generated from the Default template in the source checkouts, one Community and one with Approvals Pro, on SQLite with fresh databases. Their plugin packages are workspace links, so `plugin register` ran with `--no-install`; downloading the next release from a registry is not covered.

### Registration

| Command | Result |
| --- | --- |
| `plugin register approvals --no-install` | Writes `server/plugins.ts`, `client/plugins.ts` and `cli/plugins.ts`, creates `server/config/approvals.ts` with `defineApprovalsConfig()` and adds it to `server/config/index.ts` |
| `plugin register approvals approvals-pro --no-install` | Switches the file to `defineApprovalsProConfig()`; a second run reports both as already registered |
| `plugin unregister approvals-pro --no-install` | Restores the Community file |

### Handlers by department and superior

Data: Company (head fiona) › Sales (head mike, member alice). Set the `assignee` of the first approval node in `flow.json` to each type in turn, then run the commands and submit a request as alice.

| `type` | `approvals check --offline` | `approvals build` | `approvals check` | Handlers at run time |
| --- | --- | --- | --- | --- |
| `department.members` with `includeDescendants` | `FEATURE_UNAVAILABLE`, exit 1 | Stops | No problems | fiona, mike, alice |
| `department.leaders` | `FEATURE_UNAVAILABLE`, exit 1 | Stops | No problems | mike |
| `department.subjectLeaders` | `FEATURE_UNAVAILABLE`, exit 1 | Stops | No problems | mike |
| `department.subjectSuperiors`, level 2 | `FEATURE_UNAVAILABLE`, exit 1 | Stops | No problems | fiona |

The error is at `/nodes/0/assignee/type`, with Pro registered. `approvals build` ends with `APPROVALS_CHECK_FAILED`. `approvals test` was tried with `department.subjectSuperiors` only and reports the same error. The four types are registered when the departments plugin boots, which these commands do not do.

### Server function example

The provider and hook in `core/using-plugins/approvals/hooks.md` were added to the example package as printed.

| Step | Result |
| --- | --- |
| `approvals build`, `approvals check` | Pass |
| `approvals check --offline` | `HOOKS_TYPE`: the return type is unknown |
| `approvals test` | 3 of 3 with `tests/fixtures/functions.json`; `HOOK_FAILED` without it |
| `register()` moved to `boot()`, or left out | The build reports `HOOKS_UNKNOWN_FUNCTION` |
| Submit a travel claim of 6000 | Rejected on `amount`: "The limit is 5000." |
| Submit a travel claim of 4000 | Accepted |
| `pnpm build` (Pro application) | Passes; `dist/approvals/manifest.json` contains the compiled hook |

### Screenshots

All 27 images were recaptured from these two applications with the example's scripts, at the size and with the file names described below. The scripts needed the new comment placeholder text and longer waits. The version history now shows **Use this version**.

### Not verified

- Community using an older version with hooks and no build record: written from the source, the package README and the locale message.
- The online Agent beyond its entry point: no model service was available.
- Installing the next release from a registry.

## Sources (published packages)

- Community: nocobase/nocobase `71ec8e5` ("refactor(approvals): split document views by domain (#12367)"), `packages/plugins/app-plugin-approvals` (README, `docs/edition-split.md`, the package Skill under `skills/nocobase-app-plugin-approvals/`, locales, public exports and `approvals --help`).
- Pro (`@nocobase/app-plugin-approvals-pro`): first written from the Community README, `edition-split.md` and Skill. On 2026-12-21 the Pro statements touched by the screenshots (designer tabs and node actions, Use this version and the first Enable dialog, Git deliveries and comparison, the task card's More menu, transfer, add signer, approval delegation and the example custom action) were checked against nocobase/nocobase3-pro `develop` `06c775f9a` (submodule `vendor/nocobase3` at nocobase/nocobase `v3` `30fd3fe9ea2`), its locales and a running Pro application.

## Screenshots (published packages)

27 English screenshots in `public/assets/manual/foundation/approvals/`, listed with captions in `approvals-screenshots-20261220.json`: 12 Community images (10 PNGs plus `custom-action-dialog.webp` and `custom-action-activity.webp`) and 15 Pro WebPs (entries marked `"edition": "professional"`). 1440×900 at device scale 2 (2880×1800), `en-US`, `America/New_York`, Chromium 1243 (1260 for the Pro images). Fonts: the application's bundled web font; the host has only DejaVu, Liberation and Noto Color Emoji, which the UI does not use.

Community reproduction (2026-12-21): docs-examples-v3 `apps/approvals-expense-claim/` at `15566c541867c015ed1d24ad805983caf76b686f` is a complete Community application built from the Default template 3.0.0-beta.11 with `@nocobase/app-plugin-approvals` 3.0.0-beta.1 and `@nocobase/app-server` 5.0.0-beta.25 from npm; it registers the custom actions Request info and Answer request with the plugin's public API and uses no commercial or unpublished package. The 12 Community images are the output of its README steps (`seed-users.sh`, `demo-data.cjs`, `request-info.cjs`, `raise-threshold.mjs`, `capture.cjs`) on SQLite with a fresh database. The README flow was then repeated from an anonymous download of the fixed commit (`codeload.github.com/nocobase/docs-examples-v3/tar.gz/<commit>`, the source of `fe4efdf`, identical to `15566c541867c015ed1d24ad805983caf76b686f` apart from the README code map) into an empty directory: install, `config init`, first start with `APPROVALS_IMPORT=false`, people seed, restart (V1, `unknownUsers: []`, `missing: []`), offline and online `approvals check` with no problems, `approvals test` 3 of 3, and the capture scripts.

The Community version history shows the npm 3.0.0-beta.1 label **Activate version**; the current `v3` source (`45c135f838d`) labels the same entry **Use this version** (`admin.versionPage.versions.activate`) in the row menu and the version page header, which is what the guide describes.

The earlier Community PNGs (2026-12-20, nocobase/nocobase `71ec8e5`, `v3.0.0-beta.10`) were replaced by this run. The 15 Pro WebPs were all recaptured on 2026-12-21 from a copy of the public example with Approvals Pro registered, so none of them shows the private example plugin any more (the first set, from nocobase3-pro `pnpm dev:approval`, showed its **Ask for feedback** and `example.consult`). Source: docs-examples-v3 `5d8a124222b5b7590e03315f93de3ded39924d77`, `apps/approvals-expense-claim` (README section "Optional: the Pro screens"), application 3.0.0-beta.11, `@nocobase/app-plugin-approvals` 3.0.0-beta.1 and `@nocobase/app-plugin-approvals-pro` 3.0.0-beta.0 from the commercial registry, SQLite, fresh database, `nocobase.edition` set to `pro` for the sidebar badge. Order: people seed, V1 import, `demo-data.cjs` (`pro-enable-version`), `capture-pro.cjs people`, `raise-threshold.mjs` and restart, `capture-pro.cjs design`, `capture-pro.cjs signer`. The client source of the published Pro package is identical to nocobase3-pro `develop` `06c775f9a`.

File names: `pro-designer-actions` is `designer-actions`, `pro-version-history` is `git-deliveries`, `pro-compare` is `compare-versions`, `pro-task-more` is `task-more-menu`; the other `pro-` files drop the prefix. PNGs were converted to WebP at quality 90 without resizing.

Not captured: the online Agent generating a candidate. **Ask Agent** answers "The Agent could not start a conversation"; the server log gives the cause, `No enabled chat model is configured.` No model service was available to this run. The preview of nocobase/nocobase#12380 could not replace it: it is a Default (Community) application whose client bundle does not include `app-plugin-approvals-pro`, so it has neither the editable designer nor the Agent's approval commands.

## Checks (published packages)

- `approvals check --offline`, the online `approvals check` and `approvals test` (3 of 3 cases, including `request-info.test.json` for both custom actions and their notifications) pass for both deliveries of the Community example package.
- Startup import: V1 imported as current with submissions closed (enabled in the designer), V2 imported as a candidate (`activated: false`), shown as Draft in Version history with Activate version and Delete version.
- UI labels in the guide were checked against `client/locales/*.zh-CN.ts` and `*.en-US.ts`; permission names against `shared/locales/access.*.ts`; Community CLI commands against `pnpm nocobase approvals --help`; `registerApprovalAction`, `registerApprovalActionButton`, `registerApprovalNoticeEvent`, `defineApprovalFunction`, `defineApprovalsConfig`, `ApprovalTaskBoxView` and `useTaskCounts` against the package exports.
- The custom action excerpts in `core/using-plugins/approvals/actions.md` are taken from the public example (`server/providers/expense-feedback.ts`, `client/approvals/expense-feedback.ts`, `expense-feedback-forms.tsx`, `flow.json`, `tests/route/request-info.test.json`) and link to it at the fixed commit. Behaviour such as `assignee` matching people who already handled a task, choices needing a custom `form`, and the notice event `context` values was checked against the Community plugin source. No private source was copied. In the running Community application Fiona asked Mike from finance review, Mike answered from the header, each got an inbox notification, and both entries appeared in the activity with the request still at finance review.
- Pro labels in the guide (zh-CN, en-US and ja-JP) were checked against `app-plugin-approvals-pro/client/locales/{messages,operations,delegation}.*.ts` and the Community `center.*.ts`.
- On the Pro application the kit's package passes `approvals check` and `approvals test` (2 of 2) for both deliveries; V1 imported as current with the flow disabled, V2 imported as a Draft candidate with **Use this version**.
- Pro registration, run as written in the Quick start on a copy of the public example: `pnpm add` of the editor packages, `plugin register approvals approvals-pro` (writes the server, client and CLI registrations), then `defineApprovalsProConfig()`. Before that last step the application refuses to start with `FEATURE_UNAVAILABLE`, listing `agent`, `agentMaxSteps`, `env.file` and `ui.packages`; after it, `config check`, `pnpm typecheck`, startup and `pnpm build` pass, `approvals check` is clean offline and online, and `approvals test` passes 3 of 3.
- Editor packages: `pnpm build` also succeeds without listing them, because pnpm installs missing peer dependencies by default. With `auto-install-peers=false` the build fails on the first unlisted peer package; there it stopped at other plugins' peers before reaching codemirror.
- Not verified: the online Agent beyond its entry point, and notification delivery other than the in-app inbox.
