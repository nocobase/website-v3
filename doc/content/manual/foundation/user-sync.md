---
title: User sync
metaDescription: "Sync users and departments from LDAP / Active Directory: add a source, review departments with the same name and duplicate users, preview before writing, read the history, and handle existing accounts, a directory change and common problems."
---

**User sync** reads users and departments from LDAP / Active Directory into your application. Administrators can set up accounts and departments before employees sign in for the first time. You can review each item and preview the result, and nothing changes until you confirm. An administrator starts every sync by hand. A sync never disables or deletes accounts, and never deletes departments.

- **Admin entry**: **System settings › User sync** (`/main/settings/user-sync/sources`)

![System settings › User sync: the type, connection mode, scope and last result of each source (screenshots show the Chinese interface)](/assets/manual/foundation/user-sync-sources-zh.webp)

## Before you start

1. Register the user sync and LDAP plugins in the application directory, then restart the application:

   ```bash
   pnpm nocobase plugin register user-sync auth-ldap
   ```

2. Prepare a service account that can read the directory. It must be able to see every user and organizational unit (OU) you want to sync, including their attributes. Read-only access is enough.
3. Give the operator the **Manage user sync** permission in [Roles and permissions](roles-and-permissions.md). It allows creating and linking accounts and changing every department, so grant it only to administrators who maintain organization data.

Syncing departments also requires the department plugin, which the default template includes. Without it, you can still sync users only.

## Add a source

Manage sources on this page. The application stores them in the database. If an older deployment defined a source only in `config.yml`, add it here before syncing. For existing sync history, have the administrator migrate the original source ID first.

A source stands for one directory, or part of one. On the **Sources** tab, click **Add source**, enter a name, choose the source type **LDAP / Active Directory**, and then choose a connection mode:

| | Link existing authenticator (recommended) | Standalone |
| --- | --- | --- |
| Connection settings | Uses the LDAP authenticator in [Authentication](authentication.md) | Entered in the source itself |
| LDAP sign-in after a sync | Yes, the sync already links the account | No, only users and departments are synced |
| Name and email | Follow **Update the name at sign-in** and **Update the email at sign-in** of the authenticator | The name is updated, the email is not |
| Permission sets of new accounts | Assigned as set in the authenticator | Only the system default permissions |

After data has been written, the connection mode, authenticator and external ID attribute can no longer be changed.

Deleting the authenticator stops synchronization. To resume, recreate it with the same name, type, and external ID attribute. Only linked accounts trigger confirmation when you change that attribute.

### Link an existing authenticator

1. Open **System settings › Authentication**, click **+** at the top right of the authenticator list, and choose **LDAP / Active Directory**.
2. Enter the directory type, server, user search base and service account. If the server uses an internal certificate, also enter the CA certificate.
3. Click **Test connection**. When it shows "The connection works.", click **Add and turn on**.
4. Return to the add source form in User sync and choose this authenticator. The base DN and user filter are filled in from it.

![Add a sync source: after choosing the LDAP type and an existing authenticator, the base DN and user filter are filled in](/assets/manual/foundation/user-sync-source-zh.webp)

An authenticator can be used by one source only. A source can still sync after its authenticator is turned off.

### Standalone

Use this for a directory you only want to sync from, without LDAP sign-in. Enter the directory type, external ID attribute, server and service account, and click **Test connection** to check them.

The server address must use `ldaps://`, or `ldap://` encrypted with StartTLS. If you change the server address later, you need to enter the password again.

### Sync scope and account linking

| Setting | What it does |
| --- | --- |
| **Base DN** | Only users and departments below this location are read. The location itself does not become a department |
| **User filter** | Decides which entries count as users. If you write your own filter for Active Directory, exclude computer accounts yourself |
| **Link users by username**, **Link users by email** | Links an existing account automatically when the username or email matches and the name matches too. When off, an administrator confirms each one |
| **Create accounts for new users** | When off, existing accounts are linked and updated but none are created. It must be on when both settings above are off |
| **Parent department** | The department that holds the departments of this source. When empty, they go to the top level |
| **Create a department** | Saving creates the department under the selected parent. Choose another name if a sibling already has that name. |

If you have several sources, set a parent department and turn on **Create a department** for each additional source before its first sync. For example, put all departments of a plant directory under "Head office / Suzhou plant", so they never conflict with departments of the same name at the head office.

![Choosing the parent department "总公司" (Head office) for the Suzhou plant and creating the department "苏州工厂" (Suzhou plant) under it](/assets/manual/foundation/user-sync-scope-zh.webp)

## Run a sync

For a new source, click **Save and start sync**. For an existing one, choose **Start sync** in the menu at the end of its row. If you leave the page before clicking **Confirm and write**, the sync is cancelled and no data changes.

A source that does not sync departments has no department review, and one that does not sync users has no user review. A step with nothing to review is skipped.

### Read the data

The whole directory is read page by page. If the connection drops, access is denied or the server reaches its return limit, the sync stops and shows the reason. Nothing is written and no history entry is created.

### Review departments

When a department in the source has the same name as an existing department at the same level, choose what to do:

![Review departments: the existing "市场部" (Marketing) is renamed to "市场部（原）" (Marketing, old), and the department from the source is synced](/assets/manual/foundation/user-sync-review-departments-zh.webp)

| Action | Result | Next sync |
| --- | --- | --- |
| **Rename existing** | The department from the source is synced. The existing one gets a new name and keeps its members and permissions | Does not ask again |
| **Ignore this time** (default) | This department and those below it are not synced. Their users are still synced, but without this department | Asks again |
| **Always ignore** | Same as above | Does not ask again. You can restore it in the source settings |

The two departments are never merged. A department synced by another source cannot be renamed. To keep both, set a parent department for one of the sources.

### Review users

When a username or email matches an existing account but it is not certain that both are the same person, an administrator decides:

![Review users: 张薇 and 张伟 have the same username but different names, and the administrator chooses to link, create or ignore](/assets/manual/foundation/user-sync-review-users-zh.webp)

- **Link to existing account**: they are the same person. From then on the external ID identifies them, even if the name changes.
- **Create account**: they are two people. A username that is taken is left empty, and an email that is taken is replaced with a placeholder that cannot receive mail.
- **Ignore this time** (default): nothing is written now, and the next sync asks again.
- **Always ignore**: every later sync skips this user. You can restore it in the source settings.

**Link in bulk** applies to all currently filtered users whose email matches, including those with different names. If several people share an email address, review them one by one first.

System administrator accounts, service accounts and deleted accounts cannot be linked.

### Preview the changes

The preview shows the department structure after the sync, and whether each user will be created, linked, updated, ignored or only listed as a reminder. Click **Back** to change something. When everything is right, click **Confirm and write**.

![Preview the changes: departments as arranged after the sync, with new and renamed ones marked](/assets/manual/foundation/user-sync-preview-zh.webp)

In a first sync, or after changing the service account, base DN or filter, look closely for unexpected "Not found in the source" entries.

### Finish

You can leave the page while data is being written. Writing continues. The last page sums up the results and lists what needs your attention:

![Sync finished: 23 created, 1 linked and 1 ignored, with the ignored user listed](/assets/manual/foundation/user-sync-done-zh.webp)

- **Error**: not written. Resolve it as described and sync again. What was already written is not created twice.
- **Ignore this time**: the next sync asks again.
- **Reminder**: the source and the application disagree. For example, a user is disabled in the directory but can still sign in here, or is "Not found in the source". A sync does not change these. An administrator decides whether to disable, enable or delete them.

**Done when**: you start the sync again and the page shows "Everything is up to date". Items ignored this time are asked about again, and unresolved reminders are listed again.

## View the sync history

Every sync that was confirmed is kept on the **History** tab, where you can filter by source and result. Click the time to see how much was read, how departments changed and the outcome for each user.

![Sync details: result, operator, number of items read and the change of each department](/assets/manual/foundation/user-sync-record-zh.webp)

| Result | Meaning |
| --- | --- |
| **Succeeded** | No errors. Ignored items and reminders do not affect the result |
| **Partly succeeded** | Some items were not written, the rest were |
| **Failed** | Writing was interrupted, or every item to write failed |

Deleting a source keeps its synced users, departments and history.

## If you already have accounts created by hand

If the application already has accounts created by hand, sync first and open LDAP sign-in afterwards. If you open sign-in first, then with the default settings employees whose email matches an existing account fail to sign in, and those with a different email get a new account that is not merged with the original one later.

### Sync first

1. Add the LDAP authenticator in **Authentication**. It is turned on as soon as it is added, so choose **Turn off** in its menu right away.
2. Add a source linked to this authenticator and start a sync.
3. In **Review users**, confirm the accounts with different names one by one. If an original account has no username and its email differs from the directory, add its username first. Otherwise a new account is created.

### Then open sign-in

1. Open the sync details and check that the outcome of the original accounts is "Linked".
2. Go back to **Authentication** and turn on the LDAP authenticator.
3. Sign in as an employee whose account was linked, and check that you reach the original account.

## LDAP / Active Directory

Departments come from the organizational units (OUs) in the directory, and a user's primary department is the closest OU above them. Containers such as the built-in `Users` in Active Directory are not OUs and do not become departments, so users directly inside them have no department. Departments added by hand are kept as additional departments.

### Several authenticators

If the head office and a plant each have a directory, add an authenticator and a source for each. Once the same person is linked to one account, they can sign in with either directory. The source linked first updates the name, email and primary department, and departments from the other source are additional ones. To choose which directory is responsible, sync it first.

Parts held by other servers, such as child domains of Active Directory, are not read automatically. The preview lists the locations that were not read, and that sync does not report anyone as "Not found in the source". To include this data, add another source for the server that holds it. Child domains and referrals have not yet been tested against a real Windows AD environment, so check the preview and the number of items read carefully in the first sync.

### Service account permissions

A directory usually hides what the service account may not see instead of returning an error. The sync then looks normal, but some users and departments are missing. Those synced before are reported as "Not found in the source".

When you see this, first compare **Read** in the sync details with the actual numbers in the directory, then check whether the service account can read the OUs concerned. Disable accounts or delete departments only after confirming that the people have left or the departments are gone.

### Names from several sources

If the same person has different names in two directories, turn on **Update the name at sign-in** in one authenticator only: the one linked to the source responsible for the name. If it is on in both, the account takes the name of whichever directory the person signs in with.

## Change the directory or external ID attribute

Users and departments are identified by their external ID. If it changes, the same person counts as a new user, so do not edit a source that has already synced.

If only the address of the server changed and the directory is the same, just edit the server address. The links are not affected.

### Move to another directory

1. Add an authenticator and a source for the new directory and choose **Save only**. Do not change the old address to the new directory.
2. Check the existing accounts, and add a username to those that have none and use a placeholder email.
3. Delete the old source. Accounts, departments and history are kept. While the old source exists, its departments cannot be renamed.
4. Sync the new source. Users with the same username or email and the same name are linked to their original accounts automatically. Confirm the others in **Review users**.
5. The departments of the new directory are created separately. For those with the same name, choose **Rename existing**. Set up the permissions and heads of the new departments, then delete the old ones, starting from the lowest level.

This procedure has not yet been tested from start to finish. Go through it in a test environment first, and check that the accounts are linked correctly before you do it in production.

### Change the external ID attribute

If you change the external ID attribute of the authenticator in **Authentication** after data has been written, linked accounts may be unable to sign in. The linked source also shows "The external ID attribute was changed" and can no longer sync.

- **Changed by mistake**: restore the original value. The source works again at once, and the existing links stay valid.
- **The change is needed**: leave the original authenticator as it is and add a new one with the new attribute. Then follow [Move to another directory](#move-to-another-directory) to add the new source, delete the old one and sync. Once employees can sign in with the new authenticator, turn off the original one.

A source that has not written any data yet can be edited directly.

### Invalidate an old sync

If you change the authenticator, connection mode or external ID attribute of a source while a sync is waiting in a review or the preview, that sync becomes invalid. If you then change it back to the original value, however, the sync may still go on and write the data it read before the change.

If you no longer want that sync, click **Cancel sync**. If it is open on someone else's page, choose **Start sync** in the source menu again. Once the new sync starts, the old one shows that a new sync was started and it is no longer valid, and it cannot write anything.

## Scale and limits

- One sync reads at most **10,000 users and 2,500 departments**. Beyond that, split the directory into several sources with different base DNs. If only the users exceed the limit, you can also split by user filter. An authenticator can be used by one source only, so each source needs its own authenticator or the standalone mode.
- An application writes from one source at a time.
- While departments are being written, other people have to wait to save departments, and more data means a longer wait. Schedule the first sync and large changes outside peak hours.
- Scheduled syncs, merging a source department into an existing one, and undoing a written sync are not supported.
- Permission sets mapped to LDAP groups are not updated by a sync. They are still updated when a user signs in.
- Only Active Directory can tell whether a user is disabled.

> [!NOTE] First sync right after a bulk import of users
> With PostgreSQL, if you start a sync right after importing many users in another way, the database statistics may still be out of date. Writing departments is then slower, and other people wait longer to save departments or are asked to try again later. Wait until the statistics are updated automatically, or have a database administrator run `ANALYZE` before you sync.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "No sync source available" | Register a plugin that provides a source, such as the LDAP plugin, and restart the application |
| A red exclamation mark before the source name, and the sync cannot start | Point to or tap the icon to see the reason, such as a removed authenticator or a deleted parent department |
| "The base DN does not exist, another server holds it, or the service account cannot see it." | Check the spelling of the base DN and the permissions of the service account |
| "The server limits how much it returns" | Ask the directory administrator to raise the limit for the service account, or narrow the sync scope |
| Many current employees are "Not found in the source" | Check the [service account permissions](#service-account-permissions), base DN and filter first. Do not disable the accounts right away |
| Someone else "started a new sync" | An application keeps only the latest unconfirmed sync. Agree with that person, then start again |
| Departments changed by hand are changed back by a sync | The source decides the name and parent of synced departments and the primary department of users, so change them in the directory. To move everything elsewhere, change the parent department of the source |
| A new account has no username | The username in the directory is taken or does not follow the rules, for example because it contains a hyphen. Add one in [Users](users.md). The link is not affected |
| Saving a department takes long or asks you to try again later | Wait until the current write finishes. If you just imported users in bulk, see [Scale and limits](#scale-and-limits) |

## Related docs

- Manage accounts and disable people who left: [Users](users.md)
- Maintain departments, additional memberships and heads: [Organization](organization.md)
- Manage sign-in methods: [Authentication](authentication.md)
- Connect HR and other systems: [Develop a user sync source](../../develop/plugins/extensions/user-sync-source.md)
