---
title: Template printing
metaDescription: Design Word, Excel, or PowerPoint templates and generate permission-checked contracts, order confirmations, and statements as native Office files or PDFs in NocoBase.
---

**Template printing** lets you design contracts, order confirmations, packing slips, and statements directly in **Word (`.docx`)**, **Excel (`.xlsx`)**, or **PowerPoint (`.pptx`)**, then fill them with live business records on your own server to export editable Office files or customer-ready PDFs.

## Core capabilities

| Capability | What it provides |
| --- | --- |
| **Native Office templates** | Business teams edit layout, headers, and styles directly in Word, Excel, or PowerPoint instead of hand-coding print HTML |
| **Repeating line items** | Tables expand automatically to match however many line items a record contains, with totals and conditional sections |
| **Images, seals, and QR codes** | Insert product photos, company seals, signatures, and QR codes dynamically from record data |
| **Native files or PDF** | Export editable Office formats for further edits, or PDF for formal delivery and archiving |
| **Single or batch export** | Download one document from a detail page or select multiple records in a list to generate a batch |
| **Permissioned & self-hosted** | Every print re-checks current user record and field permissions; all rendering runs on your own servers without uploading sensitive data to third-party services |

## In-app workflow and rendered output

Template printing does not use a separate blank admin screen—your coding agent follows project Skills to wire template selectors, authorization checks, data assembly, and print history directly into your business pages.

For example, on an Order detail page, clicking **Print** lets users pick **Order confirmation (PDF)**, **Purchase agreement (Word)**, **Delivery note (PDF)**, **Customer statement (Excel)**, or **Delivery plan (PPT)**, with past outputs recorded in **Print history**:

![Template printing menu on an Order detail page showing PDF, Word, Excel, and PPT templates plus Print history](https://static-docs.nocobase.com/v3/manual/foundation/template-print-order.webp)

After choosing a template, the server fills order fields, expands every line item row, totals the order, and populates the signature/seal section—ready to preview, download as editable Word, or export as PDF:

![Order confirmation generated from a Word template with expanded line items, order total, and Download Word / Export PDF actions](https://static-docs.nocobase.com/v3/manual/foundation/template-print-pdf.webp)

Keep two deployment requirements in mind:

- **PDF conversion environment**: Exporting native Office formats (such as `.docx`) needs no extra system packages. Exporting **PDF** requires local conversion dependencies in your deployment environment (such as LibreOffice and required fonts); always test fonts and pagination on the target server.
- **Server-side permission checks**: Download endpoints re-verify record and field access for the signed-in user so restricted data cannot be printed by bypassing the UI.

## Ask your Coding Agent to add template printing

Place your Office template in the project repository and describe the workflow in plain language:

```prompt
Add a "Download order confirmation" button to the Order detail page using the Word template at templates/order-confirmation.docx. Populate order details, customer info, line items, and totals while respecting the current user's order and field permissions.
Support both DOCX and PDF downloads, plus batch export for selected orders in the list view.
```

Verify by opening the generated files directly—check repeating rows, totals, images, fonts, and page breaks—and confirm that a user without access to another salesperson's order receives a forbidden error.

## Related docs

- Store generated files or attachments: [File storage](file-storage.md)
- Enforce record and field access: [Roles & permissions](roles-and-permissions.md)
- Developer reference: [Develop › Template printing](../../core/using-plugins/automation/template-print.md)
