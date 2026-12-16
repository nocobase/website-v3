---
title: Versions, publishing and delivery
description: Learn about candidate, current and frozen versions, the difference between activating a version and opening submissions, and what Git delivery and online changes each do and allow, including people across environments.
---

## Concepts

Each approval can have several versions, and each version is a complete definition: fields, flow, field permissions, interface, notifications, hooks, and the named people in this environment.

| Concept | Meaning |
| --- | --- |
| Candidate version | A version that has not been enabled. There is no limit on their number. The designer, Agents and Git deliveries work on candidate versions. |
| Current version | The version new approval requests use. Each approval always has exactly one. When an approval is created, V1 is its current version but the approval is disabled. |
| Frozen | A version freezes when the first real approval request is submitted on it, after which neither its definition nor its people can change. Opening the form, checking, simulating and saving drafts do not freeze it. To change a frozen version, click **Copy as new version** first. |

**More actions › Version history** in the designer lists every version. There you can compare a version with the current one, export the approval package, roll back to an earlier version, and see each Git delivery's result and the test results at enable review.

### Activating a version and opening submissions

These are two separate switches:

- **Activate** (enable a version): makes the selected version current. Click **Enable** or **Use this version** in the designer. The confirmation dialog lists the change summary against the current version, the data it accesses and its latest test results, and the change takes effect once you confirm. It needs publish permission (`flows/publish`) and only people can do it.
- **Open submissions** (enable the approval): decides whether others can start this approval. Checking **Also enable this approval flow** while activating turns it on as well; the approval's enable switch also turns it on or off on its own. Disabling an approval only closes the start entry and keeps the current version.

The first activation always goes through the confirmation dialog. Failed or missing tests produce a warning but can still be confirmed, and the version history records the test results at that moment.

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
    notifications.json   optional: approval-wide notification settings
    env.json             test people for development
    env.prod.json        optional: the people of one environment
    steps/<node>.tsx     optional: custom form pages
    hooks/<moment>.ts    optional: hooks
    lib/                 optional: code shared by hooks and pages
    locales/<lang>.json  texts per language
    tests/               test cases and test people
```

See [Reference](reference.md#file-formats) for the format of each file.

### check, test, build and the manifest

From the application root, run:

```bash
pnpm nocobase approval-flows check approvals/purchase --offline
pnpm nocobase approval-flows check approvals/purchase
pnpm nocobase approval-flows test approvals/purchase
pnpm build
```

- `check --offline` checks the files only; without `--offline` it also checks roles and fields against the development database. Errors make the command exit with a nonzero status; warnings do not.
- `test` runs the cases under `tests/` on a throwaway database with test people, without touching application data.
- `pnpm build` checks every approval again and fails on an error. When they pass, it copies `approvals/` into `dist/approvals/` and writes `manifest.json`, recording each approval's content hash and the commit of the build.

Before a release, you can run `sh .agents/skills/nocobase-app-plugin-approval-flows/scripts/verify-build.sh` in a clean checkout. It builds the application, extracts the archive and checks that the approval definitions in it match the source. Deploy only an archive from a successful build.

### Imported at startup after deployment

With startup import on (`approvals.import.enabled`, on by default), the application reads the approvals in its deployment directory on every start and handles them as follows:

- **A new approval** is imported as V1. A first delivery becomes the current version automatically, and the approval stays disabled until a person reviews and enables it.
- **An unchanged delivery** is skipped. Restarting repeatedly with the same delivery handles it once and creates no duplicate candidates.
- **A changed delivery for an existing approval** creates a candidate version that is not enabled, and the current version stays. In import-only mode, `approvals.import.activate: auto` (the default) makes it current automatically when it passes the checks, has all its people, and the current version has had no online changes, no rollback and no manual disabling since the last selected delivery. Otherwise it stays a candidate for review.
- **An approval that cannot be read or imported** is logged by key. Its current version stays, and the other approvals import as usual.

Automatic selection never changes the approval's enable switch, and no delivery affects requests in flight.

The result of every delivery appears under **Version history › Git deliveries** in the designer: the source, the commit or ZIP file name, the version created, or the reason it was skipped (same as the current version, a matching candidate exists, delivery unchanged, or failed checks). Consecutive restarts with the same skip are recorded once. In the target environment, `approvals deliveries list <key> --json` shows the same history.

After deployment, check a delivery in this order:

1. Under **Version history › Git deliveries**, find the delivery by time, commit or ZIP file name, and confirm that it created a candidate or see why it was skipped. When there is no entry, a package is missing or the manifest does not match, read the application's startup log.
2. Click **Compare with current V…** next to the candidate and review the online changes it would undo, the people and the data access.
3. An administrator with publish permission clicks **Use this version** to enable it, then starts a new request to verify. Requests already started keep their version.

Deleting a delivered candidate that was never enabled declines that delivery: restarting with the same package does not create it again. To get it back, an administrator with publish permission imports the approvals directory or ZIP explicitly, or a different definition is delivered.

## Changing approvals online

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

| Action | Editable (`editable: true`) | Import-only (`editable: false`) |
| --- | --- | --- |
| Change the flow definition | People with design permission and Agents, on unfrozen versions | Not online; only through Git delivery |
| Change named people | People with configure permission, on unfrozen versions | Same; for a frozen version, copy it and change the people on the copy |
| Copy a version | Yes | Yes, to adjust people on the copy |
| Agents | Can create approvals and change candidate versions | Can only copy versions and adjust people on the copy |
| Receive a Git delivery | Creates or reuses a candidate that a person reviews and enables | Becomes current automatically when the current version has no online changes and `import.activate: auto`; otherwise stays a candidate |
| Enable versions, enable or disable the approval | People with publish permission | People with publish permission |

With `approvals.import.activate: manual`, deliveries in import-only mode also wait for a person to review and enable them, which suits production environments that confirm every change before it goes live.

## Environments and people

`flow.json` only says that a step is handled by named people (`{ "type": "users" }`). Who they are goes into a people file, by username:

```json
{
  "start": { "users": ["alice"] },
  "nodes": { "fin": { "users": ["bob", "carol"] } }
}
```

- Without a selected environment, `env.json` is read. `APPROVALS_ENV_FILE=prod` (or `approvals.env.file: prod` in `config.yml`) selects `env.prod.json`. When the selected file does not exist, it supplies no people and never falls back to `env.json`.
- The build includes every environment file. Set `APPROVALS_ENV_FILE` in every non-development environment, even without a matching file; otherwise a real account with the same username as a test user can receive tasks.
- Keep real people out of Git. `env.json` holds only synthetic test accounts; the people of production are chosen in that environment's designer by someone with configure permission.
- On import, usernames in the people file become user IDs in the target environment. `unknownUsers` in the import log lists usernames that were not found, and `missing` lists the steps without people. A version with missing people cannot be enabled until they are filled in the designer.

Check the people environment by environment before deploying:

1. Compare usernames with the user IDs in the target environment using `approvals people` and `approvals versions get <key> <version> --json`. Matching names prove nothing.
2. Read the import log and go through every username skipped in `unknownUsers`: even with an empty `missing`, only some of the people may have matched.
3. Fill the steps listed in `missing`, keeping the people already chosen online. While the flow still uses named people, emptying the list keeps the version from being enabled.
4. When `check` reports `ENV_UNUSED`, remove the people or scopes the flow no longer refers to at the file and field it names, such as a list left over after a step switched to a role.

## Syncing local files and online versions

These local commands run in the application repository and read and write local files and the development database:

| Command | What it does |
| --- | --- |
| `pnpm nocobase approval-flows pull <key> --version <no>` | Pulls the version into `approvals/<key>/` and binds the directory to it; `--current` selects the current version and `--dir <path>` another directory |
| `pnpm nocobase approval-flows pull <key> --version <no> --bind` | Only binds an existing Git checkout, keeping the local files |
| `pnpm nocobase approval-flows status <key>` | Shows the changes on each side, local and bound version |
| `pnpm nocobase approval-flows push <key>` | Writes the local files back to the bound version, keeping the target environment's people |
| `pnpm nocobase approval-flows push <key> --as version` | Delivers the directory as a new candidate version |

The binding is stored in `.approval-sync/` under the approval directory. When both sides changed, `push` and `pull` return `DRAFT_CHANGED`. Back up your local changes, pull the online version into another directory, compare and merge, rebind with `pull --version <no> --bind`, and check and test again. Avoid overwriting with `--force`. `push` and `pull` never write people files.

## Rules and limits

- An approval has exactly one current version at a time. Candidates are unlimited; only people with publish permission can enable one, and Agents cannot.
- A frozen version's definition and people cannot change; only a copy can.
- Requests in flight always finish on the version they started with.
- A Git delivery for an existing approval only creates a candidate. Import-only mode enables it automatically only when the current version has had no online changes, rollback or manual disabling.
- The same delivery is handled once. After its candidate is deleted, restarting with the same package does not recreate it, and an explicit import brings it back.
- People merge with online choices first and Git filling empty slots. Real people stay out of Git.
- Changing files under `approvals/` never changes a deployed environment by itself; only a build and deployment, or an import in that environment, does.
- To delete a version, enable another one first. The current version and versions referenced by approval requests cannot be deleted, and a deleted version number is never reused.
