---
title: Versions and releases
description: Learn the states of an approval version, enable an approval, switch, roll back and delete versions, deliver with Git to each environment, and bring online changes back to the repository.
---

Changing an approval does not disrupt requests in progress. Changes go into a new version, a person reviews it and chooses to use it, and requests already started finish under their original rules.

## Version states

Each version contains the complete fields, flow, field permissions, interface and notifications.

| Version | Meaning |
| --- | --- |
| Current version | New requests follow it; only one |
| Candidate version | Ready but not used yet |
| Previously used version | Can be used again |

Once a version has had a request, it can no longer be changed. Requests in progress finish under their rules, and the rules of finished requests can still be looked up. When you need a change:

- **Pro**: click **Copy as new version** and change the copy.
- **Community**: have a local Agent change the approval in the repository. Releasing it again gives you a new candidate version.

![Version history: V2 is a draft waiting to be used, with actions to use or delete it, and V1 is the current version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history.png)

## Enable an approval

**Enable** decides whether an approval can be started. **Use this version** decides which version new requests follow. The two are controlled separately.

- In a brand-new approval, V1 is already the current version. Review it and click **Enable** in the header so that others can start it. In Pro, you can do both at once by checking **Also enable this approval flow** when you confirm using V1.
- Disabling an approval only stops new requests. Requests in progress continue to the end.

![The Pro confirmation dialog when V1 is used for the first time, with Also enable this approval flow checked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version.webp)

## Switch and roll back

Switching and rolling back work the same way. They need the "Manage approval flows" permission, and an Agent cannot do them for you:

1. Open the approval's **Version history** and find the candidate or earlier version you want.
2. Review the changes, handlers and test results.
3. Click **Use this version** and confirm.

Requests started from then on follow this version. A start form that is already open uses it only after a refresh.

Before you confirm, Pro lists what changed from the current version, which business data it reads or writes, and the latest test results:

![The Pro confirmation dialog after clicking Use this version, with the test result and a summary of changes from the current version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version.webp)

In Community, an earlier version that reads or writes business data may say it needs to be rebuilt. Tell a local Agent:

```prompt
Restore the expense claim approval to the content of V1, check it and rebuild. I want to use that version again.
```

After it is released again, use the version in the version history.

## Delete versions

- You can delete candidate versions that were never used, but not the current version or a version that has requests.
- Deleting a candidate that came from a deployment means giving up that delivery; it does not come back after a restart. To get it back, have the Agent make a change and release again.
- You can also delete a whole approval when it has no requests. If it is still in the repository, the next start imports it again, so have the Agent remove it there too.

## Git delivery

Approvals live in the same repository as the rest of the application and are released with it:

1. **Change**: a local Agent changes the approval, then checks and tests it.
2. **Merge**: you review the diff and test results, then commit and merge.
3. **Deploy**: when the application starts, a changed approval becomes a candidate version, and a brand-new one becomes V1.
4. **Use**: a person reviews it in the target environment, then uses the candidate version or enables the new approval.

Deploying never changes the version in use, and an unchanged approval creates no new version. For the commands and import rules, see [Build and import with the application](../../../core/using-plugins/approvals/cli.md#build-and-import-with-the-application).

### View deliveries and differences

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Expand **Git deliveries** in **Version history** to see the time, commit and resulting version of each deployment. If no version was created, it says why.

![Version history with Git deliveries expanded: the imports of V1 and V2 at startup, V2 not used yet, and the current V1 below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries.webp)

Click **Compare with current** beside a candidate to review changes to the flow, handlers and data access:

![Comparing V2 with V1: changes listed by nodes, settings, texts and files](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions.webp)

## Handlers in several environments

The flow is released with the application, and handlers are chosen in each environment. For example, test accounts approve in the test environment, and the real manager approves in production.

- **Prefer roles**: when someone joins or changes jobs, you only adjust the members of the role, not the flow.
- **When it must be a specific person**: in Pro, someone with the "Configure approval participants" permission chooses them in that environment's designer. In Community, see [People in several environments](../../../core/using-plugins/approvals/files.md#people-in-several-environments).
- **Keep real people out of the repository**: put only test accounts there.

A version that lacks a handler cannot be used. After deploying, have the online Agent (Pro), or a local Agent [connected to the application CLI](../cli-and-mcp.md), check it in the target environment:

```prompt
Check the candidate version of the equipment purchase approval. Is any step missing a handler, or matched to the wrong or a disabled account? Only check, do not change anything, and list what I need to deal with.
```

People already chosen online are kept; a release only fills in steps that are still empty. For the file format, see [People files](../../../core/using-plugins/approvals/files.md#people-files).

## Sync online changes

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Changes made in the designer are not written back to the repository automatically. Using the candidate from the next release as it is would undo them, so bring them back to the repository first.

### From production

1. In production, open the current version and click **More actions › Export package** to download a ZIP file.
2. Put the file in the application's source directory and tell a local Agent:

   ```prompt
   This is the expense claim approval exported from production. Compare it with the version in the repository and merge in the online changes, without bringing in any real people. Then check it and run the tests, and tell me where the two differed and how you resolved any conflicts.
   ```

3. Review the diff, merge and release, then use the new candidate version in production.

Do not connect a development environment to the production database in order to merge.

### From a local application

If you changed the flow in the designer of your local application, tell a local Agent:

```prompt
I changed the expense claim approval in the designer of my local application. Sync the current version back to the repository without losing the changes already there.
```

If both sides changed, the Agent lists the conflicts and you decide which to keep. For the commands, see [Sync local files with a version](../../../core/using-plugins/approvals/cli.md#sync-local-files-with-a-version).
