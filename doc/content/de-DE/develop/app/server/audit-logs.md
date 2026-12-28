---
title: Audit-Protokolle
metaDescription: "Serverseitiger Entwicklerleitfaden für Audit-Protokolle in NocoBase 3: deklarative Routen-Instrumentierung mit describeAudit() (Einzelziele, nach dem Erstellen erzeugte Schlüssel, Mehrfachziel-Relationen und Schwärzungsgrenzen) sowie Konfiguration und Entwicklung eigener audit.transports-Treiber."
---

Das Geschäfts-Auditing in NocoBase 3 wird von der eigenständigen Kernbibliothek `@nocobase/audit` bereitgestellt (es gibt keinen Unterpfad `@nocobase/app-server/audit`) und folgt einer klaren zweistufigen Serverarchitektur:

- **Erfassungsschicht (Instrumentierung)**: Die deklarative Routen-Middleware `describeAudit()` verwandelt zusammen mit der integrierten automatischen Abdeckung kritische Schreibvorgänge in strukturierte, geschwärzte `AuditEvent`-Objekte (es gibt keinen manuellen `audit.log()`-Aufruf in Geschäftsservices);
- **Ausgabeschicht (`audit.transports`)**: Verteilt jedes `AuditEvent` parallel an ein oder mehrere in `config.yml` konfigurierte Transportziele – darunter der integrierte Open-Source-Treiber `file`, der Enterprise-Treiber `database` sowie Ihre eigenen `AuditTransportDriver`-Implementierungen.

Die Standardvorlage verdrahtet die Audit-Laufzeitpipeline automatisch, **erfasst jedoch erst dann Ereignisse, wenn mindestens ein Ziel unter `audit.transports` in `config.yml` konfiguriert ist**.

> [!TIP]
> Verwenden Sie [Logging](logging.md) für Laufzeit-Fehleranalysen, Debug-Ausgaben und HTTP-Anfrageprotokolle. Für Administratoren, die Einträge durchsuchen, Aufbewahrungsfristen anpassen und Excel-Exporte unter **System settings › Audit logs** herunterladen, siehe [Audit-Protokolle](../../../manual/foundation/audit-logs.md).

## 1. Routen mit deklarativem Auditing instrumentieren

### Was automatisch abgedeckt ist und was instrumentiert werden muss

Sobald ein beliebiges Transportziel aktiviert ist, zeichnet das Framework die folgenden Vorgänge automatisch ohne zusätzliche Deklarationen auf:

- **Standard-Datenschreib-Endpoints**: `createOne`, `updateOne` und `deleteOne`, die über `defineRepositoryApiRoutes` erzeugt wurden (mit erzwungenem `captureBody: false`; Leseabfragen werden automatisch ausgeschlossen);
- **Änderungen an der Laufzeitkonfiguration**: Konfigurationsaktualisierungen und Neustarts über den Konfigurationsspeicher (`resource: 'config'`);
- **Kritische Schreibvorgänge in offiziellen Plugins**: Authentifizierung, Benutzer, Berechtigungen, API-Schlüssel, geplante Aufgaben und weitere offizielle Plugins bringen bereits integrierte `describeAudit()`-Deklarationen mit.

Versehen Sie Ihre übrigen **benutzerdefinierten Geschäfts-Schreibrouten** nach Bedarf mit `describeAudit()`. Drei zusätzliche Steuerungsmöglichkeiten stehen zur Verfügung:

- **Explizites Opt-out**: Hängen Sie `describeAudit(false)` an Routen, die nicht protokolliert werden sollen (hat Vorrang vor Repository-Standards und `autoDetect`).
- **Opt-in für globale Erkennung**: `audit.autoDetect` steht standardmäßig auf `false`; bei `true` erfasst das Framework zusätzlich automatisch alle nicht ausgeblendeten `POST`-, `PATCH`-, `PUT`- und `DELETE`-Routen mit deklarierter `operationId`.
- **Automatische Deduplizierung bei Idempotenz-Wiederholungen**: Im Zusammenspiel mit `executeIdempotentMutation()` aus [Routen](routes.md) werden wiederholte Anfragen, die `2xx` oder `3xx` mit dem Antwort-Header `Idempotency-Replayed: true` zurückgeben, automatisch übersprungen.

### Vier gängige Instrumentierungsmuster

#### 1. Primärschlüssel vor der Ausführung bekannt: `target(c)`

Bei Vorgängen, deren Routenpfad bereits den Primärschlüssel enthält (etwa Erstattungen, Statusänderungen oder Löschungen), deklarieren Sie das Ziel vorab über `target(c)`:

```ts
// server/routes/orders.ts (Fokus auf Audit-Deklaration; vollständige Auth/Validierung siehe Routen- und Autorisierungsdoku)
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Auftrag erstatten',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **Warum eine Platzierung nach `authz.guard()` den Zielschlüssel trotzdem bei `403` erfasst**: `describeAudit()` versieht die Route mit einer deklarativen Markierung. Die äußere Audit-Middleware liest diese Deklaration aus und führt `target(c)` noch vor dem Eintritt in die Autorisierungs-Guards aus, sodass das vorab bestimmte Ziel auch bei abgewiesenen oder fehlgeschlagenen Anfragen erhalten bleibt.

#### 2. Primärschlüssel entsteht erst bei der Ausführung: `resolveTargets(result, c)`

Wenn eine Ressource neu angelegt oder ein asynchroner Job gestartet wird, dessen Primärschlüssel erst nach erfolgreicher Ausführung feststeht, befüllen Sie das Ziel über `resolveTargets` (feste Signatur `(result, context) => AuditTarget | AuditTargets | undefined`, mit Rückgabe eines Objekts statt eines Arrays; wirft der Callback einen Fehler, bleibt als Fallback das Ergebnis von `target()` erhalten):

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// Option A: Bei aktiviertem Body-Capture den Schlüssel über auditRecordKey aus der JSON-Antwort lesen und sensible Felder schwärzen
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Auftrag erstellen',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// Option B: Enthält die Antwort Secrets (captureBody: false), den Schlüssel über eine Hono-Kontextvariable durchreichen
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. Relationen und Mehrfachdatensatz-Vorgänge: `{ source, targets }`

Wenn ein Vorgang mehrere Zieldatensätze rund um einen Quelldatensatz betrifft (etwa beim Rotieren von Schlüsseln oder der Sammelzuweisung von Benutzern zu einer Rolle), geben Sie ein `AuditTargets`-Objekt zurück:

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. Lokalisierte Vorgangsnamen, dynamische Deklarationen und geschichtetes Zusammenführen

- **Lokalisierter `operationName`**: Übergeben Sie entweder eine statische Zeichenkette oder `{ ns, key, defaultValue? }` (wird automatisch in `operationName` und `operationNameI18n` aufgeteilt). Setzen Sie `ns` auf den Paketnamen Ihrer Anwendung oder Ihres Plugins und pflegen Sie die Einträge sowohl in `server/locales/` (für übersetzte Exporte) als auch in `client/locales/` (für die Darstellung in der Oberfläche); siehe [Internationalisierung](i18n.md). Werden `action` oder `resource` weggelassen, greift der Fallback der Reihe nach auf die Berechtigungsaktion, OpenAPI-`operationId` bzw. erstes Tag oder den Routenpfad zurück.
- **Dynamische Deklarationen und geschichtetes Zusammenführen**: `describeAudit` akzeptiert eine Funktion `(c) => AuditRouteOptions | false | undefined`, um pro Anfrage zu entscheiden, ob ein Ereignis erfasst wird oder welche Metadaten zurückgegeben werden. Sind mehrere `describeAudit()`-Aufrufe an dieselbe Route angehängt, werden sie der Reihe nach zusammengeführt: Spätere Felder ungleich `undefined` überschreiben frühere, während sich `redact`-Regeln über alle Schichten hinweg addieren.

### Sicherheit, Transaktionsgrenzen und Akteursidentifikation

- **Von Geschäftstransaktionen entkoppelt**: Audit-Ereignisse werden nach Abschluss der Anfrage asynchron zugestellt und **nehmen nicht an der geschäftlichen Datenbanktransaktion teil**. Zurückgerollte Geschäftsvorgänge zeichnen weiterhin fehlgeschlagene oder abgelehnte Versuche auf, und Fehler beim Schreiben von Audit-Protokollen verlangsamen den Haupt-Endpoint weder noch rollen sie ihn zurück.
- **Ergebnisklassifizierung und `authenticationAttempt: true`**: HTTP `200..399` protokolliert `outcome: 'success'`, `401` / `403` protokolliert `'denied'`, und alle anderen Statuscodes oder unbehandelten Ausnahmen protokollieren `'failure'`. Setzen Sie bei Routen zur Prüfung von Zugangsdaten (etwa Anmeldung, Zwei-Faktor-Verifizierung und Passwort-Zurücksetzung) immer **`authenticationAttempt: true`**: Fehlgeschlagene Prüfungen protokollieren einheitlich `'failure'`, erzwingen den Akteur `anonymous`, leeren `roles`, entfernen Ziel-`key`-Werte und überspringen das Body-Capture, um Passwort-Lecks oder Konto-Enumeration zu verhindern.
- **Body-Capture standardmäßig deaktiviert und zweistufige Schwärzung**: JSON-Bodies werden nur dann gelesen, wenn mindestens eines von anwendungsweitem `audit.captureBody` oder routenbezogenem `captureBody` auf `true` steht und **keines von beiden explizit `false` ist** (anwendungsweites `audit.captureBody: false` wirkt als globaler Hauptschalter zum Deaktivieren). Vor dem Schreiben maskiert die integrierte Bereinigung Passwörter, Tokens, Secrets, `authorization`, Cookies, OTPs sowie in Zeichenketten eingebettete `Bearer`-/`Basic`-/JWT-Tokens, URL-Query-Strings und Webhook-Tokens – kombiniert mit `audit.redact` und routenbezogenem `redact: { fields, paths }` (benannte Segmente in `paths` durchlaufen Arrays automatisch, z. B. `members.mobile`). Roh-Bodies über `256 KiB` oder Snapshots über `16 KiB` werden automatisch abgeschnitten.
- **Akteure und echte Client-IP**: Das Framework erkennt automatisch vier `AuditActor`-Typen (`anonymous`, `user`, `apiKey` und `agentRun`) und ermittelt die echte Client-IP anhand von `auth.advanced.ipAddress.trustedProxies` und `ipAddressHeaders` aus [Authentifizierung](authentication.md). Wenn Ihre Anwendung eigene, nicht standardisierte Auth-Header verwendet, registrieren Sie in `ServiceProvider.boot()` über `auditServiceToken` einen zusätzlichen Akteurs-Resolver:

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 2. `audit.transports` konfigurieren und erweitern

### Parallele Verteilung an mehrere Ziele und integrierte Treiber

`audit.transports` in `config.yml` ist eine **Objekt-Map mit dem Zielnamen als Schlüssel** (kein Array). Sind mehrere Ziele konfiguriert, liefert der Koordinator parallel eine unabhängige Kopie über `structuredClone(event)` an jedes Ziel aus, sodass Sie gleichzeitig in lokale Dateien, in die Datenbank und an externe SIEM-Systeme schreiben können:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # Nach Aktivierung des Enterprise-Plugins parallel in die Datenbank schreiben (niemals options angeben)
    history:
      driver: database
```

- **Integrierter Open-Source-Treiber `file`**: Schreibt JSON-Lines-Dateien, die nach UTC-Datum und `maxFileSizeMB` (Standard `50`) als `<stem>.<YYYY-MM-DD>.<000000>.jsonl` rotiert werden, und löscht abgelaufene Archive gemäß `retentionDays` beim Start sowie nach jeder Rotation automatisch. Relative `path`-Angaben werden ab `storage/` aufgelöst und können das Speicher-Stammverzeichnis nicht verlassen (absolute Pfade werden ebenfalls unterstützt). **Jeder Dateipfad muss exklusiv einer einzelnen Instanz gehören**; das gemeinsame Schreiben mehrerer Prozesse in dieselbe Datei führt zu vermischten, beschädigten Einträgen. Verwenden Sie in Cluster-Deployments den Enterprise-Treiber `database` oder weisen Sie jedem Knoten einen eigenen Pfad zu, den ein externer Kollektor zusammenführt.
- **Enterprise-Treiber `database` (`@nocobase/app-plugin-audit`)**: Installieren Sie das Plugin bei Bedarf, registrieren Sie `@nocobase/app-plugin-audit/server` mit `defineServerPlugins([...])` in `server/plugins.ts` (für die Admin-Oberfläche rufen Sie zusätzlich den Standardexport `audit()` aus `@nocobase/app-plugin-audit/client` in `client/plugins.ts` auf), führen Sie die Datenbankmigrationen aus und konfigurieren Sie `driver: database` in `config.yml`. Beachten Sie dabei vier Regeln:
  1. `driver: database` **darf keine `options` konfigurieren** (jeder Schlüssel führt beim Start zu einem Fehler), und jede Anwendung sollte nur genau ein `database`-Ziel konfigurieren;
  2. Die Aufbewahrungsdauer wird aus der Laufzeitkonfiguration `audit.retentionDays` gelesen; das Plugin bereinigt abgelaufene Protokolle und Exportdateien täglich um `03:00` UTC über [Hintergrundjobs](jobs.md);
  3. Asynchrone Excel-Exporte erfordern einen privaten Datenträger im [Dateispeicher](file-storage.md) mit `visibility: 'private'` und ohne öffentliche `url` (Multi-Instanz-Cluster sollten gemeinsames S3 / OSS verwenden; siehe [Überblick über Cluster-Deployments](../../../manual/operations/cluster/overview.md));
  4. In der [Autorisierung](authorization.md) registriert das Plugin für `audit.logs` die Aktionen `read`, `export` (`risk: 'sensitive'`) und `manage` (`risk: 'high'`, aufrufbar durch explizit berechtigte Scoped API Keys, standardmäßig ausgeschlossen für Agenten im Namen des Aufrufers). Erweiterungen können `@nocobase/app-plugin-audit/server/tokens` (`auditStoreToken`, `auditExportsToken`) sowie `route-kit` wiederverwenden oder per `pnpm nocobase plugin eject audit --list` Seiten und Endpoints per Eject anpassen.

### `AuditEvent`-Vertrag für Treiber

Bevor Sie einen eigenen Transport-Treiber für ein externes SIEM, Kafka, ClickHouse, Objektspeicher oder einen Webhook implementieren, prüfen Sie die normalisierte Ereignisstruktur, die an `write(event, { signal })` übergeben wird (bereits geschwärzt und größenbegrenzt):

```ts
// Exportiert aus @nocobase/audit
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // Skalarer Primärschlüssel oder zusammengesetztes Primärschlüsselobjekt
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // ISO-8601-UTC-Zeitstempel
  readonly request?: unknown;  // Nur vorhanden, wenn captureBody aktiviert ist
  readonly response?: unknown; // Nur vorhanden, wenn captureBody aktiviert ist
  readonly metadata?: unknown; // Kann von internen Ereignissen wie Konfigurationsänderungen angehängt werden
}
```

### Einen eigenen `AuditTransportDriver` in drei Schritten erweitern

#### Schritt 1: Treiber-Factory implementieren

Implementieren Sie `AuditTransportDriver`, validieren Sie die Konfiguration synchron in `createTransport(options, context)`, leiten Sie `signal` in `write()` weiter und melden Sie Fehler mit konformen Maschinencodes in `error.code`:

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('webhook audit driver requires an https endpoint.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Audit webhook rejected event.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### Schritt 2: Treiber vor dem Zusammenbau der Routen registrieren

Lösen Sie `auditServiceToken` in der Lebenszyklusmethode `register()` oder `boot()` eines eigenen `ServiceProvider` auf, um den Treiber zu registrieren (dies muss vor dem Einbinden der Routen-Middleware abgeschlossen sein; Treibernamen müssen mit einem alphanumerischen Zeichen beginnen, dürfen `_`, `.` und `-` enthalten und höchstens 64 Zeichen lang sein):

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### Schritt 3: In `config.yml` aktivieren

Referenzieren Sie den Treibernamen unter `audit.transports`. Er kann parallel zum integrierten `file`- oder dem Enterprise-`database`-Treiber schreiben:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### Fünf Verträge für produktionstaugliche Treiber

1. **Synchron validieren, verzögert verbinden**: `createTransport(options, context)` muss synchron sein, damit fehlende oder ungültige Optionen sofort einen Fehler werfen und verhindern, dass die Anwendung fehlkonfiguriert startet. Verschieben Sie das Erstellen von Verbindungspools oder das Initialisieren entfernter Sitzungen auf das erste `write()` und verwenden Sie ein Singleton-Promise wieder. `context` stellt `{ name, paths: { storageDir }, report? }` bereit.
2. **Das `1`-Sekunden-Timeout pro Schreibvorgang und `AbortSignal` einhalten**: `AuditCoordinator` erzwingt bei jedem `write()`-Aufruf eine Frist von **`1` Sekunde** und bricht `signal` ab. Leiten Sie `signal` weiter und geben Sie Netzwerk- oder Festplatten-I/O bei Abbruch umgehend frei, damit langsame Ziele keine laufenden Slots blockieren.
3. **Backpressure bei maximal `64` parallelen Schreibvorgängen pro Ziel handhaben**: Jedes Ziel erlaubt höchstens **`64`** gleichzeitig laufende Schreibvorgänge; überschüssige Ereignisse werden verworfen und als Warnungen gezählt. Entfernte Ziele mit hohem Durchsatz oder hoher Latenz (wie HTTP-SIEMs, Objektspeicher oder Kafka) sollten im Treiber eine **leichtgewichtige Batch-Pufferung im Arbeitsspeicher** implementieren (bei der `write()` schnell einreiht und zurückkehrt, während ein Hintergrund-Flusher Pakete nach Anzahl oder Zeitfenster versendet) und verbleibende gepufferte Einträge in `close()` nach Best-Effort-Prinzip leeren.
4. **Fehler sicher melden, ohne Ereignisinhalte offenzulegen**: Wirft `write()` einen Fehler, extrahiert der Koordinator ausschließlich `error.code`, sofern es der Maschinencode-Syntax entspricht (Großbuchstaben-Bezeichner wie `EACCES` oder `WEBHOOK_TIMEOUT` oder Ziffern wie `503`, maximal 32 Zeichen); alles andere wird auf `UNKNOWN` abgebildet. Fehler werden auf dem `audit`-Logger gedrosselt höchstens einmal pro `60` Sekunden und Ziel protokolliert, **wobei `error.message` niemals ausgegeben wird**. Wenn Sie `context.report?.(message)` direkt aufrufen, fügen Sie niemals Ereignisinhalte oder Zugangsdaten ein.
5. **Drain-Budget für `close()` und Reihenfolge beim Herunterfahren**: Beim Herunterfahren der Anwendung bricht der Koordinator zunächst laufende Schreibvorgänge ab und gewährt jedem Ziel anschließend ein Budget von **`1` Sekunde** für `close()`. Wenn Sie `server/app.ts` in einer eigenen Anwendung manuell zusammenbauen, registrieren Sie `AuditProvider` immer **nach** den Treiber-registrierenden Providern, den Datenbank-Providern und `addRuntimeContributions(runtime)` (wie in der Standardvorlage), damit Audit-Transports beim Herunterfahren vor dem Schließen der zugrunde liegenden Verbindungen geleert werden.

## Anhang: Konfigurationsreferenz für `audit`

Zur Konfigurationsschichtung und zum Sperren über `config.locked` siehe [Konfiguration](configuration.md):

| Option | Standard | Übernahmemodus | Beschreibung |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | Live-Update (`read-on-use`) | Ganzzahl `7..3650` Tage, zugeordnet zu `AUDIT_RETENTION_DAYS`; die Datenbankbereinigung liest den Wert live, Dateiziele übernehmen ihn nur beim Start |
| `audit.enabled` | `true` | Neustart erforderlich | Hauptschalter; die Erfassung wird erst aktiv, wenn mindestens ein Ziel unter `transports` konfiguriert ist |
| `audit.autoDetect` | `false` | Neustart erforderlich | Bei `true` werden zusätzlich alle nicht ausgeblendeten Schreibrouten mit deklarierter `operationId` automatisch erfasst |
| `audit.captureBody` | Nicht gesetzt (aus) | Neustart erforderlich | Globaler Schalter für Body-Capture; das Setzen auf `false` überschreibt alle routenbezogenen Deklarationen mit `captureBody: true` |
| `audit.redact` | Keine | Neustart erforderlich | Anwendungsweite Schwärzungsregeln (`{ fields?, paths? }`), zusammengeführt mit integrierten und routenbezogenen Regeln |
| `audit.transports` | Keine | Neustart erforderlich | Benannte Ziel-Map (`<name>: { driver, options? }`); jedes Ereignis wird parallel an alle Ziele zugestellt |

## Weiterführende Dokumentation

- [Logging](logging.md): Strukturierte Laufzeitprotokolle, HTTP-Zugriffsprotokolle und Pino-Schwärzungskonfiguration
- [Routen](routes.md): Eigene Geschäfts-Endpoints, Repository-Datenrouten und idempotente Mutationen
- [Authentifizierung](authentication.md): Identitätsauflösung, Scoped API Keys und IP-Extraktion hinter vertrauenswürdigen Proxys
- [Autorisierung](authorization.md): Seiten- und Aktionsberechtigungen, `risk`-Stufen sowie Berechtigungsgrenzen für API-Schlüssel und Agenten
- [Konfiguration](configuration.md): Konfigurationsschichtung, Umgebungsvariable `AUDIT_RETENTION_DAYS` und `config.locked`
- [Hintergrundjobs](jobs.md): Asynchrone Export-Worker, tägliche Bereinigungszeitpläne und Enterprise-Redis-Backend
- [Dateispeicher](file-storage.md): Private lokale oder S3-/OSS-Datenträger für Audit-Exporte konfigurieren
- [Service-Tokens](../../reference/service-tokens.md): Kurzübersicht zu `auditServiceToken` sowie Kern- und Plugin-Service-Tokens
- [Audit-Protokolle](../../../manual/foundation/audit-logs.md): Administratorleitfaden zum Suchen, Filtern, Exportieren und Anpassen der Aufbewahrungsdauer in den Systemeinstellungen
