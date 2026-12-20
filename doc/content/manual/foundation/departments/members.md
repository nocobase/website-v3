---
title: Departments and members
metaDescription: Use the NocoBase 3 Departments plugin to build a department structure, add users to departments with primary departments, concurrent posts, heads and job titles, decide where members and existing records go when a department is deleted, and limit business data in roles to "My departments" or "My departments and subdepartments".
---

The Departments plugin `@nocobase/app-plugin-department` maintains your application's department structure, which departments each person belongs to, and the job title they hold there. Once it is set up, other features of the application can work by department: a role can show employees only their own department's business data, business forms can pick an owning department, and approvals can send a document to the head of the submitter's department.

The people in departments come from [Users](../users.md). The Departments plugin does not create or edit user accounts: create the accounts in user management first, then add them to departments.

## Before you begin

- **Edition**: NocoBase 3 Community edition and above.
- **Enable the plugin**: new applications created from the default template come with the Departments plugin installed and enabled, and the Professional and Enterprise templates build on the default template, so they include it too. No extra registration is needed for normal use. Only when an existing or custom application is missing the plugin does a developer or operator need to register it and run the database migrations; see [Manage plugins](../../../core/developing-apps/manage-plugins.md#register-a-missing-plugin).
- **Required permissions**: configured in [Roles & permissions](../roles-and-permissions.md).
  - To open the pages, enable both the **Departments & members** and **Job titles** pages in the role's system settings permissions.
  - Viewing departments, members and job titles requires `department.read`.
  - Adding, changing and deleting require `department.manage`. It affects the structure and data scopes of the whole organization, so grant it only to administrators who maintain the organization.

People with only `department.read` see a read-only page: the **Add department**, **Add members** and **Add job title** buttons and each department's **⋯** menu are hidden, and **Edit** on member rows becomes **View**.

The entry is **System settings › Departments**, below **Users** in the sidebar. The page has two tabs: **Departments & members** maintains departments and the people in them, and **Job titles** maintains the job titles shared across the organization.

## Departments, memberships and heads

Before you start, here are a few concepts used throughout this page:

- **Department**: a unit of the organization, such as "R&D Center" or "QA". A department can have a parent department, forming a department tree level by level. A department without a parent is a top-level department, and an organization can have several top-level departments.
- **Membership**: a person's membership in a department. A person can belong to several departments, but has only one membership in any given department. People without any membership are **unassigned**.
- **Primary department and concurrent posts**: anyone with memberships has exactly one primary department; all other memberships are concurrent posts. The first department a person joins automatically becomes their primary department. The primary department is where the search for a person's superiors by department starts, and it is also written to the "primary department" in the user's profile for features such as "My department". That field can only be changed in the Departments plugin, not in the account form or the personal profile.
- **Head**: a checkbox on a membership indicating that the person leads that department. Heads carry the **Head** tag in the member list, and features such as approvals find them when looking for a "department head" or "superior". Being a head grants no extra data permissions; what someone can see and change is still decided by their roles. A department can have several heads, or none for the time being.
- **Job title**: an optional title on a membership, such as "Department Manager" or "QA Engineer", chosen from a job-title library shared across the organization. Head status and job title are independent: people with the same job title can be the head of one department and not of another.

Only users can join departments. System users that do not represent a specific person, such as service accounts and system API keys, cannot join departments and do not see data through department scopes.

## Browse departments and members

Open the **Departments & members** tab, pick the scope to view on the left, and the people in that scope are listed on the right.

![The Community edition Departments & members page: Everyone (52) is selected on the left, the department tree expands level by level from Alderbrook Software with a headcount after each department, and the member list on the right has the All / Assigned / Unassigned filter above it](/assets/manual/foundation/departments/01-members-overview.png)

### Department navigation

**Everyone** at the top represents the whole organization; selecting it lists every user in the organization. Below it is the department tree. Departments can be collapsed and expanded level by level, and clicking a department lists its members on the right. To move a department under another one, open its department details and change the parent department.

The number after each item is the headcount in that scope:

- The number after **Everyone** is the total number of users in the organization, including disabled users.
- A department's headcount includes the people in all its sub-departments. A person who belongs to several sub-departments is counted once, so a parent department's headcount can be smaller than the sum of its sub-departments.

### Member list

The member list shows one row per person with name, username, department path and job title. When a person has several memberships, the department and job title cells list them on separate lines, with the primary department first and concurrent posts shown in a lighter color. Department heads have a **Head** tag next to their name, and disabled users have a **Disabled** tag.

The filter above the list changes with the selection on the left:

- With **Everyone** selected, you can switch between **All / Assigned / Unassigned**. To find people who have no department yet, switch to **Unassigned**.

  ![After switching to Unassigned, only Adrian Cole and Harper Stone remain in the member list, with the department shown as No department](/assets/manual/foundation/departments/02-unassigned-filter.png)

- With a department selected, the filter becomes an **Include sub-departments** switch. When it is on, the list shows members of the department and all its sub-departments; when it is off, only people who belong directly to the department.

  ![Engineering selected with Include sub-departments on: Alex Chen's department cell lists Engineering and Platform Engineering on two lines, primary department first and the concurrent post in a lighter color; the head, Daniel Kim, has a Head tag next to his name](/assets/manual/foundation/departments/03-sub-department-members.png)

The member list is for viewing and editing people one at a time; it has no checkboxes or bulk actions. Below the table, the headcount is on the left and pagination on the right, where you can also change the page size: 20 per page by default, or 10 or 50.

### Search departments and members

When there are many departments or people, type a department name, a person's name or a username in the search box above the department tree. The tree is replaced by search results grouped into **Departments** and **People**, showing 5 results per group at first, which you can expand to see more. Clicking a department result selects that department; clicking a person result shows only that person in the list on the right. Clear the search box to return to the department tree.

![After searching for "er", the results on the left are grouped into Departments and People, each showing 5 results at first, with Show all below to expand the rest](/assets/manual/foundation/departments/04-search-results.png)

## Build the department structure

### Add a department

When the organization has no departments yet, the middle of the **Departments & members** tab shows **No departments yet** and an **Add department** button; create your first department from there. Once it exists, the page switches to the department tree and member list.

![With no departments yet, the Departments & members tab shows No departments yet in the middle, asking you to add a first department before adding people, with the Add department button below](/assets/manual/foundation/departments/15-no-departments.png)

1. Click **Add department** above the department tree to open the add-department panel.
2. Fill in the **Name**.
3. Set the parent department:
   - For a top-level department: click the parent department field and choose the first item, **No parent department**, in the department picker. If the field already contains a department, reopen the picker and choose this item the same way. After saving, the department appears at the first level of the tree.
   - For a sub-department: click the field and choose its parent in the department picker. If you selected a department in the tree before opening the panel, that department is prefilled here; keep it or choose another.
4. Click **Save**.

![The Add department panel: the name is Business Operations and the parent department is No parent department, so it becomes a top-level department after saving](/assets/manual/foundation/departments/05-add-department.png)

The department name is required and must be 1–100 characters after trimming leading and trailing spaces. It cannot contain `/`, because department paths use `/` to separate levels. Two departments under the same parent cannot share a name; departments under different parents can.

After saving, a message confirms that the department was added, and the tree jumps to the new department so you can go on to add members to it.

### Change a department's name, parent and heads

The **⋯** menu to the right of each department has two items: **Edit** and **Delete**.

![The ⋯ menu to the right of Engineering, with Edit and Delete](/assets/manual/foundation/departments/06-department-menu.png)

1. Click the department's **⋯ › Edit** to open the **Department details** panel.
2. Change what you need:
   - **Name**: same rules as when adding a department.
   - **Parent department**: click it to open the department picker; clicking a department selects it and closes the picker. A department cannot be moved under itself or one of its sub-departments; those departments are grayed out with the reason shown.
   - **Heads**: you can choose several. You can also choose someone who is not yet in the department; after saving, they join the department as a head, and if they had no memberships, this department also becomes their primary department.
3. Click **Save**. The department tree and member list update immediately.

![Choosing the parent department while editing Engineering: the first item is No parent department; Engineering and its sub-departments are grayed out with the note Cannot choose this department or its sub-departments](/assets/manual/foundation/departments/08-choose-parent.png)

![In Engineering's Department details panel, Priya Shah, who is not directly in this department, is chosen as a head besides Daniel Kim, and the panel notes Heads outside this department will be added to it when you save](/assets/manual/foundation/departments/07-department-details.png)

Removing someone's head status does not remove them from the department; they stay on as an ordinary member.

Changing heads or a parent department changes the department superiors of many people. If a change would make superior relationships go round in a circle, for example two heads becoming each other's superior, saving is refused and the message lists the full chain. Change any one link in that chain to resolve it.

## Add people to departments

### Add members

1. Select the department in the tree and click **Add members** at the top right of the member list to open the add-members panel.
2. Confirm the **Department**. The first field of the panel decides which department this batch joins. If you opened the panel with a department selected in the tree, that department is already filled in and you can go straight to choosing people. If **Everyone** was selected, it represents the whole organization rather than a department, so you need to choose a department here before you can continue.
3. Click the people field to open the **Choose people** dialog:
   - The left side narrows the search: **Everyone** lists all users who can join departments; the unassigned option lists only people who have not joined any department yet, which suits placing new colleagues; the department tree below can be expanded level by level, and clicking a department shows only that department's people. The number after each item is the headcount in that scope.
   - The right side lists the people in the current scope. You can search by name or username, tick people one by one, or click **Select all N** at the top right to select the N selectable people loaded so far; after more are loaded, you can select the newly loaded ones too. People already in the target department are grayed out with the reason shown and are not added twice.
   - The people you selected are summarized at the bottom of the dialog. With many people, only the first 10 are listed and the rest are shown as a count. To fix a mistake, click × next to a person, or click **Clear all** to start over. Confirm when you are done.
4. Back in the add-members panel, each person you chose has their own row, where you can fill in their membership in this department before they join:
   - **Job title**: for example "QA Engineer". If it is not decided yet, leave it empty and add it later when editing the member.
   - **Head**: tick it only for people who lead this department. Most people are ordinary members and do not need it; they still join the department and get department data scopes as usual.
   - **Remove**: if you picked someone by mistake, remove their row at the end of the line; other people are not affected.

   After joining, people who had no department take this one as their primary department; people who already have a primary department get it as a concurrent post.
5. Click the add button to confirm.

![Browsing Engineering on the left of the Choose people dialog: Select all 18 is at the top right, Alex Chen and Daniel Kim, already in the target department, are grayed out with the note Already in this department, and the bottom shows Selected: 2 with Ethan Walker and Noah Bennett and Clear all](/assets/manual/foundation/departments/10-choose-people.png)

![The Add members panel after choosing people: the department is Engineering, Ethan Walker and Noah Bennett each have a row with a job title chosen, Head is unticked for both, and each row can be removed at the end](/assets/manual/foundation/departments/09-add-members.png)

The panel then closes, a message shows how many people were added, and they appear in the member list.

You can add at most 500 people at a time. Disabled users can also join departments and carry the **Disabled** tag in the list; system users and deleted accounts do not appear in the people picker.

To add departments and members in bulk, use [Data import](org-chart-and-reporting.md#data-import) in the Enterprise edition.

### Change someone's departments, job titles and head status

When someone changes roles, takes a concurrent post in a new department or becomes a head, click **Edit** on their member row. The panel on the right shows their name and username at the top, and the **Departments** section below lists each of their memberships. On each row you can change the department, job title, primary department and head status, or remove the row.

![Editing Alex Chen: his primary department is Engineering and he also holds a concurrent post in Platform Engineering, with Senior Software Engineer as the job title of both memberships; in the Enterprise edition there is also a Reporting line section below](/assets/manual/foundation/departments/11-edit-member.png)

- **Take a concurrent post in a new department**: click **Add department**, choose the department in the picker, and a new row is added. Departments the person already belongs to are grayed out; the same department cannot appear on two rows.
- **Set a job title**: choose it from the job title dropdown; you can clear it after choosing. Disabled job titles cannot be newly chosen; memberships that already have a disabled job title still show it, marked **Disabled**. For a job title that is not in the library yet, type its name at the bottom of the dropdown to create it on the spot.
- **Change the primary department**: select **Primary** on the row that should become the primary department; only one row can be selected at a time. If you remove the primary department's row, the first remaining row becomes the primary department automatically.
- **Leave a department**: remove its row. If you remove all rows and save, the person becomes unassigned.

Click **Save**, and the member list shows the new memberships. If you close the panel with unsaved changes, you are asked to confirm discarding them first.

In the Enterprise edition, the panel also has a **Reporting line** section below **Departments** for assigning this person's direct superiors; see [Org chart and reporting](org-chart-and-reporting.md#set-a-members-direct-superiors).

## Maintain job titles

The job-title library is shared across the organization, and every department chooses job titles from it. Open the **Job titles** tab; the table lists each job title's name, the number of people holding it and whether it is enabled. As in the member list, it shows 20 per page by default, which you can change to 10 or 50.

![The Job titles tab lists job titles, the number of holders, an enable switch, and edit and delete actions; the pointer rests on the delete button of Account Executive, which has been used, showing Already used; you can only disable it](/assets/manual/foundation/departments/13-positions.png)

- **Add a job title**: click **Add job title**, enter a name and save. The name is required, at most 50 characters, and must not duplicate an existing job title.

  ![The Add job title dialog with Solutions Architect as the job title name](/assets/manual/foundation/departments/14-add-position.png)

- **Rename**: click **Edit** to change the name. Everyone with this job title shows the new name.
- **Disable**: when a job title is no longer used, turn off its status switch. People who already hold it are not affected, and the panel tells you how many people currently hold it; it can no longer be chosen when adding or changing job titles. Turn the switch back on to restore it.
- **Delete**: only job titles that have never been used by any membership can be deleted, and deletion asks for confirmation. For used job titles, including ones used only in past memberships, the delete button is unavailable and a hint says they can only be disabled.

Job title changes take effect immediately. Other pages show the new content the next time they load, with no need to sign in again.

## Delete a department

Delete a department when it is dissolved or merged. Deletion cannot be undone, and before deleting you need to decide where the department's people and its existing business records go. A department with sub-departments cannot be deleted; move or delete the sub-departments first.

1. Click the department's **⋯ › Delete** to open the delete panel.
2. In the member destination section, choose a destination for each membership.
3. In the existing records section, choose **Transfer to another department** or **Archive as read-only**.
4. Click **Delete**, then confirm again in the confirmation dialog.

![Deleting People & Finance: the destination of all four memberships is set to Alderbrook Software with Set for all, existing records are transferred to another department, and the receiving department is also Alderbrook Software](/assets/manual/foundation/departments/12-delete-department.png)

After deletion, a message confirms that the department was deleted, and it no longer appears in the department tree or in department pickers anywhere.

### Decide where members go

Every membership in the department needs a destination: move to another department, or **Leave the organization**.

- **Set in bulk**: use **Set for all** to give everyone a default destination, then change the exceptions row by row. When there are many members and the panel has not loaded them all, the default destination also applies to those not yet loaded. You can also tick several rows and click **Set for selected**.
- **Move to a target department**: if the person has no membership in the target department yet, a new membership is created and their job title moves with them (even if that job title is disabled); a former head becomes an ordinary member in the new department, and a former primary department stays primary. If they already have a membership in the target department, no duplicate is created: that membership keeps its existing job title, head status and start date, and only gets the carried-over job title if it has none; if the deleted department was their primary department, the target department's membership becomes primary.
- **Leave the organization**: ends their membership in this department. If it was their primary department and they have other memberships, the earliest-started of those becomes the primary department; with no other memberships, they become unassigned.

While anyone still has no destination, the **Delete** button is unavailable and shows how many people are left. If someone else changes this department's members while you are working, deletion reports that the members have changed; after the panel reloads, confirm the destinations again.

### Decide where existing records go

Business records (contracts, for example) store their owning department, which decides who can see them under "My departments" and "My departments and subdepartments". After a department is deleted, its records are handled according to the choice here:

| Option | Effect | Example |
| --- | --- | --- |
| **Transfer to another department** | Choose a receiving department; records of the deleted department count as records of the receiving department | After Human Resources is deleted and transferred to Corporate Services, members of Corporate Services see the former Human Resources contracts under "My departments", and members of Corporate Services' parent department see them under "My departments and subdepartments" |
| **Archive as read-only** | Nobody can see these records through department scopes any more | Nobody can see these contracts through "My departments" or "My departments and subdepartments"; the contract owners can still see them through other scopes, such as records they own |

## Control data visibility by department

The Departments plugin adds two options to role data scopes. When administrators configure an action on a business collection for a role, they can choose these to show employees only their own departments' data:

| Data scope | Records visible |
| --- | --- |
| **My departments** | Records whose owning department is any department I belong to, including concurrent posts |
| **My departments and subdepartments** | Everything in "My departments", plus records of all sub-departments of those departments |

These two options appear only for business collections that have an owning-department field (`departmentId`). Developers add this field as described in [the Departments developer guide](../../../core/using-plugins/departments/members.md#enable-department-based-permissions-on-business-collections); collections that do not need to be separated by department do not need it.

![Setting the view data scope of Contracts for the Contract reviewers role: My departments and My departments and subdepartments appear in the list, with the latter selected](/assets/manual/foundation/departments/18-role-department-scope.png)

Taking a contracts collection as an example, where a role chooses only "My departments" for viewing contracts:

| Situation | Result |
| --- | --- |
| A member belongs to both Platform Engineering and QA | They see the contracts of both departments |
| A member has no department yet, and the role chooses both "My departments" and records they own | They see only the contracts they own |
| A member moves from QA to Marketing | Contracts they created in QA still belong to QA, and QA members can still see them; the person can see them only if another scope allows it |
| A department is deleted with transfer or archive chosen | Transferred records count as the receiving department's records; archived records no longer appear through department scopes |

Keep the following in mind when using these two scopes:

- **Changes take effect immediately**: after departments, members or heads change, the next request uses the new scope, and pages that are already open refresh their permissions.
- **Access is denied when the field is broken**: if a business collection's `departmentId` field is deleted or broken, requests with a department scope are refused rather than opened up to all data. Adjust the related roles before changing this field.
- **Computed only for the user themselves**: after a user signs in, or when using a personal API key linked to that user, the scope is computed from that user's memberships, and the personal key's own restrictions narrow the result further. System users never see any record through department scopes.

## Find heads and superiors by department

Features such as approvals can find people by "department head" or "Nth-level superior", for example sending an expense claim to the head of the submitter's department. The superior here is called the **department superior**. The Departments plugin derives it automatically from each person's primary department and each department's heads, so it needs no separate maintenance.

Rules for finding the first-level department superior:

1. By default the search starts from the person's primary department; a consuming feature can also choose to start from one of their concurrent posts.
2. If the person is an ordinary member of that department, the superior is the department's head. If the department has no head, the search moves up to the nearest parent department that has one.
3. If the person is the head of that department, the search starts from the parent department and moves up to the nearest department that has a head.
4. When a department has several heads, they are all superiors. If no head is found all the way up, there is no department superior.

The second-level superior is the department superior of the first-level superior, and so on.

For example, the R&D Center has two sub-departments: Platform Engineering and QA. The head of the R&D Center is the Director of R&D, the head of Platform Engineering is the Platform Engineering Manager, and QA has no head for now.

| Who | First-level department superior | Why |
| --- | --- | --- |
| An ordinary member of Platform Engineering | Platform Engineering Manager | Their department has a head |
| An ordinary member of QA | Director of R&D | QA has no head, so the search moves up to the R&D Center |
| The Platform Engineering Manager | Director of R&D | They are the head, so the search starts from the parent department, the R&D Center |
| An ordinary member of the R&D Center (when it has two heads) | Both heads | All heads of the same department count as superiors |

How approval nodes choose and configure superiors is described in the documentation of the approval plugin and similar plugins. The Enterprise edition can also assign direct superiors to individual people; see [Org chart and reporting](org-chart-and-reporting.md#maintain-reporting-lines).

## How account changes affect memberships

| Account change | Effect on memberships |
| --- | --- |
| Disable the account | All memberships are kept and marked **Disabled** in the member list and in the people picker of department management; people pickers in business forms do not list disabled people; features such as approvals decide for themselves whether to skip them |
| Re-enable the account | Memberships stay as they were, and the "Disabled" tag is removed |
| Delete the account | The person is removed from all departments, their head status is cleared and their primary department is emptied. A deleted account cannot be restored, and its memberships do not come back |

## FAQ

**Why can't someone see their department's data?**

Check, in order:

1. Whether they have joined a department. Unassigned people have no department scope.
2. Whether the business collection has a `departmentId` field; without it, the department scopes do not appear. Also check whether existing records have their owning department filled in; records with an empty owning department are not matched by department scopes.
3. Whether their role chooses "My departments" or "My departments and subdepartments" for this action on this collection.
4. Whether the record's owning department is within their scope.

**Why can't a job title be deleted?**

It has been used by a current or past membership, so it can only be disabled.

**Why is the delete button for a department unavailable, or why is deletion refused?**

A department that still has sub-departments cannot be deleted, and the delete button is unavailable while anyone in the panel has no destination.

**Why does a department's headcount differ from the number of people in the member list?**

The headcount in the department tree always includes all sub-departments, counting each person once. When **Include sub-departments** is off, the member list shows only people who belong directly to the department, so it shows fewer than the number in the tree.

**Can a role be granted directly to a department?**

Not at present. To control data by department, use the "My departments" and "My departments and subdepartments" data scopes.

## Related documentation

- [Roles & permissions](../roles-and-permissions.md): configure page permissions, `department.read` / `department.manage` and data scopes.
- [Org chart and reporting](org-chart-and-reporting.md): the Enterprise edition's org chart, direct superiors, reporting chart, data import and change log.
- [Departments developer guide](../../../core/using-plugins/departments/members.md): add an owning-department field to business collections and use the department components and API.
