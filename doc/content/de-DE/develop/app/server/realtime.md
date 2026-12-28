---
title: Realtime
metaDescription: "Schritt-für-Schritt-Anleitung zu @nocobase/realtime und realtimeServiceToken auf dem NocoBase-3-Server: Topics deklarieren und nach dem Transaktions-Commit in zwei Schritten veröffentlichen, dynamische Ressourcen-Nachautorisierung und Sitzungstrennung durchsetzen, Nginx-Proxys stabil halten sowie config.yml-Limits und instanzübergreifendes Enterprise-Redis-Broadcasting konfigurieren."
---

Wenn sich Backend-Daten ändern und geöffnete Browserseiten zeitnah aktualisiert werden sollen, verwenden Sie `@nocobase/realtime`, um ein leichtgewichtiges Invalidierungssignal (oder einen austauschbaren Snapshot) an abonnierte Verbindungen zu pushen, sodass das Frontend die aktuellen Daten über autorisierte HTTP-Endpoints neu abruft.

Sofern `options.websocket` nicht benutzerdefiniert überschrieben wurde, verdrahtet die Standardvorlage automatisch `RealtimeProvider` (mit integriertem Einzelprozess-Broker `inMemory`) sowie den Upgrade-Endpoint `/ws`. **Während der Entwicklung ist keine Konfiguration erforderlich: Lösen Sie `realtimeServiceToken` auf und verwenden Sie den Dienst sofort.**

> [!TIP]
> Realtime-Nachrichten sind bewusst **Server-zu-Client, Best-Effort und nicht persistent**. Legen Sie niemals sensible Felder oder vollständige Domänenaggregate in Push-Payloads ab. Für dauerhafte Domänenereignisse, die atomar an Datenbanktransaktionen gebunden sind, siehe [Message Broker](message-broker.md); für asynchrone Ausführung oder wiederkehrende Zeitpläne siehe [Hintergrundjobs](jobs.md) und [Queues](queues.md); für Browser-Abonnements und gedrosseltes Nachladen siehe [Realtime-Abonnements](../client/realtime.md).

## Schnellstart: Push-Kreislauf in zwei Schritten aufbauen

In NocoBase 3 können Clients keine undeklarierten Topics abonnieren und dürfen keine `publish`-Frames senden (das Protokoll weist diese mit `PUBLISH_FORBIDDEN` ab). Auf dem Server genügen zwei Schritte für den vollständigen Ablauf.

### Schritt 1: Topics in `ServiceProvider.boot()` deklarieren

Lösen Sie `realtimeServiceToken` aus `@nocobase/app-server/realtime` auf, deklarieren Sie Ihre Topics in `boot()` der Anwendung und schließen Sie deren Handles in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // Broadcast-Topic: liefert publish(payload) und stellt an alle autorisierten Abonnenten dieses Topics zu
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // Benutzerbezogenes Topic: erfordert einen authentifizierten Principal und liefert publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **Namens- und Konfliktregeln**: Ein Topic-Name muss mit einem Kleinbuchstaben beginnen, darf höchstens 128 Zeichen lang sein und ausschließlich Kleinbuchstaben, Ziffern, Doppelpunkte `:` und Bindestriche `-` enthalten (`/^[a-z][a-z0-9:-]{0,127}$/`; Großbuchstaben oder Unterstriche werfen `INVALID_TOPIC`). Jede Musterüberschneidung mit einem bestehenden Topic oder einer Topic-Familie wirft `TOPIC_ALREADY_REGISTERED`.
- **Handles schließen**: Der Aufruf von `close()` hebt die Registrierung der Definition auf und sendet einen `unsubscribed`-Frame an aktive Abonnenten. Nachfolgende Veröffentlichungen über dieses Handle werfen `TOPIC_CLOSED`.

### Schritt 2: Signale nach dem Commit der Datenbanktransaktion veröffentlichen

Realtime-Aktualisierungssignale müssen **nach** dem Commit der Datenbanktransaktion gesendet werden. Andernfalls lesen sofort nachladende Browser möglicherweise veraltete, noch nicht committete Daten oder lösen nach einem Rollback unnötige Aktualisierungen aus.

Veröffentlichen Sie innerhalb des `tx.afterCommit(...)`-Callbacks der Transaktionsverbindung und fangen Sie Broker-Fehler im Callback ab, damit ein fehlgeschlagener Hilfs-Push niemals den bereits committeten Geschäftsvorgang beeinträchtigt:

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

Beachten Sie beim Veröffentlichen drei Grenzen:

1. **Verwenden Sie `afterCommit` nur auf einer Transaktionsverbindung**: Wird es auf der Stammverbindung registriert, läuft es sofort los und wird nicht abgewartet. Sobald Arbeit auf den Commit einer äußeren Transaktion warten muss, registrieren Sie sie über das Transaktions-Handle `tx.afterCommit(...)` (siehe [Transaktionen](../database/transactions.md)).
2. **Synchrone strikte JSON-Validierung und Limit von 64 KiB**: `publish()` und `publishFor()` validieren Payloads synchron noch vor der ersten asynchronen Grenze (und weisen sie auch bei null Abonnenten sofort ab). Werte wie `undefined`, `NaN`, `Infinity`, `Date`-Instanzen, zirkuläre Referenzen und lückenhafte Arrays werfen `INVALID_PAYLOAD`, und ein einzelner kodierter Frame darf `65.536` Bytes (`REALTIME_MAX_MESSAGE_BYTES`) nicht überschreiten. Übergeben Sie `parsePayload`, wenn Sie fachliches Parsing oder Validierung benötigen.
3. **Überspringen Sie Veröffentlichungen niemals anhand lokaler Abonnentenzahlen**: `realtime.subscriptionCount(topic)` zählt Verbindungen ausschließlich im **aktuellen Prozess** und darf in Multi-Instanz-Deployments niemals genutzt werden, um Veröffentlichungen auszulassen.

## Vertiefung: Dynamische Ressourcenautorisierung, Bündelung und Sitzungstrennung

### Dynamische Topics pro Ressourcen-ID und Nachautorisierung (`defineTopicFamily`)

Wenn jeder Geschäftsdatensatz einen eigenen Kanal benötigt (zum Beispiel `orders:detail:ord-1001`), nutzen Sie `defineTopicFamily(pattern, options)`:

```ts
const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// Konkreten Topic-Namen formatieren: 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Invalidierungssignal nach dem Commit an diesen Auftragskanal senden
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **Muster- und Zielgruppen-Einschränkungen**: `defineTopicFamily` unterstützt ausschließlich `audience: 'public'`. Jeder Platzhalter `{paramName}` muss ein vollständiges, durch Doppelpunkte abgetrenntes Segment belegen und darf nicht Segment `0` sein (`{domain}:list` und `orders:detail-{orderId}` sind beide ungültig). Laufzeitwerte der Parameter müssen `/^[a-z0-9-]+$/` entsprechen.
- **Zweistufige Autorisierung beim Abonnieren und Ausliefern**: `authorize` läuft nicht nur beim Abonnieren durch den Client, sondern auch **vor jeder einzelnen Ereigniszustellung** an dieses Abonnement (verwenden Sie dieselbe Berechtigungsrichtlinie wie beim zugehörigen HTTP-Detail-Endpoint). Gibt die Prüfung `false` zurück, wirft einen Fehler oder läuft in ein Timeout, verweigert der Server die Zustellung und entfernt das Abonnement automatisch.
- **`signal` immer weiterreichen**: Läuft `authorize` in ein Timeout (standardmäßig 5 Sekunden), wird der aktuelle Versuch sofort abgewiesen, das noch nicht abgeschlossene zugrunde liegende Promise belegt jedoch bis zu seinem Ende weiterhin einen globalen Parallelitäts-Slot (`maxConcurrentAuthorizations`). Nachgelagerte Abfragen müssen daher das übergebene `signal` auswerten.

### Wahl zwischen `delivery: 'all'` und `'latest'`

- **`delivery: 'all'` (Standard)**: Stellt jedes Ereignis in der ursprünglichen Reihenfolge zu. Belassen Sie den Standard `'all'`, wenn Clients sich auf einzelne Datensatz-IDs in der Payload für gezielte Aktualisierungen stützen oder wenn Nachrichten Protokolle bzw. inkrementelle Deltas darstellen.
- **`delivery: 'latest'`**: Solange ein vorheriges Ereignis für ein Abonnement noch nicht gesendet wurde, überschreibt eine neuere Payload die eingereihte ältere Payload und entlastet langsame Verbindungen vor Backpressure. Verwenden Sie dies ausschließlich für Invalidierungssignale ganzer Listen (wie `{ changed: true }`) oder vollständige, austauschbare Snapshots einer einzelnen Ressource.

### Benutzer oder Sitzungen aktiv trennen

Wenn die Geschäftslogik bestehende Online-Verbindungen sofort beenden muss, rufen Sie die Sitzungssteuerungsmethoden auf `RealtimeService` auf:

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// Alle Sockets dieses Benutzers im aktuellen Prozess trennen und im Enterprise-Redis-Modus an Peer-Instanzen broadcasten
const localUserSockets = await realtime.disconnectUser(userId);

// Nur Online-Sockets trennen, die zu einer bestimmten sessionId gehören
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- Die Authentifizierungs- und Benutzer-Plugins rufen `disconnectUser` bereits automatisch auf, wenn ein Konto deaktiviert, ein Benutzer gelöscht oder ein Passwort zurückgesetzt wird. Um eine einzelne Anmeldesitzung sofort zu beenden, rufen Sie `disconnectSession(sessionId)` explizit auf (oder verlassen Sie sich als Fallback auf die periodische Sitzungsprüfung).
- Betroffene Sockets schließen mit dem WebSocket-Statuscode `1001`. Der Rückgabewert ist stets die Anzahl der im **aktuellen Prozess** geschlossenen Sockets. Schlägt im Multi-Instanz-Modus das Broadcasten der Steuernachricht fehl, weist der Aufruf nach Abschluss der lokalen Trennung einen Fehler zurück, während nicht erreichte Knoten die Verbindung weiterhin über die persistente Sitzungsprüfung trennen.

## Produktions-Deployment, Konfigurationslimits und Enterprise-Redis-Skalierung

### Reverse-Proxys, Same-Origin-Prüfungen und Keepalive

Der Standard-Upgrade-Endpoint lautet `/ws` (`REALTIME_WEBSOCKET_PATH`). Wenn Sie `/ws` über Nginx, Caddy oder einen Cloud-Load-Balancer weiterleiten, müssen Sie HTTP/1.1 aktivieren sowie die Upgrade- und ursprünglichen Origin-Header weiterreichen; andernfalls schlagen Anfragen mit `403` fehl oder Verbindungen brechen vorzeitig ab:

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

- **Handshake und Same-Origin-Schutz**: Gewöhnliche HTTP-Anfragen `GET /ws` erhalten `426 Upgrade Required`. Der `Origin`-Header des Browsers muss mit der aus `Host` und `X-Forwarded-Proto` aufgelösten Origin übereinstimmen; Abweichungen liefern `403`.
- **Native Heartbeats und gestaffelte Sitzungsprüfung**: Die Transportschicht sendet alle 30 Sekunden native WebSocket-`ping`-Frames, um abgebrochene Gegenstellen zu erkennen – ein eigener Heartbeat auf Anwendungsebene ist nicht erforderlich. Authentifizierte Verbindungen prüfen ihre persistente Serversitzung in gestaffelten Intervallen innerhalb von `sessionCheckIntervalMs` (Standard 30 Sekunden) erneut und schließen mit Statuscode `1008`, falls die Sitzung abgelaufen oder widerrufen ist oder die Validierung fehlschlägt.
- **Zugangsdatengrenze**: Der Standard-Principal-Resolver erneuert keine Sitzungen, umgeht den Cookie-Cache und schließt ausgestellte Zugangsdaten wie API-Schlüssel und Agent-`runToken`-Tokens explizit aus, da diese keine Browser-Realtime-Sitzungen darstellen.

### Konfiguration und Kernlimits (`config.yml`)

Die Standardvorlage registriert `defineRealtimeConfig()` in `server/config/realtime.ts` (sie besitzt keine integrierten dedizierten Umgebungsvariablen und wird über `config.yml` im Stammverzeichnis der Anwendung konfiguriert; die veralteten Schlüssel `realtime.adapter`, `realtime.redis` und `realtime.broker.namespace` schlagen bei der Validierung direkt fehl). Häufig angepasste Optionen sind:

| Konfigurationspfad | Standard | Beschreibung |
| --- | --- | --- |
| `realtime.namespace` | Anwendungsname (Standard `default`) | Logischer Namespace zur Isolierung von Broadcast-Kanälen zwischen mehreren Anwendungen auf einem gemeinsamen Cluster |
| `realtime.broker.adapter` | `'inMemory'`, wenn `broker` weggelassen wird | Name des Broker-Adapters; erforderlich, sobald `broker` explizit deklariert wird |
| `realtime.broker.setupTimeoutMs` | `5000` | Timeout für die initiale Broker-Verbindung (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Timeout pro `authorize`-Callback (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Zeitfenster für die gestaffelte Sitzungsprüfung authentifizierter Verbindungen (ms) |
| `realtime.limits.maxConnections` | `10000` | Maximale gleichzeitige WebSocket-Verbindungen pro Instanz |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Maximale gleichzeitige Abonnements pro Verbindung (einschließlich ausstehender Autorisierungen) |

Weitere Verbindungssicherheitslimits sind bereits ab Werk sicher voreingestellt (maximale Einzel-Frame-Größe `65.536` Bytes, die das Protokolllimit nicht überschreiten darf; `64` ausstehende Nachrichten pro Verbindung; `1 MiB` Sendepuffer pro Verbindung; `256` globale gleichzeitige Autorisierungen; `2.048` Einträge in der Warteschlange ausstehender Autorisierungen; Deduplizierungsfenster von `10.000` jüngsten Ereignissen) und lassen sich bei Bedarf unter `realtime.limits` verschärfen.

### Multi-Instanz-Deployment: Wechsel zu Enterprise-Redis-Broadcast über Instanzen hinweg

> [!NOTE]
> Instanzübergreifendes Redis-Pub/Sub-Broadcasting wird durch das Enterprise-Plugin `@nocobase/app-plugin-realtime-redis` bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht; Enterprise-Vorlagen installieren es vorab ohne Aktivierung, sodass Sie es vor der Nutzung explizit auf jeder Instanz in `server/plugins.ts` registrieren müssen.

Schritt 1: Registrieren Sie das Plugin in `server/plugins.ts`:

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...weitere Plugins
]);

export default serverPlugins;
```

Schritt 2: Aktivieren Sie `adapter: redis` in `config.yml` im Stammverzeichnis der Anwendung (YAML-Zeichenketten werden wörtlich übernommen und expandieren `${...}` nicht automatisch; injizieren Sie Secrets über geschützte Dateiberechtigungen, den Konfigurationsspeicher oder eigene Umgebungsvariablen-Zuordnungen der Anwendung und committen Sie niemals echte Passwörter in die Versionskontrolle):

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

Für den Betrieb des Redis-Brokers in Produktion gelten vier zentrale Einschränkungen:

- **Nur Standalone-Redis**: Die Übergabe von `connection.sentinels` oder `connection.cluster` wirft einen `TypeError`.
- **Sicherheitsparameter nicht überschreibbar, kein stilles Fallback**: Das Plugin erzwingt `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false` und `autoResendUnfulfilledCommands: false`. Widersprüchliche Werte oder Verbindungsfehler werfen direkt einen Fehler und fallen niemals still auf `inMemory` zurück.
- **Kanalisolierung und Payload-Limit**: Alle Instanzen derselben Anwendung teilen einen einzigen Pub/Sub-Kanal `nocobase:realtime:${namespace}` mit einem Envelope-Limit von `128 KiB`. Da Redis-`db`-Nummern Pub/Sub nicht isolieren, müssen unterschiedliche Umgebungen auf demselben Redis-Server unterschiedliche `realtime.namespace`-Werte konfigurieren (kombiniert mit Redis-ACLs und Netzwerkisolierung).
- **Wiederverbindung und `resync`-Wiederherstellung**: Nachdem sich Redis nach einer Unterbrechung wieder verbunden und erneut abonniert hat, sendet der Server einen `{ type: 'resync' }`-Frame an alle verbundenen Clients. Clients trennen sich aktiv, verbinden sich mit Jitter neu, autorisieren Abonnements erneut und rufen maßgebliche Daten innerhalb von `onReady` über HTTP neu ab, um im Ausfallzeitfenster verpasste Signale auszugleichen.

### Fehleranalyse, Unit-Tests und eigene WebSocket-Pfade

- **Laufzeitdiagnose und Leeren der Warteschlange**: Rufen Sie `realtime.diagnostics()` auf, um Verbindungszahlen, Abonnements, Auslastung paralleler Autorisierungen, Bündelungs- und Zustellzähler sowie `brokerState` einzusehen (ohne Benutzer- oder Payload-Daten preiszugeben). Rufen Sie `realtime.flush()` auf, um zu warten, bis die lokale Zustell-Warteschlange des aktuellen Prozesses geleert ist (es wartet nicht auf eine Bestätigung durch den Browser).
- **Reine Unit-Tests**: Importieren Sie ohne Start eines echten Socket-Servers `createRealtimeService({ namespace: 'test' })` direkt aus `@nocobase/realtime/server`, rufen Sie `setup()` auf und kombinieren Sie den Dienst mit einem In-Memory-`ws`-Stub für `connect()`, `subscribe()`, `publish()` und `flush()`, um Autorisierungsablehnungen, Bündelung und `disconnectUser()`-Schließcodes zu testen.
- **Eigene WebSocket-Pfade**: Wenn Sie ein eigenständiges Protokoll abseits von `/ws` benötigen, lösen Sie `webSocketRegistryToken` aus `@nocobase/app-server/application` auf, um exakte Pfade zu registrieren (Nicht-Browser-Clients ohne `Origin`-Header erhalten `401`, wenn sie den `Authorization`-Header weglassen). Nur wenn Sie `options.websocket` explizit an `Application` übergeben, um Low-Level-Upgrades selbst zu übernehmen, werden der standardmäßige `RealtimeProvider`, die `/ws`-Route und `webSocketRegistryToken` gemeinsam deaktiviert.

## Weiterführende Dokumentation

- [Realtime-Abonnements](../client/realtime.md): Browserseitiges `useRealtimeRefresh`, `refreshRealtimeQueries` und Wiederherstellung nach Verbindungsabbrüchen
- [Transaktionen](../database/transactions.md): `tx.afterCommit`-Callbacks nach dem Commit und Transaktionsgrenzen
- [Message Broker](message-broker.md): Dauerhafte Domänenereignisse mit atomarer Bindung an Datenbanktransaktionen und idempotentem Konsum
- [Hintergrundjobs](jobs.md): Einmalige asynchrone Jobs und wiederkehrende Aufgabenausführung
- [Queues](queues.md): Lastglättung bei hohem Durchsatz und clusterweites ratenbegrenztes Konsumieren
- [Konfiguration](configuration.md): Das Konfigurationsmodell über `config.yml` und Secret-Verwaltung
- [Service-Tokens](../../reference/service-tokens.md): Kurzreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Überblick über Cluster-Deployments](../../../manual/operations/cluster/overview.md): Enterprise-Tauglichkeitsprüfungen für mehrere Instanzen und gemeinsam genutzte Infrastruktur
