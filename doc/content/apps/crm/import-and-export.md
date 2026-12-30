---
title: Import and export
description: Import leads, opportunities, companies and contacts into NocoCRM from CSV files, and export the records you can see.
---

Leads, opportunities, companies and contacts can be imported and exported as CSV files from their lists. Tasks and approvals are not supported.

## Import records

People allowed to create records see **Import CSV** in the list's toolbar.

1. Select **Import CSV**, then select **Download template**. The template's column headings are the field names NocoCRM expects.
2. Fill in the rows. For related records, such as an opportunity's company or a record's owner, enter their ID. The [custom fields](custom-fields.md) of companies and contacts have a column each; separate several choices with commas or semicolons.
3. Choose your file. NocoCRM checks it and shows how many rows can be imported.

A file can hold up to 500 rows and 5 MB. All rows are saved together: if one row fails, none are saved.

Imported leads are not followed up by the AI automatically. To have them reviewed, run a follow-up on each lead, or wait for the daily check.

## Export records

**Export CSV** exports every record matching the list's current filters, with the fields you are allowed to see. Exporting needs the **Export records** permission, which sales managers have; see [Roles and permissions](roles-and-permissions.md).
