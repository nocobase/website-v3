---
title: Concurrency-Locks
metaDescription: "Verwenden Sie @nocobase/concurrency und concurrencyServiceToken auf dem NocoBase-3-Server: integrierter synchroner Executor, zeitbegrenztes Überspringen und manuelle Leases, Fallstricke bei Ressourcennamen mit hoher Kardinalität, config.yml-Einrichtung sowie verteilte Enterprise-Redis-Locks."
---

Wenn mehrere Anfragen oder Hintergrundjobs gleichzeitig auf dieselbe Geschäftsressource zugreifen können (etwa beim Händlerabgleich, bei einer idempotenten Synchronisation mit einem externen Zahlungs-Gateway oder bei der Führung eines Outbox-Relays), müssen Sie den kritischen Abschnitt für diesen Ressourcennamen serialisieren.

Die Standardvorlage von NocoBase 3 installiert und aktiviert `@nocobase/app-plugin-concurrency/server` bereits vorab in `server/plugins.ts` und vorkonfiguriert in `server/config/concurrency.ts` ein Einzelprozess-Backend vom Typ `mutex`. **Während der Entwicklung ist keine Konfiguration erforderlich: Lösen Sie `concurrencyServiceToken` auf und verwenden Sie den Dienst sofort.**

> [!TIP]
> Concurrency-Locks koordinieren ausschließlich den gegenseitigen Ausschluss kritischer Abschnitte auf Anwendungsebene; sie ersetzen weder Datenbanktransaktionen noch Unique-Constraints und bieten weder Rate-Limiting noch Semaphore. Für atomare Datenbankkonsistenz und optimistisches Sperren siehe [Transaktionen](../database/transactions.md). Für asynchrone Lastglättung oder instanzübergreifendes globales Rate-Limiting siehe [Queues](queues.md). Für Ereigniszustellung, die atomar an Datenbanktransaktionen gekoppelt ist, siehe [Message Broker](message-broker.md).

## Wann Concurrency-Locks sinnvoll sind

| Mechanismus | Was er löst | Typische Anwendungsfälle |
| --- | --- | --- |
| [Transaktionen](../database/transactions.md), Unique-Constraints und optimistisches Sperren | Garantiert Atomarität und Konsistenz bei tabellenübergreifenden Datenbankschreibvorgängen | Guthabenabbuchungen, Auftragsstatusübergänge, Verhindern von Unique-Key-Konflikten |
| **Concurrency-Locks (diese Seite)** | Serialisiert kritische Abschnitte auf Anwendungsebene für denselben logischen Ressourcennamen | Idempotente externe API-Synchronisation, Händlerabgleich, Einzelinstanz-Vorrecht für geplante Relays |
| [Cache](cache.md) `wrap()` | Bündelt gleichzeitige Ladevorgänge für denselben fehlenden Cache-Schlüssel innerhalb eines Prozesses | Vermeiden von Cache-Stampedes bei stark frequentierten Nachschlagetabellen und Konfigurationsabfragen |
| [Queues](queues.md) / [Hintergrundjobs](jobs.md) | Asynchrone Lastglättung, Wiederholungen, verzögerte Zustellung und instanzübergreifendes globales Rate-Limiting | Stapel-Exporte, asynchrone Benachrichtigungen, externe API-Aufrufe mit Ratenbegrenzung |

## Schnellstart: Kritische Abschnitte mit einem synchronen Executor serialisieren

Bevorzugen Sie für die meisten Szenarien `manager.createSynchronous(name, options?)`. Das Framework erwirbt den Lock automatisch und gibt ihn wieder frei, sobald der Callback abgeschlossen ist – so vermeiden Sie Lock-Lecks durch ein vergessenes `try / finally`.

### Option 1: Auf den Lock warten und automatisch freigeben (`run`)

Lösen Sie in einem Route-Handler oder einer Geschäftsservice-Methode `concurrencyServiceToken` auf, holen Sie den Standard-Manager und führen Sie den kritischen Abschnitt aus:

```ts
// In einem Route-Handler oder einer Geschäftsservice-Methode
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### Option 2: Zeitbegrenztes oder nicht-blockierendes Überspringen (`tryRun`, empfohlen für Endpoints)

`executor.run()` besitzt standardmäßig kein Warte-Timeout. Verwenden Sie bei externen HTTP-Anfragen `executor.tryRun(fn, timeoutMs, { signal? })`, um die Wartezeit zu begrenzen und einen unkontrollierten Stau von Anfragen zu verhindern:

```ts
// Maximal 500 ms warten; Ausführung überspringen, wenn der Lock nicht rechtzeitig erworben wird
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- Wenn `timeoutMs` weggelassen oder `0` übergeben wird, erfolgt ein **einziger nicht-blockierender Versuch** (mit sofortiger Rückgabe von `{ acquired: false }`, falls der Lock bereits belegt ist) – ideal für Hintergrund-Relays oder geplantes Polling. Die Übergabe einer positiven Ganzzahl (`1..2147483647` ms) wartet bis zu diesem Zeitfenster.

> [!IMPORTANT]
> **Lebenszyklus-Zeitpunkt**: Der frühe Aufruf von `resolve(concurrencyServiceToken)` in `ServiceProvider.register()`, `boot()` oder auf oberster Ebene einer Route-Factory ist sicher. **`concurrency.getManager()` darf jedoch erst aufgerufen werden, nachdem die Anwendung `start()` abgeschlossen hat** (innerhalb von HTTP-Route-Handlern, bei der Ausführung von Hintergrundjobs oder in `ServiceProvider.ready()`). Ein früherer Aufruf wirft `ConcurrentAcquireError`.

## Erweiterte Nutzung und Fallstricke

### Leases manuell verwalten (`createLock`)

Verwenden Sie `manager.createLock(name, options?)` nur dann, wenn der Lock-Besitz mehrere bedingte Schritte umspannt oder je nach Zwischenzustand vorzeitig freigegeben werden muss, und geben Sie das Lease stets innerhalb von `try / finally` frei:

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // Nicht-blockierender Versuch; gibt undefined zurück, falls nicht erworben
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

Innerhalb desselben Namespace konkurrieren `createLock` und `createSynchronous` um denselben Lock, sobald sie denselben Ressourcennamen `name` verwenden.

### Vier zentrale Entwicklungsgrenzen

1. **Verwenden Sie niemals unbegrenzte Zeichenketten mit hoher Kardinalität als Ressourcennamen**: Das integrierte Einzelprozess-Backend `mutex` speichert jeden gesehenen `name` bis zum Herunterfahren in einer `Map` im Arbeitsspeicher. Betten Sie niemals einmalige UUIDs, Zeitstempel oder anfragebezogene IDs in Lock-Namen ein (wie `order:req:${uuid}`); verwenden Sie stattdessen begrenzte, stabile Schlüssel wie Mandanten-, Händler-, Modul- oder feste Shard-Kennungen.
2. **`ttl` ist eine verlängerbare Lease-Laufzeit, kein Ausführungs-Timeout**: Die Rangfolge ist `options.ttl` > Backend-Konfiguration `ttl` > Standardwert `10000` ms. Das lokale `mutex`-Backend validiert `ttl` und ignoriert es anschließend. Das Enterprise-Redis-Backend verlängert das Lease automatisch, solange es gehalten wird; schlägt eine Verlängerung fehl, protokolliert es eine Warnung, ohne den laufenden Callback zwangsweise abzubrechen.
3. **`AbortSignal` bricht nur die Wartephase ab, und Fehler werden niemals als Lock-Konflikt getarnt**: Wird das Warten über `{ signal }` abgebrochen, wird `ConcurrentAbortError` geworfen; andere auf dieselbe Ressource wartende Aufrufe bleiben unberührt, und ein bereits im kritischen Abschnitt befindliches Lease wird nicht automatisch freigegeben. Zugrunde liegende Fehler wie Redis-Verbindungsabbrüche, Timeouts oder ein noch nicht gestarteter Dienst werden direkt geworfen, statt `{ acquired: false }` oder `undefined` zurückzugeben.
4. **Kurzreferenz der Standard-Fehlerklassen (alle aus `@nocobase/concurrency` exportiert)**:

| Fehlerklasse | Typische Auslöser |
| --- | --- |
| `ConcurrentConfigurationError` | Ungültige Konfigurationsstruktur oder Optionen, fehlender Backend-Name in `getManager(name)`, doppelter lokaler Namespace oder nicht registrierter Adapter |
| `ConcurrentAcquireError` | Aufruf von `getManager()`, bevor der Dienst `start()` abgeschlossen hat, zugrunde liegende Redis-Kommunikationsfehler oder Befehls-Timeouts |
| `ConcurrentAbortError` | Ausgelöstes `AbortSignal` während des Wartens oder Aufruf von `getManager()` / Lock-Erwerb nach Eintritt in `shutdown()` oder Schließen des Dienstes |
| `ConcurrentReleaseError` | Zugrunde liegende Freigabe bei manuellem `lease.release()` fehlgeschlagen (kann auf demselben `lease` wiederholt werden) |
| `ConcurrentCloseError` | Fehler beim Schließen zugrunde liegender Verbindungen oder Freigeben von Lock-Ressourcen beim Herunterfahren |

## Produktionskonfiguration und verteilte Enterprise-Redis-Locks

### Lokale Abstimmung und mehrere Namespaces (`config.yml`)

Die Datei `server/config/concurrency.ts` der Standardvorlage verwendet `defineConcurrencyConfig()`, um das Einzelprozess-Backend `memory` (`adapter: mutex`) vorzukonfigurieren, und unterstützt das Überschreiben des Standard-Backends über die Umgebungsvariable **`CONCURRENCY_DEFAULT`**. Der Wurzelabschnitt erlaubt strikt nur `default` und `backends`:

```yaml
# config.yml (im Stammverzeichnis der Anwendung)
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- Wird `namespace` weggelassen, gilt standardmäßig der Anwendungsname. Das Definieren mehrerer lokaler `mutex`-Backends in derselben Anwendung **erfordert unterschiedliche `namespace`-Werte**, und `adapter: mutex` verbietet die Angabe von `connection`.
- `getManager(name)` führt eine strikte Suche durch: Ein unbekannter Name oder `'default'` wirft sofort einen Fehler ohne stilles Fallback. Das Umschalten von `concurrency.default` im laufenden Betrieb wirkt sich nur auf nachfolgende Aufrufe von `getManager()` ohne Argument aus (und muss auf ein beim Start deklariertes Backend verweisen); Änderungen an `connection`, `namespace` oder `ttl` erfordern einen Neustart.
- Ein Einzelprozess-`mutex` wirkt nur innerhalb eines einzelnen Node.js-Prozesses (die Initialisierung außerhalb von Entwicklungsumgebungen protokolliert eine Warnung).

### Multi-Instanz-Deployments: Wechsel zum Enterprise-Redis-Backend

> [!NOTE]
> Das verteilte Redis-Lock-Backend wird durch das Enterprise-Plugin `@nocobase/app-plugin-concurrency-redis` bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht. Die Enterprise-Vorlage installiert es vorab, aktiviert es jedoch nicht; registrieren Sie es vor der Nutzung explizit in `server/plugins.ts` auf jeder Instanz, und **es muss nach `@nocobase/app-plugin-concurrency/server` aufgeführt werden**.

Schritt 1: Registrieren Sie das Plugin in `server/plugins.ts`:

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...weitere Plugins
  concurrencyRedis,
]);

export default serverPlugins;
```

Schritt 2: Konfigurieren Sie `adapter: redis` in `config.yml` im Stammverzeichnis der Anwendung und legen Sie es als Standard fest (YAML-Zeichenketten werden wörtlich übernommen und expandieren `${...}` nicht automatisch; injizieren Sie Passwörter und Zertifikate über geschützte Dateiberechtigungen, den Konfigurationsspeicher oder explizite Umgebungsvariablen-Zuordnungen):

```yaml
# config.yml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Vier zentrale Rahmenbedingungen beim Einsatz verteilter Redis-Locks in Produktion:

- **Dedizierte Standalone-Verbindung, Fail-Fast**: Jedes aktivierte Redis-Backend öffnet genau eine dedizierte Standalone-Verbindung mit deaktivierter Offline-Queue und deaktivierter automatischer Wiederverbindung. Nicht registrierte Adapter werfen sofort einen Fehler und fallen niemals still auf das lokale `mutex` zurück. **Redis Cluster, Sentinel und `url`-Verbindungszeichenketten werden nicht unterstützt.**
- **Strikte Validierung der Verbindungsfelder**: Zulässig sind ausschließlich `host` (Standard `'127.0.0.1'`), `port` (Standard `6379`), `db` (Standard `0`), `username`, `password`, `connectTimeout` / `commandTimeout` (Standard `1000` ms) sowie `tls` (`true` oder `{ servername?, ca?, cert?, key? }`, wobei Zertifikatsfelder automatisch geschwärzt werden und die Zertifikatsprüfung erzwungen wird).
- **Multi-App-Isolierung**: Konfigurationen, die denselben `namespace` innerhalb derselben Redis-`db` teilen, konkurrieren um dieselben Locks. Vergeben Sie unterschiedliche `namespace`-Werte, wenn mehrere Anwendungen denselben Redis-Server nutzen. Rufen Sie `concurrency.describe?.()` auf, um eine zugangsdatenfreie Backend-Statusübersicht zu lesen.
- **Keine Fencing-Tokens**: Wenn eine lange Prozesspause oder eine Netzwerkpartition zum Ablauf eines Leases führt, weist der nachgelagerte Speicher verzögerte Schreibvorgänge des abgelaufenen Lock-Inhabers nicht automatisch ab; Schreibpfade müssen daher weiterhin idempotent sein oder Datenbankversionen prüfen.

### Reihenfolge beim Herunterfahren und eigene Backends

- **Geschäftsprozesse vor den Locks beenden**: Beim Herunterfahren der Anwendung lehnt `ConcurrencyService.shutdown()` sofort neue Lock-Anforderungen ab, gibt bestätigte Leases frei und schließt Verbindungen, ohne auf den Abschluss laufender Callbacks zu warten. Geplante Aufgaben und Relay-Schleifen, die auf Concurrency-Locks angewiesen sind, müssen daher beendet werden, bevor der Concurrency-Dienst heruntergefahren wird.
- **Erweiterung um eigene Lock-Backends**: Um einen anderen verteilten Lock-Speicher anzubinden, rufen Sie in `ServiceProvider.register()` die Methode `concurrency.registerImplementation(adapter, implementation)` auf, um eine eigene Implementierung zu registrieren.

## Weiterführende Dokumentation

- [Transaktionen](../database/transactions.md): Grenzen von Datenbanktransaktionen, Unique-Constraints und optimistisches Sperren
- [Message Broker](message-broker.md): Instanzübergreifende Koordination von Outbox-Relays mithilfe von Concurrency-Locks
- [Cache](cache.md): Prozessinterne Bündelung gleichzeitiger Ladevorgänge und gemeinsam genutzter Enterprise-Redis-Cache
- [Konfiguration](configuration.md): Konfigurationsdateien, Schwärzung von Secrets und Umgebungsvariablen-Zuordnungen
- [Service-Tokens](../../reference/service-tokens.md): Kurzübersicht der Importpfade für Kern- und Plugin-Service-Tokens
- [Überblick über Cluster-Deployments](../../../manual/operations/cluster/overview.md): Enterprise-Cluster-Tauglichkeitsprüfungen und gemeinsam genutzte Infrastruktur
