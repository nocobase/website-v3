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

Repairs, disposals and audits can only be exported, not imported.

**Import records**

**Import / export** in a list's toolbar holds both. People allowed to create a kind of record see **Import CSV** in it. Lists that cannot import have only an **Export CSV** button.

1. Select **Import CSV**, then click the drop zone to choose a CSV file, or drop one onto it. The first row of the file holds the column names.
2. Under **Column mapping**, each field is listed on the left with the file's column it reads on the right; fields with no column are greyed out as **Not mapped**. Columns named like a field are matched automatically, including the column names of a file exported from NocoITAM in your language, so an exported file imports back without remapping. For related records, such as a device's model, location and department, enter their names; they are matched by name.
3. Select **Validate**. NocoITAM lists how many records will be created, how many updated, and which rows have errors; nothing is written in this step. Dates must be real calendar dates in the form YYYY-MM-DD. If you change the mapping afterwards, validate again.
4. Select **Import N records**. Rows with errors are skipped and the rest are written; you can select **Download error rows**, fix them and import them again.

The import decides whether to create or update by a unique field: devices by device number or serial number, people by employee number or email, and other records by name. Existing records are updated, but a device's model and number, a stock record's type and quantity, and an entitlement's type are not changed. Imported devices enter the register as **In stock**, and are assigned to their users afterwards. A leased or borrowed device needs its lender and return date in the file.

For purchase orders, each row is a line, and rows with the same order number make one purchase order: the first row fills in the order itself, and every row is a line. The order numbers in the file are only used for grouping; NocoITAM assigns its own numbers. Without an order number column, each row becomes a purchase order of its own. Purchase orders can only be created, never updated; if any row of a purchase order has an error, none of that purchase order is imported, and **Import N records** counts purchase orders, not rows.

Imported records are marked **through a data import** in their history.

**Export records**

Click **Import / export** and choose what to export, which exports the records matching the list's current filters, up to 5,000 of them. Choose **Visible columns** to export the columns the list shows, or **All fields** for every field. Purchase orders can also be exported **By line**, one row per line with the order's columns repeated, in the layout the purchase order import reads. The file's column names and option values are in your language. The export includes only the fields you are allowed to see; for example, someone who cannot see costs gets no costs in the file. Related records such as models, locations and people are exported as names, so you can edit the exported file and import it again. When the device list is filtered by **Sync status**, the export contains the filtered devices too.

Tables in [Reports](workbench-and-reports.md) can also be exported as CSV.
