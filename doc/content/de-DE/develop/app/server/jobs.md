---
title: "Hintergrundjobs"
metaDescription: "Schritt-für-Schritt-Anleitung für serverseitige Hintergrundjobs in NocoBase 3: einmalige asynchrone Jobs in drei Schritten ausführen, wiederkehrende Zeitpläne von minimalen Regeln bis zur Admin-UI-Integration aufbauen, drei Zuverlässigkeitsregeln einhalten, rechenintensive Aufgaben in Worker-Threads auslagern, Enterprise Redis für Multi-Instanz-Deployments konfigurieren und Unit-Tests schreiben."
---

Wenn ein API-Endpoint zeitaufwendige Arbeit erledigen muss (z. B. das Exportieren großer Berichte, die Stapelerzeugung von Dokumenten oder die Synchronisation mit langsamen externen APIs) oder Aufgaben nach einem wiederkehrenden Zeitplan ausführen soll, sollten Sie HTTP-Requests nicht blockieren, sondern die Arbeit zur asynchronen Hintergrundausführung übergeben.

NocoBase 3 enthält eine integrierte Hintergrundjob-Engine auf Basis von `@nocobase/jobs` und `@nocobase/app-server/jobs`. Die Standardvorlage registriert bereits `JobExecutorServiceProvider` in `server/app.ts` und konfiguriert in `server/config/jobs.ts` ein sofort einsatzbereites Einzelprozess-`memory`-Backend. **Sie können direkt Geschäftslogik schreiben und Jobs ohne jede Vorkonfiguration ausführen.**

> [!TIP]
> Um wiederkehrende Zeitpläne mit der Admin-Oberfläche, dem Ausführungsverlauf und instanzübergreifendem Überlappungsschutz zu verbinden, siehe [Scheduler](scheduler.md). Für verzögerte Zustellung, Nachrichtenprioritäten, eigene Deduplizierung oder globales Rate Limiting siehe [Queues](queues.md). Für asynchrone Ereignisse, die atomar mit Geschäftsdatenbanktransaktionen committen müssen, siehe [Message Broker](message-broker.md).

## Wann Hintergrundjobs die richtige Wahl sind

| Typisches Szenario | Empfohlener Ansatz | Kernunterschied |
| --- | --- | --- |
| Berichtsexporte, Stapelgenerierung, langsame externe Synchronisation | Einmalige Hintergrundjobs (`JobExecutor`, diese Seite) | Dedizierte Job-Klassen, Fortschrittsmeldungen (`0..100`), Wiederaufnahme nach Unterbrechung beim geordneten Herunterfahren |
| Tägliche Zusammenfassungen, periodische Statusprüfungen, Ablaufbereinigung | Wiederkehrender Schedule-Executor (`ScheduleExecutor`, diese Seite) + [Scheduler](scheduler.md) | Persistente Cron-/Intervallregeln; das Deklarieren von `meta` bindet automatisch Admin-UI und Ausführungsverlauf an |
| Verzögerte Ausführung, Prioritätsreihenfolge, Deduplizierung, globale Rate Limits oder aktiver Abbruch | [Queues](queues.md) | Feingranulare Queue-Steuerung und Multi-Handler-Kanäle |
| Datenbankschreibvorgänge und asynchrone Ereignisse müssen atomar committen, oder mehrere Module konsumieren unabhängig | [Message Broker](message-broker.md) | Transaktionale Outbox und idempotente Inbox stellen sicher, dass nach dem Commit keine Ereignisse verloren gehen |

## Einmalige Hintergrundjobs

Einen einmaligen Hintergrundjob auszuführen erfordert drei Schritte: **Job-Klasse definieren, Executor in einem Provider registrieren und starten sowie den Job aus dem Geschäftscode einreihen**.

### Schritt 1: Eine Job-Klasse definieren

Erben Sie von `Job<TPayload>` aus `@nocobase/jobs`, deklarieren Sie ein statisches `jobName` und lesen Sie Job-Parameter innerhalb von `execute()` über `this.payload` aus:

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` muss auf der Unterklasse **selbst** deklariert sein (ein von einer Elternklasse geerbtes `jobName` wird abgelehnt) und darf weder Leerzeichen noch `:` enthalten. Der Konstruktor akzeptiert ausschließlich ein einzelnes `payload`-Argument.

### Schritt 2: Executor in einem Provider registrieren und starten

Lösen Sie `jobExecutorServiceToken` aus `@nocobase/app-server/jobs` in einem Anwendungs-`ServiceProvider` auf und verwalten Sie den Executor in Lifecycle-Reihenfolge: Job-Klassen in `boot()` registrieren, Konsum in `start()` aktivieren und in `shutdown()` geordnet stoppen:

```ts
// server/providers/report-jobs.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Auf reinen Producer-Instanzen ohne Konsum { consume: false } übergeben
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **Namensempfehlungen für `scope`**: Verwenden Sie `@app-name/module-name` (wie `'@my-app/reports'`) oder einen Namen ohne `/` (wie `'app.reports'`). Das Framework verlangt, dass `scope` kein `:`, `\` oder Leerzeichen enthält, und verbietet `.` sowie `..` als Pfadsegmente. Ein einzelnes `/` ist ausschließlich im Format `@scope/name` zulässig (ein direktes `'app/reports'` wirft einen Validierungsfehler).

### Schritt 3: Jobs in Routen oder Services einreihen

Rufen Sie `jobs.getJobExecutor('@my-app/reports')` mit **demselben `scope`** auf; das Framework liefert exakt die bereits von `ReportJobsProvider` registrierte und gestartete Executor-Instanz zurück. Mit `executor.addJob(...)` reihen Sie den Job asynchron ein und erhalten sofort eine Job-Quittung:

```ts
// Innerhalb eines Route-Handlers oder Geschäftsservices
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### Häufige Erweiterungen: Fortschrittsmeldung und Event-Listener

Für lang laufende Jobs, die ihren Fortschritt an Logs oder das Frontend melden sollen, rufen Sie in `execute(context)` `await context.reportProgress(value)` (`0..100`) auf:

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

Von außen abonnieren Sie lokale Lifecycle-Ereignisse auf dieser Instanz mit `const off = executor.subscribe(listener)`: `JobStart`, `JobProgress` (inklusive `progress`), `JobEnd` und `JobError` (`reason`: `'handler-not-registered' | 'execute-failed' | 'interrupted'`). Hat eine Instanz die passende Job-Klasse nicht registriert, schlägt der Job sofort ohne Wiederholung fehl.

## Wiederkehrender Schedule-Executor

Um Code anhand eines Cron-Ausdrucks oder eines festen Intervalls auszuführen, verwenden Sie `jobs.getScheduleExecutor(scope)`. Beginnen Sie mit einem minimalen wiederkehrenden Zeitplan und binden Sie bei Bedarf die Admin-Oberfläche an.

### Schritt 1: Einen minimalen wiederkehrenden Job registrieren

Deklarieren Sie den wiederkehrenden Zeitplan in einem `ServiceProvider` entlang des Lebenszyklus aus Registrierung in `boot()`, Konsumstart in `start()` und geordnetem Stopp in `shutdown()`:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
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

Jede Regel muss genau eines der Felder `cron` oder `every` (in Millisekunden) angeben. Alle Felder von `ScheduleJobOption` im Überblick:

| Feld | Beschreibung |
| --- | --- |
| `cron` / `every` | Genau eines erforderlich: ein Cron-Ausdruck oder ein Intervall in Millisekunden |
| `tz` | IANA-Zeitzone (Standard `'UTC'`) |
| `limit` | Maximale Anzahl geplanter Auslösungen (manuelle `triggerNow`-Läufe werden nicht auf dieses Limit angerechnet) |
| `startDate` / `endDate` | Aktives Zeitfenster; `startDate` darf nicht mit `immediately: true` kombiniert werden; `endDate <= Date.now()` entfernt eine vorhandene Regel und schreibt keine neue |
| `immediately` | Ob beim erstmaligen Anlegen der Regel sofort ein Durchlauf ausgelöst wird (beim Aktualisieren einer bestehenden Regel ignoriert) |

Hinweis: Das Framework **verbietet** die Übergabe von `enabled`, `retry`, `retries`, `attempts`, `timeout` oder `concurrency` an `job` oder `job.options` und wirft sofort einen Fehler, sobald eines davon vorhanden ist (verwenden Sie stattdessen `meta.pausable`, Backend-`attempts`, `AbortSignal` und `meta.overlap`).

### Schritt 2: `meta` für Admin-Oberfläche und Überlappungsschutz ergänzen

Standardmäßig sind registrierte wiederkehrende Jobs intern (`visibility: 'internal'`) und erscheinen nicht in der Admin-Oberfläche. Durch Hinzufügen von `meta` zu `addJob(...)` und die Rückgabe eines einfachen Zusammenfassungsobjekts aus `execute` wird der Job automatisch mit dem [Scheduler](scheduler.md) (`@nocobase/app-plugin-scheduler`) verbunden und unter **System settings › Automation › Schedules** samt Ausführungsverlauf und instanzübergreifendem Überlappungsschutz angezeigt:

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal' (Standard) | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // Standard: verteiltes DB-Lease verhindert Überlappung; 'allow' für parallele Läufe
    pausable: true, // Erlaubt Administratoren das Pausieren/Fortsetzen in der Oberfläche (Standard false)
    manualTrigger: true, // Erlaubt Administratoren das manuelle Auslösen in der Oberfläche (Standard false)
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // Automatisch geschwärzt und als Laufzusammenfassung gespeichert
  },
});
```

### Manuelles Auslösen, Prüfen und Entfernen von Regeln

- **Sofort auslösen**: `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` reiht einen sofortigen Durchlauf ein und gibt eine `ScheduleTriggerReceipt` zurück. Beachten Sie, dass es sich um ein **asynchrones Einreihen** handelt, das nicht auf den Abschluss von `execute` wartet; abonnieren Sie `schedule.subscribe(...)` und hören Sie auf `ScheduleEnd`, um den Abschluss zu erkennen (festes `attempts: 1`; das `memory`-Backend erfordert, dass der Executor konsumiert; auf Redis wird eine doppelte `jobId` innerhalb des Aufbewahrungsfensters still dedupliziert).
- **Regeln inspizieren und entfernen**: Nutzen Sie `getJob(name)`, `listJob(start, end)` und `countJob()` zum Prüfen registrierter Regeln sowie `removeJob(name)` zum Löschen einer persistenten Regel (rufen Sie beim Herunterfahren der Anwendung nur `shutdown()` auf und entfernen Sie niemals Regeln; beim Neustart müssen Handler dennoch wieder registriert werden).
- **Event-Abonnement**: Über `schedule.subscribe(...)` können Sie auf `ScheduleStart`, `ScheduleEnd`, `ScheduleError` und `ScheduleSkipped` reagieren.

## Drei Regeln für zuverlässige Jobs

Wenn Sie von der lokalen Entwicklung in einen zuverlässigen Produktivbetrieb übergehen, befolgen Sie in `Job`- und `ScheduleJob`-Implementierungen stets diese drei Regeln:

1. **Übergeben Sie ausschließlich reine JSON-Daten in Payloads**: Beim Einreihen führt das Framework eine strikte JSON-Deep-Copy-Validierung auf `payload` durch und lehnt `undefined`, `NaN` / `Infinity`, `BigInt`, `Symbol`, Funktionen, `Date`- oder Klasseninstanzen, zyklische Referenzen, Sparse-Arrays sowie Accessor-Eigenschaften ab. Übergeben Sie einfache Daten wie Primärschlüssel-IDs und Zeitstempel-Strings statt ORM-Entitäten oder `Date`-Objekten.
2. **Halten Sie Job-Logik idempotent**: Wiederholungen nach Fehlern, Wiederaufnahme nach einem Herunterfahren und doppelte Einreichungen können Ihren Geschäftscode mehrfach ausführen. Sichern Sie Datenbankschreibvorgänge mit Unique-Constraints oder Idempotenzschlüsseln ab und erzeugen Sie Dateien zunächst temporär mit anschließendem atomaren Ersetzen. `addJob()` nimmt nicht an Ihrer Geschäftsdatenbanktransaktion teil; falls Sie garantiert verlustfreie Ereignisse nach dem Commit einer Transaktion benötigen, verwenden Sie die transaktionale Outbox im [Message Broker](message-broker.md).
3. **Reagieren Sie auf `context.signal` für geordnete Unterbrechung und Wiederaufnahme**: `context.attempt` zählt die tatsächliche Anzahl der Ausführungen. Der Aufruf von `executor.shutdown()` beim Stoppen der Anwendung bricht `context.signal` ab:
   - Erkennt der Job den Abbruch und ruft `context.signal.throwIfAborted()` auf oder wirft `JobInterruptedError` (nur wenn `signal.aborted === true`), wird der Lauf als `'interrupted'` vermerkt und beim nächsten Start erneut eingereiht, **ohne `attempts` zu verbrauchen**;
   - Hat der Job seine fachlichen Ergebnisse bereits festgeschrieben, kehren Sie normal zurück, statt nachträglich eine Unterbrechung zu werfen;
   - Halten Sie diese Shutdown-Reihenfolge ein: zuerst `ScheduleExecutor` schließen, keine neuen Job-Einreichungen mehr annehmen und zuletzt `JobExecutor` schließen (`JobExecutorServiceProvider.shutdown()` dient als Sicherheitsnetz zum Schließen verbleibender Executoren).

## Fortgeschritten: CPU-intensive Jobs in Worker-Threads auslagern

Umfasst ein Hintergrundjob CPU-intensive Aufgaben wie das Parsen großer Dateien, Bildverarbeitung oder Kompression, blockiert die Ausführung im Hauptthread HTTP-Requests. Verwenden Sie `jobs.createWorker()` (zusammen mit `@nocobase/jobs/worker`), um Berechnungen in einen Node.js-Worker-Thread auszulagern:

```ts
// server/workers/build-report.ts (Modulmodus)
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // CPU-intensive Berechnung ausführen
    await context.reportProgress(100);
  }
}
```

```ts
// Worker-Thread-Job in Provider.boot() erstellen und registrieren
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- Neben dem Modulmodus (`WorkerJob` / `WorkerScheduleJob` plus bidirektionales RPC über `createWorkerRpc`) wird auch der native Modus unterstützt: `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (bei Verwendung von `transferList` muss `workerOptions` eine Funktion sein, die pro Ausführung Optionen liefert).
- `abortTimeout` beträgt standardmäßig `5000` ms (`0` beendet den Worker-Thread bei Abbruch sofort). Worker-Module werden im Kind-Thread neu geladen; verwenden Sie beim Importieren von Typen aus Host-Modulen daher stets `import type`, um Nebeneffekte zu vermeiden.

## Produktionskonfiguration: Feinabstimmung und das Enterprise-Redis-Backend

Die Standardkonfiguration funktioniert für die Einzelknoten-Entwicklung sofort. Wenn Sie Parallelität und Wiederholungsversuche anpassen oder ein Multi-Instanz-Produktionsdeployment vorbereiten möchten, konfigurieren Sie den Abschnitt `jobs` in `config.yml`.

### Lokale Parallelität und Wiederholungen abstimmen (config.yml)

Der Konfigurationsabschnitt `jobs` erzwingt eine **strikte Top-Level-Validierung**: Auf oberster Ebene sind ausschließlich `default` und `backends` erlaubt. Jeder veraltete Top-Level-Schlüssel (wie `jobs.memory` oder `jobs.redis`) wirft bereits bei der Startvalidierung einen Fehler, selbst wenn er nicht ausgewählt ist.

Die Datei `server/config/jobs.ts` der Standardvorlage nutzt `validateAppJobsConfig`, um das Einzelprozess-`memory`-Backend vorzukonfigurieren (Standard-Persistenzpfad `storage/jobs`, Standard für `concurrency` und `attempts` jeweils `1`, `backends.*.connection.password` und `url` automatisch als Secrets markiert und keine integrierten `JOBS_*`-Umgebungsvariablen). Passen Sie die Werte bei Bedarf in `config.yml` an:

```yaml
# Beispielhafte Feinabstimmung in config.yml
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `adapter` | Erforderlich | `'memory'` (integriert) oder `'redis'` (Enterprise-Plugin) |
| `namespace` | `appName` | Physischer Isolations-Namespace; dient auf Redis als BullMQ-Präfix |
| `concurrency` | `1` | Lokale Parallelität innerhalb einer einzelnen Executor-Instanz (positive Ganzzahl, kein clusterweites Limit) |
| `attempts` | `1` | Maximale Ausführungsversuche bei regulären Fehlern (inklusive Erstlauf, positive Ganzzahl) |
| `persistence.path` | `storage/jobs` | Verzeichnis für Zustandsdateien, ausschließlich für `memory` genutzt |

**Reihenfolge der Backend-Auflösung und Grenzen des Einzelprozess-`memory`-Backends**:

1. Der explizit an `getJobExecutor(scope, name?)` übergebene `name` (sofern ungleich `'default'` und in `jobs.backends` deklariert);
2. `jobs.default` (**wirft direkt einen Fehler**, wenn auf einen in `jobs.backends` fehlenden Namen konfiguriert);
3. Fallback auf das integrierte `memory` (protokolliert außerhalb von `develop`- / `development`-Umgebungen eine Warnung).

Das Einzelprozess-`memory`-Backend schreibt seinen Zustand nur beim geordneten Herunterfahren nach `storage/jobs/`. Ein erzwungenes Beenden des Prozesses kann Jobs verlieren oder alte Jobs erneut abspielen, und **mehrere Prozesse dürfen niemals dasselbe Zustandsverzeichnis teilen**. Innerhalb eines Prozesses teilen sich zwei `memory`-Konfigurationen, die auf dieselbe Zustandsdatei für einmalige Jobs verweisen, einen Executor und werfen einen Fehler, wenn sich ihre `concurrency` oder `attempts` unterscheiden.

### Multi-Instanz-Deployment: Wechsel zum Enterprise-Redis-Backend

> [!NOTE]
> Das Redis-Ausführungsbackend wird vom Enterprise-Plugin `@nocobase/app-plugin-jobs-redis` bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht; Enterprise-Vorlagen installieren es vorab, ohne es zu aktivieren. Vor der Nutzung müssen Sie `@nocobase/app-plugin-jobs-redis/server` daher explizit in `server/plugins.ts` auf jeder Producer- und Consumer-Instanz registrieren.

Schalten Sie nach dem Registrieren des Plugins das Standard-Backend in `config.yml` auf `redis` um:

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **Kein stiller Fallback**: Die Auswahl von `adapter: redis` ohne registriertes Redis-Plugin wirft `JobsBackendNotRegisteredError` und fällt niemals still auf `memory` zurück.
- **Betriebsanforderungen an Redis**: Aktivieren Sie Persistenz und setzen Sie `maxmemory-policy noeviction`. Eine Verbindung zu Redis Cluster wird nicht empfohlen (falls erforderlich, nehmen Sie einen `{hash-tag}` in `namespace` auf). `removeOnComplete` steht standardmäßig auf `{ count: 1000 }` und `removeOnFail` auf `{ age: 604800 }` (7 Tage in Sekunden).

## Unit-Tests

Rufen Sie in Unit-Tests den synchronen Helfer `createTestJobExecutorService()` aus `@nocobase/jobs/testing` auf, um einen Test-Service mit isoliertem temporärem Verzeichnis ohne vollständigen Anwendungsstart zu erzeugen. Beim Testen wiederkehrender Jobs rufen Sie `schedule.triggerNow()` auf und warten vor den Assertions über `schedule.subscribe(...)` auf das Ereignis `ScheduleEnd`:

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('führt einen geplanten Job über triggerNow aus', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  await done;

  expect(runs).toBe(1);
});
```

Konkurrierender Multi-Instanz-Konsum und Failover-Wiederherstellung müssen gegen eine echte Redis-Umgebung mit `@nocobase/app-plugin-jobs-redis` verifiziert werden (siehe [Testen](../testing.md)).

## Weiterführende Dokumentation

- [Scheduler](scheduler.md): Admin-Oberfläche für Zeitpläne, verteilte Überlappungs-Leases, Ausführungsverlauf und Online-Konfiguration
- [Queues](queues.md): Aufgaben-Queues mit Verzögerungen, Prioritäten, Deduplizierung und globalem Rate Limiting
- [Message Broker](message-broker.md): Modulübergreifende asynchrone Ereignisse auf Basis von transaktionaler Outbox und idempotenter Inbox
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Testen](../testing.md): Isolierte Testumgebungen und Aufbau von Integrationstests
