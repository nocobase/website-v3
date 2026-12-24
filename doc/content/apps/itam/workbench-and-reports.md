---
title: Workbench and reports
description: "See the risks that need attention and the team's pending work on the NocoITAM Workbench, and view asset, cost, software compliance and operations data in the reports."
---

## Workbench

The **Workbench** is the first page you see after signing in, and answers "what needs doing now". [Needs attention](#needs-attention) is at the top of the page, with your to-dos below it in columns by type of work:

![The Workbench, with Needs attention at the top and to-dos in columns by type below](https://static-docs.nocobase.com/v3/apps/itam/workbench.webp)

| Column | Contents |
| --- | --- |
| **To approve** | Purchase orders and disposals waiting for approval |
| **Staff changes** | Joiners not yet fully equipped, and leavers not yet fully settled |
| **Loans overdue** | Devices past their expected return date and not yet returned |
| **MDM review** | Devices that disagree with Intune or Jamf, and devices recorded on only one side |
| **Purchasing** | Purchase orders approved and waiting to be ordered, or ordered and waiting for delivery, with overdue deliveries first |
| **In repair** | Repairs in progress |
| **Disposing** | Disposals approved and waiting to be executed |
| **Auditing** | Audit tasks in progress |

The **All / Mine** switch on the page sets whose to-dos are shown; the default is **Mine**:

- To approve, Purchasing, In repair, Disposing and Auditing show only the records you own, that wait for your approval, or that you are counting.
- Joiners in Staff changes show only those you are onboarding owner for.
- Leaver handovers and overdue loans are the whole team's business, so everyone sees all of them, and the cards mark the parts you own.

Select **All** to see the whole team's to-dos, for example to take over a colleague's work while they are on leave. The row of figures above the columns shows how many each holds; click one to jump to that column. You can switch between board and list views. A card opens its record, and leaves the Workbench by itself once it has been dealt with. The number beside **Workbench** in the menu is the total of your own to-dos.

## Needs attention

**Needs attention** lists the risks in your assets, recalculated from the current data each time you open it. Each entry shows the count, the rule and the first record found; open it to see them all. Rules that find no problems are not shown.

| Rule | Notes |
| --- | --- |
| **Device warranty ends within N days** | Devices in use |
| **Subscriptions auto-renewing within N days** | You will be charged automatically; if you do not want to renew, cancel now (monthly renewals excluded) |
| **Subscriptions ending within N days** | Auto-renewal is off, so it stops on that date; if you want to keep using it, renew now |
| **Perpetual maintenance ending within N days** | The licence itself does not expire; what stops is support and updates |
| **Subscriptions ended but still holding seats** | No longer renewed and past the end date, with seats still held |
| **Entitlements over-allocated** | More seats assigned than owned |
| **Subscriptions over N% idle seats** | You can reduce the seats before renewal |
| **Devices in stock over N days** | Available devices nobody has used for a long time |
| **Devices not audited for N days** | Devices not disposed of |
| **Device department differs from the holder’s** | The device's owning department differs from its user's current department |
| **Accessories / Consumables / Components below minimum** | The quantity available is below the minimum stock, counted separately for each kind |
| **Joiner items past their last order day** | Items to buy before a joiner starts that are past their last day to order |

The days and ratios in the rules are set under **Reminder thresholds** in the [business settings](settings.md#reminder-thresholds).

## Reports

**Reports** offers ten built-in reports in four groups:

| Group | Reports |
| --- | --- |
| **Assets** | **Overview** (the key figures), **Asset ledger** (every device, stock record and entitlement, with who holds it and its cost), **Distribution** (by status, category, location, department and age) |
| **Cost** | **Costs & depreciation** (purchase spending, book value, depreciation for the period and subscription costs), **IT cost per person** (depreciation, accessories, seats and subscription costs allocated to people and departments) |
| **Software and expiry** | **Warranty & expiry** (warranties and entitlements ending in the next 12 months), **Software compliance** (seats and assignments, with the over-allocated and idle ones) |
| **Operations** | **Repairs** (failure rates by model and vendor performance), **Audit results** (coverage and differences of each audit), **Changes** (devices added, disposed of, transferred and changing status in the period) |

All reports share one set of filters: the period (this month, this quarter, this year or custom), location, department and category. Each section is shown as a chart, and its table can be expanded; every table can be exported with **Export CSV**. **Interpret this report** asks Asset Steward to interpret the report with the current filters: the most important figures and changes, anything unusual, and one recommendation.
