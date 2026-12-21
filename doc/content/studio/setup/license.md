---
title: Configure a commercial license
description: Activate Studio Professional or Enterprise, check licensed domains and available upgrades, and configure access to commercial packages.
---

After deploying Professional or Enterprise, sign in as an administrator to activate the instance. For Community Edition, continue to [Connect a Git provider](git.md).

## Get a license key

1. Sign in to the NocoBase Customer Center and open **NocoBase 3 › Studio**.
2. Create a key for this instance. Check the edition and the domain your team uses. For example, the domain for `https://studio.example.com/main/` is `studio.example.com`.
3. Copy the Studio License Key. Each independent installation needs its own key.

[Contact us](https://www.nocobase.com/contact/) for Professional or Enterprise images and licenses.

## Activate Studio

Open Studio on a licensed domain. When prompted after sign-in, paste the key and select **Activate**. If the dialog asks you to contact an administrator, ask a member with permission to manage licenses to activate the instance.

![Enter the Studio License Key at first sign-in](https://static-docs.nocobase.com/studio-en-activate-20261218-cc71f8b063.webp)

## Check the license and available updates

Open **Settings › License**. When the status is **Valid**, check the company, edition, and licensed domains.

![Verify the edition, domains, and available version](https://static-docs.nocobase.com/studio-en-license-20261218-2b3c961296.webp)

**Upgrades until** determines which releases you can obtain. You can keep using the installed version after that date. Select **Check for updates** to see the latest version available to you. See [Upgrade and back up Studio](../admin/upgrade-and-backup.md).

## Configure access to commercial plugins

Runners need an npm token to install commercial plugins from the private NocoBase registry. Skip this step for projects that use only public packages.

1. Under **Settings › License**, find the private NocoBase registry and select **Set token**.
2. Paste the registry’s npm token and select **Save**. Studio verifies it with the registry before saving.
3. Check that the status is **Configured**. Retry any task that stopped because the credential was missing.

![Set the private registry token for runners](https://static-docs.nocobase.com/studio-en-token-20261218-147bfb2391.webp)

Runners on the same instance share this credential. Studio hides the full token after saving. Select **Replace token** to update it.

## Replace a license key

When your domain changes, update the licensed domains in the Customer Center and get the latest key. Under **Settings › License**, select **Replace Key**, paste the new key, and activate it. If the activation dialog opens at sign-in, paste the key there.

## Troubleshoot activation

| Message | What to do |
| --- | --- |
| Domain not covered | Check the hostname in the browser. Use a licensed domain or update the domains in the Customer Center. |
| Key in use by another Studio instance | Compare the instance IDs. When moving an installation, reissue the key in the Customer Center and activate it on the destination. Get separate keys to use both instances. |
| Edition not supported | Check the image and the license edition. The Enterprise image requires an Enterprise license. |
| Key invalid or no longer valid | Copy the complete, most recently issued Studio License Key from the Customer Center. |
| Could not reach the Customer Center | Check connectivity from the Studio server and select **Check for updates** again. |

[Connect a Git provider](git.md)
