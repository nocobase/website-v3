---
title: Versions, publishing and delivery
description: Learn about candidate, current and frozen versions, the difference between activating a version and opening submissions, and what Git delivery and online changes each do and allow, including people across environments.
---

## Concepts

Each approval can have several versions, and each version is a complete definition: fields, flow, field permissions, interface, notifications, hooks, and the named people in this environment.

| Concept | Meaning |
| --- | --- |
| Candidate version | A version that has not been enabled. There is no limit on their number. Git deliveries, the Pro designer and the online Agent work on candidate versions. |
| Current version | The version new approval requests use. Each approval always has exactly one. When an approval is created, V1 is its current version but the approval is disabled. |
| Frozen | A version freezes when the first real approval request is submitted on it, after which neither its definition nor its people can change. Opening the form, checking, simulating and saving drafts do not freeze it. Community changes it by delivering a new version with Git; Pro can click **Copy as new version** first. |

**Version history** on the version page lists every version. In both editions you can enable another version there (roll back) and delete a version that was never used and is not current. Pro also lets you compare a version with the current one, export the approval package, and see each Git delivery's result and the test results at enable review.

### Activating a version and opening submissions

These are two separate switches:

- **Activate** (enable a version): makes the selected version current. It needs publish permission (`flows/publish`) and only people can do it. In Community you enable another version on the version page, and a new version delivered with Git becomes current automatically when there are no online changes, as described in [Imported at startup after deployment](#imported-at-startup-after-deployment). In Pro you click **Enable** or **Use this version** in the designer; the confirmation dialog lists the change summary against the current version, the data it accesses and its latest test results, and the change takes effect once you confirm. Failed or missing tests produce a warning but can still be confirmed, and the version history records the test results at that moment.
- **Open submissions** (enable the approval): decides whether others can start this approval. Use the approval's enable switch on the Flows tab; in Pro, checking **Also enable this approval flow** while activating turns it on as well. Disabling an approval only closes the start entry and keeps the current version.

### Requests in flight keep their version

An approval request locks the current version when it starts and follows it to the end. Enabling another version, rolling back or disabling the approval does not affect requests already started, and a resubmission after a return keeps the original version too. A form that was already open needs a refresh before it uses the new version.

## Delivering with Git

When approval definitions are part of the application's source, change them in the repository and release them to each environment with the application's build and deployment.

### The approvals/&lt;key&gt;/ directory

Each approval is one directory named after the approval's key:

```text
approvals/
  purchase/
    approval.json        name, icon, category, request title and summary fields
    model.json           approval request fields
    flow.json            nodes, condition branches, handlers and available actions
    permissions.json     field permissions per step
    notifications.json   optional, Pro: approval-wide notification settings
    env.json             named people (test people for development)
    env.prod.json        optional, Pro: the people of one environment
    steps/<node>.tsx     optional, Pro: custom form pages
    hooks/<moment>.ts    optional: hooks
    lib/                 optional: code shared by hooks and pages
    locales/<lang>.json  texts per language
    tests/               test cases and test people
```

See [Reference](reference.md#file-formats) for the format of each file. In Community, files and settings that only Pro provides (such as `env.prod.json`, `notifications.json`, `steps/` and voting) fail the check with `FEATURE_UNAVAILABLE`, and the whole approval package is not imported; register the Pro plugin or remove them.

### check, test, build and the manifest

From the application root, run:

```bash
pnpm nocobase approvals check approvals/purchase --offline
pnpm nocobase approvals check approvals/purchase
pnpm nocobase approvals test approvals/purchase
pnpm build
```

- `check --offline` checks the files only; without `--offline` it also checks roles and fields against the development database. Errors make the command exit with a nonzero status; warnings do not.
- `test` runs the cases under `tests/` on a throwaway database with test people, without touching application data.
- `pnpm build` checks every approval again and fails on an error. When they pass, it copies `approvals/` into `dist/approvals/` and writes `manifest.json`, recording each approval's content hash and the commit of the build.

Before a release, you can run `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` in a clean checkout. It builds the application, extracts the archive and checks that the approval definitions in it match the source. Deploy only an archive from a successful build.

### Imported at startup after deployment

With startup import on (`approvals.import.enabled`, on by default), the application reads the approvals in its deployment directory on every start and handles them as follows:

- **A new approval** is imported as V1 and stays disabled. When it passes the checks and has all its people, V1 becomes the current version automatically and a person reviews it and opens submissions. In a Pro environment that allows online editing (`editable: true`), V1 stays a candidate for a person to enable in the designer.
- **An unchanged delivery** is skipped. Restarting repeatedly with the same delivery handles it once and creates no duplicate candidates.
- **A changed delivery for an existing approval** creates a candidate version that is not enabled, and the current version stays. In import-only mode (always the case in Community), `approvals.import.activate: auto` (the default) makes it current automatically when it passes the checks, has all its people, and the current version has had no online changes, no rollback and no manual disabling since the last selected delivery. Otherwise it stays a candidate for review.
- **An approval that cannot be read or imported** is logged by key. Its current version stays, and the other approvals import as usual.

Automatic selection never changes the approval's enable switch, and no delivery affects requests in flight.

Approvals that cannot be read or imported are written to the application's startup log. In Pro, **Version history › Git deliveries** in the designer lists the result of every delivery: the source, the commit or ZIP file name, the version created, or the reason it was skipped (same as the current version, a matching candidate exists, delivery unchanged, or failed checks). Consecutive restarts with the same skip are recorded once. In the target environment, the app CLI command `approvals deliveries list <key> --json` shows the same history.

In Pro, check a delivery after deployment in this order:

1. Under **Version history › Git deliveries**, find the delivery by time, commit or ZIP file name, and confirm that it created a candidate or see why it was skipped. When there is no entry, a package is missing or the manifest does not match, read the application's startup log.
2. Click **Compare with current V…** next to the candidate and review the online changes it would undo, the people and the data access.
3. An administrator with publish permission clicks **Use this version** to enable it, then starts a new request to verify. Requests already started keep their version.

Deleting a delivered candidate that was never enabled declines that delivery: restarting with the same package does not create it again. To get it back, deliver a different definition; in Pro, an administrator with publish permission can also import the approvals directory or ZIP explicitly.

## Changing approvals online

Online changes are a Pro feature. Community is always import-only, and definitions change only through Git deliveries.

### Editable mode

With `approvals.editable: true`, people with design permission and Agents can change the definition of unfrozen versions in the designer. It is on by default in development (`pnpm dev`) and off in every other mode; turn it on explicitly when a test environment should accept online changes.

Online changes are not written back to Git. Bring them back to the repository with `pull`, see [Syncing local files and online versions](#syncing-local-files-and-online-versions).

### Copy a frozen version before changing it

Once a request has been submitted on the current version, it is frozen. To change it, click **Copy as new version** in the designer or the version history, change the copy, and have someone with publish permission enable it. Like any candidate, the copy only affects requests started after it is enabled.

When the current version is enabled but not yet frozen, changing it affects the next submission directly. A person needs the corresponding design or people permission together with publish permission; an Agent cannot change it directly and asks you to choose between copying, switching versions and disabling the approval.

### A Git delivery for an approval changed online

When an approval whose definition or people were changed online, which was rolled back, or which was disabled manually receives a Git delivery:

- The delivery always creates a new candidate that is not enabled. It is not enabled automatically, even in import-only mode with `import.activate: auto`.
- In the version history, click **Compare with current V…** next to the candidate. The diff marks the online changes this version would undo. Merge the online changes you want to keep into the candidate (or back into the repository for a new delivery) before enabling it.
- People are merged with online choices first and Git only filling empty slots: people already chosen online are never replaced by the Git people files, and Git fills only the steps that still have nobody.
- The current version and requests in flight are not affected. Once a person enables the candidate, new requests use it, and later deliveries are compared with this reviewed content.

## Editable and import-only compared

| Action | Pro, editable (`editable: true`) | Pro, import-only (`editable: false`) | Community (always import-only) |
| --- | --- | --- | --- |
| Change the flow definition | People with design permission and Agents, on unfrozen versions | Not online; only through Git delivery | Only through Git delivery |
| Change named people | People with configure permission, on unfrozen versions | Same; for a frozen version, copy it and change the people on the copy | `approvals versions env set` on unfrozen versions in development; otherwise through Git delivery |
| Copy a version | Yes | Yes, to adjust people on the copy | Not available |
| Online Agent | Can create approvals and change candidate versions | Can only copy versions and adjust people on the copy | Not available |
| Receive a Git delivery | Creates or reuses a candidate that a person reviews and enables | Becomes current automatically when the current version has no online changes and `import.activate: auto`; otherwise stays a candidate | Same as Pro import-only |
| Enable versions, enable or disable the approval | People with publish permission | People with publish permission | People with publish permission |

With `approvals.import.activate: manual`, deliveries in import-only mode also wait for a person to review and enable them, which suits production environments that confirm every change before it goes live.

## Environments and people

`flow.json` only says that a step is handled by named people (`{ "type": "users" }`). Who they are goes into a people file, by username:

```json
{
  "start": { "users": ["alice"] },
  "nodes": { "fin": { "users": ["bob", "carol"] } }
}
```

- Community reads only `env.json`, which suits the people of development and testing. In production, assign handlers by role, so staff changes only need a change of role members rather than a new version.
- Pro can keep separate people files per environment. Without a selected environment, `env.json` is read. `APPROVALS_ENV_FILE=prod` (or `approvals.env.file: prod` in `config.yml`) selects `env.prod.json`. When the selected file does not exist, it supplies no people and never falls back to `env.json`.
- In Pro, the build includes every environment file. Set `APPROVALS_ENV_FILE` in every non-development environment, even without a matching file; otherwise a real account with the same username as a test user can receive tasks.
- Keep real people out of Git. `env.json` holds only synthetic test accounts. In Pro, the people of production are chosen in that environment's designer by someone with configure permission.
- On import, usernames in the people file become user IDs in the target environment. `unknownUsers` in the import log lists usernames that were not found, and `missing` lists the steps without people. A version with missing people cannot be enabled until they are filled (in Pro, in the designer).

Check the people environment by environment before deploying:

1. Compare usernames with the user IDs in the target environment using `pnpm nocobase approvals people` and `pnpm nocobase approvals versions list <key> --json` (in Pro, also the app CLI command `approvals versions get <key> <version> --json`). Matching names prove nothing.
2. Read the import log and go through every username skipped in `unknownUsers`: even with an empty `missing`, only some of the people may have matched.
3. Fill the steps listed in `missing`, keeping the people already chosen online. While the flow still uses named people, emptying the list keeps the version from being enabled.
4. When `check` reports `ENV_UNUSED`, remove the people or scopes the flow no longer refers to at the file and field it names, such as a list left over after a step switched to a role.

## Syncing local files and online versions

The sync commands come with Pro and need both approval plugins' commands registered in `cli/plugins.ts`. They run in the application repository and read and write local files and the development database:

| Command | What it does |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | Pulls the version into `approvals/<key>/` and binds the directory to it; `--current` selects the current version and `--dir <path>` another directory |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Only binds an existing Git checkout, keeping the local files |
| `pnpm nocobase approvals status <key>` | Shows the changes on each side, local and bound version |
| `pnpm nocobase approvals push <key>` | Writes the local files back to the bound version, keeping the target environment's people |
| `pnpm nocobase approvals push <key> --as version` | Delivers the directory as a new candidate version |

The binding is stored in `.approval-sync/` under the approval directory. When both sides changed, `push` and `pull` return `DRAFT_CHANGED`. Back up your local changes, pull the online version into another directory, compare and merge, rebind with `pull --version <no> --bind`, and check and test again. Avoid overwriting with `--force`. `push` and `pull` never write people files.

## Rules and limits

- An approval has exactly one current version at a time. Candidates are unlimited; only people with publish permission can enable one, and Agents cannot.
- A frozen version's definition and people cannot change. Community delivers a new version; Pro can change a copy.
- Community is always import-only. Online editing, copying and comparing versions, the online Agent and the sync commands come with Pro.
- When Community's check finds a Pro-only file or setting, it reports `FEATURE_UNAVAILABLE` and the whole approval package is not imported.
- Requests in flight always finish on the version they started with.
- A Git delivery for an existing approval only creates a candidate. Import-only mode enables it automatically only when the current version has had no online changes, rollback or manual disabling.
- The same delivery is handled once. After its candidate is deleted, restarting with the same package does not recreate it, and delivering different content, or an explicit import in Pro, brings it back.
- People merge with online choices first and Git filling empty slots. Real people stay out of Git.
- Changing files under `approvals/` never changes a deployed environment by itself; only a build and deployment, or an import in that environment, does.
- To delete a version, enable another one first. The current version and versions referenced by approval requests cannot be deleted, and a deleted version number is never reused. After you delete an approval that has no requests, the next startup imports it again if its directory is still in Git; to delete it for good, also remove the directory from the deployed source.
