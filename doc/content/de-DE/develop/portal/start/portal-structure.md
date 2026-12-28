---
title: Portal-Struktur
metaDescription: "Referenz zum Speicherort eines NocoBase-3-Enterprise-Portals im App-Workspace, dem vollständigen Verzeichnisbaum aus @nocobase/create-portal, den Unterschieden zu Standard-Plugins, package.json-Metadatenregeln, der dualen Laufzeit-Registrierungsreihenfolge, der Abhängigkeitsklassifizierung und portal-lokalen #imports."
---

Nachdem Sie [Ihr erstes Portal entwickeln](first-portal.md) abgeschlossen haben, nutzen Sie diese Referenz als Übersicht über die Paketstruktur eines Portals im App-Workspace, die Unterschiede zu einem Standard-Plugin, den Metadatenvertrag in `package.json`, die explizite Registrierungsreihenfolge für beide Laufzeiten, die Klassifizierung von Abhängigkeiten sowie portal-lokale `#imports`. Gemeinsame Paketierungs- und Build-Regeln finden Sie unter [Plugin-Struktur](../../plugins/start/plugin-structure.md).

## Wo ein Portal in einer App liegt

Ein Portal ist ein zur Anwendung gehörendes Workspace-Paket unter `packages/app-portal-<name>/`. Die Host-App verwaltet die Workspace-Verknüpfung (`workspace:*`) sowie die explizite Client- und Server-Registrierung:

```text
my-app/
├── client/plugins.ts                          # Registriert zuerst multi-portal/client, dann Portal-./client-Einträge
├── server/plugins.ts                          # Registriert zuerst multi-portal/server, dann Portal-./server-Einträge
├── packages/
│   └── app-portal-inventory/                  # App-eigenes Portal-Paket (@nocobase/app-portal-inventory)
│       ├── client/                            # Portal-Layout, Routen, Seiten, Logo und Locales
│       ├── server/                            # Portal-Center-Registrierung, Authz-Ressourcen und Fachrouten
│       ├── database/main/                     # Portal-eigene Migrationen und einmaliger Installations-Seed
│       └── package.json                       # Manifest, nocobase.portal-Metadaten, Exports und #imports
├── package.json                               # Bindet Portal-Pakete über workspace:* ein
└── pnpm-workspace.yaml                        # Schließt packages/* in den pnpm-Workspace ein
```

Wie bei Standard-Plugins steuert die Host-App das Laden über `client/plugins.ts` und `server/plugins.ts`; anders als gewöhnliche Plugins muss jedoch jedes Portal **nach** `@nocobase/app-plugin-multi-portal` registriert werden.

## Generiertes Verzeichnislayout und Unterschiede zu Standard-Plugins

Das Erstellen eines `inventory`-Portals mit `@nocobase/create-portal` erzeugt den folgenden Paketbaum (Bindestriche im Portalnamen werden im Seed-Dateinamen zu Unterstrichen, sodass `quality-checks` die Datei `portal_quality_checks_installation.ts` erzeugt):

```text
packages/app-portal-inventory/
├── package.json                                 # Paketidentität, Portal-Metadaten, gepaarte Exports & #imports
├── package.ts                                   # Basis-Kompilierungsmarkierung
├── client/
│   ├── index.ts                                 # Öffentlicher ./client-Einstieg (exportiert Client-Plugin-Factory)
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # definePortalRoutes + pageAccess(...)-Seitenkatalog
│   ├── layout.tsx                               # PortalLayout-Rahmen (Logo, Umschalter und Navigation)
│   ├── assets/
│   │   └── logo.tsx                             # Platzhalter-Logo-Komponente zum Ersetzen
│   ├── pages/
│   │   └── overview.tsx                         # Startseite auf Basis von PortalPage
│   ├── locales/
│   │   └── index.ts                             # Lazy-Client-Übersetzungen für 12 Locales
│   └── styles.css                               # shadcn-/Tailwind-Style-Einstiegspunkt
├── server/
│   ├── index.ts                                 # Öffentlicher ./server-Einstieg (exportiert Server-Plugin)
│   ├── plugin.ts                                # defineServerPlugin, baseDir und database.connections.main
│   ├── access.ts                                # PORTAL_ID und Konstanten für Geschäftsressourcen/-aktionen
│   ├── routes.ts                                # definePortalApiRoutes, gemountet unter /api/portals/<key>
│   └── providers/
│       ├── index.ts                             # Liste der Server-ServiceProvider
│       └── portal-provider.ts                   # Registriert das Portal und definiert Ressourcen auf portalSurface
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # Portal-eigene Schema-Migrationen (anfangs leer)
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # Einmaliger Seed: seedPortalInstallation(..., false)
├── components.json                              # Portal-lokale shadcn-Konfiguration (base-nova)
├── tsconfig.json                                # TypeScript-Build- und Typecheck-Konfiguration
├── oxlint.config.ts                             # Lint-Konfiguration auf Basis von @nocobase/dev-config/oxlint
├── vitest.config.ts                             # Vitest-Testkonfiguration
├── AGENTS.md                                    # Portal-Quellcode-Leitfaden (inkl. Portal-Berechtigungsvertrag)
├── CLAUDE.md                                    # Verweist auf AGENTS.md
├── README.md                                    # Paketübersicht und Prüfkommandos
├── CHANGELOG.md                                 # Paket-Changelog
├── .gitignore
└── .prettierignore
```

Die generierte Vorlage `minimal` lässt Geschäftstabellen, Services und `tests/` bewusst weg; ergänzen Sie `server/services/`, `database/main/migrations/` und `tests/`, sobald Sie fachliche Funktionen umsetzen.

Die folgende Tabelle zeigt, worin sich ein Portal-Paket von einem [Standard-Plugin](../../plugins/start/plugin-structure.md) unterscheidet:

| Bereich | Standard-Plugin (`create-plugin`) | Portal-Paket (`create-portal`) |
| --- | --- | --- |
| Paket und Verzeichnis | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/` (`@nocobase/app-portal-<name>`) |
| Funktionsgerüst | Auswahl aus 12 Fähigkeiten über `--with` oder `--empty` | Festes Dual-Runtime-Grundgerüst (`client` + `server` + `database`) `minimal` ohne `cli/` oder Starter-`tests/` (weitere Plugin-Erweiterungen nach Bedarf ergänzen) |
| `package.json`-Metadaten | `nocobase.title`, `description`, `appConfig`, `ejectable` | Ergänzt das erforderliche strikte Objekt `nocobase.portal` (`icon`, `tone`, optional `key`), geprüft durch `portalFromPackage` |
| Client-Layout und Routen | `defineAppRoutes`, gerendert im Layout der Host-App | `definePortalRoutes` mountet `/portals/<key>` mit `layout: 'none'`; `client/layout.tsx` rendert `PortalLayout` |
| Server-API-Routen | `defineApiRoutes` unter `/api/...` | `definePortalApiRoutes` unter `/api/portals/<key>/...` hinter dem Multi-Portal-Dispatcher |
| Berechtigungsmodell | App-Seitenfreigaben, Geschäftsoperationen oder Einstellungsressourcen | Hauptschalter `portalAccess(id)`, Portalseiten `portal:<id>/<key>` und dedizierte Surface `portalSurface(id)` |
| Datenbanklayout und Seeds | `database/{migrations,seeds}` mit `.ts.example`-Entwürfen | `database/main/{migrations,seeds}` mit aktivem einmaligem Seed `portal_<id>_installation.ts` |

### Wie die sechs Erweiterungsmöglichkeiten auf Portale abgebildet werden

Ein Portal-Paket erbt alle sechs Standard-Erweiterungsmöglichkeiten eines Plugins, wobei Multi-Portal auf jeder Ebene portalspezifische Verträge ergänzt:

| Erweiterung | Von Standard-Plugins geerbt | Multi-Portal-Ergänzungen | Portal-Leitfaden |
| --- | --- | --- | --- |
| **Server** | `defineServerPlugin`, `ServiceProvider`, `ServiceToken`, Hono- und Zod-Routen, Hintergrundjobs und Queues | `portalCenterServiceToken.register(...)`, `definePortalApiRoutes` (`/api/portals/<key>/*`-Dispatcher und `operationId`-Präfix), `portalSurface(id)`, `start(onStop)` und portalübergreifende Abhängigkeiten | [Server-Erweiterungen](../extensions/server.md) |
| **Client** | `defineClientPlugin`, Lazy-React-Router-Routen, UI-Library-Komponenten, TanStack Query, `useCan` | `definePortalRoutes` (`/portals/<key>`, `layout: 'none'`), `PortalLayout` / `PortalPage` / `PortalSwitcher`, `usePortal()` / `usePortalApi()` / `portalQueryKey` und `PortalGate` | [Client-Erweiterungen](../extensions/client.md) |
| **Datenbank** | `defineServerPlugin({ baseDir, database })`, Migrationen und Seeds für benannte Verbindungen, Repositories mit `withPolicy`, `nocobase-db-manifests` | Führt Migrationen und Seeds nur für installierte Portale aus, einmaliger `seedPortalInstallation`-Seed, bewahrt Geschäftsdaten und Aufgaben-Historie bei Deinstallation | [Datenbankerweiterungen](../extensions/database.md) |
| **CLI** | `./cli`-Einstieg und `defineCliPlugin`, `AppCommand`, `devCommands`, `buildHooks`, `devHooks`, Registrierung in `cli/plugins.ts` | Die Vorlage `minimal` lässt `cli/` standardmäßig weg (bei Bedarf ergänzen); `pluginTopicFor()` entfernt Scope und `app-portal-`-Präfix für das Standard-Topic | [CLI-Erweiterungen](../extensions/cli.md) |
| **Konfiguration** | Reine `defineAppConfig()`-Factory, `templates/server/config/*.ts` und automatische Verdrahtung über `nocobase.appConfig`, Live-Updates mit `writable` | Teilt den Konfigurationsspeicher der Host-App; `plugin register @nocobase/app-portal-<name>` verdrahtet die Konfigurationsdatei automatisch über den vollständigen Paketnamen mit Scope | [Konfigurationserweiterungen](../extensions/configuration.md) |
| **Internationalisierung** | Lazy-`client/locales/` und `server/locales/` für 12 Sprachen, `AppI18nError`, `nocobase.title` und `description` in `package.json` | `PortalLayout` umschließt Kindkomponenten mit `<NamespaceScope ns={context.portal.namespace}>`, sodass `useTranslation()` standardmäßig den Portal-Namespace nutzt; `usePortalText(portal)` liest Paketmetadaten | [Internationalisierungserweiterungen](../extensions/i18n.md) |

## Metadatenvertrag in `package.json`

Anzeigetext, URL-Schlüssel, Icon und Chart-Farbton eines Portals stehen in `package.json` unter `nocobase` und werden gegen `@nocobase/portal-metadata` validiert:

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### Feldregeln und Fallback-Verhalten

| Feld | Erforderlich | Validierungsregeln und Fallback-Verhalten |
| --- | --- | --- |
| `name` | Ja | Gültige npm-Paket-ID (max. 214 Zeichen); dient sowohl als stabile Portal-`id` als auch als Client-i18n-`namespace` |
| `nocobase.title` | Ja | Nicht-leerer einzeiliger String (1–256 Zeichen, keine Zeilenumbrüche, muss mindestens ein Nicht-Leerzeichen enthalten) oder nicht-leere Sprachzuordnung mit BCP-47-Schlüsseln (max. 64 Zeichen). Fallback-Reihenfolge: angeforderte Sprache → `en-US` → Paket-`name` |
| `nocobase.description` | Nein | String (max. 8192 Zeichen) oder BCP-47-Sprachzuordnung. Werte, die nur aus Leerzeichen bestehen, gelten als fehlend. Fallback-Reihenfolge: angeforderte Sprache → `en-US` → weggelassen |
| `nocobase.portal` | Ja | **Striktes Objekt** – jede Eigenschaft außer `key`, `icon` und `tone` wird abgelehnt |
| `nocobase.portal.key` | Nein | Kleingeschriebener Slug passend zu `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` (max. 40 Zeichen). Standardmäßig der Paketname ohne Scope und ohne führendes Präfix `app-portal-`. Bestimmt `/portals/<key>`, `/api/portals/<key>` und den camelCase-Präfix von `operationId`; **nach der Veröffentlichung stabil halten** |
| `nocobase.portal.icon` | Ja | Muss einer der 12 integrierten unterstützten Lucide-Icon-Namen sein |
| `nocobase.portal.tone` | Ja | Ganzzahl von `1` bis `5`, abgebildet auf die CSS-Theme-Variable `--chart-<tone>` |

### Unterstützte Icons und Chart-Farbtöne

`nocobase.portal.icon` akzeptiert genau diese 12 Lucide-Icon-Namen (Groß- und Kleinschreibung beachten):

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid` (Standard in `@nocobase/create-portal`)
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` akzeptiert eine Ganzzahl von `1` bis `5` (Standard `1`), die auf `var(--chart-<tone>)` für die Icon-Farbe und den getönten Badge-Hintergrund unter **My portals** und **System settings › Portals** abgebildet wird.

### Start-Validierung mit `portalFromPackage`

Sowohl der Client (`definePortalRoutes`) als auch der Server (`PortalProvider.register()`, `definePortalApiRoutes`) lesen das Manifest über `portalFromPackage(manifest)` aus `@nocobase/app-plugin-multi-portal/shared`. Die Funktion validiert `package.json` und liefert `{ id, namespace, entry, icon, tone, packageText }`. Fehlt ein Pflichtfeld, ist Icon oder Tone ungültig, enthält `nocobase.portal` eine unbekannte Eigenschaft oder ist der abgeleitete `key` ungültig, wirft sie `PortalManifestError` (mit `field` und `derivedKey`) und bricht den Start sofort ab.

## Explizite Dual-Runtime-Registrierung, Abhängigkeiten und interne Importe

### Client-/Server-Einstiegspunkte und Registrierungsreihenfolge

Portale folgen demselben Vertrag für statische Deklarationen und gepaarte Exporte wie Standard-Plugins (`exports` verweist auf `.ts`-Quellen; `publishConfig.exports` verweist auf kompilierte `./dist/.../*.js`- und `.d.ts`-Dateien):

- **Client-Einstiegspunkt (`client/plugin.ts`)**: Ruft `defineClientPlugin({ packageName, locales, routes })` auf und wird über `client/index.ts` re-exportiert.
- **Server-Einstiegspunkt (`server/plugin.ts`)**: Ruft `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })` auf und wird über `server/index.ts` re-exportiert.
  - `baseDir` stellt sicher, dass Migrationen und Seeds sowohl aus dem Quellcode (Paketstammverzeichnis) als auch aus der kompilierten Datei `dist/server/plugin.js` (`dist/`) zuverlässig aufgelöst werden.
  - `database: { connections: { main: {} } }` wählt die Standardpfade `database/main/migrations/` und `database/main/seeds/` auf der `main`-Verbindung der Host-App; es handelt sich nicht um einen Connection-String und legt niemals selbstständig eine Datenbank an (siehe [Datenbankerweiterungen](../extensions/database.md)).

Registrieren Sie `@nocobase/app-plugin-multi-portal` in `client/plugins.ts` und `server/plugins.ts` der Host-App immer **vor** allen Portal-Paketen:

```ts
// server/plugins.ts (schematisches Beispiel)
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...weitere Kern-Plugins
  multiPortal,
  inventory,
]);
```

Steht ein Portal vor `multi-portal`, schlagen sowohl `PortalProvider.register()` (beim Auflösen von `portalCenterServiceToken`) als auch `definePortalApiRoutes` bereits beim Start fehl.

### `peerDependencies` im Vergleich zu `dependencies`

Da Portale in der Laufzeit der Host-App ausgeführt werden, müssen Abhängigkeiten strikt klassifiziert werden, um doppelte Laufzeit-Singletons zu vermeiden:

| Manifest-Abschnitt | Was hierher gehört | Typische Portal-Beispiele |
| --- | --- | --- |
| `peerDependencies` | Host-Laufzeiten, gemeinsame `ServiceToken`-Pakete, React-Kontexte und alle Client-Wertimporte (einschließlich dynamischer Importe) | `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-client`, `@nocobase/app-server`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider` sowie von Seiten importierte Client-Bibliotheken (`react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `cn`) |
| `dependencies` | Reguläre Server- und Datenbank-Laufzeitabhängigkeiten (ausgenommen gemeinsame Host-Singletons) | `hono`, `zod` und portal-eigene Server-Bibliotheken |
| `devDependencies` | Build-, Lint- und Testwerkzeuge sowie reine Typ-Pakete zur Kompilierungszeit | `@nocobase/dev-config`, `@nocobase/app-skills`, `@nocobase/app-testing`, `typescript`, `oxlint`, `vitest`, `shadcn`, `@types/react` |

Verwenden Sie `workspace:*` für lokale Workspace-Pakete und konkrete, aus der App aufgelöste Versionen für externe Pakete; übernehmen Sie niemals `catalog:`-Bereiche aus dem NocoBase-Quell-Repository.

### Portal-lokale `package.json#imports`

Der Generator richtet gepaarte Einträge in `imports` und `publishConfig.imports` der Portal-`package.json` ein:

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`, `#hooks/*`, `#lib/*` und `#extensions/*` lösen immer auf das **eigene** `client/`-Verzeichnis des Portal-Pakets (und im Build auf `dist/client/`) auf – niemals auf private `client/`-Dateien der Host-App.
- UI-Library-Elemente, die mit `shadcn add` im Portalverzeichnis installiert wurden, werden vom Portal-Paket gepflegt. Jeder Import auf Verzeichnisebene wie `#components/data-table` erfordert einen expliziten exakten Eintrag in `imports` und `publishConfig.imports`.

## Nächste Schritte

- Prüfen Sie Portal-API-Konventionen, Server-Services und portalübergreifende Abhängigkeiten: [Server-Erweiterungen](../extensions/server.md)
- Passen Sie Portalseiten, Navigationsmenüs, `PortalLayout` und `usePortalApi()` an: [Client-Erweiterungen](../extensions/client.md)
- Ergänzen Sie Portal-Collections, Migrationen für benannte Verbindungen und Installations-Seeds: [Datenbankerweiterungen](../extensions/database.md)
- Nutzen Sie CLI-Befehle, App-Konfigurationsabschnitte und Portal-i18n-Scoping: [CLI-Erweiterungen](../extensions/cli.md), [Konfigurationserweiterungen](../extensions/configuration.md), [Internationalisierungserweiterungen](../extensions/i18n.md)
- Vertiefen Sie Portal-Berechtigungsoberflächen, Datensatzrichtlinien und Host-Lebenszyklussteuerung: [Berechtigungen und Grenzen](../permissions-and-isolation.md), [Lebenszyklus und Host](../lifecycle-and-host.md)
- Schreiben Sie Portal-Tests und prüfen Sie Anwendungs-Builds: [Testen](../delivery/testing.md), [Build und Veröffentlichung](../delivery/build-and-publish.md)
