---
title: Erweiterungsentwicklung
metaDescription: "NocoBase-3-Freigaben im Anwendungs- oder Plugin-Code erweitern: Freigabecenter-Einstiege, benutzerdefinierte Aktionen, Benachrichtigungsereignisse, Knotentypen und programmatische Dokumentsteuerung."
---

Über Freigabepaketdateien, Geschäftsdaten-Hooks und eigene Formularseiten hinaus können Anwendungen und Plugins Freigabecenter-Einstiege anpassen, benutzerdefinierte Aktionen, Benachrichtigungsereignisse und Knotentypen registrieren sowie Freigabedokumente programmatisch starten und beenden.

## Freigabecenter-Einstiege anpassen und Komponenten wiederverwenden

Das Freigabecenter (`/approvals`) erscheint standardmäßig samt Zähler offener Aufgaben im Hauptmenü:

- Blenden Sie den Hauptmenüeintrag in `client/config/app-menu.ts` über `hide('@nocobase/app-plugin-approvals:approvals')` aus.
- Zeigen Sie eine Schaltfläche mit Zähler-Badge in der Kopfzeile an, indem Sie `headerAction('approval-flows-todo')` in `client/config/header-menu.ts` ergänzen.
- Verwenden Sie `ApprovalTaskBoxView` und `useTaskCounts` aus `@nocobase/app-plugin-approvals/client` innerhalb eigener Seiten wieder, ohne integrierte Freigabeseiten oder Routen zu überschreiben.

## Benutzerdefinierte Freigabeaktionen

Wenn integrierte Aktionen nicht ausreichen – etwa wenn die Finanzabteilung einem früheren Prüfer eine Rückfrage stellen soll, ohne den Antrag zurückzuweisen –, erweitern Sie Freigaben in drei Schritten (sowohl in Community als auch in Pro unterstützt): Server-Aktion registrieren, Client-Schaltfläche registrieren und in der Freigabeversion aktivieren. Siehe die lauffähige Beispielanwendung [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim).

![Die Finanzabteilung wählt einen früheren Prüfer aus und formuliert eine Rückfrage im Dialog der benutzerdefinierten Aktion im zweispaltigen Arbeitsbereich](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![Nachdem der Manager geantwortet hat, erscheint der Austausch rechts im Aktivitätsverlauf](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### Aktion auf dem Server registrieren

Rufen Sie `registerApprovalAction` in `boot()` Ihres Server-Providers auf (und registrieren Sie benötigte Benachrichtigungsereignisse zuerst mit `registerApprovalNoticeEvent`):

```ts
// server/providers/expense-feedback.ts (Auszug aus der Beispielanwendung)
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| Option | Beschreibung |
| --- | --- |
| `key` / `label` | Eindeutiger Schlüssel mit Namensraum und lokalisierte Beschriftungen |
| `target` | `task` (Aufgabe des aktuellen Benutzers) oder `document` (gesamter Antrag) |
| `nodes` / `roles` / `statuses` | Zulässige Knotentypen (`approve` / `handle`), Rollen (`applicant` / `assignee` / `cc` / `admin`) und Antragsstatus |
| `bumpRevision` | Ob die Ausführung die Revision des Antrags erhöht (Aufrufer müssen dann die geöffnete Revision übergeben) |
| `schema` | Zod-Schema zur Validierung der Eingabe |
| `available` | Optionale reine Funktion für Verfügbarkeit oder Auswahlelemente; leere Auswahlen blenden die Schaltfläche aus |
| `execute` | Prüft die Eingabe erneut und gibt öffentliche Zeitachsen-`data` sowie optional `notify` zurück; darf weder Aufgaben/Routing verändern noch externe Nebenwirkungen erzeugen (Prechecks rollen zurück) |
| `switchKey` | Optionaler Schlüssel, der einen Knotenschalter mit einer gekoppelten Aktion teilt (z. B. teilt Antworten den Schalter von Rückfrage stellen) |

> [!NOTE]
> Deregistrieren Sie beim Registrieren aus einem Anwendungs-Provider nicht in `shutdown()`: Registrierungen werden mit dem Anwendungscontainer freigegeben, und vorzeitiges Deregistrieren verhindert, dass `approvals test` registrierte Aktionen findet.

### Schaltfläche auf dem Client registrieren

Rufen Sie `registerApprovalActionButton` während der Client-`register()`-Phase mit demselben `key` auf:

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` akzeptiert `task`, `taskMore` oder `header`. Lassen Sie `form` weg, um die Standard-Kommentareingabe zu nutzen; geben Sie ein eigenes `form` an, wenn Auswahlen aus `available` gerendert werden, sowie `activity` zur individuellen Darstellung in der Zeitachse.

### In einer Freigabeversion aktivieren und testen

Aktivieren Sie die Aktion am Zielknoten unter `actions.extensions` in `flow.json` (oder unter Zulässige Aktionen im Pro-Designer; gekoppelte Aktionen mit `switchKey` benötigen keinen eigenen Eintrag):

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

Führen Sie `pnpm nocobase approvals check` (ohne `--offline`) aus, um zu prüfen, ob die Aktion registriert und für diesen Knotentyp zulässig ist (nicht registrierte Aktionen schlagen bei der Prüfung fehl). Testen Sie benutzerdefinierte Aktionen in `tests/*.test.json` mit `executeAction` (Akteure über `{ "$user": "mike" }` und gespeicherte Ereignisse über `{ "$event": "request" }` referenzieren); da `pnpm nocobase approvals test` die Anwendung zum Laden von Erweiterungen startet, führen Sie zuerst `pnpm nocobase config init` aus.

### Über HTTP-APIs aufrufen

Antragsdetails führen verfügbare benutzerdefinierte Aktionen unter `actions.extensions` auf:

- **Precheck**: `POST /api/approvalFlows/documents/{id}/precheck` mit `event: "extension"`, `key`, `input`, Aufgaben-ID (bei `task`-Zielen) und aktueller Revision.
- **Ausführen**: Ersetzen Sie `event` durch eine eindeutige Idempotenz-`requestId`. Ein erneutes Senden derselben `requestId` liefert das aktuelle Detail mit dem Header `Idempotency-Replayed: true`.

## Benutzerdefinierte Benachrichtigungsereignisse

Registrieren Sie eigene Freigabe-Benachrichtigungsereignisse (etwa Fristerinnerungen oder Hinweise zu benutzerdefinierten Aktionen) während `boot()`:

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // Übernimmt die Empfängerrollen-Semantik eines integrierten Ereignisses
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

Registrierte Ereignisse erscheinen automatisch in den System-Benachrichtigungsvorlagen und im Pro-Designer. Rufen Sie nach dem Commit Ihrer Geschäftstransaktion `handle.notify({ documentId, taskId, factId, variables })` auf (übergeben Sie `taskId` für aufgabenbezogene Ereignisse, lassen Sie sie für Antragsteller-Ereignisse weg und verwenden Sie bei Wiederholungen dieselbe `factId`); Freigaben löst Empfänger, fixierte Versionsüberschreibungen, Sprachen, sichtbare Felder und Kanäle automatisch auf. Rufen Sie in `shutdown()` `handle.unregister()` auf.

## Benutzerdefinierte Ablaufknoten

Über die integrierten Knoten `approve`, `handle`, `branch` und `cc` hinaus können Plugins eigene Ablaufknotentypen (Plugin-Schritte) registrieren – etwa externe Compliance-Prüfungen oder verschachtelte Unterabläufe. Registrieren Sie denselben `type` auf Server und Client vor dem Import von Freigaben und halten Sie beide Registrierungen während der gesamten Lebensdauer der Versionen geladen, die sie verwenden.

### Format der Knotenkonfiguration

In `flow.json` verwendet ein Plugin-Schritt die Standardschlüssel `key`, `name` sowie optional `description` und speichert pluginspezifische Einstellungen unter `config`. Fügen Sie keine Spalte in `permissions.json` und keinen Eintrag in `env.json` hinzu, es sei denn, der Knotentyp deklariert `envUsers`:

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Auf dem Server registrieren und Ausführung fortsetzen

Lösen Sie in `ServiceProvider.register()` Ihres Server-Plugins (nachdem Freigaben seine Dienste registriert hat) `approvalExtensionsToken` aus `@nocobase/app-plugin-approvals/server/tokens` auf und rufen Sie `registry.nodeTypes.set(type, definition)` auf. Wartende Knoten setzen Sie später über `kernel.resumeNode(...)` aus `approvalEngineToken` fort:

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Knotentyp einmal pro Anwendung in Provider.register() registrieren
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. Asynchronen Schritt nach Abschluss externer Arbeit fortsetzen (bei Wiederholungen dieselbe requestId verwenden)
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

Wichtige Verträge:

- **Validierung und nachgelagerte Ausdrücke**: Validieren Sie `config` über das JSON-Schema `schema` und optional `check(config, context)` (mit Lesezugriff auf `context.flow` und `context.documentModel`). Stellen Sie `outcomes` und `resultFields(config)` bereit, damit spätere Verzweigungen `steps.vendor.outcome == "verified"` und `steps.vendor.values.score >= 80` auswerten können.
- **Synchrone vs. asynchrone Ergebnisse**: Führen Sie alle Datenbankschreibvorgänge in `enter` und `leave` über die übergebene Transaktion `db` aus und planen Sie externe Arbeit über `afterCommit` oder eine Outbox. Synchrone Knoten liefern direkt aus `enter` ein Endergebnis; wartende Knoten liefern `{ kind: 'wait' }` und schließen über `kernel.resumeNode` ab. Ergebnisse unterstützen `complete`, `reject`, `return` und `cancel` (beendet den Antrag als `withdrawn`); ein regulärer Abschluss ruft `leave(..., 'completed')` auf, während Zurückziehen oder Abbruch `leave(..., 'cancelled')` aufruft.
- **Vertrauenswürdiges Feldrückschreiben (`save`)**: Ein `complete`-Ergebnis darf `save: { ... }` enthalten, um Dokumentfelder und Titel in derselben Transaktion zu aktualisieren. **`save` ist vertrauenswürdig** – es umgeht Feldschreibberechtigungen und Prüfungen der Anhangszugehörigkeit; autorisieren und konstruieren Sie Patches daher strikt auf dem Server.
- **Betrachterbezogene Sichtbarkeit und lokalisierte Gründe**: Geben Sie aus `view(run, viewer)` ausschließlich für den Betrachter autorisierte Daten zurück (im Client als `node.pluginView` verfügbar). Bevorzugen Sie strukturierte `cause`-Fakten gegenüber einfachem `comment`, damit `view` und `describe(run, { userId, locale })` die Formulierung pro Empfänger anpassen, ohne geschützte Details preiszugeben.
- **Umgebungspersonen und Rückzugserkennung**: Deklarieren Sie `envUsers: { requiredWhen: { ... } }`, um umgebungsspezifische Personen in `env.json` unter `nodes.<key>.users` abzulegen (aufgelöste IDs werden an `compile` übergeben); implementieren Sie `hasProcessed(db, nodeRun)`, damit externe Arbeit als erste Aktion für Rückzugsregeln zählt.
- **Fehlende Typen und Tests**: Versionen mit Verweis auf einen nicht registrierten Knotentyp lassen sich nicht aktivieren, und laufende Anträge pausieren, sobald sie einen fehlenden Typ erreichen. Pakettests simulieren das Fortsetzen über `{"action": "resumeNode", "node": "vendor", "result": ...}`.

### Auf dem Client registrieren und UI-Slots erweitern

Importieren Sie `ApprovalClientNodeType`, `ApprovalSlotContext` und `useApprovalSlots` aus `@nocobase/app-plugin-approvals/client` und erweitern Sie bestehende Slots über `ApprovalSlotContext.Provider`:

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- Ersetzen Sie `activity` durch `timelineRow({ document, event, last, view, node })` für volle Kontrolle über Zeitachsen-Ton, Badges oder Admin-Aktionen; implementieren Sie `returnReason(node)`, um anzuzeigen, warum ein Schritt den Antrag zurückgewiesen hat.
- Schritte mit `envUsers` sollten außerdem `people(config)` implementieren, damit Knotenlisten und Prüfungen auf fehlende Personen deren Bedingungen erkennen.
- Neben `nodeTypes` unterstützt `ApprovalSlotContext` auch `documentBanners`, `documentBadges`, `confirmations`, `adminQueues` und `deleteDialog`.

## Dokumente programmatisch starten oder abbrechen

Vertrauenswürdiger Servercode kann Anträge über den `kernel` von `approvalEngineToken` starten oder abbrechen sowie von Plugins angelegte Entwürfe verwerfen (authentifizieren und autorisieren Sie zuerst den Aufrufer und übergeben Sie eine stabile idempotente `requestId` sowie eine sichere Anzeige-`source`):

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- Übergeben Sie `submit: true`, um sofort einzureichen. `skipEnabled`, `skipInitiator`, `skipDraft` und `trustedValues` sind reine Server-Flags (niemals von HTTP-Clients setzbar); übergeben Sie `versionId` und `revision`, um veraltete Definitionen abzufangen, sowie `onCreated(db, documentId)`, um Plugin-Verknüpfungen in derselben Transaktion zu persistieren.
- Verwerfen Sie Plugin-Entwürfe mit `kernel.deleteDraft({ documentId, source, onDelete })`, um Plugin-Datensätze vor dem Commit atomar zu bereinigen.

### Löschschutz und Endzustands-Listener

Um das Löschen referenzierter Freigaben zu verhindern oder auf Endzustände zu reagieren, registrieren Sie `registry.beforeDeleteFlow.add(async (db, key) => ...)` und `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` an `approvalExtensionsToken` (implementieren Sie `onDocumentEnd`-Handler idempotent).
