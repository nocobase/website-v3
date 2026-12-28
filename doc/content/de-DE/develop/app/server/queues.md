---
title: "Queues"
metaDescription: "Schritt-für-Schritt-Anleitung für @nocobase/queue und queueServiceToken in NocoBase 3: Kanal-Konsum und -Veröffentlichung in zwei Schritten, Verzögerung, Priorität und Deduplizierung per jobIdProducer, Multi-Handler-Fan-out, Laufzeit-Rate-Limiting und Abbruch, Worker-Thread-Konsum sowie das Enterprise-Redis-Backend."
---

Wenn Ihr Workload mehr als einfache Hintergrundausführung erfordert – etwa **verzögerte Zustellung, Nachrichtenprioritäten, eigene Deduplizierungsschlüssel, instanzübergreifendes globales Rate Limiting oder den aktiven Abbruch laufender Aufgaben** –, nutzen Sie den integrierten Queue-Service von NocoBase 3 (`@nocobase/queue` und `@nocobase/app-server/queue`).

Die Standardvorlage registriert bereits `QueueServiceProvider` (stellt `queueServiceToken` bereit) in `server/app.ts` und konfiguriert in `server/config/queue.ts` ein sofort einsatzbereites Einzelprozess-`inMemory`-Backend vor. **Während der Entwicklung ist keine zusätzliche Konfiguration nötig: Schreiben Sie Ihre Consumer und Publisher und führen Sie sie sofort aus.**

> [!TIP]
> Bevorzugen Sie für reguläre einmalige Hintergrundjobs und wiederkehrende Zeitpläne [Hintergrundjobs](jobs.md). Für asynchrone Ereignisse, die atomar mit Geschäftsdatenbanktransaktionen committen müssen (Outbox / Inbox), siehe [Message Broker](message-broker.md).

## Wann Queues die richtige Wahl sind

| Funktion | [Hintergrundjobs](jobs.md) (`@nocobase/jobs`) | Queues (`@nocobase/queue`, diese Seite) |
| --- | --- | --- |
| Verzögerte Zustellung (`delay`) und Nachrichtenpriorität (`priority`) | Nicht unterstützt | Unterstützt |
| Eigene Deduplizierung per `jobIdProducer` und Stapelveröffentlichung (`publishMany`) | Nicht unterstützt | Unterstützt |
| Instanzübergreifendes globales Rate Limiting (`rateLimit`) sowie `configure` / `drain` zur Laufzeit | Nicht unterstützt | Unterstützt |
| Aktiver Abbruch laufender Jobs (`cancelJob` / `cancelAllJobs`) | Nicht unterstützt | Unterstützt |
| Paralleles Multi-Handler-Fan-out nach Kanal (`withChannel`) innerhalb einer konsumierenden Instanz | Nicht unterstützt | Unterstützt |
| Transaktionale Ereignisveröffentlichung und idempotente Konsum-Deduplizierung | Siehe [Message Broker](message-broker.md) | Siehe [Message Broker](message-broker.md) |

## Schnellstart: Konsumieren und Veröffentlichen

In NocoBase 3 sind Queues um einen **logischen Queue-Namen (`queue`) und einen Nachrichtenkanal (`channel`)** herum organisiert. Consumer müssen vor Abschluss des Anwendungsstarts registriert werden (`ServiceProvider.boot()`), und Geschäftscode veröffentlicht Nachrichten, sobald die Anwendung bereit ist.

### Schritt 1: Einen Consumer in einem Provider registrieren

Lösen Sie in `ServiceProvider.boot()` (bevor `QueueServiceProvider.start()` `setup()` ausführt) `queueServiceToken` auf, filtern Sie mit `withChannel()` nach Kanal, um einen Consume-Handler zu registrieren, und warten Sie in `shutdown()` auf die Abmeldefunktion:

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **Rufen Sie niemals `await unregister()` innerhalb eines Consume-Handlers auf**: `unregister()` wartet auf den Abschluss aller laufenden Handler, sodass ein Selbstaufruf einen dauerhaften Deadlock verursacht. Sobald der letzte Handler einer Queue abgemeldet wird, pausiert der lokale Konsum automatisch.

### Schritt 2: Nachrichten in Routen oder Services veröffentlichen

Sobald `QueueServiceProvider.start()` die Initialisierung abgeschlossen hat, rufen Sie `producer.publish()` oder `publishMany()` in Route-Handlern oder Geschäftsservices auf:

```ts
// Innerhalb eines Route-Handlers oder Geschäftsservices
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Einzelveröffentlichung (unterstützt delay, priority und eigenen jobIdProducer zur Deduplizierung)
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// Stapelveröffentlichung (validiert Serialisierung und Optionen aller Einträge vor dem gemeinsamen Schreiben)
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **Eigene Job-IDs werden ausschließlich über `jobIdProducer` festgelegt**: `PublishOptions` erzwingt eine strikte Allowlist-Validierung und besitzt kein Feld `jobId`; die Übergabe eines nicht deklarierten Felds wirft zur Laufzeit einen `TypeError`.
- **Dauerhafte Backend-Schlüsselbindung**: Der erste Aufruf von `producer`, `consumer` oder `manager(queue, configKey?)` bindet diesen logischen Queue-Namen dauerhaft an den aufgelösten Backend-Konfigurationsschlüssel. Nachfolgende Aufrufe für dieselbe Queue mit einem `configKey`, der auf ein anderes Backend auflöst, werfen sofort einen Fehler.

## Kernsemantik und Laufzeitsteuerung

### Konsumsemantik, Priorität und Grenzen der Deduplizierung

- **Konkurrierend über Instanzen hinweg, lokal paralleles Fan-out**: In einem Cluster übernimmt genau **eine** Instanz jede Nachricht. Diese Instanz ruft alle an der Queue registrierten Handler parallel auf (jeder erhält eine eigene deserialisierte Kopie der Nachricht). Wirft auch nur ein Handler einen Fehler, schlägt der gesamte Job fehl und **bei einer Wiederholung laufen alle Handler erneut**. Überspringen alle Handler den Kanal per `withChannel`, gilt der Job als abgeschlossen.
- **Fallstrick bei der Prioritätsreihenfolge**: Analog zu BullMQ **laufen Jobs ohne Priorität (`priority: 0` oder weggelassen) zuerst**, gefolgt von priorisierten Jobs in aufsteigender Reihenfolge `1..2097151` (kleinere Zahlen besitzen höhere Priorität).
- **Regeln für eigene `jobId`-Werte**: `jobIdProducer` muss einen nicht-leeren String liefern, **darf kein rein numerischer String sein** (wie `'123'`) und **darf `:` nur enthalten, wenn genau 3 durch Doppelpunkt getrennte Segmente vorliegen**. Die Deduplizierung greift nur, solange der Job wartend, verzögert, aktiv oder in der Historie abgeschlossener/fehlgeschlagener Jobs erhalten bleibt (`inMemory` bewahrt die Historie nicht über Neustarts hinweg).
- **Serialisierung und 10-Sekunden-Veröffentlichungsbudget**: Ein Top-Level-`undefined` als Nachricht wird zu `{}`, `Date` wird in einen ISO-String umgewandelt und `BigInt` oder zyklische Referenzen werfen Fehler. Jede Veröffentlichung hat ein festes Budget von **10 Sekunden** (inklusive Lazy-Öffnen der Queue); ein Timeout-Fehler garantiert nicht, dass die Nachricht nicht persistiert wurde. Auf Redis nutzt `publishMany` eine Pipeline, die bei Netzwerkfehlern teilweise schreiben kann; kombinieren Sie Batch-Wiederholungen daher mit einem stabilen `jobIdProducer`.

### Dynamische Konfiguration, Leeren, Abbruch und geordnetes Herunterfahren

Verwalten Sie eine Queue zur Laufzeit über `const manager = queue.manager('order-sync')`:

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**: Passt Laufzeitparameter dynamisch an. Beachten Sie, dass ausschließlich **`rateLimit` global über alle Instanzen hinweg wirkt** (übergeben Sie `null`, um ein gespeichertes Rate Limit zu entfernen); alle anderen Optionen gelten nur für die aktuelle Instanz.
- **`await manager.drain({ delayed?: boolean })`**: Löscht wartende (und optional verzögerte) Jobs in der physischen Queue und wirkt sich auf alle Instanzen aus, die diese physische Queue teilen.
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`** (**synchrone Methoden, kein `await`**): Sendet Abbruchsignale ausschließlich an Jobs, die **aktuell auf dieser Instanz laufen**; `cancelJob` liefert ein `boolean`, ob ein laufender Job gefunden wurde. Abgebrochene Jobs schlagen mit `UnrecoverableError` fehl und werden nicht wiederholt – selbst wenn der Handler `signal` ignoriert und normal zurückkehrt.
- **Geordnetes Herunterfahren und erneutes Einreihen bei Unterbrechung**: Nachdem keine neuen Jobs mehr angenommen werden, wartet `queueService.shutdown()` auf laufende Jobs (bis zu `shutdownTimeoutMs`, Standard 30 Sekunden; laufende Jobs dürfen in diesem Fenster noch `publish` aufrufen). Nach Ablauf des Timeouts sendet es eine Shutdown-Unterbrechung und wartet `cancellationGraceMs` (Standard 5 Sekunden). Durch Shutdown-Unterbrechung abgebrochene Jobs kehren in die Warteschlange zurück, **ohne `attempts` zu verbrauchen**; ignoriert ein Handler das Signal über die Karenzzeit hinaus, wird `shutdown()` mit einem Fehler abgelehnt.

## Fortgeschritten: Konsum in Worker-Threads

Enthält die Konsumlogik CPU-intensive Arbeit, verwenden Sie `queue.createWorker(entry, options?)`, um synchron einen `ConsumeHandler` zu erzeugen, der in einem Node.js-Worker-Thread läuft:

```ts
// server/workers/export-order.ts (Modulmodus, Default-Export WorkerConsumeHandler)
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// In Provider.boot() registrieren (nur import type verwenden, um Nebeneffekte im Hauptthread zu vermeiden)
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- Neben dem Modulmodus wird auch der native Modus `{ mode: 'native', workerOptions }` unterstützt (in Kombination mit `defineWorker`; bei Übergabe von `transferList` muss `workerOptions` eine Funktion sein, die pro Ausführung Optionen liefert), inklusive bidirektionalem RPC über `createWorkerRpc` aus `@nocobase/worker-thread`.
- Nach Ablauf der Shutdown- oder Abbruch-Karenzzeit beendet `createWorker` den Worker-Thread direkt. Bedenken Sie, dass eine hohe `concurrency` die Anzahl der Worker-Threads mit der Anzahl der Parallelitätsslots multipliziert.

## Produktionskonfiguration: Feinabstimmung und das Enterprise-Redis-Backend

### Lokale Parallelität und Wiederholungen abstimmen (config.yml)

Wie bei `jobs` erlaubt die Wurzel der `queue`-Konfiguration ausschließlich `default` und `backends` (veraltete flache Top-Level-Schlüssel werden durch `validateAppQueueConfig` abgelehnt, und es gibt keine integrierten `QUEUE_*`-Umgebungsvariablen). **Besonders beachten: Der integrierte Speicheradapter für Queues heißt in camelCase `inMemory`** (nicht `memory`).

Die Datei `server/config/queue.ts` der Standardvorlage konfiguriert nur das Einzelprozess-`inMemory`-Backend vor (Standard `persistence.path: storage/queue`, Standard für `concurrency` und `attempts` jeweils `1`). Überschreiben Sie Parallelität, Wiederholungen oder Backoff bei Bedarf in `config.yml`:

```yaml
# Beispielhafte Feinabstimmung in config.yml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

Vollständige Backend-Optionen und Prioritätsreihenfolge (Optionen pro Veröffentlichung > `manager.configure()` > Backend-Konfiguration > Standardwerte):

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `adapter` | Erforderlich | `'inMemory'` (integriert) oder `'redis'` (Enterprise-Plugin) |
| `namespace` | `appName` | Physischer Namespace (nicht leer, keine Steuerzeichen, maximal 256 UTF-8-Bytes) |
| `concurrency` | `1` | Parallelität pro Instanz und Queue (positive Ganzzahl) |
| `rateLimit` | Keine | `{ max, duration }` (Millisekunden, instanzübergreifendes globales Rate Limit); `null` übergeben, um ein gespeichertes Limit zu löschen |
| `attempts` | `1` | Maximale Versuche bei Fehlern (inklusive Erstlauf) |
| `backoff` | Keine | Millisekunden oder `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (nur integrierte BullMQ-Strategien) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | Aufbewahrungsrichtlinie für abgeschlossene und fehlgeschlagene Historie (`age` in Sekunden) |
| `jobIdProducer` | Keine | Reine Code-Konfiguration: `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | Nur für `inMemory` (die Übergabe bei anderen Adaptern wirft einen Fehler) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Zeitbudgets für Start, Shutdown-Wartezeit und Karenzzeit bei erzwungener Unterbrechung (Millisekunden) |

Das integrierte `inMemory` verbietet `connection` und `queueBackend`. Seine Zustandsdatei wird nur beim sauberen Herunterfahren nach `<persistence.path>/queue.<base64url>.state.json` geschrieben; Abstürze verlieren ungespeicherte Änderungen – setzen Sie es daher ausschließlich für Einzelprozess-Entwicklung und Tests ein.

### Multi-Instanz-Deployment: Wechsel zum Enterprise-Redis-Backend

> [!NOTE]
> Das Redis-Queue-Backend wird vom Enterprise-Plugin `@nocobase/app-plugin-queue-redis` (auf Basis von BullMQ) bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht; Enterprise-Vorlagen installieren es vorab, ohne es zu aktivieren. Vor der Nutzung müssen Sie `@nocobase/app-plugin-queue-redis/server` daher explizit in `server/plugins.ts` auf jeder Instanz registrieren.

Schalten Sie nach dem Registrieren des Plugins das Standard-Backend in `config.yml` auf `redis` um:

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **Kein stiller Fallback**: Die Auswahl eines nicht registrierten Adapters wirft beim Start direkt einen Fehler und fällt niemals still auf `inMemory` zurück. `setup()` validiert alle Backend-Konfigurationen, deren Adapter registriert sind.
- **Betriebsanforderungen an Redis**: Aktivieren Sie Persistenz und `maxmemory-policy noeviction`. **Redis Cluster und ioredis-`keyPrefix` werden nicht unterstützt.** Um eine eigene BullMQ-`BackendFactory` bereitzustellen, registrieren Sie `new RedisQueueImplementation({ custom: factory })` in einem anwendungseigenen Provider und wählen es über `queueBackend` aus.

> [!NOTE]
> **Hinweis zur Migration veralteter Plugin-Deklarationen**: Die veraltete Deklaration `defineServerPlugin({ queue: { jobs } })` ist abgekündigt und wird zur Laufzeit ignoriert (der Start protokolliert eine Warnung, und `pnpm nocobase plugin inspect` meldet `SERVER_QUEUE_JOBS_DEPRECATED`). Registrieren Sie Queue-Consumer über `queueServiceToken` in `ServiceProvider.boot()` oder verlagern Sie Standardaufgaben zu [Hintergrundjobs](jobs.md).

## Weiterführende Dokumentation

- [Hintergrundjobs](jobs.md): Reguläre einmalige Hintergrundjobs, wiederkehrende Schedule-Executoren und Worker-Threads
- [Message Broker](message-broker.md): Modulübergreifende asynchrone Ereignisse auf Basis von transaktionaler Outbox und idempotenter Inbox
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Testen](../testing.md): Isolierte Testumgebungen, Einzelknoten-Queue-Tests und Multi-Instanz-Redis-Integrationstests
