---
title: Import and export
description: Import your existing register and reference data into NocoITAM from CSV files, and export the records you can see in a list.
---

The lists of assets, purchases, repairs, disposals, audits and reference data can all be exported as CSV, and these can be imported:

| Group | Can be imported |
| --- | --- |
| Assets | Devices, accessories, consumables, components, entitlements |
| Operations | Purchase orders |
| Reference data | Categories, models, software products, manufacturers, vendors, locations, departments, people |

Repairs, disposals and audits cannot be imported.

**Import records**

People allowed to create a kind of record see **Import CSV** in its list's toolbar.

1. Select **Import CSV** and choose a CSV file.
2. Under **Column mapping**, check the field each column maps to. Common column names are matched automatically, such as `serial number`, `asset tag` and `model`. For related records, such as a device's model, location and department, enter their names; they are matched by name.
3. Select **Validate**. NocoITAM lists how many records will be created, how many updated, and which rows have errors; nothing is written in this step.
4. Select **Import N rows**. Rows with errors are skipped and the rest are written; you can select **Download error rows**, fix them and import them again.

The import decides whether to create or update by a unique field: devices by device number or serial number, people by employee number or email, and other records by name. Existing records are updated, but a device's model and number, a stock record's type and quantity, and an entitlement's type are not changed. Imported devices enter the register as **In stock**, and are assigned to their users afterwards.

For purchase orders, each row is a line, and rows with the same order number make one purchase order: the first row fills in the order itself, and every row is a line. The order numbers in the file are only used for grouping; NocoITAM assigns its own numbers. Purchase orders can only be created, never updated; if any row of a purchase order has an error, none of that purchase order is imported.

Imported records are marked **through a data import** in their history.

**Export records**

Select **Export CSV** in a list's toolbar to export the records matching the list's current filters, up to 5,000 of them. The export includes only the fields you are allowed to see; for example, someone who cannot see costs gets no costs in the file. Related records such as models, locations and people are exported as names, so you can edit the exported file and import it again. When the device list is filtered by **Sync status**, the export contains the filtered devices too.

Tables in [Reports](workbench-and-reports.md) can also be exported as CSV.
