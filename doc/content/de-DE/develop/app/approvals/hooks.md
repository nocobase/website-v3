---
title: Ereignisse
metaDescription: "Auslösezeitpunkte und Funktionsgrenzen von Freigabeereignissen, Lesen und Schreiben von Geschäftsdaten, externes DB-Zurückschreiben und Registrierung von Serverfunktionen."
---

Standardmäßig lesen und schreiben Freigaben nur ihre eigenen Anträge. Für fachliche Prüfungen vor dem Einreichen, Aktualisierungen von Geschäftstabellen nach der Freigabe oder externe Synchronisierung definieren Sie Ereignisse (`hooks/<moment>.ts`) im Freigabepaket.

> [!NOTE]
> Die Community-Edition unterstützt das Schreiben und Ausführen grundlegender Ereignisse für Lese-/Schreibzugriffe auf die Hauptdatenbank sowie synchrone Serverfunktionen und zeigt in **Flow design** eine schreibgeschützte Ansicht **Events**. Pro ergänzt die Erstellung durch den Online-Agenten, Zurückschreiben in externe Datenbanken sowie asynchrone externe Aufrufe.

## Auslösezeitpunkte und Funktionsgrenzen

Hooks hängen sich an zentrale Zeitpunkte im Lebenszyklus einer Freigabe und gliedern sich in zwei Arten – **abfangende** Hooks (validieren oder berechnen vor dem Speichern; ein Fehlschlag blockiert die Aktion und zeigt einen Fehler an) und **nachgelagerte** Hooks (lesen oder schreiben Geschäftstabellen oder stoßen externe Aufrufe nach dem Speichern an):

| Zeitpunkt | Typ | Wann ausgeführt |
| --- | --- | --- |
| Vor dem Einreichen / erneuten Einreichen | Abfangend | Geschäftsregeln validieren oder für diesen Schritt nicht bearbeitbare Felder berechnen |
| Nach dem Einreichen / erneuten Einreichen | Nachgelagert | Geschäftliche Schreibvorgänge nach dem Speichern des Antrags ausführen (z. B. Budget reservieren) |
| Nach dem Betreten eines Knotens | Nachgelagert | Wenn ein Freigabe-, Bearbeitungs- oder Kopieknoten erreicht wird und Aufgaben bzw. Kopien angelegt wurden |
| Vor dem Bearbeiten einer Aufgabe | Abfangend | Validieren oder berechnen, bevor die Aktion eines Bearbeiters gespeichert wird |
| Nach dem Bearbeiten einer Aufgabe | Nachgelagert | Nach Abschluss einer Aufgabenaktion (einschließlich automatischer Freigabe, Weiterleitung, Mitzeichner hinzufügen oder Zuweisung) |
| Nach dem Verlassen eines Knotens | Nachgelagert | Wenn ein Knoten abgeschlossen oder durch Rückweisung, Ablehnung, Zurückziehen oder Abbruch unterbrochen wird |
| Nach dem Ende des Antrags | Nachgelagert | Wenn ein Antrag als genehmigt, abgelehnt, storniert oder abgebrochen endet |

Hooks unterliegen klaren Grenzen:

- **Kein Einfluss auf das Routing**: Hooks können weder Ablaufpfade noch Bearbeiter oder Antragsstatus verändern. Bedingungsverzweigungen und Unterablaufknoten besitzen keine Hooks. Ein Knoten für parallele Freigabe führt sein eigenes `node.<key>.afterEnter` (vor dem `afterEnter` der Zweige, auch wenn kein Zweig teilnimmt) und `node.<key>.afterLeave` (`ctx.outcome`: `approved`, `rejected`, `returned`, `skipped` oder `cancelled`) aus, lehnt aber `beforeAct` und `afterAct` ab (jeder Freigabeknoten innerhalb eines Zweigs behält alle vier Schritt-Hooks).
- **Transaktionskonsistenz**: Hooks für die primäre Datenbank laufen innerhalb der Datenbanktransaktion der Freigabeaktion und teilen sich für alle synchronen Hooks einer Aktion ein Zeitbudget von 3 Sekunden. Jeder Fehler oder Timeout rollt die gesamte Aktion zurück.
- **Sicherheitsgrenze**: Hooks laufen in einer Server-Sandbox ohne Dateisystem- oder beliebigen Netzwerkzugriff, besitzen aber Datenbankrechte auf Systemebene für Nicht-Freigabetabellen (Massenänderungen sind auf 200 Zeilen begrenzt). Das Schreiben oder Importieren von Hook-Code erfordert die kritische Berechtigung **Edit approval code** (`approvalFlows.flows/code`) – gewähren Sie sie ausschließlich Systemadministratoren.

### Wie sich Zurückziehen und Stornieren auf Geschäftsdaten auswirken

Wenn Sie einen Agenten beauftragen, beim Einreichen ein Budget oder Kontingent zu reservieren und bei Nicht-Genehmigung wieder freizugeben, beachten Sie den Unterschied zwischen **Withdraw** (Zurückziehen) und **Cancel request** (Antrag stornieren):

- **Withdraw (Zurückziehen)**: Der Antragsteller holt den Antrag zur Überarbeitung zurück. Der Antrag ist noch nicht beendet, daher wird der Hook „Nach dem Ende des Antrags“ nicht ausgeführt. Beim erneuten Einreichen laufen die Hooks vor und nach dem Einreichen erneut – weisen Sie den Agenten daher darauf hin, das Kontingent nicht doppelt zu reservieren.
- **Cancel request (Antrag stornieren)**: Der Antragsteller gibt den Antrag endgültig auf. Dadurch endet der Antrag, und der Hook „Nach dem Ende des Antrags“ läuft einmalig, um reservierte Kontingente wieder freizugeben (dasselbe gilt für Ablehnung und Administrator-Abbruch).

## Ereignisse schreiben sowie Geschäftsdaten lesen und schreiben

Freigabe-Hooks laufen in einer eingeschränkten Server-Sandbox ohne Dateisystem- oder Netzwerkzugriff. Lesen oder schreiben Sie Tabellen der primären Datenbank direkt über `ctx.db.repository(...)`, schreiben Sie über Pro-`outbox` in externe Datenbanken zurück oder registrieren Sie Serverfunktionen in der Anwendung und rufen diese über `ctx.fn` oder `ctx.enqueue` auf.

Legen Sie jeden Hook unter `approvals/<key>/hooks/<moment>.ts` ab und exportieren Sie `defineHook(...)` aus `@nocobase/app-plugin-approvals/hooks` als Standardexport. Hooks laufen innerhalb der Datenbanktransaktion der aktuellen Freigabeaktion und rollen bei Fehlern die gesamte Aktion zurück.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

- **Metadaten und Typen**: Halten Sie `id` eindeutig und stabil; `title` und `description` sind Sprachschlüssel; `kind` ist `validate`, `compute`, `write`, `function` oder `custom`. Typen wie `Values` werden aus `model.json` und `flow.json` generiert; legen Sie gemeinsame reine Hilfsfunktionen unter `lib/*.ts` ab.
- **Zeitpunkte**: Abfangende Hooks sind `beforeStart` und `node.<key>.beforeAct` (dürfen `ctx.reject({ field, message })` aufrufen oder nicht bearbeitbare Felder berechnen); nachgelagerte Hooks sind `afterStart`, `node.<key>.afterEnter`, `node.<key>.afterAct`, `node.<key>.afterLeave` und `afterEnd`. Filtern Sie `afterLeave`/`afterEnd` nach `outcome` sowie `beforeAct`/`afterAct` nach `action`.
- **Ergebnisnamen bei Zurückziehen vs. Stornieren**: Ein Klick auf **Withdraw** führt `afterLeave` des aktuellen Knotens mit `outcome: 'cancelled'` aus, ohne `afterEnd` auszulösen, und erneutes Einreichen startet `beforeStart`/`afterStart` erneut; ein Klick auf **Cancel request** beendet den Antrag und führt `afterEnd` einmalig mit `outcome: 'withdrawn'` aus.
- **Datenbankzugriff**: `ctx.db.repository(<table>)` unterstützt `findOne`, `findMany`, `count` und `exists`; nachgelagerte Hooks unterstützen zusätzlich `createOne`, `updateMany`, `upsertOne`, `deleteMany` (einschließlich atomarem `{ increment }` / `{ decrement }`) sowie `ctx.writeBack(...)`. Massenänderungen erfordern einen Filter und schlagen ab mehr als 200 betroffenen Zeilen fehl; Freigabetabellen sind gesperrt; bevorzugen Sie statische Tabellennamen, damit der Pro-Aktivierungsdialog kein `*` anzeigt. In Pro prüfen Sie verfügbare Verbindungen, Tabellen und Felder mit `nocobase-app approvals data options --json`.

## Zurückschreiben in externe Datenbanken und externe Aufrufe

Wenn in externe Datenbanken geschrieben oder externe Systeme (über von Entwicklern registrierte Serverfunktionen) aufgerufen werden, teilen Sie dem Agenten mit, welches Fehlerverhalten fachlich gewünscht ist:

| Geschäftliche Anforderung | Mechanismus | Verhalten bei externem Fehler | Edition |
| --- | --- | --- | --- |
| Tabellen der primären Anwendungsdatenbank lesen oder schreiben | Transaktionaler Repository-Zugriff | Rollback gemeinsam mit der Freigabeaktion | Community |
| Externer Dienst muss erfolgreich sein, bevor die Freigabe weiterläuft | Synchrone Serverfunktion | Blockiert und rollt die Freigabeaktion zurück; Ausführender sieht einen Fehler | Community |
| In eine externe Datenbank schreiben oder Nachricht darf nicht verloren gehen | Externes Zurückschreiben / asynchrone Warteschlange | Freigabe wird abgeschlossen; 3 automatische Wiederholungen, danach „External sync failed“ im Aktivitätsprotokoll, sodass ein Administrator nach der Wiederherstellung **Retry external sync** klicken kann | Pro |
| Unverbindliche externe Benachrichtigung, die verloren gehen darf | Optionaler asynchroner Aufruf | Freigabe wird abgeschlossen; einmaliger Versuch, Fehler wird ohne Wiederholungsschaltfläche protokolliert | Pro |

Prüfen Sie vor dem Aktivieren einer Version mit Hooks im Pro-Bestätigungsdialog (oder in der Diff-Zusammenfassung des lokalen Agenten) alle hinzugefügten und entfernten Verbindungen, Tabellen und Operationen. Erscheint ein Eintrag als `*` (dynamischer Tabellenname), lassen Sie den Hook-Code von einer Entwicklerin oder einem Entwickler prüfen; [Audit-Protokolle](../server/audit-logs.md) dokumentieren die tatsächlichen Schreibvorgänge zur Laufzeit.

- **Zurückschreiben in externe Datenbanken (Pro)**: Nachgelagerte Hooks können nach dem Commit über `ctx.db.connection(...).outbox(...)` in externe Datenquellen schreiben. Prüfen Sie vor der Aktivierung: (1) In jeder Zieldatenbank ist `approvalHookReceipts` angelegt und registriert (String-Primärschlüssel `id` ≥ 64 Zeichen, Ganzzahl `affectedRows`); (2) das Datenbankkonto der Anwendung besitzt CRUD-Rechte auf der Quittungstabelle, minimale Rechte auf geschäftlichen Zieltabellen und besteht einen atomaren Rollback-Test; (3) Concurrency-Dienst (gemeinsames Lock-Backend), Hintergrundjobs und Audit-Transport laufen fehlerfrei. Jeder Schreibvorgang wird bis zu dreimal wiederholt (1 s, 2 s Wartezeit); bestätigte Quittungen älter als 30 Tage werden in Stapeln von bis zu 100 Einträgen bereinigt. Wie Sie Verbindungen deklarieren und Begleitdateien ablegen, steht unter [Dateien zu externen Verbindungen](definition.md#dateien-zu-externen-verbindungen).
- **Registrierte Funktionen aus Hooks aufrufen**: Nutzen Sie `ctx.fn(...)` für synchrone Aufrufe (Community/Pro; Fehler oder Timeout rollen mit `HOOK_FAILED` zurück, nicht durch `try/catch` unterdrückbar) und `ctx.enqueue(...)` für asynchrone Zustellung nach dem Commit (Pro, nur nachgelagerte Hooks, einfache JSON-Argumente ohne Secrets; 3 automatische Wiederholungen, danach klickt ein Administrator auf **Retry external sync** oder führt `nocobase-app approvals documents retry-external-sync <request ID> <retryId>` aus; `{ optional: true }` versucht es einmalig ohne Wiederholungsschaltfläche). Abfangende Hooks dürfen ausschließlich Funktionen mit `readOnly: true` aufrufen.
- **Timeouts und Test-Fixtures**: Alle synchronen Hooks einer einzelnen Aktion (einschließlich `ctx.fn`) teilen sich ein Budget von **3 Sekunden**; Lesezugriffe auf externe Datenbanken unterliegen einem Limit von 1 Sekunde (Pro); `ctx.enqueue` läuft außerhalb dieses Budgets. `pnpm nocobase approvals test` stubbt Serverfunktionen über `tests/fixtures/functions.json` (z. B. `{ "finance.reserveBudget": { "result": null } }` oder `{ "error": "Unavailable" }`) und prüft Aufrufe sowie Schreibvorgänge über `calls` und `writes`.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## Serverfunktionen für Ereignisse registrieren

Definieren Sie Funktionen mit `defineApprovalFunction` und registrieren Sie diese in `ServiceProvider.register()` an `approvalFunctionsToken`:

- Verwenden Sie einen global eindeutigen Schlüssel `<namespace>.<name>` und deklarieren Sie `args` sowie `result` mit Zod für Laufzeitvalidierung und Hook-Typgenerierung zur Build-Zeit.
- Setzen Sie `delivery` auf `'sync'` (Standard, für `ctx.fn`), `'async'` (Pro, für `ctx.enqueue` in nachgelagerten Hooks) oder `'both'` (unterscheidbar über `context.delivery`).
- Abfangende Hooks dürfen ausschließlich Funktionen mit `readOnly: true` aufrufen. Schreibende Funktionen setzen `readOnly: false` und erhalten `transaction` im Kontextargument, um der Freigabetransaktion beizutreten.
- Registrieren Sie immer in **`register()`**, niemals in `boot()`: Build-Prüfungen durchlaufen nur `register()`, sodass eine Registrierung in `boot()` mit `HOOKS_UNKNOWN_FUNCTION` fehlschlägt.

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

Tragen Sie den Provider in `server/providers/index.ts` ein, damit Hooks `await ctx.fn('expense.limitFor', { expenseType })` aufrufen können. Bauen Sie die Anwendung bei jeder Änderung an Funktionssignaturen neu.

### Externe Dienste und Idempotenz

Reichen Sie beim Aufruf externer HTTP-Dienste `idempotencyKey` und `signal` aus dem Funktionskontext weiter:

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **Timeouts und Abbruch**: `timeoutMs` akzeptiert 1–3000 ms; reichen Sie `signal` stets weiter. Funktionen mit `delivery: 'async'` laufen nach dem Commit ohne `db`, `transaction`, `setRefKey` oder `afterCommit` (beziehen Sie bei Bedarf eine frische DB-Verbindung aus dem Container) und sollten bei langsamen Endpunkten `AbortSignal.timeout(...)` unterhalb von 5 Minuten kombinieren.
- **Idempotenz**: Reichen Sie `idempotencyKey` weiter, damit der entfernte Dienst innerhalb derselben Transaktion dedupliziert. Mehrere `ctx.fn`-Aufrufe im selben Hook teilen sich denselben Schlüssel – ergänzen Sie in Schleifen einen Zeilenindex und fügen Sie für Wiederholungen von `afterStart` einen fachlichen Schlüssel hinzu.
- **Fehlerprotokolle**: Hängen Sie `status` an geworfene Fehler an, damit Fehlerprotokolle HTTP-Statuscodes ohne Antwort-Bodies aufzeichnen. Community-`ctx.fn` unterstützt `afterCommit(...)` für unverbindliche Nacharbeiten nach dem Commit, wiederholt aber nicht und darf nicht für Nachrichten verwendet werden, die nicht verloren gehen dürfen.
