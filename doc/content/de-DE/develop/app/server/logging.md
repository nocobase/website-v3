---
title: Logging
metaDescription: "Verwenden Sie @nocobase/logging und loggingToken Schritt für Schritt in NocoBase-3-Serveranwendungen: benannte Logger und Child-Logger beziehen, requestId korrelieren, zweistufige Secret-Schwärzung verstehen, logging.level im laufenden Betrieb anpassen sowie Dateirotation in config.yml und eigene Pino-Transports konfigurieren."
---

NocoBase 3 kapselt Pino in `@nocobase/logging`, eingebunden durch `LoggingProvider` als Container-Singleton `loggingToken`, für strukturierte JSON-Lines-Dateilogs, Konsolenausgabe, HTTP-Zugriffsprotokolle und die Schwärzung sensibler Felder.

Die Standardvorlage registriert `LoggingProvider` und `requestLoggingMiddleware` bereits in `server/app.ts` und vorkonfiguriert rotierende Dateilogs sowie die Konsolenausgabe in `server/config/logging.ts`. **Während der Entwicklung ist keine zusätzliche Einrichtung erforderlich: Lösen Sie `loggingToken` direkt auf, um strukturierte Logs zu schreiben.**

> [!TIP]
> Diese Anleitung behandelt **Laufzeitprotokolle der Anwendung**, die Entwickler und Betreiber zur Fehleranalyse nutzen. Für geschäftliche Nachweise rund um Sicherheits-Compliance, Akteurs-Zurechenbarkeit und Datenänderungsverläufe verwenden Sie [Audit-Protokolle](audit-logs.md). Für eigene Konfigurationsabschnitte und Live-Reload siehe [Konfiguration](configuration.md).

## Schnellstart: Strukturierte Logs schreiben und Anfragen korrelieren

### 1. Benannten Logger beziehen und Child-Logger ableiten

Rufen Sie `logging.getLogger(source)` auf, um einen benannten Pino-`Logger` zu erhalten und zu cachen (zeichnet automatisch `logger: source` bzw. `'system'` beim Weglassen auf). Folgen Sie der Pino-Konvention: **Übergeben Sie zuerst das Objekt mit den strukturierten Feldern und als zweites Argument eine kurze statische Nachricht**, und legen Sie Fehlerobjekte unter dem Schlüssel `err` ab, damit Stack-Traces automatisch extrahiert und geschwärzt werden:

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // Child-Logger für diesen Geschäftsvorgang ableiten, um Felder nicht bei jedem Eintrag zu wiederholen
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Processing order payment');

  try {
    // Zahlung durchführen und Auftragsstatus aktualisieren
    log.info({ status: 'paid' }, 'Order payment completed');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Order payment failed');
    throw err;
  }
}
```

### 2. `requestId` in HTTP-Routen weiterreichen

Das Framework hängt keine `Logger`-Instanz an Honos `c.var`. Lösen Sie in eigenen Routen `loggingToken` aus dem Container auf, um einen benannten `Logger` zu erhalten, und lesen Sie die aktuelle Request-ID mit `getRequestId(c)` aus `@nocobase/app-server/router`, um Geschäftslogs mit den vom Framework aufgezeichneten HTTP-Zugriffsprotokollen zu verknüpfen:

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

Vollständige Produktionsmuster für Endpoints mit Authentifizierung, Autorisierung und Validierung finden Sie unter [Routen](routes.md). Wie Sie `Logger` über einen Konstruktor in einen `ServiceProvider` injizieren, zeigt [Services und Container](services-and-container.md).

## Kernmechanismen und Sicherheitsgrenzen

### Log-Level und Größenbegrenzung pro Zeile

Die integrierten Level von höchster bis niedrigster Dringlichkeit sind `fatal`, `error`, `warn`, `info` (Standard), `debug`, `trace` und `silent` (deaktiviert). Weitere benutzerdefinierte Level lassen sich über `logging.customLevels` deklarieren.

- **Interpolieren Sie keine dynamischen Werte in Nachrichtentexte**: Legen Sie IDs, Statuswerte und Laufzeiten im strukturierten Feldobjekt ab, damit sie durchsuchbar und aggregierbar bleiben. Basisfelder (`time`, `level`, `logger`, `service`, `appId`) fügt das Framework automatisch hinzu.
- **Überlaufschutz bei `32 KiB` pro Zeile**: Die integrierten Datei- und Konsolenausgaben kürzen jeden serialisierten Eintrag oberhalb von `32 KiB` automatisch ein und kennzeichnen ihn mit `truncated: true` (dabei bleiben nur Kernmetadaten, gekürzte Fehler-Stacks und zentrale Korrelationsfelder erhalten). Protokollieren Sie niemals vollständige Request-Bodies oder große Arrays direkt.

### Automatische HTTP-Zugriffsprotokollierung und `requestId`

Das Framework bindet `requestIdMiddleware()` automatisch auf dem `/api`-Router ein, und die Standardvorlage registriert `requestLoggingMiddleware` auf dem Root-Router in `server/app.ts` (protokolliert werden ausschließlich `/api` und `/api/*`):

- **Weiterleitung der `requestId`**: Übernimmt einen gültigen eingehenden `x-request-id`-Header oder erzeugt automatisch eine UUID. Derselbe Wert wird in die Zugriffslogs geschrieben, im Antwort-Header `x-request-id` zurückgespiegelt und in `error.requestId` bei `ApiError`-Antworten mitgeführt.
- **Statusbasierte Log-Level**: Protokolliert automatisch Anfragen an `/api` und `/api/*` (überspringt Nicht-API-Pfade sowie `/api/healthz` und verwendet die Logger-Quelle `'request'`): Anfragestart als `debug`, `< 400` als `info`, `400..499` als `warn` und `>= 500` oder geworfene Ausnahmen als `error`.
- **Schutz von Pfaden und Parametern**: `req.path` zeichnet ausschließlich das Hono-Routenmuster (wie `/api/orders/:id`) auf, niemals rohe URLs, die Tokens enthalten könnten. Routen- und Query-Parameter durchlaufen Allowlist- und Sensitivitätsprüfungen: Unzulässige Werte in `req.params` werden durch `'[REDACTED]'` ersetzt, unzulässige Einträge in `req.query` werden verworfen. Kontrollierte, per Allowlist freigegebene Request-Header werden nur bei `debug` oder `>= 400` protokolliert.

### Zweistufige automatische Secret-Schwärzung

Das Server-Logging aktiviert standardmäßig zwei unabhängige Schwärzungsschichten, um versehentliche Zugangsdaten-Lecks zu verhindern:

1. **Schicht 1: Pino `redact`** (26 integrierte Standardpfade): Deckt auf oberster Ebene und eine Ebene tief verschachtelt `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey` und `secret` ab sowie auf oberster Ebene und in Request-Headern `authorization` und `cookie` (sowohl in Kleinschreibung als auch großgeschrieben). Eigene `redact`-Regeln werden automatisch mit den integrierten Pfaden zusammengeführt und überschreiben diese nicht.
2. **Schicht 2: Verpflichtende Schwärzung in integrierten Ausgaben und im `err`-Serializer (`sanitizeLog()`)**: Wird an den integrierten Datei-/Konsolen-Schreibgrenzen sowie bei der Fehler-Serialisierung erzwungen und bleibt selbst dann aktiv, wenn `logging.redact: false` gesetzt ist. Sie bereinigt rekursiv sensible Schlüsselnamen (wobei Nutzungszähler wie `inputTokens`, `maxTokens` und `tokensUsed` erhalten bleiben), PEM-Privatschlüssel, `Bearer`-/`Basic`-Tokens, URL-Zugangsdaten und gängige API-Token-Präfixe.

> [!WARNING]
> Ein eigener Pino-`transport` umgeht die integrierte Datei- und Konsolen-Ausgabepipeline, sodass nur noch Schicht 1 (Pino `redact`) und die Schwärzung im `err`-Serializer greifen. Setzen Sie bei einem eigenen `transport` niemals `logging.redact: false` und stellen Sie sicher, dass nachgelagerte Log-Sammelpipelines eine ordnungsgemäße Schwärzung durchführen.

## Produktionskonfiguration und Live-Anpassung

### `config.yml`-Konfiguration und Unterschiede zur Standardvorlage

`server/config/logging.ts` der Standardvorlage setzt `level: 'info'`, aktiviert rotierende Dateilogs (`storage/logs`, Präfix `app`, 7 Tage Aufbewahrung, 10 MB pro Datei, 500 MB insgesamt) und leitet `request`-Zugriffslogs in ein eigenes Dateipräfix um. Im Code richtet sich `console.pretty` automatisch nach `NODE_ENV !== 'production'`.

> [!NOTE]
> Die `config.example.yml` der Vorlage ist auf Produktions-Deployments ausgerichtet und setzt explizit `console.pretty: false`. Wenn Sie sie direkt für die lokale Entwicklung als `config.yml` kopieren, gibt auch die Konsole JSON-Zeilen aus; setzen Sie `console.pretty` auf `true` oder entfernen Sie den Eintrag, um wieder menschenlesbare Ausgaben zu erhalten.

Überschreiben Sie Einstellungen in `config.yml` nach Bedarf für die Produktion oder lagern Sie Module mit hohem Log-Aufkommen in eigene Logdateien aus:

```yaml
# Beispiel für Produktions-Überschreibungen in config.yml
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| Option | Standard | Übernahmemodus | Beschreibung |
| --- | --- | --- | --- |
| `level` | `'info'` | Live-Update (`live`) | Zugeordnet zur Umgebungsvariable `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / `true` in Dev | Neustart erforderlich | Bei `pretty: true` lassen `INFO`-Logs von `request` in der Konsole ausführliche Details weg (Dateilogs bleiben vollständig) |
| `console.color` | Automatisch (`FORCE_COLOR` > `NO_COLOR` > `isTTY`) | Neustart erforderlich | Wirkt nur bei `console.pretty: true` |
| `file.enabled` | `true` | Neustart erforderlich | Ist es global `false`, kann `loggers.<source>.file.enabled: true` pro Quelle die Dateiausgabe nicht wieder aktivieren |
| `file.directory` / `name` | `storage/logs` / `'app'` | Neustart erforderlich | Gehostete Multi-App-Umgebungen fixieren das Verzeichnis auf `storage/logs`; `name` erlaubt nur `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | Neustart erforderlich | Aufbewahrungsdauer in Tagen für archivierte Logdateien (positive Ganzzahl) |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | Neustart erforderlich | Maximale Größe pro Datei und Gesamtlimit des Verzeichnisses (ersteres muss `<=` letzterem sein) |
| `loggers.<source>` | Standardmäßig nur `request` getrennt | Neustart erforderlich | Quellenspezifische Überschreibungen für `level`, `enabled`, `base`, `redact` und `file` (`file` pro Quelle unterstützt nur `enabled`, `name` und `directory`; mehrere Quellen dürfen denselben `file.name` teilen) |

- **Isolierung der CLI-Ausgabe**: Bei Befehlen über die Anwendungs-CLI wechseln Konsolenlogs automatisch nach `stderr`, damit die Standardausgabe von `--json` sauber bleibt.
- **Veraltete Felder**: Die älteren Felder `logging.default`, `logging.pretty` und `logging.file.maxSizeMB` sind veraltet und geben Warnungen aus; verwenden Sie stattdessen `getLogger(name)`, `logging.console.pretty` und `logging.file.maxTotalSizeMB`.

### Log-Level im laufenden Betrieb temporär anpassen

Nur `logging.level` unterstützt Live-Reload (Änderungen greifen sofort für bestehende und künftige aktivierte Logger). Für die laufende Fehleranalyse heben Sie das Level vorübergehend über die Konfigurations-CLI auf `debug` an (siehe [CLI-Referenz](../../reference/cli.md)):

```bash
# Aktive Quelle prüfen, um festzustellen, ob APP_LOG_LEVEL oder eine Host-Richtlinie den Wert überlagert
pnpm nocobase config get logging.level --explain --json

# Vorübergehend auf debug umschalten (wirkt sofort ohne Neustart)
pnpm nocobase config set logging.level=debug --target store

# Überschreibung nach der Analyse zurücknehmen, um das Ausgangslevel wiederherzustellen
pnpm nocobase config unset logging.level --target store
```

Ist `APP_LOG_LEVEL` in der Umgebung gesetzt oder erzwingt eine gehostete Multi-App-Laufzeit eine Logging-Richtlinie, werden Änderungen im Laufzeitspeicher von der höher priorisierten Quelle überlagert.

## Erweitert: Dateirotation, eigene Transports und programmatische Steuerung

### Integrierte Dateirotation und programmatische Steuerung

- **Integrierte rotierende Archive**: Dateien tragen das Namensschema `<name>.<YYYY-MM-DD>.<000000>.log`. Nach einem Neustart wird automatisch in die neueste Datei des aktuellen Tages weitergeschrieben. Die Größe wird vor jedem Schreibvorgang geprüft, um Überschreitungen und Abschneidungen zu verhindern; ältere Dateien oberhalb von `retentionDays` oder `maxTotalSizeMB` werden asynchron nach Änderungszeitpunkt bereinigt (die aktuell aktive Datei bleibt stets erhalten).
- **Programmatische Level-Steuerung und Unit-Tests**: Rufen Sie `logging.setLevel(level, loggerName?)` auf, um Level zur Laufzeit dynamisch anzupassen (`LoggingProvider.shutdown()` leert und schließt Dateistreams beim Herunterfahren automatisch). Verwenden Sie in Unit-Tests `createSilentLoggingConfig()` aus `@nocobase/logging`, um Testausgaben ruhig zu halten (siehe [Tests](../testing.md)).

### Eigene Pino-Transports

Um Logs an externe Kollektoren wie OpenTelemetry oder Loki weiterzuleiten, konfigurieren Sie einen regulären Pino-Transport unter `logging.transport` oder `logging.loggers.<source>.transport` (`destination` und `file` unterstützen den Platzhalter `{logger}`):

```yaml
# Beispiel für einen eigenen Pino-Transport in config.yml (nur für Standalone-Deployments)
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

Beachten Sie bei eigenen `transport`-Konfigurationen drei Einschränkungen:

- Sie übernehmen die Ausgabe vollständig und ignorieren die integrierten `file`- und `console`-Ausgaben des Loggers;
- Der zugrunde liegende Stream muss schließbar sein (`end()` und `once()` implementieren);
- **In gehosteten Multi-App-Umgebungen entfernt die Host-Richtlinie eigene Transports automatisch** und fällt auf die integrierten Ausgaben zurück.

## Weiterführende Dokumentation

- [Audit-Protokolle](audit-logs.md): Compliance-Nachweise für geschäftliche Schreibvorgänge, Schwärzung und Kürzung sowie Enterprise-Datenbank-Auditing
- [Konfiguration](configuration.md): Rangfolge von Konfigurationsdateien, Umgebungsvariablen-Zuordnung und Live-Reload
- [Konfigurationsreferenz](../../reference/configuration.md): Abschnitt `logging` und vollständiger Index aller Konfigurationsabschnitte
- [Routen](routes.md): `getRequestId`, `ApiError` und Muster für eigene Geschäfts-Endpoints
- [Services und Container](services-and-container.md): Injektion von `Logger` in Services und Lebenszyklus von `ServiceProvider`
- [Service-Tokens](../../reference/service-tokens.md): `loggingToken` und Importpfade der Kern-Service-Tokens
- [Tests](../testing.md): Isolierte Testumgebungen und Muster für Server-Unit-Tests
