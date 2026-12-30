---
title: Projektkonventionen
metaDescription: "Nachschlagewerk zu Verzeichnisstrukturen von NocoBase-3-Anwendungen, Plugins und Portalen, Client-/Server-Overrides, Menükonfigurationen, ai/- und shared/-Ordnern, .agents-Regeln und Skills, #components/*-Subpath-Importen, .js-ESM-Endungen sowie Regeln für dependencies vs. devDependencies."
---

Lesen Sie [Projektstruktur](../app/start/project-structure.md) für eine geführte Einführung. Diese Referenz ordnet jedem Pfad in einer Standard-NocoBase-3-Anwendung, einem lokalen Plugin und einem Enterprise-Geschäftsportal seine Zuständigkeit, Importkonventionen, Abhängigkeitsregeln und Wartungsverantwortung zu.

## Verzeichnisstruktur einer Anwendung

```tree
my-app/
├── .agents/
│   ├── rules/                    # Projekteigene Agent-Regeln (Shell, Komponenten, Workspace, Build)
│   └── skills/                   # Synchronisierte Abhängigkeits-Skills (generiert; gespiegelt nach .claude/skills/)
├── ai/
│   └── skills/                   # Anwendungseigene Skills, gebündelt für die eigene CLI der App (nocobase.cli)
├── cli/
│   ├── commands/                 # Anwendungsbefehle unter dem Topic `app` (optional)
│   └── plugins.ts                # CLI-Plugin-Registrierung
├── client/
│   ├── config/                   # Client-Konfiguration und Menülayouts (app-menu.ts, settings-menu.ts, shell.ts, ...)
│   ├── pages/                    # Fachseiten (Ordner mit index.tsx für Kindrouten/lokale Dateien verwenden)
│   ├── layouts/                  # Anwendungs-Shell und Seitenlayouts
│   ├── routing/                  # Vorlagen-Routing-Grundgerüst
│   ├── components/               # Anwendungsweite Komponenten (`ui/` enthält shadcn/ui-Primitive)
│   ├── hooks/                    # Feature-übergreifend genutzte Hooks
│   ├── lib/                      # Client-Hilfsmodule (Branding, Edition, Utilities)
│   ├── extensions/               # Client-Erweiterungshilfen
│   ├── locales/                  # Benutzersichtbare Texte (`system/` enthält Vorlagentexte)
│   ├── theme/                    # Theme-Presets und Stile
│   ├── overrides/                # Per `plugin eject` übernommene Plugin-Seiten (`index.ts` wird generiert)
│   ├── routes.ts                 # Deklarationen für Seitenrouten, Autorisierung und Navigation
│   ├── react-providers.ts        # Geschichtete React-Provider (`root`, `application`, `extension`)
│   ├── service-provider.ts       # Client-Start-ServiceProvider
│   ├── plugins.ts                # Client-Plugin-Registrierung
│   ├── runtime.ts                # Zusammenbau der Client-Laufzeit
│   └── app.ts                    # Einstiegspunkt der Client-App
├── database/
│   └── main/
│       ├── migrations/           # Ausführbare Schema- und Metadaten-Migrationen
│       ├── seeds/                # Initialdaten und Beispiel-Seeds
│       ├── metadata/             # Manuell gepflegte Metadaten für externe Verbindungen (optional)
│       └── collections/          # Aufgelöster Collection-Cache (generiert, in .gitignore)
├── server/
│   ├── routes/                   # HTTP-API-Routen und `index.ts`-Aggregator
│   ├── services/                 # Fachliche Domänenservices (optional)
│   ├── providers/                # Server-ServiceProvider, Lebenszyklus-Hooks sowie Jobs/Consumer
│   ├── config/                   # Abschnitts-Standardwerte, Env-Zuordnungen, Validierung und `index.ts`
│   ├── overrides/                # Per `plugin eject` übernommene Plugin- oder Framework-API-Routen (`index.ts` wird generiert)
│   ├── plugins.ts                # Server-Plugin-Registrierung
│   ├── config.ts                 # Konfigurationsdatei-Loader
│   ├── runtime.ts                # Zusammenbau der Server-Laufzeit und `AppPaths`
│   ├── app.ts                    # Zusammenbau über `createAppFromRuntime()`
│   ├── standalone.ts             # Standalone-Node-HTTP-Einstiegspunkt
│   └── embedded.ts               # Einstiegspunkt für eingebettete Host-Einbindung
├── shared/                       # Isomorpher Code für Client und Server gemeinsam (z. B. `access.ts`, optional)
├── packages/                     # Lokale Plugins, Geschäftsportale und interne Workspace-Pakete (optional)
├── scripts/                      # Build-, Paketprüfungs- (`check-packages.mjs`) und UI-Lint-Skripte
├── public/                       # Direkt ausgelieferte statische Assets
├── tests/                        # Unit-, Integrations- und Playwright-Tests (niemals neben Quellcode)
├── storage/                      # Laufzeit-Datenbanken, Uploads und Exporte (generiert, persistent)
├── dist/                         # Produktions-Build-Ausgabe (generiert)
├── node_modules/                 # Installierte Abhängigkeiten (generiert)
├── AGENTS.md                     # Stets aktiver Projektleitfaden-Index (kompakt halten, <= 32 KB)
├── CLAUDE.md                     # Leitfaden-Einstieg für Claude Code
├── config.example.yml            # Committbare Beispielkonfiguration
├── config.yml                    # Lokale/Deployment-Konfiguration (in .gitignore)
├── components.json               # shadcn/ui-Konfiguration
├── package.json                  # Skripte, Abhängigkeiten, `imports`-Map und `nocobase.cli`
├── pnpm-lock.yaml                # Gemeinsame Workspace-Lockdatei
└── pnpm-workspace.yaml           # Workspace-Paketmuster (`packages/*`)
```

Legen Sie optionale Verzeichnisse (`shared/`, `server/services/`, `cli/commands/`, `packages/`, externes `database/<connection>/metadata/`) nur bei Bedarf an. Legen Sie niemals Testdateien neben Quelldateien ab; halten Sie sämtliche Tests unter `tests/`.

## Zuordnung von Implementierung und Registrierung

| Bereich | Implementierungsort | Integrationseinstieg |
| --- | --- | --- |
| Fachseiten | `client/pages/` | `client/routes.ts` |
| Seitenleisten- und Einstellungsmenüs | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | Importiert von der Client-Shell (`client/config/shell.ts` für Shell-Optionen) |
| Gemeinsame Komponenten und Hooks | `client/components/`, `client/hooks/` | Import über `#components/*` und `#hooks/*` |
| shadcn/ui-Primitive | `client/components/ui/` | Über die shadcn-CLI hinzugefügt; Primitive niemals von Hand schreiben oder bearbeiten |
| Per Eject übernommene Plugin-Seiten | `client/overrides/` | `client/overrides/index.ts` (generiert durch `pnpm nocobase plugin eject`) |
| Per Eject übernommene Plugin-/Framework-APIs | `server/overrides/` | `server/overrides/index.ts` (generiert durch `pnpm nocobase plugin eject`) |
| HTTP-API-Routen | `server/routes/` | `server/routes/index.ts` |
| Gemeinsame Konstanten / Zugriffs-IDs | `shared/` (zum Beispiel `shared/access.ts`) | Importiert sowohl von `client/` als auch von `server/` |
| Geschäftsservices und Jobs | `server/providers/`, optional `server/services/`, `client/service-provider.ts` | Registriert in `runtime.ts` / `app.ts` der jeweiligen Laufzeit |
| Server-Konfigurationsabschnitte | `server/config/<section>.ts` | `server/config/index.ts` (`defaultAppConfigs`) |
| Anwendungs-CLI-Befehle | `cli/commands/` | Automatisch erkannt unter `pnpm nocobase app ...` |
| Gebündelte CLI-Agent-Skills | `ai/skills/<bin>-cli/SKILL.md` | Referenziert über `package.json -> nocobase.cli.skills` |
| Plugins | Installierte Pakete oder `packages/app-plugin-<name>/` | Registriert in `client/plugins.ts`, `server/plugins.ts` und `cli/plugins.ts` |
| Geschäftsportale (Enterprise) | `packages/app-portal-<name>/` (erstellt über `@nocobase/create-portal`) | Referenziert über `workspace:*` und registriert in `client/plugins.ts` und `server/plugins.ts` nach `@nocobase/app-plugin-multi-portal` (plus `cli/plugins.ts` bei Bedarf) |

## Zusammenbau der Laufzeiten, Menüs und Plugin-Overrides

- **Client-Zusammensetzung:** `client/runtime.ts` setzt die Browser-Laufzeit zusammen. `client/react-providers.ts` deklariert React-Provider in drei von außen nach innen geschichteten Ebenen: `root`, `application` und `extension` (Anwendungen nutzen die ersten beiden, Plugins nutzen `extension`; `before`/`after` sortieren nur innerhalb derselben Ebene).
- **Menükonfiguration (`client/config/`):**
  - `client/config/app-menu.ts` exportiert `appMenu` (individuelles Haupt-Seitenleistenlayout mit `item`, `group`, `divider`, `hide`, `remaining` – kombiniert Fachseiten, optionale Plugin-Seiten und hervorgehobene Systemeinstellungsseiten) sowie `sidebarMenus` (eigenständige Routen-Seitenleisten oder `false`, um ein Modul in der Haupt-Seitenleiste zu belassen). Lassen Sie den Wert `undefined`, um die standardmäßige routengetriebene Navigation zu nutzen.
  - `client/config/settings-menu.ts` exportiert `systemSettingsMenu` und `personalSettingsMenu`, um die Navigation der Systemeinstellungen und der persönlichen Einstellungen anzupassen.
- **Server-Zusammensetzung:** `server/runtime.ts` verdrahtet Konfiguration, Plugins, Provider und Routen; `server/app.ts` ruft `createAppFromRuntime(runtime)` auf, und `startApplicationInScope` steuert Start und Herunterfahren. `server/standalone.ts` startet den Node-Listener, während `server/embedded.ts` einem Host das Einbinden derselben Laufzeit erlaubt. `runtime.paths`, `paths` im Konfigurationskontext und `app.paths` teilen dieselbe aufgelöste `AppPaths`-Instanz (`paths.storage(...)`, `paths.database(...)`). Queue-Consumer und Hintergrundjobs werden explizit in einem `ServiceProvider` registriert und nicht automatisch aus einem Verzeichnis geladen.
- **Plugin-Overrides (`client/overrides/` und `server/overrides/`):** Erstellt und geprüft mit `pnpm nocobase plugin eject`. Jede per Eject übernommene Kopie trägt einen Header mit der ursprünglichen Plugin-Version und einem Hash; `index.ts` wird in beiden Verzeichnissen generiert. Siehe [Quellcode-Anpassung](../plugins/delivery/source-customization.md).
- **Geschäftscode vs. Vorlagengerüst:** `client/routing/`, `client/layouts/`, `client/theme/`, Server-Einstiegsdateien, Build-Skripte und tsconfigs gehören der Anwendung und dürfen geändert werden, wenn integrierte Optionen eine Anforderung nicht abbilden können. Kommentieren Sie, weshalb eine Änderung am Gerüst erforderlich war, und halten Sie dies in `.agents/rules/` fest, damit künftige Vorlagen-Upgrades sauber abgeglichen werden können.

## Importe, `.js`-ESM-Endungen und `dependencies` vs. `devDependencies`

### Subpath-Importe (`#components/*`)

Die `package.json` der Standardvorlage definiert Node-Paket-Subpath-Importe, damit Client-Code brüchige relative Pfade vermeidet:

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

Verwenden Sie im gesamten Client-Code `#components/...`, `#hooks/...`, `#lib/...`, `#extensions/...` und `#pages/...`. Behalten Sie seitenlokale Hilfsmodule im Ordner der jeweiligen Seite (`client/pages/<feature>/`) und reservieren Sie `client/components/` für anwendungsweite Komponenten.

### `.js`-ESM-Endungen

Anwendungen deklarieren `"type": "module"`. Verwenden Sie explizite `.js`-Endungen bei relativen TypeScript-Importen in ESM-Modulen unter Server, Datenbank, CLI und `shared/` (zum Beispiel `import { orders } from './orders.js'`), damit die Node-ESM-Auflösung zur kompilierten Ausgabe unter `dist/` passt (`tsconfig.server.json` aktiviert zusätzlich `tsc-alias` mit `resolveFullPaths: true`). Importieren Sie externe Pakete immer über deren deklarierte öffentliche `exports` in `package.json`, niemals über interne `src/`- oder `dist/`-Pfade.

### `dependencies` vs. `devDependencies`

Die Zuordnung in `package.json` richtet sich danach, welche Hälfte der Anwendung das Paket importiert – denn Vite bündelt `client/` in `dist/client`, während `dist/server` Bare-Importe zur Laufzeit gegen `dist/package.json` (generiert ausschließlich aus `dependencies`) auflöst:

| Wo das Paket importiert wird | Einordnen unter |
| --- | --- |
| Laufzeit-Wertimporte (einschließlich dynamischem `import()`) in `server/`, `database/` oder `cli/` | `dependencies` |
| Aktiv registrierte Laufzeit-Plugins (`preinstall-and-enable` oder aktiviert über `plugin register`) | `dependencies` |
| `@nocobase/db` zusammen mit Datenbanktreibern | `dependencies` |
| Laufzeitimporte unter `client/`, Build-Werkzeuge, Linter, Test-Frameworks | `devDependencies` |
| Ausschließlich `import type` (überall im Repository) | `devDependencies` |
| Vorinstallierte, nicht registrierte optionale Plugins (`preinstall-only`) | `devDependencies` |

- `pnpm build` prüft statisch, dass jeder Wertimport in `server/`, `database/` und `cli/` durch `dist/package.json` abgedeckt ist (dynamisch berechnete Spezifizierer wie ``import(`${name}/index.js`)`` lassen sich nicht statisch prüfen und müssen manuell in `dependencies` eingetragen werden).
- Fügt die shadcn-CLI reine Client-Pakete (wie `react-day-picker`) hinzu, verschieben Sie diese aus `dependencies` nach `devDependencies`, damit sie nicht in die produktiven Server-`node_modules` gelangen. Belassen Sie `@nocobase/i18n` mit seinem `^`-Bereich in `dependencies`, da es auch vom Server genutzt wird.

## Datenbankressourcen

Datenbank-Assets werden pro Verbindung unter `database/<connection>/` gruppiert:

- `migrations/`: Nur erweiterbare, ausführbare Schema- und Metadatenänderungen. Ändern Sie niemals bereits angewendete Migrationen; fügen Sie stattdessen neue Migrationen hinzu.
- `seeds/`: Erforderliche Initialdaten und optionale Beispieldaten (`sample: true`).
- `metadata/`: Optionales committetes Metadaten-JSON (`<name>.json`), das Titel, Beschreibungen und Relationen für externe Datenbanken ergänzt.
- `collections/`: Generierter Inspektions-Cache (`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`). In `.gitignore` aufgeführt, niemals manuell bearbeitet, automatisch aktualisiert durch `db apply` / `pnpm dev` oder neu erzeugt über `pnpm nocobase collections generate`.

Plugins für die Standardverbindung legen Datenbank-Assets unter `database/migrations/` und `database/seeds/` ab. Wenn benannte Verbindungen über `database.connections` deklariert werden (wie `main: {}` in Enterprise-Geschäftsportalen oder Plugins mit mehreren Verbindungen), liegen die Assets unter `database/<connection>/migrations/` und `database/<connection>/seeds/`. Siehe [Datenbankerweiterungen](../plugins/extensions/database.md).

## Lokale Plugins, Portale und interne Workspace-Pakete

Eine Anwendung bleibt im Workspace-Stammverzeichnis und deklariert `packages: ['packages/*']` in `pnpm-workspace.yaml` mit einer einzigen gemeinsamen `pnpm-lock.yaml`:

```tree
packages/
├── app-plugin-orders/            # Lokales Laufzeit-Plugin
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # Enterprise-Geschäftsportal (erstellt über `@nocobase/create-portal`, optional)
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # Eigenständiges UI-Registry-Paket (optional)
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # Gewöhnliches internes gemeinsames Paket (optional)
    ├── src/
    └── package.json
```

- Gewöhnliche interne Pakete können `"private": true` bleiben und über `"workspace:*"` referenziert werden (in `dependencies` bei Import durch Server/CLI oder in `devDependencies` bei reiner Client-Nutzung). Importieren Sie ein Geschwisterpaket niemals über relative Dateisystempfade.
- Definieren Sie `exports` mit Verweis auf `./src/...` für die Entwicklung (mit `./dist/*.d.ts` für Typen) und `publishConfig.exports` mit Verweis auf `./dist/*.js`, damit `pnpm build` kompilierte Laufzeitpakete in `dist/vendor` einbettet.
- Jedes interne Paket unter `packages/**` muss ein eigenes nicht-leeres `check`-Skript definieren (`pnpm check:packages` prüft und führt diese vor den Anwendungsprüfungen aus; Root-Oxlint und Prettier schließen `packages/` aus). Siehe [Plugin-Struktur](../plugins/start/plugin-structure.md) und [Portal-Struktur](../portal/start/portal-structure.md).

## Zuständigkeit für Agenten-Anleitungen

| Pfad | Zielgruppe und Zuständigkeit |
| --- | --- |
| `AGENTS.md` | Kompakter, stets aktiver Index (<= 32 KB) mit Verweisen auf `.agents/rules/`; gepflegt von der Anwendung |
| `.agents/rules/` | Projektspezifische Regeln (`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`); gepflegt von der Anwendung |
| `.agents/skills/` (und `.claude/skills/`) | Synchronisierte schreibgeschützte Kopien aus installierten NocoBase-Paketen und Plugins; über `pnpm nocobase skills sync` aktualisieren, niemals von Hand bearbeiten |
| `ai/skills/` | Anwendungseigene Skills, ausgeliefert mit der eigenen gebrandeten CLI der App (`nocobase.cli`) |
| `AGENTS.md` und `skills/<name>/SKILL.md` von Plugins/Portalen | Wartungsleitfaden und Anwender-Skills von Plugins oder Portalen; innerhalb des Pakets gepflegt |

## Generierte Dateien und Versionskontrolle

- **Nicht committen:** `dist/`, `node_modules/`, `storage/` (persistente Laufzeitdaten – generiert bedeutet nicht entbehrlich), `database/<connection>/collections/`, `.agents/skills/`, `.claude/skills/`, `config.yml`.
- **Committen:** `config.example.yml` (ohne echte Secrets), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/rules/`, `AGENTS.md`, `ai/skills/`, `client/overrides/`, `server/overrides/` sowie `database/<connection>/metadata/` (für externe DBs).

## Weiterführende Dokumentation

- Verzeichnisrollen, Pfad-Aliase und tägliche Projektbefehle: [Projektstruktur](../app/start/project-structure.md)
- Integrierte Konfigurationsabschnitte, Umgebungsvariablen und Fehlercodes: [Konfigurationsreferenz](configuration.md)
- Vollständige `pnpm nocobase`-Befehls- und JSON-Ausgabereferenz: [CLI-Referenz](cli.md)
- Kernpakete des Frameworks und vorinstallierte Anwendungs-Plugins: [Kernpakete und Plugins](packages-and-plugins.md)
