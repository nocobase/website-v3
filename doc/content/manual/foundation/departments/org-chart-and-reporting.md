---
title: Org chart and reporting
metaDescription: In the NocoBase 3 Enterprise edition, view the department structure as an org chart, assign direct superiors while preventing reporting loops, view anyone's upward reporting line, import departments and members from Excel, review and export changes to the department directory in the change log, and understand what happens when you disable or re-enable the Enterprise edition.
minimumEdition: enterprise
---

The Enterprise department plugin `@nocobase/app-plugin-department-pro` adds two capabilities on top of [Departments and members](members.md): an org chart that shows the whole department structure at a glance, and reporting-line management, which lets you assign a direct superior to individual people beyond the superior derived from their department and view everyone's complete upward reporting line. The Enterprise edition also lets you import an Excel file to create many departments and add many members in one go, and keeps every change to the department directory in a change log.

## Before you begin

- **Edition**: NocoBase 3 Enterprise edition, which requires an Enterprise license.
- **Enable the plugin**: the Enterprise plugin is added on top of the department plugin; it does not replace it. Applications created from the default or Enterprise template already have the department plugin `@nocobase/app-plugin-department` installed and enabled; an existing or custom application that is missing it must add it first. The Enterprise plugin `@nocobase/app-plugin-department-pro` is not registered automatically: a developer or operator needs to register it and run the database migrations, as described in [Manage plugins](../../../core/developing-apps/manage-plugins.md#register-a-missing-plugin).
- **Existing data stays as it is**: enabling it does not change existing departments, members or job titles, and you do not need to change configured roles, menus or the department fields of business collections. Right after enabling, nobody has a direct superior yet, so everyone's superiors and visible data are the same as before.
- **Required permissions**: the department plugin's permissions are reused; no new permission items are added.
  - Viewing the org chart and reporting relationships requires `department.read`.
  - Setting direct superiors requires `department.manage`.
  - Viewing and exporting the change log requires `department.manage`.

Once enabled, **System settings › Departments** gains three tabs, **Org chart**, **Reporting** and **Change log**; the **Departments & members** tab gains an **Import from Excel** button above the member list, and the member editor gains a **Reporting line** section.

## View the org chart

The **Org chart** tab draws the whole department tree from top to bottom as a single chart. Use it to introduce the organization to new colleagues, check which departments still have no head, or export an image for a presentation.

![The org chart shows departments from top to bottom: the Alderbrook Software organization node with 52 active people at the top, then the top-level department Alderbrook Software and its five sub-departments; each department card shows the heads and the head count](/assets/manual/foundation/departments-pro/08-org-chart.png)

### Read the org chart

- **Organization node**: at the top of the chart, showing the app name and the number of active people. Active people are users who belong to at least one department, each counted once, excluding unassigned people, so the number can be smaller than the one next to **Everyone** on the Departments & members tab.
- **Department cards**: show the department name, its heads and the head count, which includes sub-departments and counts each person once. When a department has no head yet, the card shows **No head** in red. Click the collapse button on the bottom edge of a card (the number on it is the count of direct sub-departments) to collapse or expand its sub-departments.
- **Zoom and full screen**: use the toolbar to zoom in or out, fit the whole chart into the canvas, or view it in full screen; press Esc to leave full screen.

When a department is deleted, it also disappears from the org chart and the reporting chart.

### Find a department and view its details

When there are many departments, type a department name in the search box. Matching departments are highlighted, and the number of matches is shown.

Click a department card to open its details on the right: the parent department, the heads, the head count (shown separately for the department alone and including sub-departments) and the member list, which you can switch to include or exclude sub-departments.

![After searching for "Sales" and clicking Sales, the department details open on the right, showing the parent department Sales & Marketing, the head Thomas Baker, the head counts for the department alone and including sub-departments (both 5), and a member list of 5 people](/assets/manual/foundation/departments-pro/09-org-chart-search.png)

### Focus on a department

When you only care about one department, click **Focus here** in the top right of its details. The chart then keeps only its parent department (without the other departments at the same level), the department itself and all of its sub-departments, and shows the path from the top to it above the chart. Click a parent department in the path to focus on that department instead; click **All** or **×** to return to the full chart.

![Focused on Engineering: the chart keeps the parent Alderbrook Software (shown with a dashed outline), Engineering and its three sub-departments, with the path All / Alderbrook Software / Engineering and a × button above it](/assets/manual/foundation/departments-pro/10-org-chart-focus.png)

### Export an image

Click **Export image**, choose PNG or SVG, preview it and download it. The export covers what you are currently viewing: the full chart or the focused branch. Exported images always have a light background and contain no interface buttons.

![The export image panel: choose PNG or SVG; below is a preview of the focused Engineering branch with a light background and no canvas buttons, the file name Org chart-2026-12-20.png, and a Download button](/assets/manual/foundation/departments-pro/11-org-chart-export.png)

## Maintain reporting lines

A reporting line describes who each person reports to, who that person reports to, and so on upward. When approvals and similar features look for someone's "superior", they follow the reporting line upward.

### Department superiors and direct superiors

Everyone who belongs to a department has an automatically derived **department superior**: the head of their primary department, or the head of the nearest department above it that has a head. The rules are explained in [Find heads and superiors by department](members.md#find-heads-and-superiors-by-department). In most cases, the department superior is who the person actually reports to, and nothing else needs to be set.

When the actual reporting relationship differs from the department structure, for example someone belongs to a factory but reports to the quality manager at headquarters, you can assign them a **direct superior**. Both kinds of superior exist side by side:

| | Department superior | Direct superior |
| --- | --- | --- |
| Source | Derived automatically from the primary department and heads | Assigned manually by an administrator |
| Number | All heads of the same department count | You can assign several, up to 10 |
| In the reporting chart | Solid line | Dashed line |

Approvals and similar features choose which kind of superior to use according to their own configuration. When "direct superior" is chosen but the person has none, the department superior is used. When tracing upward, every level follows the same rule: use the direct superior if there is one, otherwise the department superior.

### Set a member's direct superiors

1. On the **Departments & members** tab, find the person and click **Edit** on their row.
2. In the **Reporting line** section below the **Departments** section:
   - **Department superior** is read-only. It shows the person's department superior and which department that superior heads, and notes that it is derived from the primary department. When you change the primary department or heads in the departments section above, it is recalculated immediately from the unsaved changes; when there is no department superior, it says so.
   - The **Direct superior** field lists the people already assigned. When nobody is assigned, it shows **Not set — reports to the department superior**, and the person reports to their department superior. Click the field to open the **Choose direct superiors** dialog.
3. In the dialog, find and select the direct superiors:
   - The left side shows everyone, unassigned people and the department tree. The person's primary department is selected when the dialog opens, and the right side lists the people in that department. Click another department to look there instead.
   - If you are not sure which department someone is in, search by name or username to look across all departments. When you clear the search, you return to the department you were browsing, and the people you selected stay selected.
   - You can select one or more people, up to 10, and the dialog shows how many are selected. The person being edited is grayed out and cannot be selected. Deactivated users can also be selected and are marked as deactivated.
   - Confirm to add the selected people to the **Direct superior** field, or click **Cancel** to discard the selection.

   ![Choosing direct superiors for Alex Chen: the left side shows Everyone (52), Unassigned (0) and the department tree with his primary department Engineering selected, and the right side lists the 22 people in it; the top notes Up to 10 direct superiors, Alex Chen himself is grayed out with the note You cannot choose yourself, Daniel Kim is selected, and the bottom shows Selected: 1](/assets/manual/foundation/departments-pro/16-choose-direct-superiors.png)

4. Click **Save**. Departments, job titles and direct superiors are saved together.

![Editing Alice Wood: the Reporting line section shows the department superior Sarah Mitchell, head of People & Finance, marked From primary department; the direct superior is Avery Brooks](/assets/manual/foundation/departments-pro/06-reporting-line.png)

After saving, the reporting chart shows a dashed line from the person to their direct superior. Click **View reporting** in the top right of the Reporting line section to jump straight to their reporting chart. If the panel has unsaved changes, you are first asked whether to save and then view, view without saving, or cancel.

### Avoid reporting loops

Department superiors and direct superiors together must not form a loop, including loops that mix solid and dashed lines. For example, if the accountant's reporting line already passes through the vice president of administration, you cannot make the accountant the vice president's direct superior, because that would create vice president → accountant → … → vice president.

- **When choosing direct superiors**: people who would create a loop are grayed out, with the full chain written out, for example "would create a reporting loop: accountant → … → vice president".
- **When saving**: setting direct superiors, setting a head, changing a primary department, changing a parent department, selecting **Head** while adding members, moving members when deleting a department, and importing departments and members are all rejected if they would create a reporting loop. The message says it would create a reporting loop and shows the full chain.

![When choosing direct superiors for Daniel Kim, people who would create a loop are grayed out with the full chain, such as Alex Chen → Daniel Kim → Alex Chen; Morgan Hayes is selected](/assets/manual/foundation/departments-pro/07-cycle-blocked.png)

When you see this message, follow the chain and change the direct superior, primary department or head status of one of the people in it.

## View someone's reporting relationships

The **Reporting** tab shows the upward reporting line of a person. Use it to confirm who an approval will reach, or to check that direct superiors are set correctly. It works per person only; you cannot view it by department.

1. Open the **Reporting** tab. Before you choose anyone, the page explains what the solid and dashed lines mean and lists a few people below; click one to view their reporting relationships:
   - **The first time you open it**: this browser has no viewing history yet, so the row is labeled **Quick view** and lists you and the heads of your department.
   - **After you have viewed others**: the row lists the people you viewed most recently instead, up to 6. The history is kept in the current browser, and the row is labeled **Recently viewed**.

   The screenshot below shows the first visit. The current account has no department superior, so **Quick view** contains only the account itself.

   ![Before anyone is chosen, the Reporting page explains solid and dashed lines; below are the Choose from the org tree button and Morgan Hayes (Alderbrook Software) under Quick view; a Choose button sits next to the search box](/assets/manual/foundation/departments-pro/14-reporting-empty.png)

2. Type a name or username in the search box and pick the person from the dropdown. You can also click **Choose** next to the search box, or **Choose from the org tree** on the empty page, to open the **Choose people** dialog. On its left you can narrow the list to everyone, unassigned people or a department; click a person to select them and close the dialog.
3. The chart puts the person at the bottom and goes up level by level to the top. Each person is traced upward through both the department superior (solid line) and the direct superior (dashed line), and the direct superior's own superiors are drawn all the way to the top as well. When a level has several superiors, all of them are drawn.

![Alice Wood's reporting chart: she is at the bottom; a solid line goes up to Sarah Mitchell, head of People & Finance, and a dashed line goes to the direct superior Avery Brooks, whose card has an amber dashed border and a Direct superior tag; Morgan Hayes is at the top; the toolbar shows 3 levels up · 3 people · 2 dashed lines](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

Reading the chart:

- **Cards**: show the name, job title and department. Department heads have a **Head** tag; direct superiors' cards have a dashed border and a **Direct superior** tag.
- **Upward only**: the chart does not show subordinates, and clicking a card does not open details. To view or change someone's memberships, search for and edit them on the **Departments & members** tab.
- **Toolbar**: shows "N levels up · M people · K dashed lines", counted over the full chart. On the right you can export an image or switch to full screen.
- **With many people**: when the chart has more than 300 people, it first shows the 20 levels closest to the person, with a note at the top saying how many levels and people are not shown; expand the chart to see all of it. Exported images always contain the full chart.
- **Without superiors**: only the person's own card is shown, marked **No superiors**.

## Data import

When you set up an organization for the first time, or add many departments and members at once, you can fill them into an Excel file and import it in one go instead of adding them one by one. This requires `department.manage`.

An import only creates and adds; it never deletes or moves existing departments, and never removes anyone from a department. The usernames in the file must already exist in [Users](../users.md).

### Prepare the import file

On the **Departments & members** tab, click **Import from Excel** above the member list to open the import panel, then click **Download template**. The template has a **Departments** sheet and a **Members** sheet. The second row of each column holds filling instructions, and data starts on the third row.

![The import panel: at the top, notes that the import takes effect immediately and only creates and adds; below, the two steps of downloading the template and uploading the file](/assets/manual/foundation/departments-pro/02-import-panel.png)

The **Departments** sheet lists the departments to create; existing departments do not need to be listed:

| Column | Required | How to fill it in |
| --- | :-: | --- |
| Department path | Yes | Start from the top-level department and separate levels with `/`, for example "R&D Center/Data Platform". Each segment is 1–100 characters, with no empty segments. The parent department must already exist or also be listed in this sheet |

Each row of the **Members** sheet is one membership:

| Column | Required | How to fill it in |
| --- | :-: | --- |
| Username | Yes | The username of an existing user; the import finds people by username |
| Name | No | Used only for checking; if it differs from the account's name you get a warning, and the import still uses the username |
| Department path | Yes | An existing department, or one listed in the Departments sheet. Write only one row per person per department |
| Job title | No | Up to 50 characters. Job titles not yet in the job title list are added automatically; a deactivated job title causes an error |
| Primary or secondary | Yes | Enter Primary or Secondary; each person can have at most one Primary row |
| Head | No | Enter yes to make the person a head, no to remove head status, or leave it empty to keep it unchanged |
| Start date | No | `YYYY-MM-DD`, no later than today; when empty, a new membership starts today |

A file can contain up to 2,000 departments and 20,000 member rows, and must not exceed 5 MB.

### Upload, check and import

1. Drag the completed `.xlsx` file onto the upload area of the import panel, or click **choose a file** to select it.
2. The whole file is checked. If there is a single error, nothing in the file is imported and existing data stays unchanged.
3. When there are errors, the panel counts them per sheet and lists each one with its sheet, row, column, content and reason. Click **Download file with errors marked** to get a copy of the original file with the faulty cells marked in red and a note on each affected row. After fixing it, click **Upload again**.

   ![Checking customer-enablement-review.xlsx found 2 errors and imported nothing: the username harper.stnoe in row 3 of the Members sheet does not exist, and "Full time" in row 4 is neither Primary nor Secondary; at the bottom you can download the file with errors marked or upload again](/assets/manual/foundation/departments-pro/03-import-errors.png)

4. When there are no errors, the panel summarizes what the import will change: how many departments will be created, which job titles will be added, how many people will join departments, and how many changes there are to primary departments, heads, job titles and start dates, plus how many rows have no changes. When everything looks right, click **Import**.

   ![After customer-enablement.xlsx passes the check, the panel summarizes 1 new department, 1 new job title and 2 people joining departments; changes to primary departments, heads, job titles and start dates and unchanged rows are all 0, and it notes that the job title Customer Enablement Specialist will be added](/assets/manual/foundation/departments-pro/04-import-summary.png)

The import takes effect immediately: the panel reports that it is imported, the department tree shows the new departments, and the member list shows the people in the file.

Some situations are not errors. They are listed as amber warnings and do not block the import, for example: job titles not yet in the job title list are added automatically; a name differs from the account's name; a person who belongs to no department yet has only secondary rows in the file, in which case their first row is imported as their primary department.

If someone else changes departments or members before you confirm the import and the file now contains new errors, confirming takes you back to the error list. Fix the file as indicated and upload it again.

### What an import changes

| Never | Does |
| --- | --- |
| Renames, moves or deletes existing departments | Creates departments that are in the file but not yet in the system |
| Removes anyone from departments not mentioned in the file | Adds memberships for the people in the file |
| Adds a second membership for the same person in the same department | Updates an existing membership according to the file when the person already belongs to that department |

When updating an existing membership:

- **Job title and start date**: updated only when filled in; empty cells leave them unchanged.
- **Head**: yes makes the person a head, no removes head status, and empty leaves it unchanged.
- **Primary department**: the row marked primary becomes the person's primary department; the former primary department becomes secondary and does not end.
- **New job titles**: added to the job title list automatically and enabled.

Imported departments, memberships and job titles are no different from those added by hand. You can edit them as usual afterward, and they keep working even if you later disable the Enterprise edition.

## View the change log

The **Change log** tab lists every change to the department directory in time order. Use it to find out when and by whom a department, a person or a job title was changed, or export the filtered results as a CSV file for your records. Viewing and exporting both require `department.manage`.

Changes are recorded in six types, named as in the interface:

- **Department**: departments added, renamed, moved and deleted; a deletion records where its members and existing records went.
- **Member**: people added to, moved between and removed from departments, changes to primary departments, job titles and membership start dates, and removals from departments when an account is deleted.
- **Dept head**: department heads set or removed.
- **Job Title**: job titles added, renamed, deleted, deactivated and enabled.
- **Reporting**: direct superiors set, changed or removed. When the system automatically pauses or removes a direct superior because of a reporting loop, an entry is also recorded, with the operator shown as **System**.
- **Batch import**: when an Excel import succeeds and actually changes data, the whole batch is recorded as one summary entry stating the number of departments created, the number of members with changes and the number of job titles added automatically. An import that changes nothing leaves no entry.

People, department and job title names in each entry are the names at the time of the change; renaming them later does not change the entry.

### Open and read the list

1. Open **System settings › Departments › Change log**. It is the fifth tab, after **Departments & members**, **Job titles**, **Org chart** and **Reporting**.
2. The list shows the newest entries first. Each row shows **Time**, **Type**, **Changed by** and **Change**.
3. Entries are grouped by date, calculated in the time zone of the application server; today's and yesterday's groups are labeled as today and yesterday. Grouping happens within the current page, so the count on the right of a group heading only covers that day's entries on this page. One page may contain several days, and entries for one day may span pages.
4. The total number of entries is shown below the list. The list shows 20 entries per page by default; you can change the page size and move between pages.

![The change log list: the capture copy has 168 entries without filters, and the bottom shows Showing 1–20 of 168 with the default 20 / page; the Today · Sun, Dec 20 group includes the types Member, Reporting, Dept head, Batch import and Job Title. The content area is scrolled down to show the pager, so the page title and tabs are out of view; red frames mark the Job Title type and 20 / page](/assets/manual/foundation/departments-pro/17-change-log-list.png)

The screenshots in this section come from a capture copy that had an extra Excel import and a system correction, so it has 168 entries without filters, more than the 162 in the main sample.

When there is nothing to show, the page tells you why:

- **No departments yet**: when the organization has no departments at all, the page says so and offers a button that takes you to the **Departments & members** tab to add departments.
- **No change log entries yet**: departments exist, but no change has been recorded yet.
- **No matching change log entries**: no entries match the filters you set. Adjust the filters, or clear them to return to all entries.

### Filter by operator, date and type

The three filters can be used on their own or combined. Active filters appear as tags below the filter bar, together with the number of matching entries. Click × on a tag to remove that filter, or click **Clear filters** to remove them all.

- **Operator**: type a name or username in the search box. The dropdown lists accounts that have made changes; pick one to see only that account's entries. If you do not pick one, the text you typed is matched against the operator names and usernames in the entries. Deleted accounts can still be found and are shown with the name they had at their last change.

  ![Typing Morgan in the operator search box shows the hint Type a name or account, or pick below and lists Morgan Hayes with the username morgan.hayes; red frames mark the search box and the matching option](/assets/manual/foundation/departments-pro/18-change-log-operator.png)

- **Date**: click **Date range** and use the quick ranges (all dates, today, the last 7 days, the last 14 days and this month), or click a start date and an end date in the calendar, then click **Done**. A dot under a date means there are entries on that day. Dates after today cannot be selected; for example, when today is the 20th, dates from the 21st onward cannot be selected. **Clear date** removes the date filter.

  ![The date panel: the operator Morgan Hayes is already selected; December 19 to 20, 2026 is selected in the calendar, the 20th has a dot below it, and dates from the 21st onward are future dates that cannot be selected; the quick ranges All dates, Today, Last 7 days, Last 14 days and This month are at the top, and Clear date and Done at the bottom; a red frame marks the date panel](/assets/manual/foundation/departments-pro/19-change-log-date-range.png)

- **Operation type**: click **Operation type** and select one or more of the six types above.

![Combined filters: operator Morgan Hayes, dates Dec 19 – Dec 20 and type Job Title; below the filter bar are the three filter tags and 27 matching entries; the current page shows 20 of them, including two job title renames and several added job titles; a red frame marks the filter bar and tags](/assets/manual/foundation/departments-pro/20-change-log-combined-filters.png)

### Export CSV

Click **Export** in the top right to export all entries that match the current filters into one CSV file, not just the current page. Without filters, all entries are exported.

1. After you click **Export**, the button shows that the export is in progress, and the server starts generating the file. If you leave the page while it is being generated, you are asked first, and leaving cancels the export.
2. When the file has been generated, the page shows **Generated N change log entries; the download is starting** (with filters, **Generated N filtered change log entries; the download is starting**), and the browser starts downloading. This message only means the file was generated and the download has started; check your browser's download list to see whether the download finished.
3. If the download does not start, click **Download again** in the message. You can download the file again for 15 minutes after it is generated; after that, the message says the file is no longer available and you need to export again.

![Exporting with the same combined filters: the bottom right shows Generated 27 filtered change log entries; the download is starting, explaining that download progress is shown in the browser's download list and that the file can be downloaded again within 15 minutes, with Download again below; a red frame marks the message](/assets/manual/foundation/departments-pro/21-change-log-export.png)

The export above contains the 27 entries matching the combined filters, not all 168 entries in the capture copy; clicking **Download again** gives a file identical to the first download.

The exported file:

- Is named `department-changelog-YYYY-MM-DD.csv` and encoded as UTF-8 with BOM.
- Has five columns: time, type, operator, username and change. Column names, type names and change descriptions use the interface language at the time of the export.
- Contains the entries as of the moment you clicked **Export**; later changes are not in the file.

Keep in mind:

- Each account can run only one export at a time; otherwise you are told that an export is already in progress and to try again later. A new export replaces the file previously generated for that account, and the old file can no longer be downloaded.
- The file can be downloaded only by the person who started the export, within the same sign-in session. After signing out, losing `department.manage` or the file expiring, you need to export again.
- Exporting requires the application to have private file storage configured; see [File storage](../../../core/framework/file-storage.md#configure-disks). Without it, the export fails.
- When an export fails, the message says the export failed and your filters are kept, and you can retry.

## Disable or re-enable the Enterprise edition

| Action | Effect |
| --- | --- |
| Disable or uninstall the Enterprise edition | Departments, members, job titles, data scopes and finding people by department keep working. The **Org chart**, **Reporting** and **Change log** tabs and their menu entries disappear automatically, leaving no broken links; the import button and the Reporting line section also disappear |
| While disabled | Direct superiors are kept but have no effect; everyone uses their department superior. Imported departments and members are shown and can be edited as usual |
| Re-enable the Enterprise edition | Direct superiors take effect again, and the tabs, the import button and the Reporting line section reappear |

If nothing changed while the Enterprise edition was disabled, everything returns to how it was after re-enabling. For accounts deleted while it was disabled, the related direct superiors are cleaned up when it is re-enabled.

### Handle paused direct superiors

While the Enterprise edition is disabled, department superiors are calculated without direct superiors. If someone changes heads or primary departments during that time, a direct superior may form a loop together with department superiors. When the Enterprise edition is re-enabled, such a direct superior is paused: the data is kept, but it is not used when resolving superiors and is not drawn in the reporting chart.

When direct superiors are paused, a red notice appears above the member list on the **Departments & members** tab, saying how many direct superiors were paused because of reporting loops. In the affected person's editor, the direct superior is marked **Paused: would create a reporting loop**, with the chain shown.

![Editing Daniel Kim: the paused direct superior Morgan Hayes is shown in red with Paused: would create a reporting loop and the full chain Daniel Kim → Morgan Hayes → Daniel Kim, and can be removed right there](/assets/manual/foundation/departments-pro/15-paused-superior.png)

Choose how to handle it depending on whether you still need the relationship:

- **No longer needed**: remove the direct superior in the person's editor and save.
- **Still needed**: first follow the chain and adjust the primary departments or head status of the people involved and save, then return to the person's editor, keep the direct superior and click **Save**. Saving checks again: if there is no longer a loop, the direct superior takes effect again; if there still is, you are told it would create a reporting loop.

A paused direct superior is never restored automatically; only saving it again as described restores it.

If department heads already form a loop among themselves, for example two people each have the department the other heads as their primary department, the notice above the member list lists it too. Change the primary department or head status of one of them to fix it.

## FAQ

**Why can't I choose someone as a direct superior?**

It may be the person being edited, or choosing them would create a reporting loop. The selection list states the reason.

**Why don't I see any changes after enabling the Enterprise edition?**

Right after enabling, nobody has a direct superior yet, so superiors and data scopes are the same as before. What is new are the three tabs, the import button and the Reporting line section. If you cannot see the tabs, check that the current account's role has page permission for **Departments & members** and has `department.read`; **Change log** also requires `department.manage`.

**After disabling the Enterprise edition, will approvals find different superiors?**

After disabling, the department plugin returns department superiors, so people who had direct superiors fall back to their department superiors. How the approval interface displays and handles this depends on the approval plugin.

**The import says a parent department does not exist. What should I do?**

The parent departments in a department path must already exist in the system or be listed in the Departments sheet. Check that the path starts from the top-level department and that each segment matches the existing department name exactly. A parent department you want to create in this import needs its own row in the Departments sheet; departments are not created automatically from member rows.

**Why did someone's primary department change after the import?**

The file has a primary row for them, so the import moved their primary department to that department. The former primary department became secondary and did not end.

## Related documentation

- [Departments and members](members.md): departments, members, job titles and data scopes.
- [Roles & permissions](../roles-and-permissions.md): configure `department.read` / `department.manage`.
- [Org chart and reporting developer guide](../../../core/using-plugins/departments/org-chart-and-reporting.md): direct superior queries, the reporting chain API, the change log API and export, and the fallback rules after disabling.
