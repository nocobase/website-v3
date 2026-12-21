# Approvals guide verification (2026-12-20)

## Sources

- Community: nocobase/nocobase `71ec8e5` ("refactor(approvals): split document views by domain (#12367)"), `packages/plugins/app-plugin-approvals` (README, `docs/edition-split.md`, the package Skill under `skills/nocobase-app-plugin-approvals/`, locales, public exports and `approvals --help`).
- Pro (`@nocobase/app-plugin-approvals-pro`): first written from the Community README, `edition-split.md` and Skill. On 2026-12-21 the Pro statements touched by the screenshots (designer tabs and node actions, Use this version and the first Enable dialog, Git deliveries and comparison, the task card's More menu, transfer, add signer, approval delegation and the example custom action) were checked against nocobase/nocobase3-pro `develop` `06c775f9a` (submodule `vendor/nocobase3` at nocobase/nocobase `v3` `30fd3fe9ea2`), its locales and a running Pro application.

## Screenshots

27 English screenshots in `public/assets/manual/foundation/approvals/`, listed with captions in `approvals-screenshots-20261220.json`: 10 Community PNGs and 17 Pro WebPs (entries marked `"edition": "professional"`). 1440×900 at device scale 2 (2880×1800), `en-US`, `America/New_York`, Chromium 1243. Fonts: the application's bundled web font; the host has only DejaVu, Liberation and Noto Color Emoji, which the UI does not use.

Reproduction: docs-examples-v3 `apps/approvals-expense-claim/` (approval package, people seed, demo data and capture scripts) on a local application from nocobase/nocobase `71ec8e5` (`node scripts/dev-local.mjs refresh default`, application `v3.0.0-beta.10`, SQLite, fresh database). The whole sequence was run end to end on 2026-12-20; the committed images are its output.

The Community PNGs come from the run above. The Pro WebPs replace the former read-only designer PNGs and add the Pro-only screens. They were captured on 2026-12-21 from nocobase3-pro `pnpm dev:approval` (`local/approval`: the Pro template with `app-plugin-approvals`, `app-plugin-approvals-pro` and `app-plugin-approval-flows-example`; application `v3.0.0-beta.11`, SQLite, fresh database, `APP_SAMPLE_DATA=false`) with the same kit: people seed, V1 delivery and restart, `demo-data.cjs` (which also captures the first Enable dialog), `capture-pro.cjs people`, the V2 delivery (`raise-threshold`) and restart, `capture-pro.cjs design`, then `capture-pro.cjs signer`. In `design`, Ask for feedback and Adding signers are switched on for finance review in the V2 designer before V2 is used.

Not captured: the online Agent generating a candidate. In this application **Ask Agent** fails with "The Agent could not start a conversation" because no chat model is configured under Settings › Model services, and the run has no model service credentials.

## Checks

- `approvals check --offline` and `approvals test` (2 of 2 cases) pass for both deliveries of the example package.
- Startup import: V1 imported as current with submissions closed (enabled in the designer), V2 imported as a candidate (`activated: false`), shown as Draft in Version history with Activate version and Delete version.
- UI labels in the guide were checked against `client/locales/*.zh-CN.ts` and `*.en-US.ts`; permission names against `shared/locales/access.*.ts`; Community CLI commands against `pnpm nocobase approvals --help`; `registerApprovalAction`, `registerApprovalActionButton`, `registerApprovalNoticeEvent`, `defineApprovalFunction`, `defineApprovalsConfig`, `ApprovalTaskBoxView` and `useTaskCounts` against the package exports.
- The custom action example is simplified from the Pro example plugin's `server/consultation.ts`, `shared/consultation.ts` and `client/plugin.ts` (`06c775f9a`): labels Ask for feedback / Reply to question, nodes `approve` and `handle`, recipients limited to people who acted in this round or were copied, `ApprovalFlowsError` reasons `INVALID_ASSIGNEE` and `ACTION_NOT_ALLOWED`, comments up to 2000 characters, a registered notice event, and the buttons at `task` and `header`. In the running Pro application Fiona asked Mike from finance review, Mike replied from the header, and both entries appeared in the activity with the request still at finance review.
- Pro labels in the guide (zh-CN, en-US and ja-JP) were checked against `app-plugin-approvals-pro/client/locales/{messages,operations,delegation}.*.ts` and the Community `center.*.ts`.
- On the Pro application the kit's package passes `approvals check` and `approvals test` (2 of 2) for both deliveries; V1 imported as current with the flow disabled, V2 imported as a Draft candidate with **Use this version**.
