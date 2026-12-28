---
title: "Scheduler"
metaDescription: "Verbinden Sie wiederkehrende @nocobase/jobs-Zeitpläne in NocoBase 3 über @nocobase/app-plugin-scheduler mit der Admin-Oberfläche: automatische Erkennung per meta, Übergabe schwerer Arbeit an JobExecutor, Online-Aufbewahrungseinstellungen, verteilte Überlappungs-Leases, Schwärzung von Zusammenfassungen, HTTP-Verwaltungs-APIs und Cluster-Readiness-Probes."
---

`ScheduleExecutor` aus [Hintergrundjobs](jobs.md) sorgt dafür, dass im Code definierte wiederkehrende Jobs planmäßig laufen, während `@nocobase/app-plugin-scheduler` (standardmäßig vorinstalliert und aktiviert) ausgewählte Zeitpläne unter zentrale Verwaltung stellt: Es synchronisiert sie automatisch in die Admin-Oberfläche, zeichnet jede Ausführung im Verlauf auf, verhindert Überlappungen über mehrere Instanzen mittels verteilter Leases und bietet Steuerungen zum Aktivieren/Deaktivieren sowie zum manuellen Auslösen – ohne eine eigene separate Scheduling-Engine darzustellen.

> [!TIP]
> Anleitungen für Administratoren zum Einsehen, Aktivieren/Deaktivieren oder manuellen Ausführen von Jobs in der Oberfläche finden Sie unter [Geplante Aufgaben](../../../manual/foundation/schedules.md). Grundlegende Regeloptionen (`cron`, `every`, `tz`, `triggerNow`) und das Schreiben einmaliger Hintergrundjobs finden Sie unter [Hintergrundjobs](jobs.md).

## Wiederkehrende Zeitpläne mit der Admin-Oberfläche verbinden

### Automatische Erkennung sichtbarer Zeitpläne über `meta`

Eine Anwendung oder ein beliebiges Plugin registriert seinen wiederkehrenden Job einfach wie gewohnt über `jobExecutorServiceToken` aus `@nocobase/app-server/jobs` und setzt `meta.visibility` auf `'business'` oder `'system'`. `@nocobase/app-plugin-scheduler` synchronisiert den Job daraufhin automatisch nach **System settings › Automation › Schedules** (`/settings/automation/schedules`) und protokolliert seinen Ausführungsverlauf:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

Beachten Sie beim Deklarieren von `meta` drei Standardverhalten:

- **Sichtbarkeit und Frequenzgrenze**: `meta.visibility` ist standardmäßig `'internal'` (von der Admin-Seite und dem Ausführungsverlauf ausgeschlossen); setzen Sie `'business'` oder `'system'`, um den Job unter Verwaltung zu stellen. Hochfrequente Polling-Jobs mit Intervallen unter 60 Sekunden sollten nicht als sichtbare Zeitpläne freigegeben werden, um ein Aufblähen der Verlaufstabelle zu vermeiden (die Registrierung protokolliert eine Warnung).
- **Betriebssteuerungen sind standardmäßig aus**: Sowohl `meta.pausable` als auch `meta.manualTrigger` stehen standardmäßig auf `false`. Ohne explizite Freigabe liefern Endpoints zum Aktivieren/Deaktivieren und zum manuellen Starten `403 SCHEDULE_OPERATION_DISABLED`. Ändert der Code `pausable` später wieder von `true` auf `false`, erzwingt die nächste Start-Synchronisation automatisch wieder den Zustand „aktiviert“.
- **Rückgabewert als Ausführungszusammenfassung**: `execute` kann optional ein einfaches Objekt zurückgeben (z. B. `{ processedOrders: processed }`), das das Plugin automatisch schwärzt, im Durchlaufprotokoll speichert und in der Oberfläche anzeigt.

### Empfohlenes Muster: Schwere Arbeit an `JobExecutor` übergeben

Schedule-Handler laufen innerhalb eines Datenbank-Lease-Heartbeat-Fensters und sind nicht für lange exklusive Ausführungen oder schwere partitionierte Berechnungen gedacht. Das empfohlene Muster besteht darin, im geplanten Job Vorbedingungen zu prüfen, einen einmaligen Hintergrundjob einzureihen und die Quittungszusammenfassung zurückzugeben, sodass die lang laufende Arbeit an [Einmalige Hintergrundjobs](jobs.md#einmalige-hintergrundjobs) übergeben wird:

```ts
// Den Business-Job-Executor im boot() desselben Providers auflösen
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## Konfiguration, Seitenberechtigungen und Anpassung

### `server/config/scheduler.ts` und Umgebungsvariablen

Die Standardvorlage ruft in `server/config/scheduler.ts` bereits `defineSchedulerConfig()` (aus `@nocobase/app-plugin-scheduler/server`) auf. Zwei Aufbewahrungseinstellungen greifen live ohne Neustart, während die beiden anderen Deployment-Parameter einen Neustart erfordern:

| Konfigurationsschlüssel | Umgebungsvariable | Standard und Bereich | Wirksamkeit und Hinweise |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (Ganzzahl `1..3650`) | Live (`read-on-use`), wirkt bei der nächsten Bereinigung |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (Ganzzahl `100..50000`) | Live (`read-on-use`), wirkt bei der nächsten Bereinigung |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Nicht gesetzt (folgt `jobs.default`) | Neustart erforderlich, in der Oberfläche schreibgeschützt; steuert nur das Backend des plugin-eigenen Wartungsjobs (`prune-occurrences`); ein in `jobs.backends` fehlender Name blockiert den Start |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Neustart erforderlich, in der Oberfläche schreibgeschützt; steuert, ob veraltete Jobs aus nicht mehr registrierten Scopes beim Start archiviert werden |

Wenn Sie `retentionDays` oder `maxOccurrencesPerSchedule` über den Tab **Configuration** oder `PATCH /api/scheduler/config` aktualisieren (oder `restore: true` zum Wiederherstellen der Standardwerte übergeben), müssen Sie die aus `settings.revision` in `GET /api/scheduler/schedules` gelesene Revisionsnummer mitsenden. Gleichzeitige Änderungen liefern `409 CONFIG_REVISION_CONFLICT`.

### Admin-Seite, Berechtigungsgrenzen und Quellcode-Anpassung

Das Client-Plugin registriert automatisch **System settings › Automation › Schedules** (`/settings/automation/schedules`, Routen-ID `@nocobase/app-plugin-scheduler:schedules`) mit drei Tabs: **Tasks**, **Runs** und **Configuration**:

- **Seitenberechtigung**: `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **API-Aktionsberechtigungen (unabhängig voneinander, vor der Parametervalidierung durchgesetzt)**:
  - `scheduler.schedules/read`: Zeitplanlisten und Ausführungsverlauf abfragen (liefert bei Fehlen `403 SCHEDULE_ACCESS_REQUIRED`);
  - `scheduler.schedules/manage` (`risk: 'high'`): aktivieren/deaktivieren, manuell auslösen, Läufe wiederholen und Aufbewahrungseinstellungen aktualisieren (liefert bei Fehlen `403 SCHEDULE_MANAGE_REQUIRED`).
- **Seiten und Routen anpassen**: Ersetzen Sie `@nocobase/app-plugin-scheduler:schedules` über `routeComponentOverrides` oder führen Sie `pnpm nocobase plugin eject scheduler --list` aus, um die Client-Seite `schedules` sowie alle 9 Server-Routeneinheiten zu ejecten (siehe [Quellcode-Anpassung](../../plugins/delivery/source-customization.md)).

## Fortgeschritten: Verteilte Steuerung und Betriebsschutzmechanismen

### Instanzübergreifende Überlappungs-Leases und Ausführungslimits

- **60-Sekunden-Lease + 20-Sekunden-Heartbeat**: Bei Zeitplänen mit `overlap: 'skip'` (Standard) beansprucht jede Auslösung zunächst atomar `schedule_definitions.activeLeaseToken` per bedingtem Update (unter gleichzeitiger Prüfung von `enabled = true`) und verlängert das Lease während der Ausführung alle 20 Sekunden. Läuft der Zeitplan bereits auf einer anderen Instanz oder ist er pausiert, wird der Lauf sauber übersprungen und `ScheduleSkipped` ausgelöst. Stürzt der Lease-Inhaber ab und versäumt Verlängerungen über 60 Sekunden hinaus, übernimmt die nächste Instanz und markiert den vorherigen Lauf als `interrupted` (`reason: 'lease-expired'`); verspätete Statusschreibvorgänge der abgelaufenen Instanz werden durch die bedingte Lease-Token-Prüfung abgefangen (Fencing).
- **Parallelitäts- und Wiederholungssemantik**: `overlap: 'allow'` nutzt durchlaufbezogene Leases, um parallele Ausführungen zu ermöglichen. Wiederholt das Backend einen Lauf (`attempts > 1`), verwendet es dieselbe `jobId` wieder und aktualisiert den Durchlaufdatensatz mit steigendem `attempt`-Wert. Verteilte Leases ersetzen keine fachliche Idempotenz; sichern Sie Schreibvorgänge weiterhin über `context.jobId` ab.
- **Anrechnung auf `limit`**: Nur planmäßige Auslösungen (`trigger: 'scheduled'`) verbrauchen `options.limit`; manuelle Auslösungen durch Administratoren werden nicht auf das verbleibende Limit angerechnet.

### Automatische Synchronisation, Archivierung und Hinweise für Rolling Upgrades

Beim Start hängt `SchedulerProvider` den Governor an den internen Scheduling-Service des Frameworks ein und pflegt automatisch die Tabellen `schedule_definitions` und `schedule_occurrences`:

- **Fail-Closed-Sicherheit**: Vor jedem Lesen oder Schreiben von `schedule_definitions` wiederholt der Governor bis zu 3 Mal. Ist die Datenbank nicht erreichbar, wirft er `SchedulerUnavailableError`, schreibt nicht und führt keine sichtbaren Jobs aus, sodass von Administratoren pausierte Zeitpläne niemals versehentlich wieder aktiviert werden.
- **Automatische Archivierungszustände**: Wird bei einem zuvor sichtbaren Job in einem `scope` `meta.visibility` aus dem Code entfernt, wird er als `definition_hidden` archiviert (während die zugrunde liegende Regel weiterläuft). Wird der Job vollständig aus dem Code entfernt, wird er als `definition_removed` archiviert und seine persistente Backend-Regel automatisch gelöscht.
- **`autoPrune` während Rolling Upgrades deaktivieren**: `scheduler.autoPrune` steht standardmäßig auf `true`. Sobald der Start abgeschlossen ist, archiviert es zurückgebliebene Scopes entladener Plugins (`plugin_removed`) und öffnet einen `{ consume: false }`-Executor zum Bereinigen verwaister Regeln. **Setzen Sie bei Multi-Versions-Canary-Rollouts oder heterogenen Knoten-Deployments stets `SCHEDULER_AUTO_PRUNE=false`**, damit ältere oder Teilmengen-Knoten nicht versehentlich Zeitpläne anderer Knoten archivieren; aktivieren Sie es erst wieder, wenn der gesamte Cluster angeglichen ist.

### Schwärzung von Zusammenfassungen und tägliche automatische Bereinigung

- **Automatische Schwärzung und Größenbegrenzung**: Fehler-`reason`-Werte werden auf eine Zeile gekürzt, von `Bearer` / `Basic` / `password=` / `token:` sowie URL-Zugangsdaten bereinigt und auf **255 Zeichen** begrenzt. Das von `execute` zurückgegebene `resultSummary` maskiert rekursiv alle Felder, deren Namen semantische Begriffe wie `password`, `passwd`, `secret`, `token`, `key`, `authorization` oder `cookie` enthalten, als `'[redacted]'` (maximale Tiefe 8, maximal 100 Array-Einträge, maximal **16.384 UTF-8-Bytes** JSON; bei Überschreitung ersetzt durch `{ truncated: true, bytes, limit }`).
- **Tägliche automatische Bereinigung**: Der integrierte Systemjob `prune-occurrences` (läuft täglich um `04:00` UTC) schließt verwaiste `running`-Durchläufe mit abgelaufenem Lease sowie `pending`-manuelle Auslösungen, die seit über 24 Stunden nicht gestartet sind (`never-started`), löscht abgeschlossene Einträge älter als `retentionDays` und kürzt überschüssige Historie pro Zeitplan jenseits von `maxOccurrencesPerSchedule` (`failed`- und `interrupted`-Einträge innerhalb des Aufbewahrungsfensters bleiben bevorzugt erhalten).

## Referenz: HTTP-Verwaltungs-APIs und Cluster-Readiness-Probe

Alle Verwaltungs-Endpoints liefern `Cache-Control: private, no-store`, und alle schreibenden Endpoints protokollieren Audit-Logs:

| Aktion | Endpoint (`operationId`) | Erforderliche Berechtigung |
| --- | --- | --- |
| Zeitpläne und Übersicht auflisten | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Zeitplandetails und nächste 3 geplante Läufe | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Ausführungsverlauf je Zeitplan (Cursor-Paginierung) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| Anwendungsweiter Ausführungsverlauf | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Zeitplan aktivieren / deaktivieren | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Sofort auslösen | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Fehlgeschlagenen oder unterbrochenen Durchlauf wiederholen | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Aufbewahrungskonfiguration aktualisieren | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

- **Häufige Domänen-Fehlercodes**: `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.
- **Cluster-Readiness-Probe**: Um die Erreichbarkeit des Scheduling-Backends zu prüfen, lösen Sie `schedulerReadinessToken` aus `@nocobase/app-plugin-scheduler/server` auf und rufen `await readiness.probe()` auf (3 Sekunden Timeout). Die Rückgabe hat das Format `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

> [!NOTE]
> **Hinweis zur Migration veralteter APIs**: `schedulerServiceToken`, `registerTarget()` und `defineSchedule()` aus `@nocobase/app-plugin-scheduler/server/tokens` sowie `pnpm nocobase scheduler sync` sind veraltet. Registrieren Sie alle neuen wiederkehrenden Jobs über `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.

## Weiterführende Dokumentation

- [Hintergrundjobs](jobs.md): Einmalige Jobs (`JobExecutor`), Regeloptionen für `ScheduleExecutor`, Worker-Threads, Redis-Backend und Unit-Tests
- [Geplante Aufgaben](../../../manual/foundation/schedules.md): Administratorhandbuch zum Einsehen, Aktivieren/Deaktivieren und manuellen Ausführen geplanter Aufgaben in der Oberfläche
- [Quellcode-Anpassung](../../plugins/delivery/source-customization.md): Admin-Seite und Server-Routen des Schedulers zur Anpassung ejecten
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Testen](../testing.md): Isolierte Testumgebungen und Organisation von Anwendungs-Integrationstests
