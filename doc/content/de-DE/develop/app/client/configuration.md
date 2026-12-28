---
title: Konfiguration
metaDescription: "Beherrschen Sie die beiden browserseitigen Konfigurationskanäle in NocoBase 3: Lesen Sie vom Server veröffentlichte Konfiguration über app.config.public.get(), deklarieren Sie browserseitige Code-Hooks und Standardwerte mit client/config/ und ClientAppConfig und verstehen Sie die Shell-Konfiguration der Standardvorlage sowie serverseitige client.*-Overrides."
---

Bei der Entwicklung von Browser-Oberflächen stoßen Sie in der Regel auf zwei Arten von Einstellungen, die nicht fest in Komponenten kodiert werden sollten:

1. **Öffentliche Schalter oder Schwellenwerte in Server-Verantwortung** (etwa ob ein Modul in der aktuellen Umgebung aktiv ist oder die Standard-Seitengröße): Betreiber pflegen sie in `config.yml`, über Umgebungsvariablen oder in der Admin-Oberfläche. Das Frontend benötigt lediglich sicheren Lesezugriff, ohne jemals Server-Geheimnisse oder interne Verbindungsparameter an den Browser weiterzugeben.
2. **Einstellungen auf Code-Ebene, die ausschließlich im Browser existieren** (etwa eigene Callback-Funktionen zur Titelformatierung, Better-Auth-Client-Plugin-Arrays sowie Standardwerte für Shell-Titel, Logo und Seitenleisten-Layout): Diese können Funktionen oder Objektinstanzen enthalten, die sich nicht in YAML abbilden lassen, aber dennoch konsistent im gesamten Frontend gelesen und bei Bedarf überschrieben werden müssen.

Um das Offenlegen sensibler Daten zu verhindern und diese beiden Kategorien sauber getrennt zu halten, bietet NocoBase 3 auf `app.config` der `ClientApplication` zwei strikt isolierte Lesekanäle:

| API | Quelle und Geltungsbereich | Typische Beispiele |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | Schreibgeschützte Werte, die explizit über `public: true` in Server-Konfigurationsabschnitten veröffentlicht wurden, plus Laufzeit-Metadaten `i18n.defaultLocale`, `app.displayName` und `app.version` | `feature.enabled`, `feature.pageSize`, `i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | Client-Standardwerte (Plugin-`defineClientPlugin({ config })` und Host-`client/config/index.ts`), überlagert von Laufzeit-Shell-Overrides aus dem serverseitigen `server/config/client.ts` | `feature.formatTitle`, `app.title`, `api.baseURL`, `layout.sidebarVariant` |

Die Wahl des Kanals folgt einer klaren Grenze: **Jeder Parameter, den Betreiber oder Administratoren über `config.yml`, Umgebungsvariablen oder die Admin-Oberfläche pflegen (unabhängig davon, ob er auf dem Server oder im Browser genutzt wird), gehört mit `public: true` in [Server > Konfiguration](../server/configuration.md)**. Reservieren Sie `client/config/` für nicht serialisierbare browserseitige Code-Hooks und Standardwerte der Anwendungs-Shell.

## Zweikanal-Payload im initialen HTML

Wenn der Server das Einstiegs-HTML der SPA rendert, serialisiert er beide Kanäle getrennt in `<script id="nocobase-runtime-config" type="application/json">`. Nachfolgend sehen Sie eine reale Laufzeit-Payload (mit online auf `25` geänderter `feature.pageSize` und installiertem Beispiel-Plugin `example`):

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase Configuration Demo App",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "en-US" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

Beachten Sie die strikte Trennung:

- Der Kanal `config` transportiert ausschließlich serverseitige `client.*`-Overrides für das Erscheinungsbild der Shell sowie zur Laufzeit abgeleitete Mount-Pfade (`app.basePath`, `api.baseURL`), die mit `client/config/` im Browser zusammengeführt und über `app.config.get()` gelesen werden.
- Der Kanal `public` transportiert ausschließlich Felder, die explizit mit `public: true` markiert sind, sowie öffentliche App-Metadaten. Nicht-öffentliche Felder wie `timeoutMs` sowie mit `secret: true` markierte Felder wie `apiSecret` und `secrets.keys` erscheinen niemals im HTML.

## Vom Server veröffentlichte Konfiguration lesen (`app.config.public`)

Anknüpfend an den Abschnitt `feature` aus [Server > Konfiguration](../server/configuration.md) erweitern Sie nach dem Markieren von `enabled` und `pageSize` mit `public: true` in `server/config/feature.ts` das Interface `PublicAppConfig` auf dem Client (entweder in einer eigenen Datei `client/config/public.ts` oder gemeinsam mit `ClientAppConfig` in `client/config/feature.ts`):

```ts
// client/config/feature.ts (Modulerweiterung für PublicAppConfig)
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

Lesen Sie diese Werte in beliebigen React-Komponenten oder Client-Services über `useClientApplication()`:

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // Ein angegebener Standardwert greift stillschweigend, falls der Schlüssel nicht veröffentlicht ist – ohne zusätzliche has()-Prüfung
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

Beachten Sie zwei Schutzmechanismen:

- **Lesen Sie vom Server veröffentlichte Schlüssel niemals über `app.config.get()`**: Der Aufruf von `app.config.get()` für einen veröffentlichten Server-Pfad wirft in der Entwicklung einen Fehler mit dem Hinweis auf `app.config.public.get()` und liefert in Produktion `undefined` oder den Standardwert zurück.
- **Das Weglassen eines Standardwerts erzeugt eine Entwicklerwarnung**: Wenn Sie `app.config.public.get('feature.enabled')` ohne zweites Argument aufrufen und der Server diesen Pfad nicht veröffentlicht hat, protokolliert der Entwicklungsmodus eine Warnung, um ein fehlendes `public: true` frühzeitig aufzudecken.

## Reine Browser-Konfiguration auf Code-Ebene deklarieren (`client/config/`)

Wenn Ihre Anwendung reine Browser-Konfiguration auf Code-Ebene mit Callbacks, Objektinstanzen oder Client-Plugin-Arrays benötigt (etwa einen eigenen Titel-Formatierer `formatTitle(item)`), legen Sie eine Abschnittsdatei unter `client/config/` an und erweitern `ClientAppConfig` für dieselbe Pfad-Autovervollständigung und Typsicherheit wie bei `PublicAppConfig`:

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

Registrieren Sie den Abschnitt in `defaultAppConfigs({ ... })` innerhalb von `client/config/index.ts` (unter Beibehaltung aller integrierten Shell-Abschnitte):

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

Anschließend lesen Sie den gesamten Abschnitt oder verschachtelte Pfade in jeder Komponente und jedem Client-Service vollständig typsicher aus:

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

Die Client-Funktion `defineAppConfig((runtime) => ...)` erhält den Laufzeitkontext (sodass sich `resolveAppUrl()` an beliebige Mount-Unterpfade anpasst) und bietet keine serverseitigen Funktionen wie `env`, `secret` oder Datenbank-`writable`. Installiert Ihre Anwendung ein Client-Plugin mit eigener `config`, muss der Host nur dann eine gleichnamige Datei anlegen, wenn dessen Standard-Hooks oder -Optionen überschrieben werden sollen (siehe [Plugins entwickeln > Konfigurationserweiterungen](../../plugins/extensions/configuration.md)).

## Aufbau von `client/config/` in der Standardvorlage und Server-Overrides

Das Verzeichnis `client/config/` der Standardvorlage enthält zwei grundlegend unterschiedliche Dateitypen, von denen nur der erste an der Zusammenführung von `AppConfig` teilnimmt:

| Kategorie | Dateien | Verantwortung und Laufzeitverhalten |
| --- | --- | --- |
| **Shell-Konfigurationsabschnitte (in `defaultAppConfigs`)** | `app.ts`, `api.ts`, `auth.ts`, `shell.ts`, `index.ts` | Deklarieren die Standard-Shell-Konfiguration (`app`, `api`, `auth`, `systemSettings`, `layout`), deren Erscheinungsbild- und Layout-Schlüssel zur Laufzeit durch das serverseitige `server/config/client.ts` überschrieben werden können |
| **Statische Navigations- und Icon-Anpassung** | `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` | Statische Codemodule, die direkt vom Frontend-Layout importiert werden, um Hauptnavigation, Einstellungsmenüs, Header-Aktionen und eigene Icon-Zuordnungen zu steuern; kein Bestandteil von `AppConfig` (siehe [Seiten und Menüs](pages-and-menus.md)) |

Jeder der fünf integrierten Shell-Abschnitte hat einen klaren Geltungsbereich:

- `app` (`app.ts`): Anwendungstitel, Logo-Varianten (`light`, `dark`, `mark`, `markDark`), `favicon` und Hintergrund-Wasserzeichen.
- `api` (`api.ts`): API-Basis-URL, abgeleitet über `resolveAppUrl('/api')` für das aktive Mount-Präfix.
- `auth` (`auth.ts`): Better-Auth-Client-Optionen und benutzerdefinierte browserseitige Authentifikator-Parameter.
- `systemSettings` (`shell.ts`): Platzierung des Einstiegs in die Systemeinstellungen (`sidebar`, `header`, `none`) und globaler Schalter (`enabled`).
- `layout` (`shell.ts`): Seitenleisten-Stil (`sidebar`, `floating`, `inset`) und Einstellungen der Seitenleisten-Fußzeile (`sidebarFooter`).

### Laufzeit-Overrides aus dem Server-Abschnitt `client`

Die Standardvorlage definiert den serverseitigen Abschnitt `client` in `server/config/client.ts` (jedes deklarierte Feld ist `writable`, `apply: 'live'`, `liveMode: 'read-on-use'`) und injiziert die aufgelösten Werte bei HTML-Antworten in den Kanal `config` von `<script id="nocobase-runtime-config">`, wodurch passende Standardwerte aus `client/config/app.ts` und `client/config/shell.ts` überschrieben werden.

Wenn Administratoren unter **Systemeinstellungen › Erscheinungsbild** den Anwendungsnamen, das Branding, das Standard-Farbschema oder das Navigationslayout anpassen, schreibt die Oberfläche über einen geschützten Endpunkt in den serverseitigen Bereich `client.*` und die Änderung wird sofort wirksam:

![Systemeinstellungen › Erscheinungsbild: Anwendungsname, Standardsprache, Marken-Assets und Theme-Preset online bearbeiten; beim Speichern werden die Werte im Laufzeitspeicher für server/config/client.ts abgelegt und überschreiben die Standardwerte aus client/config/ im initialen HTML](/assets/develop/configuration/app-client-appearance-zh.png)

- **Über `config.yml` oder Systemeinstellungen › Erscheinungsbild überschreibbare Pfade**: `app.title`, `app.defaultColorScheme`, `app.defaultTheme`, `app.logo.{light,dark,mark,markDark}`, `app.favicon`, `app.watermark`, `personalSettings.openMode`, `systemSettings.entry` und `layout.sidebarVariant` (Professional und Enterprise bieten zusätzlich `layout.sidebarFooter.{title,subtitle,href}`).
- **Editionsgrenze**: Die Community-Edition deklariert keine benutzerdefinierten Fußzeilenfelder in `server/config/client.ts` und die Shell ignoriert sie; eigene Texte und Links für die Fußzeile der Seitenleiste stehen in Professional und Enterprise zur Verfügung.
- **Speichern Sie niemals sensible Werte oder Geschäfts-/Plugin-Konfiguration unter `client.*`**: `client.*` wird im Klartext in das Frontend-HTML injiziert und ist ausschließlich für Erscheinungsbild und Layout der Shell gedacht. Deklarieren Sie Laufzeiteinstellungen für Fachmodule und Plugins in eigenen Server-Abschnitten und veröffentlichen Sie unkritische Felder über `public: true`.

## Weiterführende Dokumentation

- Server-Konfigurationsdeklarationen, Umgebungsvariablen und Live-Aktualisierungen: [Server > Konfiguration](../server/configuration.md)
- Zweiseitige Plugin-Konfiguration ohne Vorlagenanpassung und Overrides: [Plugins entwickeln > Konfigurationserweiterungen](../../plugins/extensions/configuration.md)
- Client-Container, Provider und HTML-Injektion: [Services und Container](services-and-container.md), [Laden der Konfiguration](../../framework/configuration-loading.md)
- Integrierte Abschnitte und Wörterbuch für `client.*`: [Konfigurationsreferenz](../../reference/configuration.md)
