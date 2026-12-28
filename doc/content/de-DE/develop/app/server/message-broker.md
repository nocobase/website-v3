---
title: "Message Broker"
metaDescription: "Schritt-für-Schritt-Anleitung für @nocobase/message-broker und @nocobase/app-plugin-message-broker in NocoBase 3: transaktionale Outbox und idempotente Inbox, Schema-Validierung und Settlement-Steuerung, Multi-Instanz-Relay mit Parallelitätssperre, Konfigurationsbindungen sowie Enterprise-RabbitMQ-Integration."
---

Verwenden Sie den Message Broker von NocoBase 3 (`@nocobase/message-broker`), sobald Ihre Anwendung eines der beiden folgenden Szenarien abdecken muss:

- **Transaktionskonsistente Domänenereignisse**: Schreibvorgänge auf Geschäftsdaten und das Veröffentlichen von Ereignissen müssen atomar committen – bei einem Rollback der Transaktion wird nichts ausgesendet, und nach einem Commit geht kein Ereignis verloren.
- **Unabhängiger Konsum durch mehrere nachgelagerte Module**: Mehrere Module reagieren auf dasselbe Ereignis mit jeweils eigenen Wiederholungen, Dead-Letter-Behandlung und idempotenter Deduplizierung, ohne einander zu blockieren.

Die Standardvorlage registriert bereits `MessageBrokerServiceProvider` in `server/app.ts`, installiert und aktiviert `@nocobase/app-plugin-message-broker` vorab (stellt die Outbox- und Inbox-Tabellen sowie das Relay bereit) und konfiguriert in `server/config/message-broker.ts` ein sofort einsatzbereites In-Process-`inMemory`-Backend.

> [!TIP]
> Wenn Sie lediglich geöffnete Browser-Seiten aktualisieren möchten, siehe [Realtime](realtime.md). Für einmalige Hintergrundjobs oder wiederkehrende Zeitpläne siehe [Hintergrundjobs](jobs.md). Für Aufgaben-Queues mit verzögerter Zustellung, Prioritäten oder globalem Rate Limiting siehe [Queues](queues.md).

## Kernkomponenten und Zuständigkeiten

| Komponente | Edition und Standardstatus | Zuständigkeiten |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (in der Standardvorlage registriert) | Kernservice (`messageBrokerServiceToken`), integriertes `inMemory`-Backend, Codecs, Fähigkeitsprüfungen und Vertrags-Testsuite |
| `@nocobase/app-plugin-message-broker` | Community (standardmäßig vorinstalliert und aktiviert) | Migrationen für `messageBrokerOutbox` und `messageBrokerInbox`, `OutboxRelay` (`messageBrokerOutboxRelayToken`) und geplante Bereinigung |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise (in der Enterprise-Vorlage vorinstalliert; muss vor dem Aktivieren explizit registriert werden) | `amqplib`-basierter RabbitMQ-Adapter (`adapter: 'rabbitmq'`), Prüfung vorab eingerichteter Topologien, verzögerte Wiederholungen und Dead-Letter-Routing |

Geschäftscode referenziert ausschließlich **logische Publisher-Namen** und **logische Subscription-Namen** (entsprechend `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`), während die Konfiguration sie auf konkrete Backends und physische Queues oder Exchanges abbildet.

## Schnellstart: Transaktionale Outbox und idempotente Inbox

Am Beispiel eines Ablaufs von der Auftragserfassung (`orderEvents`) zur Versand-Erstellung (`orderShipments`) zeigt das folgende Beispiel den vollständigen Outbox-+Inbox-Kreislauf in zwei Schritten.

### Schritt 1: Ereignisse innerhalb einer Geschäftstransaktion veröffentlichen (Outbox)

Übergeben Sie `{ transaction }` der Standard-Datenbankverbindung an `publish()`, damit Schreibvorgänge in Geschäftstabellen und der Outbox-Eintrag atomar in derselben Datenbanktransaktion committen:

```ts
// Innerhalb eines Geschäftsservices oder Route-Handlers
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Drei wichtige Rahmenbedingungen für transaktionales Veröffentlichen:

- **Muss eine Transaktion auf der Standardverbindung nutzen**: Das Übergeben einer Nicht-Transaktionsverbindung oder einer Nicht-Standard-Datenbankverbindung wird sofort abgewiesen. Sowohl transaktionales Veröffentlichen als auch `inbox: true` schlagen fehl, wenn `@nocobase/app-plugin-message-broker` nicht aktiviert ist.
- **Limit von `65.535` Bytes für den Nachrichtenrumpf**: Persistierte Outbox-Payloads sind strikt begrenzt (entspricht einheitlich über alle Dialekte dem MySQL-`BLOB`-Limit; Überschreitungen werfen synchron einen `RangeError`). Übergeben Sie bei großen Objekten nur fachliche IDs.
- **Asynchrones Relay nach Commit**: Transaktionales Veröffentlichen liefert `{ messageId, deferred: true }` und weckt das Relay asynchron über `afterCommit`, ohne die Geschäftstransaktion zu blockieren. Direktes `publish()` ohne `{ transaction }` darf erst aufgerufen werden, wenn die Anwendung bereit ist (`10.000` ms Timeout), und eignet sich nur, wenn keine Datenbank-Atomarität erforderlich ist.

### Schritt 2: Idempotent mit Inbox in einem Provider konsumieren

Registrieren Sie Abonnements in `ServiceProvider.boot()`, aktivieren Sie `inbox: true`, validieren Sie Payloads mit einem Standard-Schema-Validator wie Zod und warten Sie in `shutdown()` auf die Abmeldefunktion:

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> Auf dem Standard-`inMemory`-Backend bindet das Framework Publisher und Subscription implizit aneinander, wenn beide denselben Namen tragen (z. B. beide `'orderEvents'`). Abonnieren wie oben gezeigt eine oder mehrere Subscriptions (`'orderShipments'`, `'customerOrderStats'`) ein gemeinsames Topic `'orderEvents'`, deklarieren Sie `topic: orderEvents` in `config.yml` (siehe den Konfigurationsabschnitt unten).

Drei zentrale Regeln beim Einsatz von `inbox: true`:

- **Automatische Deduplizierung innerhalb der Transaktion**: Das Framework startet eine Transaktion auf der Standardverbindung und fügt zuerst `(subscription, messageId, processedAt)` in `messageBrokerInbox` ein. Ausschließlich ein Unique-Constraint-Konflikt bei diesem Insert bestätigt die Nachricht sofort und überspringt den Handler (ein Unique-Konflikt auf Geschäftstabellen im Handler wird weiterhin als wiederholbarer Fehler behandelt).
- **Alle Datenbankzugriffe müssen `context.transaction` nutzen**: Jeder Lese- und Schreibzugriff innerhalb des Consume-Handlers muss über `context.transaction` laufen; andernfalls geht die Atomarität verloren und SQLite gerät in einen Deadlock. Die Rückgabe von `retry()` oder `reject()` aus einem `inbox`-Handler rollt die Transaktion zurück und macht Geschäftsschreibvorgänge sowie den Inbox-Eintrag gemeinsam rückgängig.
- **Externe Nebeneffekte benötigen weiterhin Idempotenzschlüssel**: Die Inbox schützt ausschließlich die Datenbanktransaktion der eigenen Anwendung. Übergeben Sie beim Aufruf externer HTTP-APIs oder beim E-Mail-Versand weiterhin `message.messageId` als externen Idempotenzschlüssel.

## Konsumsemantik, Relay-Mechanik und asynchrone Zusammenarbeit

### Codecs, Schema-Validierung und Settlement-Steuerung

- **Codecs und Validierung**: Standardmäßig wird `jsonCodec` verwendet; übergeben Sie `rawCodec` (`Buffer`) oder einen eigenen `Codec` für rohe Binär-Payloads. Jede Subscription darf nur genau eine `{ codec, schema, inbox }`-Kombination und genau einen Handler binden; ein erneuter Abruf derselben Subscription mit abweichenden Optionen wirft einen Fehler. **Sowohl Codec-Dekodierungsfehler als auch Schema-Validierungsfehler wandern direkt nach `deadLetter`, ohne den Handler aufzurufen oder zu wiederholen.** Nachrichten-`headers` erlauben ausschließlich String-Werte.
- **Explizite Settlement-Ergebnisse**: Eine normale Rückkehr bestätigt (`ack()`), ein Fehler wiederholt bis zu `maxAttempts`, oder Sie geben explizite Settlement-Helfer aus `@nocobase/message-broker` zurück:
  - `ack()`: Abschluss bestätigen;
  - `retry({ delay })`: Wiederholung anfordern (`delay > 0` erfordert die Backend-Fähigkeit `delayedRetry`; fehlt sie, wird zur Laufzeit direkt nach `deadLetter` geleitet);
  - `reject(reason)`: ohne Wiederholung direkt in die Dead-Letter-Queue leiten.
- **Fähigkeitsprüfungen beim Start und Shutdown-Schutz**: Während `setup()` prüft der Broker die Anforderungen jeder Subscription gegen die Fähigkeitsmatrix des Backends (`deadLetter` ist zwingend, `concurrency > 1` erfordert `perMessageAck`, `retryDelay > 0` erfordert `delayedRetry` und `ordered: true` erfordert `orderedByKey`; nicht erfüllte Anforderungen werfen `UnsupportedCapabilityError`). Sobald der Shutdown `context.signal` abbricht, führt ein geworfener Fehler oder `retry()` sofort eine Wiederholung mit `delay: 0` aus (selbst wenn `maxAttempts` erreicht ist), damit durch das Herunterfahren unterbrochene Nachrichten nicht fälschlich im Dead Letter landen.

### Outbox-Relay und Multi-Instanz-Parallelitätssperren

- **Multi-Instanz-Parallelitätssperre**: Das Relay jeder Instanz prüft zunächst mit einer einzelnen indizierten Abfrage, ob fällige Einträge vorliegen. Besteht Arbeit, fordert es über [Parallelitätssperren](concurrency.md) eine nicht blockierende `tryRun(..., 0)`-Sperre auf `message-broker:outbox` an und verarbeitet pro Batch bis zu `100` Zeilen in der Reihenfolge `id ASC`. Eine gemeinsame Redis-Parallelitätssperre verhindert doppelte Relay-Durchläufe über Instanzen hinweg; ohne sie fangen stabile `messageId`-Werte und die `inbox` doppelte Zustellungen auf.
- **Unbegrenztes exponentielles Backoff und rundenweise Zurückstellung gleicher Schlüssel**: Fehlgeschlagene Relay-Versuche wiederholen mit exponentiellem Backoff (`2s, 4s, 8s...`, gedeckelt bei **5 Minuten**) und **unbegrenzten Versuchen**, sodass festgeschriebene Datensätze niemals verworfen werden (`lastError` wird auf `1024` Zeichen gekürzt). Innerhalb einer Durchlaufsrunde stellt ein Fehler bei einem `key` nachfolgende Zeilen mit demselben `(publisher, key)` für diese Runde zurück, doch **eine strikte globale Reihenfolge über Runden hinweg ist nicht garantiert**.
- **Geplante Bereinigung und Grenzen von `inMemory`**: Das Relay bereinigt abgelaufene Zeilen in `messageBrokerOutbox` und `messageBrokerInbox` einmal pro Stunde unter der Sperre. Beachten Sie, dass das `inMemory`-Backend nach der Bestätigung im Arbeitsspeicher keine Persistenz besitzt; ein Prozessende verliert daher noch nicht konsumierte Nachrichten – wechseln Sie im Produktivbetrieb auf einen persistenten Message Broker.

### Zeitaufwendige Arbeit an Queues oder Hintergrundjobs übergeben

Nachrichten-Consumer sollten nicht über längere Zeit blockieren. Übergeben Sie schwere Arbeit an [Queues](queues.md) oder [Hintergrundjobs](jobs.md) und deduplizieren Sie anhand von `message.messageId`:

- **Übergabe an [Queues](queues.md)**: Leiten Sie über `jobIdProducer` eine gültige Job-ID aus `message.messageId` ab (z. B. `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``), um doppeltes Einreihen bei erneuter Zustellung zu verhindern;
- **Übergabe an [Hintergrundjobs](jobs.md)**: Deduplizieren Sie idempotent über einen eindeutigen Schlüssel auf der Ziel-Geschäftstabelle, der aus `message.messageId` abgeleitet ist.

## Produktionskonfiguration und Enterprise-RabbitMQ-Integration

### Logische Bindungen und Outbox-Einstellungen

Die Datei `server/config/message-broker.ts` der Standardvorlage nutzt `validateAppMessageBrokerConfig`, um ein striktes Root-Schema durchzusetzen (nur `default` und `backends` sind zulässig, und zwei Backends dürfen nicht denselben Publisher- oder Subscription-Namen deklarieren), mit dem Standardwert `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`. Deklarieren Sie explizite Topic-Zuordnungen, Parallelität und Wiederholungseinstellungen in `config.yml`:

```yaml
# Beispiel expliziter Subscription-Bindungen in config.yml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **Auflösung von Bindungen**: Ein Backend, das den Namen explizit deklariert, gewinnt. Andernfalls wird das Standard-Backend nur verwendet, wenn es implizite Bindungen unterstützt (nur `inMemory` setzt `implicitBindings === true`). Produktive Backends wie RabbitMQ verlangen stets eine explizite Deklaration jedes Publishers und jeder Subscription.
- **Dynamische Anforderungen nach dem Start (`lateBinding`)**: Ein neuer Name, auf den erst nach `setup()` erstmals zugegriffen wird, löst Live-Prüfungen für Fähigkeiten und Topologie aus. Fehlgeschlagene Prüfungen werden nicht gecacht; sobald der Betrieb die fehlenden Broker-Ressourcen bereitstellt, funktioniert der Zugriff ohne Neustart.

`@nocobase/app-plugin-message-broker` liest zusätzlich den Abschnitt `messageBrokerOutbox` zur Konfiguration von Relay-Polling und Aufbewahrungsfristen (alle Angaben ganzzahlige Millisekunden, ohne integrierte Umgebungsvariablen):

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # Polling-Intervall, Standard 5000 ms (1..2147483647)
  outboxRetention: 86400000 # Aufbewahrung gesendeter Outbox-Zeilen, Standard 1 Tag (0 löscht bei der nächsten Bereinigung)
  inboxRetention: 604800000 # Aufbewahrung der Inbox-Deduplizierungszeilen, Standard 7 Tage
```

> [!NOTE]
> Die Datei `server/config/index.ts` der Standardvorlage deklariert `messageBrokerOutbox` nicht explizit über `defineAppConfig`. Ein entsprechender Abschnitt in `config.yml` greift dennoch und wird vom Relay validiert, erscheint jedoch nicht in `pnpm nocobase config manifest`.

### Enterprise-RabbitMQ-Integration

> [!NOTE]
> Der RabbitMQ-Adapter wird vom Enterprise-Plugin `@nocobase/app-plugin-message-broker-rabbitmq` bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht; Enterprise-Vorlagen installieren es vorab, ohne es zu aktivieren. Vor dem Einsatz müssen Sie `@nocobase/app-plugin-message-broker-rabbitmq/server` explizit in `server/plugins.ts` registrieren und die Passwort-Umgebungsvariable in `server/config/message-broker.ts` mittels `rabbitmqPasswordEnvironment` (aus `@nocobase/app-plugin-message-broker-rabbitmq/config`) zuordnen.

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

Vier zentrale Grenzen für produktive RabbitMQ-Deployments:

- **Verbindungen und Prüfung vorab eingerichteter Topologien**: `connection` unterstützt getrennte Felder (`host` / `port` / `vhost` / `username` / `password` / `tls`, kombiniert mit `rabbitmqPasswordEnvironment`) oder eine Verbindungs-URL (`amqp://` / `amqps://`; TLS-Optionen sind nur bei `amqps:` zulässig). Alle Exchanges und Queues müssen vorab vom Betrieb angelegt sein; beim Start laufen passive `checkExchange`- / `checkQueue`-Prüfungen und blockieren den Start mit `MissingTopologyError`, falls etwas fehlt.
- **Fähigkeiten und die `maxAttempts`-Falle**: RabbitMQ bietet `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true` sowie **`orderedByKey: false`**. **Ohne eine `retry`-Route steht `maxAttempts` standardmäßig auf `1` (nur mit konfiguriertem `retry` liegt der Standard bei `3`), und ein `maxAttempts` größer als `1` ohne `retry` wirft einen `TypeError`**; das Konfigurieren von `retryDelay` ohne `retry` protokolliert eine Warnung und wird ignoriert.
- **Getrennte Queues und verzögerte Wiederholungen**: Die Eingangs-`queue`, `retry.queue` und `deadLetter.queue` müssen alle unterschiedlich sein. Verzögerte Wiederholungen werden über nachrichtenbezogenes AMQP-`expiration` mit Dead-Lettering zurück an die Eingangs-Queue umgesetzt (gemischte Verzögerungen in derselben Queue können Head-of-Line-TTL-Blockierungen verursachen).
- **Publisher Confirms und Dead-Letter-Fallback**: Publisher verwenden `ConfirmChannel` (`mandatory: true`, `persistent: true`, `9.000` ms Confirm-Timeout); nicht zustellbare Nachrichten lösen `basic.return` aus und lassen `publish()` fehlschlagen. Das Framework reserviert `x-nocobase-*`-Protokoll-Header. Fehlt eine `deadLetter`-Route, protokolliert der Start eine Warnung, und endgültige Fehler halten vor `nack(delivery, false, false)` nur eine geschwärzte Kategorie fest.

## Testhelfer und Vertrags-Testsuite

- **Das Relay in Integrationstests steuern**: Lösen Sie in isolierten Datenbanktests (siehe [Testen](../testing.md)) mit dem `inMemory`-Backend `messageBrokerOutboxRelayToken` aus `@nocobase/app-plugin-message-broker/server` auf und rufen Sie explizit `await relay.round()` und `await relay.idle()` auf, um die Outbox-Zustellung deterministisch voranzutreiben, ohne auf das 5-Sekunden-Polling-Intervall zu warten. Prüfen Sie Dead Letters mit `inMemory.deadLetters(subscription)` und den `outbox`- / `inbox`-Status mit `broker.describe()`.
- **Konformitätstests für eigene Adapter**: Wenn Sie einen Message-Broker-Adapter für Drittanbieter implementieren, führen Sie `defineMessageBrokerContract` aus `@nocobase/message-broker/contract` aus, um die vollständige Vertragskonformität zu überprüfen.

## Weiterführende Dokumentation

- [Parallelitätssperren](concurrency.md): Gemeinsame Sperren für Multi-Instanz-Outbox-Relays konfigurieren
- [Queues](queues.md): Queues mit verzögerter Zustellung, Prioritäten, Rate Limiting und Deduplizierung per `jobIdProducer`
- [Hintergrundjobs](jobs.md): Reguläre einmalige Hintergrundjobs und wiederkehrende Zeitpläne
- [Realtime](realtime.md): Leichtgewichtige Realtime-Push-Benachrichtigungen für aktive Browser
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Testen](../testing.md): Isolierte Datenbank-Testumgebungen und Organisation von Anwendungs-Integrationstests
