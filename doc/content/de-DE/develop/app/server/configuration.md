---
title: "Konfiguration"
metaDescription: "Beherrschen Sie die NocoBase-3-Serverkonfiguration Schritt für Schritt: AppConfig sauber von Geschäftsdatenbanktabellen trennen, feldgruppierte statische Konfiguration unter server/config/ deklarieren, Schlüssel sicher über public für den Browser freigeben und beschreibbare Live-Aktualisierungen mit sectionSettings()-Endpoints aktivieren."
---

Bei der Entwicklung eines Anwendungsservers fallen immer Parameter an, die weder fest im Quellcode verdrahtet sein sollten noch eigene Geschäftsdatenbanktabellen rechtfertigen: Timeouts und Signatur-Secrets externer Dienste, Feature-Flags für Module, Standard-Seitengrößen, Callback-URLs von Drittanbietern und Ähnliches. Wer `process.env` quer über die Codebasis direkt ausliest, erschwert die Vorabprüfung fehlender Variablen vor dem Livegang und riskiert, Secrets versehentlich in Logs oder Fehlerantworten preiszugeben.

Das Konfigurationssystem von NocoBase 3 (`AppConfig`) bündelt solche Parameter an einer einzigen Stelle: **Deklarieren Sie einen Konfigurationsabschnitt einmal** unter `server/config/`, und Sie erhalten automatisch Standardwerte, explizite Mappings auf `config.yml` und Umgebungsvariablen, eine Vorabvalidierung vor dem Start (`config check`) sowie eine automatische Schwärzung von Secrets. Bei Bedarf fügen Sie eine einzige Eigenschaft hinzu, um sichere Felder für den Browser freizugeben oder Administratoren die Online-Bearbeitung mit sofortiger Multi-Instanz-Synchronisation zu ermöglichen.

> [!TIP]
> Wenn Sie beim Deployment lediglich `config.yml` und `.env` anpassen möchten, lesen Sie [Handbuch › Konfiguration](../../../manual/operations/configuration.md). Wenn Sie ein wiederverwendbares Plugin entwickeln, lesen Sie [Plugins entwickeln › Konfigurationserweiterungen](../../plugins/extensions/configuration.md). Für tiefere Einblicke in das Fünf-Schichten-Merge-Verfahren, die Reconciliation-Engine und die verschlüsselte Speicherung siehe [Laden der Konfiguration](../../framework/configuration-loading.md).

## Zuerst den richtigen Speicherort wählen: Was in AppConfig gehört

Nicht jede anpassbare Einstellung gehört in `AppConfig`. Bestimmen Sie vor dem Deklarieren eines Abschnitts die passende Speichergrenze anhand der Eigenschaften der Daten:

| Eigenschaften der Daten | Empfohlener Speicherort | Typische Beispiele |
| --- | --- | --- |
| Variiert je Umgebung, wird vor der Datenbankverbindung benötigt oder von Betreibern in `config.yml` / Umgebungsvariablen gepflegt | **Statische Konfiguration (schreibgeschützte `AppConfig`)** | Timeouts externer Dienste, schreibgeschützte Feature-Schalter, Deployment-Verbindungsparameter |
| Anwendungsweite globale Parameter mit Betreiber-Baseline und gelegentlichen Online-Änderungen durch Administratoren, synchronisiert über Instanzen hinweg | **Beschreibbare Konfiguration (`writable` `AppConfig`)** | Modulschalter, Standard-Seitengrößen, Zugangsdaten externer Integrationen, benannte Dienstsammlungen (`dynamicEntries`) |
| Häufig erstellte/gelöschte Datensätze, auf Abteilung/Benutzer/Projekt begrenzt oder mit Bedarf an Paginierung und Fremdschlüsseln | **Geschäftsdatenbanktabellen (`@nocobase/db`)** | Nachschlageverzeichnisse, Vorlagen für Freigabeprozesse, Abrechnungspläne, Exportvorlagen |
| Persönliche Einstellungen einzelner Endbenutzer | **Benutzereinstellungen (`userPreferences`)** | Persönliche Sprache, Farbschema, Theme-Voreinstellung, Spaltenbreiten von Tabellen |

Der Laufzeit-Konfigurationsspeicher ist für selten geänderte Einstellungen auf Anwendungsebene ausgelegt (begrenzt auf `2000` Einträge insgesamt und `64 KiB` pro Wert). Sobald Daten eine paginierte Suche oder Relationen zu Geschäftstabellen erfordern oder auf Hunderte von Zeilen anwachsen können, legen Sie direkt eine Geschäftsdatenbanktabelle an.

## Schritt 1: Schreibgeschützte statische Konfiguration deklarieren und lesen

Anhand eines neutralen Anwendungsabschnitts namens **`feature`** beginnen wir mit der häufigsten Variante – der schreibgeschützten statischen Konfiguration (mit Unterstützung für `config.yml`, explizitem Mapping von Umgebungsvariablen, Vorabvalidierung vor dem Start und automatischer Schwärzung, ohne Drift zur Laufzeit).

### 1. Abschnittsdatei unter `server/config/` anlegen

Erstellen Sie `server/config/feature.ts` und deklarieren Sie Typ, Standardwert, Umgebungsvariable und Schwärzungsrichtlinie jedes Felds gemeinsam unter `fields`:

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Enable or disable the application feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Default number of items returned per page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Automatisch als [redacted] geschwärzt; Typprüfungen verbieten public: true
        env: 'FEATURE_API_SECRET',
        description: 'Server-only shared secret sealed in the config store.',
      },
    },
    // Reine Vorabvalidierung vor dem Start (keine Netzwerkaufrufe, kein DB-Zugriff, niemals Secret-Werte in Fehlermeldungen ausgeben)
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'muss eine ganze Zahl zwischen 100 und 30000 Millisekunden sein.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'muss eine ganze Zahl von 1 bis 100 sein.');
      }
    },
  },
);

export default feature;
```

- Inline-`env` leitet den Parser für die Umgebungsvariable automatisch aus `type` ab, erbt `secret: true` und markiert Felder mit Standardwerten als optional. Übergeben Sie bei numerischen Feldern, die strikte Ganzzahlen sein müssen, `{ name: '...', integer: true }`, damit Nachkommastellen bereits beim Parsen abgewiesen werden.
- Schreiben Sie niemals `${VAR}` in `config.yml` oder `config.example.yml`: YAML expandiert keine Umgebungsvariablen; deklarieren Sie stattdessen explizite Mappings über `env`.

### 2. In `server/config/index.ts` registrieren

Behalten Sie alle integrierten Abschnitte der Vorlage bei, hängen Sie den neuen Abschnitt in `defaultAppConfigs({ ... })` ein (der Eigenschaftsname entspricht dem Top-Level-Schlüssel in `config.yml`) und ergänzen Sie kommentierte Beispiele ohne echte Secrets in `config.example.yml`:

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... bestehende Vorlagen-Imports beibehalten

export default defaultAppConfigs({
  // ... bestehende Vorlagen-Abschnitte beibehalten
  feature,
});
```

Legen Sie bei Bedarf Deployment-Basiswerte in `config.yml` fest:

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. Auf dem Server auslesen

Lesen Sie Werte in `ServiceProvider`-Klassen, Fachservices und Route-Handlern konsequent über `app.config.get()` aus, statt direkt auf `process.env` zuzugreifen:

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

Statische schreibgeschützte Abschnitte können bereits während `register()` oder `boot()` gelesen werden. Integrierte Einstellungen (wie `app.publicOrigin` und `i18n.defaultLocale`) verwenden genau dieselbe API; siehe [Konfigurationsreferenz](../../reference/configuration.md). Zum Auslesen der Konfiguration auf verschiedenen Bootstrap-Stufen in CLI-Befehlen siehe [App-Befehle schreiben](../cli/app-commands.md).

## Schritt 2: Felder sicher für den Browser veröffentlichen

Wenn der Browser ein Server-Konfigurationsfeld lesen muss (z. B. den Schalter `enabled` und die Standardgröße `pageSize`), fügen Sie diesen Feldern einfach `public: true` hinzu:

```ts
// server/config/feature.ts (zeigt nur inkrementelle Feldergänzungen)
fields: {
  timeoutMs: { /* Nur serverseitig; kein public hinzufügen */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // Wird über das initiale HTML in app.config.public des Browsers injiziert
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* Als secret: true markiert; sowohl TypeScript als auch die Startvalidierung verbieten public: true */ },
}
```

Wie Sie serverseitig veröffentlichte Werte im Browser auslesen und rein clientseitige Code-Hooks deklarieren, erfahren Sie unter [Client › Konfiguration](../client/configuration.md).

## Schritt 3: Online-Bearbeitung und Live-Updates bei Bedarf aktivieren

Aktivieren Sie den Schreibmodus nur dann, wenn Administratoren Änderungen direkt in der Admin-Oberfläche speichern und automatisch über Cluster-Instanzen hinweg synchronisieren sollen. Bei aktiviertem Schreibmodus wird die Konfiguration über fünf Schichten von niedrigster zu höchster Priorität aufgelöst: **Code-Standardwerte < `config.yml` < Online-Datenbankspeicher < Umgebungsvariablen < In-Process-Speicherüberschreibungen** (Details zu allen Schichten und der Reconciliation finden Sie unter [Laden der Konfiguration](../../framework/configuration-loading.md)).

### `writable` und `apply` deklarieren sowie Live-Updates abonnieren

Ergänzen Sie in `server/config/feature.ts` schrittweise `writable: true` und `apply: 'live'` für Felder, die online bearbeitet werden dürfen (wenn `apply` weggelassen oder auf `'restart'` gesetzt ist, werden Änderungen erst nach einem Neustart wirksam):

```ts
// server/config/feature.ts (Online-Bearbeitung schrittweise aktivieren)
defineAppConfig<FeatureConfig>({
  // Standard für liveMode ist 'read-on-use'; 'subscribe' nur deklarieren, wenn langlebige Verbindungen/Clients gecacht werden:
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* Als statischen Deployment-Parameter ohne writable belassen */
      apply: 'restart',
    },
    enabled: { /* ...ursprüngliche Felddeklaration */, writable: true, apply: 'live' },
    pageSize: { /* ...ursprüngliche Felddeklaration */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...ursprüngliche Felddeklaration (inklusive secret: true) */,
      writable: true, // Im Ruhezustand automatisch mit secrets.keys verschlüsselt
      apply: 'live',
    },
  },
  validate(value, context) { /* Bestehende Validierung beibehalten */ },
});
```

Beachten Sie beim Lesen beschreibbarer Konfiguration zwei Regeln:

1. **Lesen Sie beschreibbare Abschnitte niemals in `ServiceProvider.register()`**: Der Datenbank-Konfigurationsspeicher ist dort noch nicht eingebunden, was eine Warnung `CONFIG_READ_BEFORE_STORE` auslöst und Werte aus der Phase vor dem Speicher liefert. Lesen Sie stets in `boot()` oder während der Request-Verarbeitung.
2. **`liveMode` ist standardmäßig `'read-on-use'`**: Solange Ihr Code `app.config.get()` bei Bedarf aufruft, greifen Live-Updates automatisch ohne Abo-Boilerplate. Deklarieren Sie `liveMode: 'subscribe'` auf dem Abschnitt nur, wenn ein Service eine In-Memory-Verbindung, eine Client-Instanz oder einen Timer hält; abonnieren Sie dann in `boot()` und melden Sie das Abo in `shutdown()` wieder ab (rufen Sie innerhalb des Callbacks niemals `update()` oder `reload()` auf):

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // In-Memory-Client oder Cache-Richtlinie aktualisieren
  }
}
```

> [!NOTE]
> Deklarieren Sie niemals `bootstrap: true` und `writable` auf demselben Abschnitt: Bootstrap-Abschnitte werden vor dem Verbindungsaufbau zur Datenbank gelesen und sind immer schreibgeschützt.

### Geschützte Einstellungs-Endpoints mit `sectionSettings()` bauen

NocoBase 3 verzichtet bewusst auf einen generischen Schreib-Endpoint `/api/config`, der sämtliche Einstellungen der Anwendung vermischt. Bearbeitbare Einstellungen gehören in die eigenen Routen der jeweiligen Fachdomäne (z. B. `/api/feature/settings`) und auf Seiten unter System settings, geschützt durch Authentifizierungs- und Administrator-Autorisierungs-Guards (siehe [Routen](routes.md) und [Autorisierung](authorization.md)).

Der Helfer `sectionSettings()` aus `@nocobase/app-server/config` übernimmt geschwärzte Lesezugriffe, den schreibgeschützten Fallback unter `config.store.type: none`, Feld-Allowlisting, das Überspringen von `[redacted]`-Secret-Platzhaltern, das Umwandeln von `null` oder Basiswerten in `unset`, optimistisches Locking über `expectedRevision` sowie die standardisierte `ApiError`-Abbildung (intern wird `app.config.toApiError()` aufgerufen, sodass keine manuelle `onError`-Übersetzung nötig ist):

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE sind Berechtigungsaktionen aus Ihrem Autorisierungsmodul
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

Fügen Sie `featureSettingsRoutes` dem exportierten Array in `server/routes/index.ts` hinzu, um `/api/feature/settings` bereitzustellen. Sobald die Endpoints mit einer Seite **System settings › Feature configuration** verbunden und gespeichert sind, zeigt die Oberfläche automatisch die aktive Quelle jedes Felds (`deployment`, `defaults`, `store`), Neustart-Hinweise, `[redacted]`-Secret-Platzhalter und Rückmeldungen zur Live-Wirksamkeit an:

![System settings › Feature configuration: Das linke Panel zeigt statische Parameter mit Neustartpflicht (source: deployment), live bearbeitbare Schalter und Seitengröße (source: store) sowie ein geschwärztes API-Secret ([redacted]); das rechte Panel liest sowohl app.config.public als auch den Hook client/config/feature.ts](/assets/develop/configuration/app-server-feature-settings-zh.png)

- Wenn ein Schreibvorgang ein Feld mit `apply: 'restart'` ändert, kann das Frontend `takesEffect` (`'restart'` / `'restartAll'`) auswerten, um Betreiber auf einen Neustart hinzuweisen, oder `app.config.requestRestart({ scope: 'auto', reason, actor })` aufrufen, sofern Neustartberechtigungen und ein Orchestrator vorhanden sind.
- Für eine feingranularere Schreiborchestrierung nutzen Sie die Low-Level-Primitive `planLeafPatch()`, `commitNamedEntryChanges()` und `app.config.toApiError()` direkt.

### Dynamische benannte Einträge verwalten (z. B. `providers.*`)

Wenn ein Abschnitt dynamisch hinzugefügte und entfernte benannte Einträge verwaltet (z. B. mehrere externe Dienstverbindungen), kombinieren Sie `dynamicEntries`, `variants` und `references` in `defineAppConfig()` und verwenden Sie `namedEntryConfig()` sowie `findConfigReferences()` in Ihren Routen. Eine vollständige Deklaration samt Praxisbeispiel finden Sie unter [Plugins entwickeln › Konfigurationserweiterungen](../../plugins/extensions/configuration.md).

## Validierung in der Entwicklung und CLI-Diagnose

Nutzen Sie nach dem Hinzufügen oder Ändern von `server/config/*.ts` die integrierte CLI, um Deklarationen zu validieren, veröffentlichte Schlüssel zu prüfen, Umgebungsvariablen einzusehen und Schichtüberschreibungen nachzuvollziehen.

### 1. Deklarationen prüfen und veröffentlichte Schlüssel inspizieren

```bash
pnpm nocobase config check --strict
```

Beispielausgabe (zeigt, dass `feature.enabled` und `feature.pageSize` sicher in `config.public` veröffentlicht werden, während `feature.timeoutMs` und `feature.apiSecret` auf dem Server verbleiben):

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. Schichtweise Überschreibungen für einen Pfad nachverfolgen (`--explain`)

Bei einem Code-Standardwert `20`, dem Wert `30` in `config.yml` und einer Online-Speicherung durch den Administrator auf `25` übergeben Sie beispielsweise vorübergehend `FEATURE_PAGE_SIZE=15`, um die Priorität zu prüfen:

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

Die Ausgabe zeigt alle vier Quellschichten, den endgültig wirksamen Wert und den Grund, warum das Feld aufgrund der Umgebungsvariable schreibgeschützt ist (`lockedByEnv`):

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. Deklarierte Umgebungsvariablen und Konfigurations-Manifest prüfen

```bash
# Alle von der Anwendung deklarierten Umgebungsvariablen auflisten ([secret]-Einträge werden automatisch geschwärzt)
pnpm nocobase config env

# Vollständige Konfigurationsmetadaten für einen einzelnen Abschnitt exportieren (writable, public, secret, apply, liveMode usw.)
pnpm nocobase config manifest --section feature
```

Auszug aus der Ausgabe von `config env` für `feature`:

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

`pnpm build` schreibt automatisch `dist/config-manifest.json` und `dist/variables.json` für Deployment-Werkzeuge, ohne jemals lokale `.env`- oder `config.yml`-Dateien in Build-Artefakte einzubinden.

### Checkliste gegen häufige Fallstricke

- **Übergeben Sie `null` statt einer leeren Zeichenkette `""`, um auf den Standardwert zurückzusetzen**: Das Schreiben von `""` hinterlässt eine Überschreibung im `store`, die `config.yml` weiterhin verdeckt. Die Übergabe von `null` oder des Deployment-Basiswerts sorgt dafür, dass `sectionSettings()` / `planLeafPatch()` die Änderung automatisch in `unset` umwandelt.
- **Committen Sie niemals `config.yml` oder `.env` in Git**: Committen Sie ausschließlich `config.example.yml` und tragen Sie niemals echte Passwörter oder Secrets in die Beispieldatei ein.
- **Deklarieren Sie jede Umgebungsvariable über `defineAppConfig()`**: Wer `app.config.get()` umgeht und `process.env` direkt liest, umgeht `config env`, `dist/variables.json`, die Schwärzung und die Typvalidierung.

## Weiterführende Dokumentation

- Dual-Channel-Lesezugriffe im Browser und clientseitige Code-Konfiguration: [Client › Konfiguration](../client/configuration.md)
- Betreiberhandbuch zu `config.yml` und Master-Key-Rotation: [Handbuch › Anwendungskonfiguration](../../../manual/operations/configuration.md)
- Beidseitige Zero-Template-Plugin-Konfiguration, dynamische Varianten und Upgrade-Migrationen: [Plugins entwickeln › Konfigurationserweiterungen](../../plugins/extensions/configuration.md)
- Konfigurationsgrenzen von Portals und Aufbewahrung bei Deinstallation: [Portale entwickeln › Konfigurationserweiterungen](../../portal/extensions/configuration.md)
- Fünf-Schichten-Ladereihenfolge, Reconciliation-Engine, verschlüsselter Speicher und Multi-Instanz-Synchronisation: [Konfiguration laden](../../framework/configuration-loading.md)
- Integrierte Abschnitte, Umgebungsvariablen und Fehlercodes: [Konfigurationsreferenz](../../reference/configuration.md)
- Vollständige CLI-Optionen: [CLI-Referenz](../../reference/cli.md)
