---
title: Versions and delivery
description: Learn how approval versions work, how to use or go back to a version, how approvals are released to each environment with the application, and how to bring online changes back to the repository.
---

Changing an approval does not disrupt requests in progress. Each change goes into a version, a person reviews it and chooses to use it, and requests already started finish under their original rules.

## Versions

Each version is a complete approval, including its fields, flow, field permissions, interface and notifications.

| Version | Meaning |
| --- | --- |
| Current version | New requests follow it; each approval has exactly one |
| Candidate version | Ready but not used yet; there can be any number |
| Previously used version | Used before, and can be used again |

![Version history: V2 is a draft waiting to be used, with actions to use or delete it, and V1 is the current version](/assets/manual/foundation/approvals/version-history.png)

### Use this version

Someone with the "Manage approval flows" permission does this. An Agent cannot do it for them:

1. Open the approval's **Version history**, or the page of the candidate version.
2. Review the changes, handlers and test conclusion.
3. Click **Use this version** and confirm.

Before you confirm, Pro lists what changed from the current version, which business data it reads or writes, and the latest test results.

![The Pro confirmation dialog after clicking Use this version, with the test result and a summary of changes from the current version](/assets/manual/foundation/approvals/use-version.webp)

A start form that is already open uses the new version only after a refresh.

### Enable the approval

"Use this version" decides which version requests follow. "Enable" decides whether the approval can be started at all. They do not affect each other:

- In a brand-new approval, V1 is already the current version, but the approval is not enabled. Review it and click **Enable** in the header so that others can start it.
- Disabling an approval only closes the way to start new requests. Requests in progress continue to the end.

![The Pro confirmation dialog when V1 is used for the first time, with Also enable this approval flow checked](/assets/manual/foundation/approvals/enable-version.webp)

### Versions that have had requests cannot be changed

Once a version has had a request, it can no longer be changed, because:

- requests in progress must finish under the rules they started with;
- for finished requests, the rules that applied must remain available to look up.

When you need a change:

- In Pro, click **Copy as new version** and change the copy.
- In Community, have a local Agent change the approval in the application repository. Releasing it again gives you a new candidate version.

### Go back to an earlier version

Find the version in the version history and click **Use this version**. Requests started from then on follow it.

In Community, an earlier version that reads or writes business data may say it needs to be rebuilt. Tell a local Agent:

```prompt
Restore the expense claim approval to the content of V1, check it and rebuild. I want to use that version again.
```

After it is released, use the version in the version history.

### Delete

- You can delete candidate versions that were never used.
- You cannot delete the current version or a version that has requests.
- You can delete a whole approval when it has no requests. If it is still in the application repository, the next start imports it again, so have the Agent remove it from the repository too.

## Deliver with Git

Approvals live in the same repository as the rest of the application and are released with it:

1. **Change**: a local Agent changes the approval as you ask, and checks and tests it.
2. **Merge**: you review the diff and test conclusion, then commit and merge.
3. **Deploy**: once the application is deployed and started, a changed approval becomes a candidate version. A brand-new approval becomes V1 and waits to be enabled.
4. **Use**: a person reviews it in the target environment and clicks **Use this version**.

Deploying never changes the version in use, and an unchanged approval creates no new version. For the commands and the import rules at startup, see [Command line and configuration](../../../core/using-plugins/approvals/cli.md#build-and-import-with-the-application).

Deleting a candidate that came from a deployment means giving up that delivery; it does not come back after a restart. To get it back, have the Agent make a change and release again.

### View deliveries

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Expand **Git deliveries** in **Version history** to see the time, commit, resulting version and outcome of each deployment. If no version was created, it says why.

![Version history with Git deliveries expanded: the imports of V1 and V2 at startup and one skipped because nothing changed, V2 not used yet, and the current V1 below](/assets/manual/foundation/approvals/git-deliveries.webp)

Click **Compare with current** beside a candidate to review changes to the flow, handlers and data access:

![Comparing V2 with V1: changes listed by nodes, settings, texts and files](/assets/manual/foundation/approvals/compare-versions.webp)

After using it, start another request to confirm it follows the new rules.

## Handlers in each environment

The flow is released with the application, and handlers are chosen in each environment. For example, test accounts approve in the test environment, and the real manager approves in production.

- **Prefer roles or departments**: when someone joins or changes jobs, adjusting the members of the role or department is enough, and the flow stays the same. Choosing by department currently has to be set in the Pro designer.
- **When it must be a specific person**: someone with the "Configure approval participants" permission chooses them in that environment's designer (Pro). In Community, see [People in several environments](../../../core/using-plugins/approvals/files.md#people-in-several-environments).
- **Keep real people out of the repository**: put only test accounts there.

A version that lacks a handler cannot be used. After deploying and before using the version, check in the target environment.

Ask the online Agent in that environment's application (Pro):

```prompt
Check the candidate version of the equipment purchase approval. Is any step missing a handler, or matched to the wrong or a disabled account? List what I need to deal with.
```

Or have the local Agent sign in to that environment's [application CLI](../../agent/app-cli.md) and check:

```prompt
Sign in to production with the application CLI and check the handlers of the candidate version of the equipment purchase approval. Is any step missing people, or matched to the wrong or a disabled account? Only check, do not change anything, and list what I need to deal with.
```

People already chosen online are kept; a release only fills in steps that are still empty. For the file format, see [People files](../../../core/using-plugins/approvals/files.md#people-files).

## Bring online changes back to the repository

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

After a flow is changed in the production designer, the repository still holds the old one. The next release creates a candidate without the online changes, and using it would undo them. The change summary shown before you confirm points these out.

### From production

1. In production, open the current version and click **More actions › Export package** to download a ZIP file.
2. Put the file in the application's source directory and tell a local Agent:

   ```prompt
   This is the expense claim approval exported from production. Compare it with the version in the repository and merge in the online changes, without bringing in any real people. Then check it and run the tests, and tell me where the two differed and how you resolved any conflicts.
   ```

3. Review the diff, merge and release, then use the new candidate version in production.

Do not connect a development environment to the production database in order to merge.

### From your local application

If you changed the flow in the designer of your local application, tell a local Agent:

```prompt
I changed the expense claim approval in the designer of my local application. Sync the current version back to the repository without losing the changes already there.
```

If both sides changed, the Agent lists the conflicts and you decide which to keep. For the sync commands, see [Sync local files with a version](../../../core/using-plugins/approvals/cli.md#sync-local-files-with-a-version).
