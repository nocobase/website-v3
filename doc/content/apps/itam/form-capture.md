---
title: AI organise and receiving from delivery notes
description: Use AI organise to fill purchase orders, models and other forms from pasted text or uploaded documents, and receiving from delivery notes to read a delivery note and fill in the receipt; you check everything before saving.
---

NocoITAM's AI can fill in forms for you: it organises material such as requests, quotes and delivery notes into a form, and you check it, change it and save. It never saves anything itself, and never creates reference data. This work is done by **Form capture**, one of the agents on the [Agents page](agents.md#the-agents-page). It needs an available model. Its model, skills and instructions are set on its page; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

You can paste the material, or upload or drop in files, several at a time. The AI reads text: Excel, CSV, Word, text-based PDF and plain text files work. Photos, scans and old .xls and .doc files have no text it can read, so paste their content instead. Uploaded files are kept as attachments on the record they were used for.

## Where it is used

On form capture's page in **Agents**, **Where it is used** lists the forms it fills, by group. Each group has its own switch, and all of them are on by default:

| Group | Forms |
| --- | --- |
| **Purchasing** | Purchase orders and their lines |
| **Receiving** | Receiving by delivery document |
| **Catalog** | Models, software products, manufacturers, categories and their fields |
| **Repairs** | Logging a repair, its report and its quote |
| **Disposals** | Logging a disposal and its certificate |

![Form capture's page, with the form groups on the right](https://static-docs.nocobase.com/v3/apps/itam/form-capture.webp)

When a group is switched off, its forms no longer offer the AI, and you fill them in yourself. Switching form capture off on its card turns off every group. Changing the switches needs permission to change the business settings.

## AI organise

When a model is available, the dialogs below open on **AI organise** by default; **Fill in a form** next to it switches to filling it in yourself:

| New | You provide | The AI fills in |
| --- | --- | --- |
| **Purchase order** | A purchase request, email, quote or invoice | The reason, vendor, department, dates and notes, and the model or software product, quantity and unit price of each line |
| **Model**, **Software product** | The manufacturer and model, such as "Dell OptiPlex 7010 SFF" | Category, code, specification, warranty months, and release, end-of-sale and end-of-support dates, among others |
| **Manufacturer** | The manufacturer's name | Website, support URL, support phone and email |
| **Category** | The category's name, optionally with a sentence on what it is for | Parent category, rules, default values and extended fields |

![AI organise when creating a purchase order](https://static-docs.nocobase.com/v3/apps/itam/purchase-ai-organise.webp)

Once it is filled in, check the form:

- Values marked **Check** are ones the AI was unsure of; the mark disappears once you change them.
- Models, software products, vendors, departments and the like are only matched to records already on the register: by model code, or by an exactly identical name. Lines that do not match are listed beside the form; pick an existing record for each, or click **New model** / **New software product** to create one and then add the line. When the vendor in the text is not in the list, a hint appears below the field, and you can click **New vendor**. The AI never forces an unmatched item onto a similar record; for example, it will not take an M4 for the M3 on the register.
- Write your changes in **Tell the AI what to change** and click **Adjust**, and the AI organises the original material and the current form again.
- Nothing is written until you save. Once saved, the changes the AI filled in are marked **AI suggested** in the record's history.

When you create a model, software product or manufacturer, the AI first looks it up on the web and lists the pages it read under **Read from**; it fills in only dates the pages state. When the model in use cannot search the web, it does not search, and the content comes from the model's own knowledge, so check every value. Above the form, records with the same code or name that may be duplicates are listed. When the manufacturer in the text is not in the list, the AI does not create it; you can click **New manufacturer** next to the hint.

For an existing model, software product, manufacturer or category, click **Refine** on its page: the AI checks the record, completes it and corrects it. Values that differ from the original are marked **Changed**, and hovering shows the original value. Saving updates the record.

On a draft or rejected purchase order, the owner or the creator can click **Parse a document** next to the lines and choose a quote, invoice or similar file; the lines the AI reads are added to the lines being edited.

The method of AI organise is written in the `form-capture` skill, and how models and software products are looked up in the `product-lookup` skill. You can change both in **System settings › AI › Skills**, and choose on form capture's page which skills it follows. Repairs and disposals can read documents too: the repair report or invoice when you complete a repair, the quote when you record a quote, and the recycling or data destruction certificate when you execute a disposal; see [Repairs](repairs.md) and [Disposals](disposals.md).

## Receiving from delivery notes

When a purchase order is ordered or partly received, its lines card has **Receive from delivery note**. Choose the delivery note file, and the **Receive** dialog opens and starts reading it. You can also paste the delivery note's content straight into the dialog, or drop in or upload a file.

Against the purchase order's lines, the AI fills in the quantity received this time, each device's serial number and its warranty end date. When the delivery note states the warranty (such as "36 months' warranty"), the end date is worked out from the delivery date; when it does not, the date is left empty and the system calculates it from the model's warranty months. Every value the AI filled in has a ✨ mark beside it; hover over it to see where on the delivery note it came from. The mark disappears once you change the value.

While it reads, rules check the AI's result and list the problems under **Delivery note checks**:

- When a model code on the delivery note matches the model code of a line, the model code decides, even if the AI judged otherwise.
- When a model code belongs to one line but the item's name is clearly something else, that line is left empty for you to check.
- Goods that match no line of the purchase order, and entitlement lines, are only listed, never forced in.
- A hint appears when the order number on the delivery note differs from this purchase order, when less arrived than is outstanding, or when the number of serial numbers does not match the quantity.
- More than is outstanding, serial numbers repeated in this delivery, and serial numbers already on the register are stopped by the rules and cannot be received.

When you have checked everything, click **Receive N items**; only then is anything written to the register. Closing the dialog discards this reading. The receipt in the history notes which delivery note it was based on.

How the AI reads delivery notes is written in the `delivery-matching` skill. For administrators, the **Receiving from delivery notes** card on form capture's page in **Agents** shows its boundary and how it is doing:

| Action | Who does it |
| --- | --- |
| Read the delivery note, match it to order lines, fill in the form | Automatic |
| Receive (write to the register) | A person |
| Settle differences: short, wrong or unmatched rows | A person |

**Acceptance** counts how many readings there were and how many of them were received, discarded or failed, and how many values the AI filled in were kept as proposed, changed or removed, and how many were added by a person. The latest readings are listed below.
