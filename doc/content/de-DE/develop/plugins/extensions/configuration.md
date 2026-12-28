---
title: Konfigurationserweiterungen
metaDescription: "Beherrschen Sie den vollständigen Konfigurations-Lifecycle von NocoBase-3-Plugins: Wählen Sie anhand dreier physischer Grenzen den richtigen Einstiegspunkt, liefern Sie vorlagenfreie Server- und Client-Konfigurationen über defineServerPlugin({ config }) und defineClientPlugin({ config }) aus und unterstützen Sie Host-Overrides, replaces-Übernahmen, dynamische Varianten und Config-Store-Migrationen."
---

Beim Entwickeln eines wiederverwendbaren Plugins stehen Sie vor einem praktischen Dilemma: Der Plugin-Code kann externe Zugangsdaten, Timeout-Schwellenwerte oder UI-Anpassungswünsche jeder Host-Anwendung nicht im Voraus kennen; zugleich darf ein Plugin niemals direkt auf die `config.yml` des Hosts zugreifen oder Hosts zwingen, für jedes installierte Plugin Boilerplate-Konfigurationsdateien zu pflegen.

Um dieses Problem zu lösen, setzt NocoBase 3 auf ein symmetrisches, beidseitiges **Zero-Template-Modell** – **Plugins liefern integrierte Standardwerte mit, und Hosts überschreiben nur bei Bedarf**:

- Ein Plugin deklariert seinen Server-Konfigurationsabschnitt direkt in `defineServerPlugin({ config })` (und symmetrisch in `defineClientPlugin({ config })`, falls reine Browser-Code-Hooks benötigt werden), **ohne Vorlagendateien in das Host-Repository zu kopieren**.
- Der Host muss das Plugin lediglich in `server/plugins.ts` und `client/plugins.ts` registrieren, damit es sofort funktioniert – `config check`, `config env` und `config manifest` erkennen es automatisch.
- Nur wenn der Host Standardwerte tatsächlich anpassen, Regeln ändern oder Frontend-Callbacks austauschen möchte, überschreibt er den gleichnamigen Abschnitt unter seinem eigenen Verzeichnis `server/config/` oder `client/config/`.

Grundlagen zu `defineAppConfig()`, `writable`, `sectionSettings()` und dem Dual-Channel-Modell im Browser auf Anwendungsebene finden Sie unter [Server-Konfiguration](../../app/server/configuration.md) und [Client-Konfiguration](../../app/client/configuration.md). Nachfolgend führen wir anhand des offiziellen neutralen Referenz-Plugins **`@nocobase/app-plugin-config-example` (Abschnitt `example`)** Schritt für Schritt durch lauffähige beidseitige Konfigurationserweiterungen, Zero-Template-Integration, dynamische Varianten, kommerzielle Übernahmen und Upgrade-Migrationen.

## Den richtigen Einstiegspunkt anhand dreier Grenzen wählen

Bevor Sie einem Plugin Parameter oder Anpassungs-Hooks hinzufügen, wählen Sie anhand dreier klar getrennter Grenzen den passenden Ort:

| Anforderung | Alleinige Zuständigkeit | Änderung durch den Host / Lesen zur Laufzeit |
| --- | --- | --- |
| **Von Betreibern oder Administratoren geänderte Einstellungen** (erfordern `config.yml`, Umgebungsvariablen, `secret`, Validierung oder Online-Speicherung – egal ob auf Server oder Client genutzt) | `defineServerPlugin({ config })` (browserlesbare Felder mit `public: true` markieren) | Hosts konfigurieren über `config.yml` / `.env` / Einstellungs-UI oder überschreiben bei Bedarf `server/config/<name>.ts`; der Server liest `app.config.get()`, der Client liest `app.config.public.get()` |
| **Reine Browser-Laufzeit-Standardwerte oder nicht serialisierbare Hooks** (Callbacks, Klasseninstanzen, Client-Plugin-Arrays) | `defineClientPlugin({ config })` (optional; bei Nichtgebrauch weglassen) | Hosts überschreiben bei Bedarf `client/config/<name>.ts`; der Client liest `app.config.get()` |
| **Strukturelle Schalter zur Kompositionszeit** (steuern, welche Routen oder Provider ein Plugin registriert) | Parameter `options` von `defineClientPlugin<TOptions>()` | Hosts übergeben Optionen in `client/plugins.ts`, z. B. `configExample({ ... })` |

*(Wenn Sie mehrere fachliche Datensätze speichern, paginieren/filtern oder Daten pro Abteilung/Rolle isolieren müssen, legen Sie Fachtabellen in `database/migrations/` an – das gehört nicht in `AppConfig`.)*

Befolgen Sie drei feste Regeln:

- **Lesen oder schreiben Sie `config.yml` niemals direkt und greifen Sie nicht ad hoc auf `process.env` zu**: Deklarieren Sie `env` innerhalb der `fields` von `defineAppConfig()` auf dem Server und lesen Sie aufgelöste Werte ausschließlich über `app.config`.
- **Nehmen Sie niemals Secrets in `public` auf**: Sensible Werte bleiben auf dem Server; sowohl TypeScript-Typen als auch die Startvalidierung lehnen `public: true` und `secret: true` auf demselben Feld ab.
- **Gehen Sie niemals davon aus, dass der Datenbank-Konfigurationsspeicher zur Laufzeit aktiviert ist**: Ein Host kann mit `config.store.type: none` betrieben werden.

## Schritt 1: Integrierte Server-Konfiguration ausliefern (ohne Vorlagen)

### Nebenwirkungsfreie Config-Factory schreiben

Legen Sie Ihre Konfigurations-Factory in einem eigenständigen Modul `server/config.ts` ab und exportieren Sie sie aus `./config` und `./server`. Das Importieren dieser Datei darf niemals Verbindungen öffnen, auf die Datenbank zugreifen oder `process.env` direkt auslesen:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // Statischer Deployment-Parameter; erfordert Neustart und ist in der UI nicht bearbeitbar
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Automatisch geschwärzt und im Speicher verschlüsselt; env erbt secret: true und Optionalität
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### In `defineServerPlugin({ config })` einbinden

Deklarieren Sie den integrierten Abschnitt des Plugins (zusammen mit seinen integrierten dynamischen Varianten in `configVariants`) direkt in `server/plugin.ts`. Sie benötigen weder ein Verzeichnis `templates/`, noch `tsconfig.templates.json` oder ein zusätzliches Konfigurationsmanifest in `package.json`:

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // Nach Registrierung durch einen Host automatisch aktiv; erkannt von config check, config env und config manifest
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- Server-`ServiceProvider`-Klassen dürfen schreibbare Abschnitte niemals innerhalb von `register()` lesen (dies löst `CONFIG_READ_BEFORE_STORE` aus); lesen Sie über `this.app.config.get<ExampleConfig>('example')` in `boot()` oder zum Nutzungszeitpunkt. `liveMode` verwendet standardmäßig `'read-on-use'` und erfordert keinen Subscription-Code; deklarieren Sie `liveMode: 'subscribe'` und abonnieren Sie in `boot()` bzw. melden Sie in `shutdown()` ab nur dann, wenn In-Memory-Verbindungen oder Caches proaktiv neu aufgebaut werden müssen.
- Nutzen Sie `requiredConfigSections`, wenn Ihr Plugin **von einem bestehenden Abschnitt eines anderen Plugins oder des Frameworks abhängt** (etwa ein Erweiterungs-Plugin, das `example` oder `notification` voraussetzt); Abschnitte aus dem eigenen `config`-Feld werden automatisch registriert.

## Schritt 2: Client-Lesezugriffe und reine Browser-Code-Konfiguration

### Serverseitig veröffentlichte Konfiguration lesen (`app.config.public`)

Erweitern Sie `PublicAppConfig` per Modul-Augmentation in einem Client-Modul (und importieren Sie es aus `client/plugin.ts`), sodass Hosts und nachgelagerte Plugins vollständige Typunterstützung erhalten:

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### Reine Browser-Code-Hooks bei Bedarf deklarieren (`defineClientPlugin({ config })`)

Wenn Ihr Plugin keine reinen Browser-Callback-Hooks oder Client-Plugin-Arrays benötigt, überspringen Sie diesen Schritt vollständig. Werden Browser-Standardwerte und Callbacks benötigt, die Hosts bei Bedarf überschreiben können, hängen Sie diese symmetrisch an `defineClientPlugin({ config })` an:

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

Registrieren Sie die Standard-Client-Konfiguration über `config` in `client/plugin.ts` und hängen Sie die Einstellungsseite unter der Kategorie **System settings › Application** ein:

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // Vorlagenfreie Standardkonfiguration, niedrigere Priorität als Host client/config/index.ts und Server client.*
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## Schritt 3: Vorlagenfreie Verdrahtung, Host-Overrides und kommerzielle Übernahme prüfen

### Vorlagenfreie Host-Integration und Live-Ergebnis

In der Host-Anwendung genügt das Registrieren des Plugin-Einstiegspunkts (**es müssen keine `example.ts`-Vorlagendateien** unter `server/config/` oder `client/config/` angelegt werden):

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

Starten Sie die Anwendung und öffnen Sie **System settings › Config example**, um schreibgeschützte statische Parameter, Live-Änderungen im Betrieb, `[redacted]`-Secret-Rotation, die Standard-Provider-Verknüpfung sowie das Live-Vorschaupanel rechts sofort zu nutzen:

![System settings › Config example (Grundeinstellungen): läuft vollständig ohne Host-Konfigurationsvorlagen; links werden schreibgeschützte und live bearbeitbare Server-Einstellungen angezeigt, rechts zeigt die Vorschau sowohl öffentliche Server-Konfiguration als auch Client-Config-Hooks](/assets/develop/configuration/plugin-example-basic-zh.png)

Ein Aufruf von `pnpm nocobase config manifest --section example` bestätigt, dass das Konfigurationssystem jedes Feld, jeden öffentlichen Kanaleintrag, jedes Secret und jede dynamische Variante des Plugins automatisch erkennt:

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

Auch `pnpm nocobase config env` listet automatisch alle vom Plugin deklarierten Umgebungsvariablen auf:

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### Bedarfsweise Host-Overrides und Zusammenführungsreihenfolge

Erst wenn ein Host Standardwerte, Regeln oder Frontend-Hooks gezielt anpassen möchte, legt er manuell eine gleichnamige Abschnittsdatei an und registriert sie in `index.ts`:

- **Client-Code-Hooks überschreiben (Host `client/config/example.ts`)**: Exportieren Sie `defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))`; alle nicht überschriebenen Felder behalten automatisch die Plugin-Standardwerte.
- **Server-Abschnitt überschreiben (Host `server/config/example.ts`)**:
  - Das Exportieren einer leichtgewichtigen Factory ohne `.rules`, wie `defineAppConfig(() => ({ pageSize: 50 }))`, führt Standard-Overrides tief zusammen und behält sämtliche `fields`-, `env`-, `public`-, `secret`-, `writable`- und `validate`-Regeln des Plugins bei.
  - Das Exportieren einer vollständigen Factory mit `.rules`, wie `defineExampleConfig({ ... })`, überträgt die vollständige Hoheit über Regeln und Validatoren des Abschnitts an den Host (ohne doppelte Validierungen auszuführen).

Zusammenführungsreihenfolge (von niedrigster zu höchster Priorität):
- **Server**: `Plugin-Konfiguration < Host server/config/ < config.yml < Online-Datenbankspeicher < Umgebungsvariablen < In-Process-Speicher-Overrides`
- **Client**: `Plugin-Konfiguration < Host client/config/ < Server client.* (deklarierte Shell-Schlüssel)`

### Konfliktschutz und kommerzielle Übernahme (`replaces`)

Deklarieren zwei reguläre Plugins denselben Abschnittsnamen, bricht der Start frühzeitig mit Fehler ab (Fail-fast). Muss ein abgeleitetes oder kommerzielles Plugin den Abschnitt eines Basis-Plugins übernehmen (beispielsweise um kommerzielle Felder und Validatoren zu ergänzen), deklarieren Sie `replaces` explizit in `defineServerPlugin({ config })` (oder symmetrisch in `defineClientPlugin({ config })`), ohne Host-Dateien anzufassen:

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

Unabhängig von der Registrierungsreihenfolge zwischen Basis- und Erweiterungs-Plugin gewinnt das ersetzende Plugin deterministisch. Beim Deinstallieren der Erweiterung greift automatisch wieder der Abschnitt des Basis-Plugins, während host-eigene Overrides stets höchste Priorität behalten.

## Plugin-Einstellungsseiten und API-Grenzen

Wenn ein Plugin Administratoren Online-Bearbeitung anbietet, verwenden Sie `sectionSettings()` aus [Server-Konfiguration](../../app/server/configuration.md) wieder (übernimmt Schwärzung, schreibgeschützten Fallback bei `config.store.type: none`, Feld-Allowlisting, Überspringen von `[redacted]`, optimistisches Locking und `ApiError`-Mapping) und halten Sie drei Plugin-Grenzen ein:

- **System settings vs. Personal settings**: Hängen Sie anwendungsweite schreibbare Einstellungen über `defineSystemSettingsRoutes()` unter den Systemeinstellungen ein (siehe [Client-Erweiterungen](client.md)) und registrieren Sie Berechtigungen per `authz.resources.define()` im Server-`boot()`; speichern Sie persönliche Präferenzen über `definePersonalSettingsRoutes()` in den Benutzereinstellungen statt in `AppConfig`.
- **Feedback und Auditing**: Melden Sie Aktionsergebnisse im Frontend über `useToaster()` (bei Fehlern kombiniert mit `errorToastOptions(error)`); annotieren Sie Schreibrouten mit `describeAudit(false)` (`@nocobase/audit`), um doppelte Einträge neben dem eigenen geschwärzten Audit-Log des Konfigurationsdienstes zu vermeiden, und markieren Sie Leserouten optional mit `'x-agent-read-opt-out'` in `describeRoute()`.
- **Niemals Secrets im Klartext preisgeben**: Antwort-Payloads müssen immer aus geschwärztem `settings.read()` / `config.items()` stammen; senden Sie niemals `layers({ redacted: false })` an den Client.

## Dynamische benannte Einträge und plugin-übergreifende Variantenerweiterungen

### Dynamische Eintragsgruppen und feldübergreifender Referenzschutz

Wenn ein Plugin mehrere gleichartige oder verschiedenartige benannte Einträge verwaltet (wie `example.providers.*` in `@nocobase/app-plugin-config-example` mit den Varianten `local` und `http`), kombinieren Sie `dynamicEntries`, `variants`, `defineConfigVariant()` und `references` und koppeln diese in Ihren Routen mit `namedEntryConfig()` und `findConfigReferences()`:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

Sobald `dynamicEntries`, `variants` und `defaultProvider.references: 'example.providers'` in `defineExampleConfig()` aktiviert sind, können Administratoren Einträge online anlegen, zwischen Variantenformularen wechseln und Einträge auf dem Tab **Named providers** mit Referenzschutz sicher löschen:

![System settings › Config example (Named providers): heterogene benannte Provider vom Typ local (primary) und http (remote, Secret konfiguriert) online anlegen, wobei findConfigReferences() das versehentliche Löschen des aktiven Standard-Providers verhindert](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> In integrierten Produktions-Plugins basiert die Multi-Provider-Verwaltung wie **System settings › Mail** auf genau demselben Mechanismus aus `dynamicEntries` und `variants`:
>
> ![Integriertes Multi-Varianten-Beispiel: System settings › Mail verwaltet mehrere E-Mail-Anbieter über denselben Mechanismus für dynamische Gruppen und Variantenvalidierung](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### Dynamische Gruppen des Hosts plugin-übergreifend erweitern (`configVariants`)

Um einer bestehenden dynamischen Gruppe des Frameworks oder eines anderen Plugins (wie `example.providers.*`, `auth.authenticators.*` oder `notification.channels.*`) eine neue Variante hinzuzufügen, duplizieren Sie niemals den Host-Abschnitt – exportieren Sie die Variante und hängen Sie sie über `defineServerPlugin({ configVariants })` ein:

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` führt alle `configVariants` sämtlicher Plugins automatisch zusammen, bevor Umgebungsvariablen geladen und der Konfigurationsspeicher geöffnet werden. Zum Hinzufügen von Authentifizierungsmethoden verwenden Sie `defineAuthenticatorVariant()` aus `@nocobase/app-plugin-authentication/server` wieder.

## Upgrade-Migrationen für schreibbare Konfiguration und Secrets

Schreibbare Werte, die Administratoren online speichern, werden unter ihrem vollständigen Pfad (z. B. `example.pageSize`) in der Tabelle `configEntries` persistiert. Wenn eine spätere Version einen schreibbaren Pfad umbenennt oder entfernt oder bestehende Einstellungen aus älteren Fachtabellen in den Laufzeitspeicher überführt, nutzen Sie die Migrationshilfsfunktionen aus `@nocobase/app-plugin-config/server/migration` (und deklarieren Sie `@nocobase/app-plugin-config` in `peerDependencies`).

**Behalten Sie stets die Standard-Migrationstransaktion bei (setzen Sie nicht `transaction: false`)**, damit Datenaktualisierungen und `configMeta.revision` atomar festgeschrieben werden; auf frischen Datenbanken, in denen die Tabelle noch nicht existiert, liefern die Hilfsfunktionen sicher `'missing'` zurück:

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. Alten Pfad umbenennen (versiegelte Werte werden unter dem alten Pfad entsiegelt und unter dem neuen neu versiegelt; liefert 'skipped', wenn Ziel existiert)
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. Veralteten Pfad entfernen
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. Beim Übernehmen bestehender Werte aus alten Tabellen sensible Pfade stets mit secret: true markieren
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- Benennen Sie niemals einen Klartextpfad direkt in einen Secret-Pfad um (der Start schlägt dann mit `CONFIG_STORE_UNSEALABLE` fehl). `seedConfigStoreEntries()` ignoriert `null`-/`undefined`-Werte, arbeitet standardmäßig idempotent (überspringt bestehende Schlüssel, sofern nicht `{ overwrite: true }` übergeben wird) und bricht mit `CONFIG_SECRET_REQUIRES_SEALED_STORE` ab, wenn `secret: true` verwendet wird, ohne dass `secrets.keys` bereitsteht.

## Verifizierungs-Checkliste und weiterführende Dokumentation

Decken Sie vor dem Veröffentlichen eines Plugins drei Testkategorien ab:

1. **Server-Tests für Zero-Template und Config-Store**: Prüfen Sie, dass `config check` / `manifest` / `env` ohne Host-Vorlagen funktionieren, dass die Vorrangreihenfolge (`env > Laufzeitspeicher > Konfigurationsdatei > Standardwerte`) greift, dass keine Secrets in `publicValues()` auftauchen, dass `sectionSettings()` unter `config.store.type: none` schreibgeschützt zurückfällt, sowie Multi-Varianten-Verhalten, `findConfigReferences()`-Löschschutz und Config-Store-Migrationen.
2. **Client-Tests für Zusammenführung und Typsicherheit**: Prüfen Sie die Vorrangreihenfolge `Plugin-Konfiguration < Host client/config/ < Server client.*`, das Überschreiben des `formatTitle`-Hooks, die Pfad-Autovervollständigung von `ClientAppConfig` und die Isolation von `app.config.public`.
3. **Konflikt- und Übernahmetests**: Prüfen Sie, dass der Start fehlschlägt, wenn zwei Plugins denselben Abschnitt ohne `replaces` beanspruchen, dass Übernahmen mit `replaces` unabhängig von der Registrierungsreihenfolge deterministisch wirken und dass `server/config/` des Hosts stets höchste Priorität behält.

Weiterführende Dokumentation:

- Konfigurationsanleitungen für Anwendungen: [Server-Konfiguration](../../app/server/configuration.md), [Client-Konfiguration](../../app/client/configuration.md)
- Server- und Client-Einstiegspunkte von Plugins: [Server-Erweiterungen](server.md), [Client-Erweiterungen](client.md)
- Fünf-Schichten-Modell, Abgleich-Engine und Multi-Instanz-Synchronisierung: [Konfigurationsladung](../../framework/configuration-loading.md)
- Integrierte Abschnitte und Fehlercode-Übersicht: [Konfigurationsreferenz](../../reference/configuration.md)
- Portal-spezifische Konfigurationsunterschiede und Aufbewahrungssemantik: [Portal-Konfigurationserweiterungen](../../portal/extensions/configuration.md)
