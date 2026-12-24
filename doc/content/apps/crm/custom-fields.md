---
title: Custom fields
description: Add your own fields to companies and contacts in NocoCRM without writing code, and use them in forms, filters, import and export, and the AI.
---

When the built-in fields of companies and contacts are not enough, an administrator can add more without changing any code: an account tier, a link to a tender notice, the date of first contact.

![The Custom fields page, listing the custom fields of companies](https://static-docs.nocobase.com/v3/apps/crm/custom-fields.webp)

## Add a field

1. Open **System settings › Custom fields** and select **Companies** or **Contacts**.
2. Select **Add field**, enter the **Field name** and choose the **Field type**. A single or multiple choice field also needs its **Choices**, one per line, 100 at most.
3. Turn on **Required** if the forms must ask for it.

The types are **Text**, **Long text**, **Number**, **Date**, **Single choice**, **Multiple choice** and **Link**. A field's type cannot change once it is added. Companies and contacts can each have up to 30 custom fields.

Drag fields to reorder them, or use **Move up** and **Move down** in the field's actions. Long text fields always come last.

**Required** applies to forms and edits only: converting a lead, capturing with AI and importing may leave the field empty.

## Where the fields appear

| Place | What you can do |
| --- | --- |
| Companies and contacts | Fill them in on the forms and on the record's page; changes are recorded on the timeline |
| Leads | A lead carries the custom fields of both companies and contacts, and passes each on when it is converted |
| Lists | Filter by single choice fields; custom fields are not shown as columns |
| Search | Find records by what the fields contain |
| [Import and export](import-and-export.md) | One column per field; separate several choices with commas or semicolons |
| AI | Lead follow-up, Opportunity follow-up, Approval review and Task preparation read them, and the [Sales Expert](assistant.md) can propose filling them in from what you tell it |

Who can see and edit custom fields follows the record they are on; they have no permissions of their own.

## Turn off or delete a field

- **Turn off**: the field is hidden everywhere. Its values are kept, and turning it on again brings them back.
- **Delete**: the field and its values on every record are cleared for good. The confirmation tells you how many records hold a value.

Custom fields can be added only to companies and contacts, and leads carry them automatically. To add a field to opportunities, tasks or other records, or to use types such as formulas and relations, change the code; see [Data model](data-model.md#changing-the-data-model).
