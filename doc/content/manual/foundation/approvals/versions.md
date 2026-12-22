---
title: Versions and delivery
description: Learn about candidate, current and frozen approval versions, how every delivery creates a candidate that a person chooses to use, checking and building for Git delivery, Git deliveries, people across environments, and syncing local files with the application.
---

## Versions

Each approval can have several versions, and each version is a complete definition: fields, flow, field permissions, interface, notifications, hooks, and the named people in this environment.

| Concept | Meaning |
| --- | --- |
| Candidate version | A version not yet used, labeled "Draft" in the version history. There is no limit on how many. Every delivery creates or reuses a candidate; the Pro designer and online Agent also work on candidates. |
| Current version | The version newly started requests use. Each approval always has exactly one. |
| Frozen | A version is frozen once its first real request has been submitted; its files and local people can no longer be changed, in test environments too. Opening the form, checking, testing and simulating do not freeze a version. |

### A person chooses to use every delivery

Whether it is an import at application startup or, with Pro, importing an approval directory or ZIP, `push --as version` or an online check, a delivery only creates or reuses a candidate version; it never becomes the current version by itself. Someone with the "Manage approval flows" permission reviews it in the version history and chooses to use it:

- In the **version history**: open the candidate's row menu and choose **Use this version**.
- On the candidate's version page (the designer in Pro): click **Use this version** in the header.

Both entries do the same thing, in Community and Pro alike. Pro first opens a confirmation dialog that lists the changes compared with the current version, the data it will access and the latest test results; it warns you when tests failed or there are none, and the version history records the test results at that moment. The dialog is titled with the version, such as "Enable V2?"; click **Enable** to confirm. An Agent cannot do this for you.

![The confirmation after clicking Use this version in Pro: the test warning and the change summary compared with the current version](/assets/manual/foundation/approvals/use-version.webp)

A brand-new approval is the exception: on its first import, V1 becomes the current version directly, but the approval is disabled. Review it on the version page (the designer in Pro) and click **Enable** in the header to open it for submissions. In Pro, an "Enable V1?" dialog lists the change summary first, with **Also enable this approval flow** checked by default; uncheck it to set the version only and keep the approval disabled.

![The Pro confirmation when enabling V1 for the first time, with Also enable this approval flow checked](/assets/manual/foundation/approvals/enable-version.webp)

![Version history: V2 is a draft waiting to be used, with the use and delete entries in its row menu; V1 is the current version](/assets/manual/foundation/approvals/version-history.png)

### Enabling the approval and using a version

These are two separate things:

- **Using a version** decides which version newly started requests follow; see the previous section.
- **Enabling the approval** decides whether others can start it; toggle the approval's enable switch on the "Flows" tab. With Pro, checking **Also enable this approval flow** when using a version turns it on as well. Disabling an approval only closes the start entry; the current version stays the same, and requests in progress continue to the end.

### Requests in progress keep their version

A request locks the current version when it is started and follows it to the end: using a new version, rolling back and disabling the approval do not affect requests already started, and resubmitting after a return still uses the original version. An old form that is already open uses the new version only after a refresh.

### Changes after freezing

A frozen version can no longer be changed. In Community, change the approval directory in Git and deliver it again to get a new candidate. With Pro you can also click **Copy as new version** in the designer or version history, change the copy and then use it.

When the current version is enabled but not yet frozen, changing it directly affects the next request started. People need the corresponding permission; an Agent does not change it directly but asks you to choose between copying the version, switching versions or disabling the approval.

### Rolling back and deleting

In the version history, click **Use this version** on an earlier version to return to it; requests started afterwards follow it.

When a version has hooks, Community can use it only if the application has a matching build record. If an earlier version has none, the page asks you to restore the approval to the repository and rebuild: put that version's source back in `approvals/<key>/`, rebuild and deploy, then use the version. This does not change the version's content, and requests already following it are not affected.

The current version and versions referenced by requests cannot be deleted, and a deleted version's number is never reused. An approval with no requests can be deleted entirely; if its approval directory is still in Git, it is imported again on the next start, so to delete it for good, also remove the directory from the deployment source.

## Deliver with Git

Approval definitions are part of the application source. You change them in the `approvals/<key>/` directory of the application repository, and they are released to each environment with the application's build and deployment. This is the only way to change flows in Community; with Pro, online changes and Git delivery coexist, and permissions decide who can change things online. For the format of each file in the directory, see [Approval directory files](../../../core/using-plugins/approvals/files.md).

### Check, test and build

From the application root, run in order:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

- `check --offline` checks only the files. It does not recognize [people chosen by department or superior](../../../core/using-plugins/approvals/files.md#choose-people-by-department-or-superior), and it cannot see the return types of [server functions](../../../core/using-plugins/approvals/hooks.md#call-server-functions). Without `--offline` it loads the application and also checks roles and people against the development database. With errors the command exits with a non-zero status; with only warnings it does not.
- `test` runs the test cases under `tests/` in a temporary database with test people, without touching application data.
- `pnpm build` checks all approvals again and fails on errors. When they pass, it copies `approvals/` to `dist/approvals/` and generates `manifest.json`, which records each approval's content hash and the commit at build time.

In a Community check, files and settings only Pro has (such as `env.prod.json`, `notifications.json`, `steps/` and voting) are reported as `FEATURE_UNAVAILABLE`, and the whole approval package is not imported. Register the Pro plugin or remove them; Pro settings whose value is `false` must also be removed entirely.

Before releasing, you can run `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` in a clean checkout: it builds the application, unpacks the output, and confirms that the approval definitions in the output match the source. Deploy only output from a successful build.

### Import at startup

With import at startup on (`approvals.import.enabled`, on by default), the application checks every approval in the deployment directory each time it starts:

- **A new approval** is imported as V1 and becomes the current version, with the approval left disabled.
- **A changed delivery** creates a candidate, or reuses an existing candidate with the same content; the current version does not change.
- **An unchanged delivery** is skipped. The same delivery is processed only once across repeated restarts; a change in only the commit or the test cases does not count as a change.
- **An approval that cannot be read or fails to import** is logged by key in the startup log; its current version stays the same, and the other approvals are imported as usual.

`approvals.import.only` (`APPROVALS_IMPORT_ONLY`) is deprecated and no longer limits which approvals are imported.

Deleting a candidate created by a delivery discards that delivery: restarting with the same package does not create it again. To get it back, deliver a definition with different content or people; with Pro you can also import the approval package explicitly.

### Git deliveries

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Expand **Git deliveries** in the **Version history** to see each import's source, time, commit or ZIP file name, the version number it created and the result. Identical skip results across consecutive restarts are recorded only once; a skip states its reason: same as the current version, reused an existing candidate, content unchanged, or validation failed. The record stays after the candidate is deleted.

![Version history: expanded Git deliveries list two startup imports, V2 is not enabled yet, and the current V1 is below](/assets/manual/foundation/approvals/git-deliveries.webp)

After deploying, check a delivery in this order:

1. In Git deliveries, find the delivery by time, commit or ZIP file name, and confirm that a candidate was created or read the reason it was skipped. If there is no record, read the application's startup log.
2. Click **Compare with current V1** beside the candidate (the number follows the current version) to review which online changes using it would undo, and what changes in people and data access.
3. Fill in steps missing people, click **Use this version**, and submit a new request to verify. Requests already started keep their original version.

![V2 compared with V1: changes listed by nodes, settings, texts and files](/assets/manual/foundation/approvals/compare-versions.webp)

Community has no such record. Read the import results in the startup log, and view a version's origin with `pnpm nocobase approvals versions list <key> --json` (`origin.commit` and `hash`), which you can compare with `dist/approvals/manifest.json`.

### Deliveries to approvals changed online

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When an approval whose definition or people were changed online receives a Git delivery, it likewise only creates a candidate. When you compare it with the current version, the diff marks "Online changes this version would undo"; for online changes you want to keep, merge them into the candidate first, or export the current version's package from that environment, merge it into the repository and deliver again.

People are merged by "existing choices win, deliveries only fill gaps": people already chosen online are not overwritten by the people files in Git; a delivery only fills steps that are still empty. If the current definition differs from Git, changing only a people file also delivers the definition in Git again.

## Environments and people

`flow.json` only says "the people for this step are decided by the environment" (`{ "type": "env" }`); who exactly is written in a people file, by username:

```json
{
  "start": { "users": ["alice"] },
  "nodes": { "fin": { "users": ["fiona"] } }
}
```

- Community reads only `env.json`, which suits people for development and testing; for production handlers, we recommend assigning by role, so when people change you only adjust role members instead of delivering a new version. In both editions you can assign people to an unfrozen version in the development environment with `pnpm nocobase approvals versions env set <key> <version> --file <json>`.
- Pro can use a different people file per environment: `APPROVALS_ENV_FILE=prod` (or `approvals.env.file: prod` in `config.yml`) selects `env.prod.json`; without a selection, `env.json` is read; when the selected file does not exist, no people are provided, and it does not fall back to `env.json`.
- The build output includes every environment file. With Pro, set `APPROVALS_ENV_FILE` in every non-development environment, even if there is no matching file; otherwise `env.json` is read, and a real account with the same name as a test user may be assigned tasks.
- Real people do not go into Git: `env.json` holds only synthetic test accounts. Production people are chosen in that environment by someone with the "Configure approval participants" permission.
- On import, usernames in the people file are converted to user IDs in the target environment. The import log's `unknownUsers` lists usernames that were not found, and `missing` lists steps without people; a version missing people cannot be used until they are filled in.

Before deploying, check people environment by environment:

1. Use `pnpm nocobase approvals people` and `pnpm nocobase approvals versions list <key> --json` to match usernames with user IDs in the target environment. A matching name is not proof.
2. Read the import log and look into each skipped username in `unknownUsers`: even when `missing` is empty, only some people may have matched.
3. Fill in people for the steps listed in `missing`. While a step is still set to named people, clearing its list makes the version unusable.
4. When `check` reports `ENV_UNUSED`, remove the people or scopes the flow no longer references, at the file and field it points to, such as a list left over after a step switched to role-based handling.

## Sync local files with the application

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The sync commands need the commands of both approval plugins registered in `cli/plugins.ts`. They run in the application repository and read and write local files and the database your local application is connected to; they never connect to production. "Online version" here means a version in that database, such as one you changed in the designer of your local application:

| Command | What it does |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | Pulls the given version into `approvals/<key>/` and binds to it; `--current` picks the current version, `--dir <path>` sets the directory |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Only binds, keeping the local files, when Git source already exists |
| `pnpm nocobase approvals status <key>` | Shows changes on each side: the local files and the bound version |
| `pnpm nocobase approvals push <key>` | Writes the local files back to the bound version, keeping the target environment's people settings |
| `pnpm nocobase approvals push <key> --as version` | Delivers the directory as a new candidate version, waiting for a person to choose to use it |

When both sides have changed, `push` and `pull` report a conflict: back up your local changes, pull the online version into another directory to compare and merge, then bind again with `pull --version <no> --bind`, and check and test. `push` and `pull` do not write people files.

For an approval changed in production, the release owner first opens that version in production and exports it with **More actions › Export package**. Merge the files into `approvals/<key>/` in the repository, review the diff, then make your changes and deliver again. Do not point a development environment at the production database just to run `pull`.

## Rules at a glance

- An approval has only one current version at a time; there is no limit on candidates.
- Every delivery only creates or reuses a candidate, and a person chooses to use it; an Agent cannot use a version or enable an approval.
- Frozen versions cannot be changed; in Community deliver a new version, and with Pro you can also copy it and change the copy.
- Requests in progress always finish on the version they were started with.
- The same delivery is processed only once; after you delete a candidate created by a delivery, restarting with the same package does not recreate it.
- When people are merged, existing choices win and deliveries only fill gaps; real people do not go into Git.
- Changing files under `approvals/` does not change any deployed environment; only building and deploying, or importing in that environment, does.
