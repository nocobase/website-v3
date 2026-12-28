---
title: ID-Generator
metaDescription: "Schritt-für-Schritt-Anleitung zu @nocobase/snowflake und idGeneratorToken auf dem NocoBase-3-Server für verteilte 53-Bit-JS-sichere Ganzzahl-IDs: sofortige Nutzung, Wiederverwendung in Migrationen und Parsing, Grenzen bei Überlauf und Uhrrücksprung, manuelle Multi-Instanz-Konfiguration sowie automatische Enterprise-Worker-ID-Zuweisung."
---

NocoBase 3 nutzt `@nocobase/snowflake`, um monoton steigende, verteilte 53-Bit-Ganzzahl-IDs zu erzeugen, die in JavaScript verlustfrei darstellbar sind (innerhalb von `Number.MAX_SAFE_INTEGER`) – als ausgewogene Kombination aus guter Index-Lokalität für Datenbank-Primärschlüssel, verlustfreier JSON-Übertragung und koordinatorfreier Erzeugung über mehrere Instanzen hinweg.

Die Standardvorlage registriert `IdGeneratorProvider` bereits in `server/app.ts` und vorkonfiguriert `workerId: 0` in `server/config/snowflake.ts`. **Für die Einzelinstanz-Entwicklung ist keine Konfiguration erforderlich: Lösen Sie `idGeneratorToken` auf und erzeugen Sie sofort IDs.**

> [!TIP]
> In Multi-Instanz-Deployments muss jede gleichzeitig laufende Instanz eine eindeutige `workerId` (`0..31`) erhalten: Weisen Sie statischen Replikaten die IDs manuell über `SNOWFLAKE_WORKER_ID` zu oder verwenden Sie für Container-Orchestrierung und Autoscaling das unten beschriebene Enterprise-Plugin zur automatischen Zuweisung. Zur Multi-Instanz-Architektur siehe [Überblick über Cluster-Deployments](../../../manual/operations/cluster/overview.md) und [PM2-Cluster und Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md).

## Schnellstart: IDs erzeugen und zerlegen

### IDs in Services und Routen erzeugen

Lösen Sie `idGeneratorToken` aus `@nocobase/app-server/id-generator` auf und rufen Sie anschließend synchron `generate()` (gibt eine 53-Bit-sichere Ganzzahl vom Typ `number` zurück) oder `generateString()` (gibt deren Dezimaldarstellung als Zeichenkette zurück) auf:

```ts
// In einem Route-Handler oder einer Geschäftsservice-Methode
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // 53-Bit-sichere Ganzzahl (number)
const orderIdStr = idGenerator.generateString(); // Dezimaldarstellung als string
```

Wenn numerische Snowflake-IDs in einer Datenbank gespeichert werden, muss der Spaltentyp `bigInt` lauten (ein 32-Bit-`integer` läuft sofort über; siehe [Collections und Felder](../database/collections.md)). Verwenden Sie eine `string`-Spalte, wenn Sie Werte aus `generateString()` speichern.

### Den Generator in Datenbankmigrationen und Seeds wiederverwenden

Der an Datenbankmigrations- und Seed-Callbacks übergebene `container` ist ein per Allowlist eingeschränkter Resolver, der das anwendungsseitige `idGeneratorToken` automatisch durchreicht (siehe [Datenbankmigrationen](../database/migrations.md)). Selbst bei aktivierter automatischer Enterprise-Slot-Zuweisung reserviert das Framework vor der Ausführung von Migrationsaufgaben eine Worker-ID, sodass Geschäftscode und Migrationen stets denselben Generator nutzen:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### ID-Bestandteile zur Fehleranalyse zerlegen

`IdGeneratorService` stellt ausschließlich `generate()` und `generateString()` bereit. Um bei Fehleranalysen oder Audits den eingebetteten Zeitstempel, die Worker-ID und die Sequenznummer einer ID zu untersuchen, instanziieren Sie `SnowflakeIdGenerator` mit der passenden `epoch` und rufen deren Instanzmethode `parse()` auf (keine statische Methode; akzeptiert sowohl `number` als auch Dezimal-`string`):

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// Nur zum Parsen; epoch muss der Konfiguration bei der ID-Erzeugung entsprechen (Standard: SNOWFLAKE_EPOCH_SECONDS)
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (Unix-Sekunden), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **Lebenszyklus-Zeitpunkt**: Der Aufruf von `resolve(idGeneratorToken)` während `ServiceProvider.register()` ist sicher (der Host liefert einen stabilen Weiterleitungs-Wrapper), aber **rufen Sie `generate()` oder `generateString()` niemals während `register()` auf**. Die erste Erzeugung legt die zugrunde liegende Implementierung sofort dauerhaft fest; wird sie ausgelöst, bevor sich ein Erweiterungs-Plugin registriert, fällt die Anwendung dauerhaft auf den standardmäßigen manuellen Generator zurück. Aufrufe in `boot()` (nach `IdGeneratorProvider`), Route-Handlern, Hintergrundjobs und Datenbankmigrationen sind stets sicher.

## Aufbau, Grenzfälle und manuelle Multi-Instanz-Konfiguration

### 53-Bit-Layout für sichere Ganzzahlen

Anders als verbreitete 64-Bit-Millisekunden-Snowflakes nutzt `@nocobase/snowflake` **sekundengenaue Zeitstempel**, kodiert als `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`, sodass jede ID nativ in einen regulären JavaScript-`number`-Wert passt, ohne bei der JSON-Serialisierung Präzision in den unteren Bits zu verlieren:

| Segment | Breite und Wertebereich | Beschreibung |
| --- | --- | --- |
| `timestampOffset` | Obere Bits (bis zu 32 Bits) | Vergangene **Unix-Sekunden** seit `epoch`; Standardwert ist `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`). Millisekundenwerte größer als `1e12` werden automatisch durch `1000` geteilt |
| `workerId` | 5 Bits (`0..31`) | Eindeutige Knoten-ID je gleichzeitig laufender Instanz, begrenzt auf `SNOWFLAKE_MAX_WORKER_ID = 31` (bis zu 32 parallele Worker) |
| `sequence` | 16 Bits (`0..65535`) | Sekündlich zurückgesetzter Zähler für bis zu `65.536` IDs pro Sekunde und Worker |

### Verhalten bei Überlauf und Uhrrücksprung

`@nocobase/snowflake` verfolgt in Ausnahmesituationen eine **Fail-Fast-Strategie ohne Busy-Waiting**, damit die Node.js-Event-Loop niemals blockiert wird:

- **Erschöpfung der Sequenz pro Sekunde**: Werden auf einem Worker innerhalb derselben Unix-Sekunde mehr als `65.536` IDs angefordert, wird sofort `'Snowflake sequence exhausted for the current second.'` geworfen, statt bis zur nächsten Sekunde aktiv zu warten.
- **Rücksprung der Systemuhr**: Springt die Systemuhr gegenüber der letzten Erzeugung um 1 Sekunde oder mehr zurück (`timestamp < lastTimestamp`), wirft `generate()` sofort einen Fehler, um doppelte IDs auszuschließen. Produktive Multi-Node-Deployments müssen NTP-Zeitsynchronisation aktivieren.

### Manuelle Multi-Instanz-Konfiguration (`workerId` `0..31`)

`server/config/snowflake.ts` der Standardvorlage deklariert eine reine Bootstrap-Konfiguration (`bootstrap: true`, nur lesbar, erfordert Neustart bei Änderungen) mit den Standardwerten `workerId: 0` und `epoch: 1605024000`, überschreibbar über die Umgebungsvariable **`SNOWFLAKE_WORKER_ID`**:

```yaml
# config.yml (im Stammverzeichnis der Anwendung)
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` ist strikt auf Ganzzahlen im Bereich `0..31` beschränkt**: Ignorieren Sie eventuelle Kommentare mit `0 to 1023` in Vorlagen; der Validator weist Werte ab `32` strikt ab, und der Standardgenerator wird bei der ersten ID-Erzeugung verzögert konstruiert und validiert.
- **Manuelles Multi-Instanz-Deployment**: Weisen Sie jeder gleichzeitig laufenden Instanz über `SNOWFLAKE_WORKER_ID` oder eine instanzspezifische `config.yml` eine überschneidungsfreie `workerId` (`0..31`) zu.
- **Ändern Sie `epoch` niemals im laufenden Lebenszyklus**: Behalten Sie bei Anwendungen mit Bestandsdaten die Standard-Epoch bei; eine nachträgliche Änderung verursacht ID-Kollisionen oder verfälschte geparste Zeitstempel.

## Automatische Enterprise-Worker-ID-Zuweisung

> [!NOTE]
> Die automatische Worker-ID-Zuweisung wird vom Enterprise-Plugin `@nocobase/app-plugin-snowflake-worker` bereitgestellt. Community- und Professional-Vorlagen enthalten dieses Plugin nicht; Enterprise-Vorlagen installieren es vorab ohne Aktivierung, sodass Sie die Konfigurations-Factory explizit ersetzen, das Plugin registrieren und `mode: auto` in `config.yml` setzen müssen.

In Container-orchestrierten oder automatisch skalierten Umgebungen führt die manuelle Pflege von `SNOWFLAKE_WORKER_ID` leicht zu Kollisionen. Mit aktiviertem `@nocobase/app-plugin-snowflake-worker` beziehen und lösen Instanzen die Slots `0..31` automatisch über die gemeinsam genutzte Standard-Relationaldatenbank der Anwendung, während Geschäftscode weiterhin unverändert synchron über `idGeneratorToken` arbeitet.

### Automatische Zuweisung in drei Schritten aktivieren

Schritt 1: **Ersetzen** Sie `server/config/snowflake.ts` in Ihrer Anwendung (ersetzen Sie die Datei, statt mehrere Konfigurations-Factories zu stapeln; belassen Sie die Position von `IdGeneratorProvider` nach `DatabaseProvider` in `server/app.ts` unverändert):

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

Schritt 2: Registrieren Sie die Server- und CLI-Plugin-Einträge explizit in `server/plugins.ts` und `cli/plugins.ts`:

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...weitere Plugins
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...weitere CLI-Plugins
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

Um unter **System settings › System › Cluster readiness** die **Running instances** anzuzeigen und blockierte Slots sicher online freizugeben, importieren Sie zusätzlich `@nocobase/app-plugin-snowflake-worker/client` in `client/plugins.ts` und fügen `snowflakeWorker()` zu `defineClientPlugins([...])` hinzu (startet auch dann sauber, wenn das Cluster-Readiness-Plugin nicht installiert ist).

Schritt 3: Aktivieren Sie explizit `mode: auto` in `config.yml` im Stammverzeichnis der Anwendung (bei Weglassen oder `mode: manual` bleibt der manuelle Modus des Hosts ohne Datenbank-Overhead aktiv; ein Moduswechsel erfordert einen Neustart):

```yaml
# config.yml (im Stammverzeichnis der Anwendung)
snowflake:
  mode: auto
  # Optional: zuteilbare Slots auf eine Teilmenge von 1..32 unterschiedlichen Ganzzahlen aus 0..31 begrenzen (Standard: alle 32;
  # nützlich während einer rollierenden Migration von manual auf auto, um noch manuell belegte IDs auszusparen)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # Sichere Standardstrategie; der Wechsel auf heartbeat-timeout erfordert explizite timeoutSeconds (>= 86400)
    strategy: manual
```

### Vier Laufzeit- und Risikogrenzen für die Produktion

1. **Datenbankanforderungen und Konfigurationsbereich**: Die automatische Zuweisung unterstützt die gemeinsam genutzte Standard-Relationaldatenbank (nicht beschränkt auf PostgreSQL oder MySQL), bereitet ihre Koordinationstabelle beim Start automatisch vor und erwirbt eine Worker-ID noch vor der Ausführung von Migrationen und Seeds. Auf **SQLite** fällt sie selbst bei `mode: auto` automatisch auf den manuellen Host-Modus zurück und protokolliert eine Warnung. Im Nicht-SQLite-Auto-Modus gelten stets die Standard-Epoch, während `workerId`, `epoch` und `SNOWFLAKE_WORKER_ID` ignoriert werden.
2. **Heartbeat-Diagnose ist von der lokalen Erzeugung isoliert**: Jede Instanz sendet alle `30` Sekunden Heartbeats über einen dedizierten Einzelverbindungs-Pool (mit exponentiellem Backoff bis `300` Sekunden bei Fehlern) und führt etwa alle `5` Minuten einen Bereinigungsdurchlauf aus. Kurzzeitige Datenbankstörungen oder Timeouts protokollieren lediglich Diagnosewarnungen und **blockieren oder unterbrechen niemals** die lokale ID-Erzeugung auf einem Knoten, der bereits einen Slot besitzt.
3. **Geordnete Freigabe, Cooldowns und Risiken von Freigaberichtlinien**:
   - Beim geordneten Herunterfahren deaktiviert eine Instanz zunächst synchron und dauerhaft die lokale ID-Erzeugung und gibt danach ihren Slot frei. **Sowohl geordnete als auch manuelle Freigaben nutzen standardmäßig keinen zusätzlichen Cooldown (`0` Sekunden)** und rücken die Wiederverwendungsgrenze des Slots lediglich auf die höchste von diesem Prozess bereits erzeugte Sekunde vor, um eine Wiederverwendung innerhalb derselben Sekunde auszuschließen.
   - Die Standardstrategie `strategy: manual` zieht Slots abgestürzter Instanzen niemals automatisch wieder ein. `strategy: heartbeat-timeout` erfordert ein explizites `timeoutSeconds` (`86400..2147483647` Sekunden, mindestens 24 Stunden) und versieht eine Timeout-Rückgewinnung mit einem festen Cooldown von `60` Sekunden (ist der Slot-Pool beim Start erschöpft, läuft zusätzlich ein Ausgleichsdurchlauf gemäß der je Slot gespeicherten Richtlinie). Richtlinien werden im jeweiligen Slot-Zuweisungsdatensatz gespeichert, sodass **eine Änderung von `releasePolicy` nur für neu zugewiesene Slots gilt** und bereits gehaltene Slots niemals rückwirkend einzieht. Darüber hinaus **stellen weder Timeout-Recycling noch Cooldown einen Fencing-Mechanismus dar**: Lebt ein nicht erreichbarer alter Prozess weiter und erzeugt IDs, führt die Neuzuweisung derselben Worker-ID zu doppelten IDs. Belassen Sie die Standardstrategie `manual`, wann immer strenge Sicherheit erforderlich ist.
4. **Anforderung an die lokale Host-Zeitsynchronisation**: Slot-Zuweisung, Cooldown-Prüfungen und Timeout-Auswertung stützen sich allesamt auf die **lokalen Uhren der Anwendungs- und CLI-Knoten** (nicht auf die Datenbankzeit), und ein neuer Besitzer prüft bei jeder ID-Erzeugung, dass seine lokale Uhr strikt größer als die übernommene Wiederverwendungsgrenze ist. Aktivieren Sie NTP-Zeitsynchronisation auf jedem Anwendungsknoten und jedem Betriebshost.

### Betriebliche Fehleranalyse, CLI-Befehle und HTTP-Endpoints

Wenn Sie eine ausgefallene Instanz feststellen, nutzen Sie die 4 in `cli/plugins.ts` registrierten CLI-Befehle zur Offline-Prüfung und sicheren Freigabe (Admin-Befehle starten die Anwendung nicht und belegen keinen Slot; `list`, `inspect` und `release` legen Tabellen nicht automatisch an, führen Sie daher zuerst `prepare` aus, falls die Anwendung noch nie im Modus `mode: auto` gestartet wurde; Slots mit einem Heartbeat innerhalb der letzten 120 Sekunden werden ohne erzwungene Übernahme abgewiesen):

```sh
pnpm nocobase snowflake-worker prepare --json             # Beim ersten Start in mode: auto automatisch angelegt; für Offline-Einrichtung zuerst ausführen
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# Nach Bestätigung, dass der alte Prozess dauerhaft beendet ist und nicht automatisch neu startet, zuerst vorschauen und dann mit --apply anwenden (optional --cooldown-seconds)
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server` (sowie `@nocobase/app-plugin-snowflake-worker/server/tokens`) exportiert `snowflakeWorkerStoreToken`, und das Plugin stellt 3 per Eject übernehmbare HTTP-Endpoints bereit (alle Antworten tragen `Cache-Control: no-store` und akzeptieren API-Schlüssel mit den erforderlichen Berechtigungen):

| HTTP-Endpoint | `operationId` | Berechtigungen und Verhalten |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`; liefert belegte und abkühlende Slots zurück (ohne freie Slots; Gesamtkapazität `capacity: 32`); liefert im manuellen Modus oder unter SQLite die feste `workerId` und eine leere Liste |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (nur im Nicht-SQLite-Auto-Modus); zeigt den Status eines einzelnen Slots sowie dessen 20 jüngste Freigabe-Audit-Einträge |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Erfordert sowohl `resource:cluster.readiness` `read` als auch `resource:snowflakeWorker` `release` (hohes Risiko); `apply: false` liefert nur eine Vorschau, während `apply: true` einen `Idempotency-Key`-Header (striktes Format `<13-stelliger ms-Zeitstempel>.<UUIDv4>`, bei Wiederholungen denselben Schlüssel und Body wiederverwenden), `expectOwner`, `confirmedStopped: true` und `reason` (optional `cooldownSeconds`) verlangt |

## Eigene Implementierungen und Unit-Tests

Um den Standard-Snowflake-Algorithmus zu ersetzen oder einen externen ID-Segment-Dienst einzubinden, registrieren Sie in `ServiceProvider.register()` eines eigenen Plugins genau eine Implementierung auf `idGeneratorImplementationToken` (aus `@nocobase/app-server/id-generator`, implementiert `IdGeneratorImplementation`, das `IdGeneratorService` um `initialize(): Promise<void>` erweitert):

- `IdGeneratorProvider.boot()` wartet automatisch auf `initialize()` der Implementierung; das Registrieren mehrerer Implementierungen wirft gemäß den Container-Regeln direkt einen Fehler.
- Der Host stellt keinen Bereinigungs-Hook für Erweiterungen bereit, daher muss das Plugin in seinem eigenen `shutdown()` **die Erzeugung synchron deaktivieren, bevor Ressourcen asynchron freigegeben werden**. Weder ein Initialisierungsfehler noch das Herunterfahren führen jemals zu einem stillen Fallback auf den standardmäßigen manuellen Generator.

Unit-Tests können `SnowflakeIdGenerator` direkt mit einer injizierbaren `clock` instanziieren, um sichere Ganzzahlen, Parse-Roundtrips, die Ablehnung ungültiger `workerId`-Werte und den Schutz vor Uhrrücksprüngen zu prüfen:

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // Ungültige workerId außerhalb des Bereichs sowie Uhrrücksprung abweisen
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## Weiterführende Dokumentation

- [Datenbankmigrationen](../database/migrations.md): Wiederverwendung von `idGeneratorToken` über den eingeschränkten Container in Migrationen und Backfills
- [Konfiguration](configuration.md): Reine Bootstrap-Konfiguration (`bootstrap: true`), `config.yml` und Umgebungsvariablen-Zuordnung
- [Services und Container](services-and-container.md): Lebenszyklusphasen von `ServiceProvider` sowie Registrierung und Auflösung von Container-Tokens
- [Service-Tokens](../../reference/service-tokens.md): Kurzreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Überblick über Cluster-Deployments](../../../manual/operations/cluster/overview.md): Enterprise-Seite zur Cluster-Tauglichkeit und Diagnose laufender Instanzen
- [PM2-Cluster und Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md): Zuweisung von `workerId` über mehrere Replikate und Rollout-Praxis
