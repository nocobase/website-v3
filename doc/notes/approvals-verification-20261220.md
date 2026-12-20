# Approvals guide verification (2026-12-20)

## Sources

- Community: nocobase/nocobase `71ec8e5` ("refactor(approvals): split document views by domain (#12367)"), `packages/plugins/app-plugin-approvals` (README, `docs/edition-split.md`, the package Skill under `skills/nocobase-app-plugin-approvals/`, locales, public exports and `approvals --help`).
- Pro (`@nocobase/app-plugin-approvals-pro`): not accessible to this run. Pro statements come from the Community README, `edition-split.md` and Skill (which describe what the extension adds) and from the previous Pro-based version of these pages. They are not checked against Pro source or a Pro application.

## Screenshots

15 English screenshots in `public/assets/manual/foundation/approvals/`, listed with captions in `approvals-screenshots-20261220.json`. 1440×900 at device scale 2 (2880×1800), `en-US`, `America/New_York`, Chromium 1243. Fonts: the application's bundled web font; the host has only DejaVu, Liberation and Noto Color Emoji, which the UI does not use.

Reproduction: docs-examples-v3 `apps/approvals-expense-claim/` (approval package, people seed, demo data and capture scripts) on a local application from nocobase/nocobase `71ec8e5` (`node scripts/dev-local.mjs refresh default`, application `v3.0.0-beta.10`, SQLite, fresh database). The whole sequence was run end to end on 2026-12-20; the committed images are its output.

The designer screenshots show the Community read-only designer view. Not captured, because they need Pro: designer editing, add-signer dialog, online Agent generating a candidate, delegation page, Git deliveries, Use this version.

## Checks

- `approvals check --offline` and `approvals test` (2 of 2 cases) pass for both deliveries of the example package.
- Startup import: V1 imported as current with submissions closed (enabled in the designer), V2 imported as a candidate (`activated: false`), shown as Draft in Version history with Activate version and Delete version.
- UI labels in the guide were checked against `client/locales/*.zh-CN.ts` and `*.en-US.ts`; permission names against `shared/locales/access.*.ts`; Community CLI commands against `pnpm nocobase approvals --help`; `registerApprovalAction`, `registerApprovalActionButton`, `registerApprovalNoticeEvent`, `defineApprovalFunction`, `defineApprovalsConfig`, `ApprovalTaskBoxView` and `useTaskCounts` against the package exports.
- The custom action example follows the Skill's `references/actions.md` and the `registerApprovalAction` types; the example plugin's `example.consult` source is in the Pro repository and was not read.
