---
title: Data model
description: "NocoITAM's tables, their main fields and values, how records relate to each other, and how to add fields and tables."
---

This page describes NocoITAM's tables and main fields, and how to change the data model. The tables are defined in the migrations in `database/main/migrations/`; `server/providers/itam/collections.ts` lists the fields and actions of each table as authorization sees them.

General conventions:

- **Primary key**: `id` is a string. Records created while the application runs use UUIDs; records in the seed data use readable ids such as `cat-laptop` and `loc-hq`.
- **Relations**: records are related through id fields such as `modelId` and `locationId`. The database has no foreign key constraints; the services keep the relations intact.
- **Common fields**: most tables have `createdById`, `createdAt` and `updatedAt`; devices, stock, entitlements and the business documents also have an owner, `ownerId`.
- **Status**: the status of devices, purchase orders, repairs, audit tasks and disposals changes only through lifecycle transitions. The transitions are defined in `server/lifecycles/`, and every transition is recorded.
- **Extended fields**: a category's `fieldTemplate` defines the extended fields of that kind of asset, and their values are stored in the `attributes` of devices, stock and entitlements; a model's `attributes` are the defaults for new devices.
- **Cost fields**: prices, book values and similar fields are returned only to roles allowed to see them; they are marked as cost fields in the tables below.
- **Database**: SQLite by default (`storage/itam.sqlite`); PostgreSQL and MySQL are also supported.

## Tables

**Reference data**

| Table | Content | Main fields |
| --- | --- | --- |
| `categories` | Categories, as a tree | `parentId`; `appliesTo`, the asset type: `device` device, `accessory` accessory, `consumable` consumable, `component` component, `entitlement` entitlement; `requiresSerial`, `assignableToPerson`; depreciation, warranty, replacement and audit cycles; `fieldTemplate`, the extended fields |
| `models` | Models | `categoryId`, `manufacturerId`, `code`, `specification`, picture, `warrantyMonths`, `releaseDate`, `eolDate`, `eosDate`, `attributes` |
| `softwareProducts` | Software products | `manufacturerId`, `categoryId`, `deliveryMethod`, `website` |
| `manufacturers` | Manufacturers | `website`, `supportUrl`, `supportPhone`, `supportEmail` |
| `vendors` | Vendors | `types`, contact person, phone, email, address, website |
| `locations` | Locations, as a tree | `parentId`, `type`, `address` |
| `departments` | Departments, as a tree | `parentId`, `managerId`, `positions` (the list of positions) |
| `onboardingKits` | Onboarding kits | `departmentId`, `position`, `items` (models, categories or software products, with quantities) |
| `people` | People | `employeeNo`, `email`, `departmentId`, `position`, `locationId` (office location), `userId` (linked user account), `employmentStatus`: `pending` joining, `active` active, `left` left; `hireDate`, `leaveDate`, `onboardingOwnerId` (onboarding owner) |

**Assets**

| Table | Content | Main fields |
| --- | --- | --- |
| `devices` | Devices, one record per item | `deviceNo`, `serialNo`, `modelId` (and `categoryId` and `manufacturerId` taken from the model); `status`: `inStock` in stock, `inUse` in use, `onLoan` on loan, `inRepair` in repair, `retired` retired, `pendingDisposal` pending disposal, `disposed` disposed, `lost` lost; `ownership`: `owned` owned, `leased` leased, `borrowed` borrowed, `byod` employee's own device; `assigneeType` and `assigneeId`, assigned to a person, location or device; the due dates of reservations and loans; `locationId`, `departmentId`, `vendorId`, `purchaseOrderId`; `warrantyEndDate`, `plannedReplacementDate`, `lastAuditedAt`; cost fields `purchasePrice`, `bookValue`, `depreciatedAmount` |
| `stockItems` | Accessories, consumables and components, one record per batch | `kind`: `accessory`, `consumable`, `component`; `categoryId`, `modelId`, `locationId`; `totalQuantity`, `usedQuantity`, `minimumQuantity` (the minimum level) |
| `stockHoldings`, `stockMovements` | Who holds the stock, and every stock-in, issue, take-back and adjustment | `holderType`, `holderId`, `quantity`; the movement's `type` and source |
| `entitlements` | Entitlements; perpetual entitlements and subscriptions share one table | `kind`: `perpetual` perpetual, `subscription` subscription; `softwareProductId`; `licensingModel`: `perUser` per user, `perDevice` per device, `site` site licence, `free` free; `seatCount`, `assignedCount`, `complianceStatus`: `compliant` compliant, `overAllocated` over-allocated, `idle` idle; `productKey` (viewing it needs a separate grant); `startDate`, `expiryDate`, `maintenanceExpiryDate`; for subscriptions, `billingModel`, `billingCycle`, `autoRenew`; cost fields `unitPrice`, `annualCost` |
| `entitlementSeats` | Seat assignments | `entitlementId`, `holderType` (person or device), `holderId`, `account`, assigned and released times |

**Business documents**

| Table | Content | Main fields |
| --- | --- | --- |
| `purchaseOrders` | Purchase orders | `orderNo`, `reason`, `ownerId` (owner), `departmentId`, `vendorId`, `neededBy`, `expectedAt`; `status`: `draft` draft, `pendingApproval` pending approval, `approved` approved, `rejected` rejected, `ordered` ordered, `partiallyReceived` partly received, `completed` completed, `cancelled` cancelled; cost field `estimatedTotal` |
| `purchaseOrderLines`, `purchaseReceipts` | Purchase lines and each delivery | For lines, `itemType`, `modelId` or `softwareProductId`, `quantity`, `receivedQuantity`, cost field `unitPrice`; the devices, stock or entitlements a delivery creates |
| `approvals` | Approvals of purchase orders and disposals. The Approvals plugin runs them, and each result is written to this table as well | `subjectType`, `subjectId`, `amount`, `approverIds`, `status`: `pending`, `approved`, `rejected`, `withdrawn`; `comment` |
| `repairs` | Repairs | `repairNo`, `deviceId`, `method`, `vendorId`, `faultCategory`, `faultDescription`, `result`: `inProgress`, `repaired`, `unrepairable`, `replaced`, `cancelled`, `scrapped`; the quote and the repair-or-replace suggestion; cost fields `cost`, `quoteAmount` |
| `auditTasks`, `auditItems` | Audit tasks and the result for each device | For tasks, `scope`, `executorIds`, `status`; for items, the location, user and status on the register and as found, `result` and `resolution` |
| `disposals`, `disposalDevices` | Disposals and the devices in them | `disposalNo`, `method`, `reason`, `status`: `draft`, `pendingApproval`, `approved`, `rejected`, `executed`; recipient, data wiping method; cost fields `bookValueTotal`, `proceeds`, `expenses` |

**Record history and attachments**

| Table | Content |
| --- | --- |
| `historyEvents` | History: every operation and comment, with its source (import, scheduled task, device sync, AI suggestion, Asset Steward proposal) |
| `changeLogs` | Field-level changes: old and new values |
| `allocations` | Every period of an assignment, loan, transfer or return |
| `attachmentLinks`, `itamFiles` | Links between attachments and records, and file information; the file content is kept in storage by the File plugin |
| `reminders` | The "Needs attention" reminders on the Workbench, recalculated by the daily maintenance |

**Other tables**

| Table | Content |
| --- | --- |
| `itamSettings` | Settings as key-value pairs: the business settings, the business guidance, the agents' switches |
| `numberSequences` | The current sequence of each kind of number |
| `managedDevices`, `deviceSyncRuns` | Device records reported by MDM platforms (linked to register devices), and each sync |
| `deviceSyncConnections`, `deviceSyncDismissals`, `deviceSyncExemptions` | MDM connections saved on the page (secrets encrypted), ignored differences, and devices not to be managed |
| `itamAgentRuns` | Every run of the background agents and its suggestion |
| `itamPlans`, `itamPlanSteps` | Plans proposed by Asset Steward and MDM difference follow-up that wait for a person to confirm them, and their steps |
| `receiptRuns`, `onboardingRuns` | Each reading for receiving from delivery notes, and each run choosing equipment for a joiner |
| `demoRecords` | Records created by the demo data, used to delete them when it is cleared |

Users, roles, conversations, skills, model services, approval flows, notifications, table settings, scheduled tasks and lifecycle transitions are stored and managed by NocoBase plugins and are not in the tables above.

## Change the data model

**First see whether extended fields are enough**: if you only want to record a few more things about one kind of asset, such as a laptop's memory and disk, edit that category's **Extended fields** in **Reference data › Categories**; no code is needed. The field types are Text, Number, Date, Select and Yes / no, and a field can be required. A field that already holds values can only be hidden, not deleted.

When code does need to change, every change to the data model starts with a database migration:

- **Migrations cannot be changed**: a merged migration is history, and corrections can only be made through a new migration. A migration must be self-contained, spelling out every field and index and the matching `down`; the exported `name` must match the file name.
- **Run migrations**: run `pnpm nocobase db apply`, or restart `pnpm dev`. While a migration is not yet merged, you can redo it with `pnpm nocobase db redo`.
- **Do not change generated files**: `database/main/collections/` is generated from the migrations.
- **Testing**: test a migration's `up` and `down` against a real database.

For how to write migrations, see [Create tables and initialize data](../../core/developing-apps/data-models-and-migrations.md).

**Add a field**, taking a new device field as an example:

1. **Write the migration**: create a file in `database/main/migrations/`, following the existing file name format; add the field with `builder.alterCollection('devices', ...)` and remove it in `down`.
2. **Authorization**: add the field to the `fields` of this table in `server/providers/itam/collections.ts`; if it is a price or similar, add it to the cost fields as well. Saved role grants list their fields explicitly, so also register it in `ADDED_FIELDS` in `server/providers/itam/reconcile-grants.ts`, or the roles of existing systems will not see the new field.
3. **API**: accept the field in the API validation in `server/routes/itam/` (for devices, `device-schemas.ts`) and in the matching service.
4. **Pages**: add it to the field definitions in `client/lib/itam/` and to the form, list and detail of the matching pages.
5. **Text**: add the field's name to the 12 language files in `client/locales/`.
6. **Import** (optional): to support CSV import, add the field to `IMPORT_SPECS` in `server/providers/itam/imports.ts`.
7. **Testing**: test the API signed in, signed out and without permission.

> [!NOTE]
> When you delete or rename a field, also write a migration that updates the saved role grants. The authorization plugin checks every saved grant on start, and the application cannot start when a grant refers to a field that does not exist.

**Change statuses and transitions**: the lifecycles are defined in `server/lifecycles/`. Existing records refer to version 1 of a definition, so do not change it; to change statuses, transitions or conditions, add a new version and have new records use it.

**Add a table**: write a migration that creates the table, write a service in `server/providers/itam/` to read and write it, and add APIs in `server/routes/itam/` that do their own sign-in and permission checks. When it is a new kind of business object, also add it to `collections.ts`, from which the role settings page lists the operations it can grant, and to every language file. Changes like this touch many places, so we recommend handing them to a coding agent and having it follow an existing kind of object as the model, using `AGENTS.md` to find everything that needs adding.
