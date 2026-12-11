---
title: Configure alerts and notifications
metaDescription: View and handle operations alerts, learn each alert's default threshold, choose who receives alerts and whom to notify when nobody handles them, and silence alerts during maintenance or temporarily.
---

Every minute the platform checks instances, nodes, resources, licenses and backups. When a threshold is reached, it raises an alert and notifies the people you choose. Alerts are viewed and handled in the **Alerts** tab of the **Operations monitor**, where recipients and thresholds are also set.

## View and handle alerts

![The Alerts tab: today's summary and the alert list on the left, alert settings and silences on the right.](/assets/core/multi-tenant/platform-ops-alerts.png)

**Today** at the top left summarizes the day's alerts and groups those with the same cause into one event, for example "Today's 6 alerts are actually 1 event": when a node is unavailable, the offline alerts of its instances are grouped under the node alert instead of notifying once per instance.

The list below can be filtered by level, type and status:

- When the condition clears, the alert recovers automatically and shows when.
- When you have dealt with a problem, click **Mark handled**.
- When a critical alert stays unhandled for a long time, the owner can be notified again; see [Choose who receives alerts](#choose-who-receives-alerts).

## Alert types and default thresholds

| Group | Alert | Default condition |
| --- | --- | --- |
| Tenants and instances | Instance offline | Lasts more than 5 minutes |
| Tenants and instances | Upgrade failed | Notifies immediately after the failure; can be delayed by a number of minutes |
| Tenants and instances | License not synchronized | Not synchronized for more than 7 days |
| Deployment nodes | Management connection lost | A remote node's management connection is lost while its applications are still reachable |
| Deployment nodes | Node unavailable / no reachable entry | The application service fails, or its entries cannot be reached for 3 minutes; states how many tenants are affected. When data has not been updated for more than 2 minutes, the state shows as unknown |
| Deployment nodes | CPU | Above 85% for 5 minutes is a warning; above 95% is critical |
| Deployment nodes | Memory | Above 90% for 5 minutes is a warning; above 95% is critical |
| Deployment nodes | Disk | Above 85% used, or expected to fill within 14 days, is a warning; above 95% is critical |
| Storage and backup | Tenant database | A hosted tenant's database exceeds 20 GB; can be turned off |
| Storage and backup | Platform storage | Less than 15% free, or expected to fill within 14 days, is a warning; less than 5% is critical |
| Storage and backup | Platform backup interrupted | A running platform backup makes no progress for 30 minutes and is marked as failed automatically |
| Storage and backup | Platform backup overdue | No successful platform backup for more than 2 days |

## Choose who receives alerts

The card on the right of the **Alerts** tab shows the current alert recipients, escalation and thresholds. Click **Edit** on the card to open the alert settings:

![Alert settings: recipients, notifying again when unhandled, alert rules and silences.](/assets/core/multi-tenant/platform-alert-settings.png)

- **Alert recipients**: choose the platform users who receive alerts. New alerts arrive as in-app messages; when an email rule is configured in notifications, an email is sent as well. Without recipients, alerts are only recorded in the list.
- **Notify again when unhandled**: when turned on, a critical alert that nobody handles within the set time (30 minutes by default) is sent to the chosen owner.
- **Alert rules**: change the numeric thresholds directly; grey text describes fixed rules. Click **Restore defaults** to start over.

Changing the alert settings needs the alert settings permission of the Operations monitor, which the preset **SRE** role includes.

## Silence alerts

While silenced, alerts are still raised and recorded and marked **Silenced**; only the notifications stop.

- **Silence automatically during maintenance**: when a node [enters maintenance](nodes.md#enter-and-exit-maintenance), alerts for the node and its tenants are silenced. On by default; turn it off under silences in the alert settings.
- **Temporary silence**: under **Active silences** on the right of the **Alerts** tab, click **New silence**, choose the scope (the whole platform, a node or a tenant) and the duration (1, 4 or 24 hours). It ends automatically, or you can end it early.

## Change the notification content

The in-app and email content of operations notifications is edited in the templates under **System settings → Notifications**:

| Template | When it is sent | To whom |
| --- | --- | --- |
| Operations alert | When a new alert is raised | The recipients in the alert settings |
| Deployment operation awaiting approval | When a deployment operation starts waiting for approval | People who can approve deployment operations, except the person who started it |
| Deployment operation rejected | When a deployment operation awaiting approval is rejected | The person who started the operation |

## When the alert check stops

If the alert check itself has not run for more than 5 minutes, the platform overview and the Operations monitor show a red notice to administrators: alerts may not be working, so check the platform process. Also probe the platform with external monitoring; see [Connect external monitoring](run.md#connect-external-monitoring).
