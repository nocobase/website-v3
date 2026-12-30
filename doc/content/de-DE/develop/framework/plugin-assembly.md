---
title: "Plugin-Assemblierung"
metaDescription: "Tiefgehender Überblick über das explizite statische Drei-Laufzeiten-Assemblierungsmodell in NocoBase 3, dreischichtige Client-React-Provider und Seiten-Overrides, Server-Konfiguration und In-Place-/api-Ersetzungspipeline, CLI-Topic-Zuschnitt, Build-Hooks sowie Tools für Registrierung, Eject und Skills-Sync."
---

NocoBase 3 verwendet ein **explizites statisches Assemblierungsmodell**, statt zur Laufzeit implizit `node_modules` oder Anwendungsverzeichnisse zu durchsuchen. Jede der drei Anwendungslaufzeiten – Client, Server und CLI – besitzt eine eigene Composition Root, die Host-Deklarationen und alle Plugin-Beiträge zur Build-Zeit und beim Start deterministisch zusammenführt.

> [!TIP]
> Diese Seite richtet sich an Entwickler, die verstehen möchten, wie Plugins in alle drei Laufzeitumgebungen eingebunden werden, wie Konflikte und Overrides validiert werden und wie die CLI-Quellcode-Orchestrierung funktioniert. Für die praktische Plugin-Entwicklung siehe [Plugin-Struktur](../plugins/start/plugin-structure.md) und [Konfigurationserweiterungen](../plugins/extensions/configuration.md). Die Phasenreihenfolge beim Start und Herunterfahren beschreibt [Start-Lebenszyklus](startup-lifecycle.md). Informationen zur fünfstufigen Konfiguration finden Sie unter [Konfiguration laden](configuration-loading.md).

## Explizites statisches Drei-Laufzeiten-Assemblierungsmodell

Das Installieren eines Pakets aktiviert ein Plugin nicht automatisch; ein Plugin wirkt in einer Laufzeitumgebung erst mit, nachdem sein öffentlicher Export dem Composition-Root-Array dieser Laufzeitumgebung hinzugefügt wurde.

::figure plugin-assembly-overview | Explizite statische Drei-Laufzeiten-Assemblierung und Toolchain-Kreislauf in NocoBase 3

### Composition Roots und Paketnamensvertrag

Jede der drei Laufzeitumgebungen besitzt eine eigene Composition-Root-Datei, eine Registrierungs-Hilfsfunktion und eine eigene Form der Array-Einträge:

| Laufzeitumgebung | App-Composition-Root | Registrierungs-Helper | Plugin-Export-Subpfad | Form des Eintrags |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Funktionsaufruf, z. B. `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Wertreferenz, z. B. `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Wertreferenz, z. B. `agents` |

Assemblierung und Tooling folgen vier gemeinsamen Regeln:

- **Gemeinsame Doppelpräfix-Konvention**: Erkennt sowohl gescopte `app-plugin-*`-Pakete als auch Enterprise-Multi-Portal-Pakete vom Typ `app-portal-*` und wendet dieselben Ableitungsregeln für Kurznamen und lokale Import-Bezeichner an.
- **Array-Reihenfolge ist Beitragsreihenfolge**: Plugins werden strikt in der Reihenfolge zusammengeführt, in der sie im Composition-Root-Array stehen; das Entfernen von Import und Array-Eintrag deaktiviert das Plugin für diese Laufzeitumgebung.
- **Nur benötigte Oberflächen exportieren, Veraltungen deklarieren**: Ein Plugin muss lediglich die Laufzeit-Einstiegspunkte exportieren, die es tatsächlich implementiert (ein reines Server-Plugin lässt `./client` weg, und ein reines Skills-Paket benötigt keine Laufzeit-Einstiegspunkte); veraltete Einträge unter `nocobase.deprecatedEntries` in der `package.json` werden von den Registrierungs-Tools automatisch übersprungen.
- **Explizites Wrapping für Nicht-Plugin-Pakete**: Gewöhnliche Pakete, die nur Übersetzungen oder leichtgewichtige Erweiterungen beisteuern (etwa `@nocobase/audit`), lassen sich dennoch mit `defineClientPlugin()` umschließen und explizit in der Composition Root registrieren.

Die Verpflichtung zu statischen ES-Importen liefert drei zentrale Vorteile: **zur Build-Zeit analysierbare Grenzen** (Bundler schließen unregistrierte Plugins aus Artefakten aus), **vollständig deterministische Startreihenfolge über Umgebungen hinweg** und **null Nebeneffekte beim Import** (`define*Plugin()` gibt ausschließlich eingefrorene Deklarationen oder Factories zurück – Datenbankverbindungen, Timer oder DOM-Zugriffe auf oberster Modulebene sind untersagt).

## Client-Plugin-Assemblierung

Auf dem Client führt `resolveAppRuntime()` die Host-Deklaration aus `defineAppRuntime()` mit den Plugins aus `client/plugins.ts` zu einem schreibgeschützten `AppRuntimeContext` zusammen:

| Client-Beitrag | Quellen | Zusammenführungs- und Reihenfolgeregeln |
| --- | --- | --- |
| `config` | App, Plugins | Vorlagenfreie Client-Standardkonfigurationsabschnitte; pluginübergreifende Ersetzung deklariert explizit `{ factory, replaces }`, und ein gleichnamiger Host-Abschnitt unter `client/config/` überschreibt auf natürliche Weise |
| `serviceProviders` | App, Plugins | Anwendungs-Provider stehen zuerst, gefolgt von Plugin-Providern in Registrierungsreihenfolge; jeder erhält den Kontext `{ packageName, source, options }` |
| `reactProviders` | App, Plugins | Werden zunächst in die Schichten `root`, `application` und `extension` gruppiert und anschließend innerhalb jeder Schicht stabil topologisch nach `before` / `after` sortiert |
| `routes` | App, Plugins | Zusammengeführt über drei Flächen: Hauptrouten `/`, Systemeinstellungen `/settings` und persönliche Einstellungen `/me` |
| `routeComponentOverrides` | App, Plugins, Eject | In der Reihenfolge „Plugin → App → Eject“ verkettet; ersetzt ausschließlich den Loader der Seitenkomponente und deren Darstellung |
| `locales` | App, Plugins | Unterstützte Sprachen werden durch die Anwendung bestimmt; Plugins registrieren Namespaces unter ihrem eigenen `packageName` |
| `headerActions` / `userMenuItems` | App, Plugins | Über eindeutige `name`-Werte zusammengeführt und nach `order` sortiert (bei Gleichstand bleibt die Registrierungsreihenfolge erhalten), danach über die zugehörigen `Overrides` ausgeblendet oder ersetzt |
| `layoutExtensions` | Nur Plugins | In Registrierungsreihenfolge über eindeutige `name`-Werte gesammelt für `provider` im angemeldeten Layout und Sidebar-`aside`-Drawer |

### Dreischichtige React-Provider-Isolation und topologische Sortierung innerhalb einer Schicht

Client-React-Provider werden von außen nach innen über drei feste Schichten geschachtelt: **äußere Schicht `root`** (nur Anwendung, etwa globales Theme und Error Boundaries), **mittlere Schicht `application`** (nur Standard-Anwendungsschicht) und **innere Schicht `extension`** (nur Plugins, stets innerhalb des Basiskontexts der Anwendung eingebettet und unfähig, die `root`-Schicht zu verdrängen). Deklariert ein Plugin eine Anwendungsschicht oder eine Anwendung eine Erweiterungsschicht, schlägt der Start sofort fehl.

Jeder Provider erhält eine vollqualifizierte eindeutige ID `<packageName>:<name>`. `before`-/`after`-Bedingungen innerhalb einer Schicht dürfen nur auf vorhandene IDs derselben Schicht verweisen und werden per stabiler topologischer Kahn-Sortierung aufgelöst (Knoten ohne Einschränkung werden in ihrer ursprünglichen Registrierungsreihenfolge entnommen); schichtübergreifende Verweise, fehlende Ziele oder Zyklen blockieren den Start sofort.

### Zusammenführung über drei Routenflächen, Bereinigung und Override-Validierung

`defineAppRoutes()` (Anwendungswurzel), `defineSystemSettingsRoutes()` (Standard `/settings`, durch die Anwendung über `systemSettingsRoutes: false` deaktivierbar) und `definePersonalSettingsRoutes()` (Standard `/me`, über `personalSettingsRoutes: false` deaktivierbar) verschmelzen zu einem einheitlichen Routenbaum mit gemeinsamer Authentifizierung, Autorisierung und Lazy Loading. Nur die Anwendung darf `defineSettingsCategories()` aufrufen, um Einstellungskategorien anzuordnen; Plugins können lediglich neue Kategorien deklarieren oder Seiten an bestehende anhängen.

Nach dem Zusammenführen durchlaufen Routenbaum und UI-Erweiterungen drei Stufen (auf der linken Seite des nachfolgenden Diagramms dargestellt):

1. **Routenbereinigung (`excludedRouteIds` und `disabled`)**: Entfernt gezielte paketqualifizierte IDs samt Teilbäumen, räumt leer gewordene Nicht-Kategorie-Gruppen automatisch auf (gemeinsame Einstellungskategorien bleiben erhalten) und vermerkt entfernte Einträge in einer Ausschluss-Map, um bewusste Ausschlüsse von Tippfehlern zu unterscheiden.
2. **Seitenkomponenten-Overrides (`routeComponentOverrides`)**: Override-Quellen werden in der Reihenfolge „Plugin → App → Eject“ verkettet, wobei ausgeschlossene `routeId`-Einträge automatisch übersprungen werden. Doppelte Overrides für dieselbe `routeId` werden abgelehnt, und Ziele müssen echte Seiten sein (keine Gruppen oder fehlenden Routen); ein Override tauscht nur den Komponenten-Loader und optional `presentation` aus, während Pfade und Zugriffs-Metadaten erhalten bleiben.
3. **Header-/Menü-Overrides und Shortcut-Validierung**: `headerActionOverrides` und `userMenuItemOverrides` schlagen sofort fehl, wenn sie auf einen nicht registrierten `name` verweisen; beim Start wird außerdem jede `routeId` validiert, auf die Header-Aktionen, Kontomenü-Einträge oder Sidebar-Shortcuts verweisen – Ziele müssen echte Seiten sein, und Verweise auf absichtlich von der Anwendung ausgeschlossene Seiten bestehen die Prüfung und werden automatisch herausgefiltert.

## Server-Plugin-Assemblierung

Auf dem Server lösen `resolveAppServerPlugins()`, `resolveAppRuntime()` und `Application` die Plugins gemeinsam auf und assemblieren sie. Jedes Plugin ruft `defineServerPlugin()` auf, um `packageName`, das absolute `baseDir` und seine Beiträge zu deklarieren:

| Server-Beitrag | Assemblierungszeitpunkt | Zentrale Einschränkungen und Verhalten |
| --- | --- | --- |
| `config` | `resolveAppRuntime()` (vor Datenbankverbindung) | Vorlagenfreie Standardkonfigurationsabschnitte; unterstützt `{ factory, replaces }`, um den gleichnamigen Abschnitt eines anderen Plugins explizit zu ersetzen, während Host-Abschnitte aus `server/config/` natürlich überschreiben; das Deklarieren reservierter Bootstrap-Abschnitte (`config`, `database`, `secrets`, `server`, `snowflake`) ist verboten |
| `configVariants` | Vor dem Laden der Umgebungsvariablen | Wird vor der Auflösung der `env`-Ebene in die Konfigurations-Engine zusammengeführt, sodass dynamische Varianten-ENV-Mappings und Schwärzungsregeln greifen; siehe [Konfiguration laden](configuration-loading.md) |
| `requiredConfigSections` | Plugin-Definition oder statische Eigenschaft am Provider | Deklariert benötigte Konfigurationsabschnitte statisch, damit `config check` ohne Instanziierung von Providern validieren kann |
| `serviceProviders` | `Application.addRuntimeContributions()` | Registriert zuerst alle Plugin-Provider der Reihe nach, gefolgt von den eigenen Providern der Anwendung |
| `routes` | `Application.registerRoutes()` | Trennt `scope: 'api'` (gemountet unter dem einheitlichen `/api`-Router) und `scope: 'root'` (gemountet unter dem Root-`/`-Router) |
| `locales` | Nach Anbindung von Datenbank und Konfigurations-Store | Lädt beim Start nur die Standardsprache; weitere Sprachen werden bei Bedarf pro Anfrage nachgeladen |
| `database` | Phase zur Auflösung von Datenbankaufgaben | Löst Migrations- und Seed-Verzeichnisse sowohl für die Standardverbindung als auch für benannte Verbindungen auf |

> [!NOTE]
> Globale HTTP-Middleware und API-Middleware sind anwendungsseitige Fähigkeiten, die an `Application` über `addHttpMiddleware()` und `addApiMiddleware()` registriert werden; sie sind keine Plugin-Deklarationsfelder in `defineServerPlugin()`.

### Mehrverbindungs-Datenbankpfade und `nocobase-db-manifests`

Die Server-Plugin-Auflösung erzwingt, dass `baseDir` ein absoluter Pfad ist und jeder Datenbank-Subpfad mit `./` ohne `..`-Traversal beginnt. Plugins können flache `migrations` / `seeds` für die Standardverbindung sowie Aufgaben für benannte Verbindungen unter `database.connections.<name>` deklarieren (ausgelassene Pfade verweisen standardmäßig auf `./database/<name>/{migrations,seeds}`).

Da der Migrations- und Seed-Verlauf die SHA-256-Prüfsumme des TypeScript-Quelltexts verfolgt, muss jedes Plugin mit Datenbankaufgaben nach der Kompilierung `nocobase-db-manifests` ausführen, um `.manifest.json` (mit `sourceChecksum` und `artifactChecksum`) neben den kompilierten Verzeichnissen `migrations` und `seeds` zu erzeugen. Vor dem Import prüft der Laufzeit-Loader die Integrität der Artefakte und gleicht die Verlaufstabellen über `sourceChecksum` ab, sodass Quellcode- und kompilierte Builds dieselbe Aufgabenidentität erhalten.

### `/api`-Routen-Deduplizierung und In-Place-Override-Pipeline

Hono ordnet Routen in Registrierungsreihenfolge zu, sodass eine später registrierte doppelte Route stillschweigend zu totem Code würde. Um dies zu verhindern, führt `Application.registerRoutes()` vor dem Mounten von `/api` eine vollständige Deduplizierungs- und In-Place-Override-Pipeline aus. Das folgende Diagramm stellt die Client-Assemblierungsschutzmechanismen und die Server-`/api`-Override-Pipeline einander gegenüber:

::figure plugin-override-pipelines | Konfliktschutz und Override-Pipelines auf Client und Server

`assertNoDuplicateApiRoutes()` und `planApiRouteOverrides()` erzwingen vier zentrale Garantien:

- **Parameter-normalisierte Deduplizierung**: Sammelt sämtliche `scope: 'api'`-Routen, integrierte `/swagger`- und `/cli`-Routen sowie während `boot()` registrierte weitergeleitete `forwardedApiRoutes`; normalisiert `/users/:id` und `/users/:userId` auf dasselbe Muster (prüft nur Endpoints, keine Middleware) und blockiert den Start bei Kollisionen sofort.
- **Reihenfolgetreue In-Place-Ersetzung und Catch-all-Abfang**: Beim Überschreiben einer regulären Route **ersetzt der neue Endpoint die ursprüngliche Route exakt an ihrem Platz** (etwa stört ein Override von `/users/:userId` niemals eine zuvor registrierte statische Route `/users/options`); wird das Ziel durch eine Catch-all-Route (wie `/auth/*`) bedient, wird der Override unmittelbar vor dem Catch-all eingefügt und übernimmt ausschließlich diesen konkreten Pfad.
- **Strikter Schutz vor stillen Fehlern**: Der Start schlägt sofort fehl bei verwaisten Overrides ohne passendes Ziel (etwa wenn ein Plugin-Upgrade einen Pfad umbenennt), beim Überschreiben eigener Anwendungsrouten (bearbeiten Sie stattdessen direkt den Anwendungscode), beim Überschreiben einer zur Laufzeit weitergeleiteten Route, bei doppeltem Überschreiben desselben Endpoints sowie bei Verwendung von `use()` oder Wildcard-`all()` innerhalb eines Override-Routers.
- **Mount-Reihenfolge im Einklang mit Dokumentation und Introspektion**: Mountet zuerst den überschriebenen `/api`-Router samt `apiNotFoundHandler`, danach `root`-Routen (sodass SPA-`/*`-Catch-alls niemals unbekannte API-Pfade verschlucken) und ruft zuletzt `apiDocs.attach()` auf – damit bilden `/api/swagger`, `/api/cli/manifest` und `inspectApiRoutes(app)` exakt die tatsächlich aktiven Routen ab.

## CLI-Assemblierung und Build-Hooks

CLI-Plugins werden mit `defineCliPlugin()` deklariert und in `cli/plugins.ts` über `defineCliPlugins()` zusammengefasst. Während der Assemblierung gelten drei Regelsätze:

- **Topic-Ableitung und -Erweiterung**: Entfernt automatisch den Paket-Scope sowie das Präfix `app-plugin-` / `app-portal-` (bzw. das nachgestellte `-cli` bei Nicht-Plugin-Paketen), um das Top-Level-Topic abzuleiten; ein explizites `topic`, das vom abgeleiteten Namen abweicht, schlägt sofort fehl. Begleit- oder Erweiterungs-Plugins können `extendsTopic` (schließt `topic` aus) deklarieren, um Unterbefehle unter einem bestehenden Plugin-Topic hinzuzufügen, ohne einen neuen Top-Level-Namespace zu beanspruchen.
- **Zweigleisige Befehle und Zuschnitt zur Entwicklungszeit**: `commands` und `rootCommand` bleiben sowohl in Quellcode-Workspaces als auch in gebauten `dist/cli/index.js`-Artefakten verfügbar; `devCommands` und `devRootCommand` (schließt `rootCommand` aus) existieren ausschließlich in Quellcode-Workspaces und werden beim Bau von `dist/` automatisch entfernt. Befehlsklassen nutzen Duck-Type-Validierung, um versionsübergreifende `instanceof`-Abweichungen zu vermeiden, und unterstützen durch Doppelpunkte getrennte verschachtelte Unterbefehle.
- **Build- und Dev-Pipeline-Hooks**:

| Pipeline | Feld | Verfügbare Phasen | Auslösesemantik |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Werden an Artefakt-Bereitschaftspunkten ausgelöst; `beforeBuild` läuft **nach** dem Leeren von `dist`, sodass Hooks sicher nach `dist` schreiben können |
| `pnpm dev` | `devHooks` | `beforeDev` | Der Dev-Modus startet parallele langlebige Client- und Serverprozesse, weshalb nur eine Vorstart-Phase existiert |

Jeder Hook gibt `command: string[]` an und startet direkt ohne Shell einen Kindprozess. Das verhindert Leerzeichen-Escaping-Probleme sowie plattformspezifische Abweichungen und schließt `&&`, Pipes oder Inline-Umgebungsvariablen-Präfixe bewusst aus.

## Quellcode-Orchestrierungs-Toolchain: Registrierung, Eject und Skills-Sync

Rund um die expliziten Composition Roots bietet die CLI drei automatisierte Quellcode-Orchestrierungsmechanismen, um Registrierung, Quellcode-Übernahme und KI-Leitlinien zu pflegen, ohne handgeschriebenen Code zu beschädigen:

- **Präzise AST-geführte Text-Splices für `plugin register` / `unregister`**: Die Befehle arbeiten zweiphasig nach dem `plan/apply`-Prinzip (mit `--dry-run`-Vorschau und Snapshot-Rollback im Fehlerfall) und bearbeiten `client/plugins.ts`, `server/plugins.ts` sowie `cli/plugins.ts` anhand von AST-Byte-Offsets. So bleiben eigene Kommentare, Leerzeilen und Reihenfolgen erhalten, während `exports` und `nocobase.deprecatedEntries` geprüft werden, um ungültige Importe auszuschließen. Konfigurationsabschnitte nutzen bevorzugt die vorlagenfreie Einbindung über `defineServerPlugin({ config })` / `defineClientPlugin({ config })`; bei Legacy-Vorlagen-Plugins, die noch `nocobase.appConfig` deklarieren, kopiert und verdrahtet die Registrierung `server/config/` automatisch, und die Deregistrierung prüft, ob die Datei angepasst, referenziert oder geteilt wird – sie bleibt erhalten, falls ein Löschen unsicher wäre.
- **Quellcode-Übernahme und vollständige Neugenerierung für `plugin eject`**: Kopiert deklarierte Eject-fähige Einheiten nach `client/overrides/<package>/...` oder `server/overrides/<package>/...` (handgeschriebene Overrides für Nicht-Plugin-Routen liegen im reservierten Verzeichnis `server/overrides/_app/`) und stellt in der ersten Zeile einen Tracking-Header mit Version und SHA-256 voran:

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` und `server/overrides/index.ts` werden niemals inkrementell gepatcht, sondern stets vollständig aus den Kopien auf der Festplatte neu generiert und in `routeComponentOverrides` / `apiRouteOverrides` eingebunden. Führen Sie nach Plugin-Upgrades `pnpm nocobase plugin eject --status` aus, um Upstream-Änderungen zu erkennen (siehe [Quellcode-Anpassung](../plugins/delivery/source-customization.md)).
- **Skills-Synchronisierung und Spiegelung über `skills sync`**: Liest `skills/nocobase-*`-Verzeichnisse aus direkten Anwendungsabhängigkeiten und registrierten Plugins aller drei Laufzeitumgebungen, synchronisiert sie nach `.agents/skills/`, dokumentiert die Zuständigkeit in `.agents/.skills-sync.json` (ohne `.agents/rules/` oder anwendungseigene Dateien anzutasten) und spiegelt sie als relative Symlinks nach `.claude/skills/`, sodass unterschiedliche KI-Coding-Agenten stets auf eine gemeinsame aktuelle Kopie zugreifen.

## Weiterführende Dokumentation

- Phasenbarrieren und Startreihenfolge der drei Laufzeitumgebungen: [Start-Lebenszyklus](startup-lifecycle.md)
- Container-State-Machine und paketübergreifende Token-Angleichung: [Dependency-Injection-Container](dependency-injection.md)
- Fünfstufige Konfigurationszusammenführung, vorlagenfreie Plugin-Konfiguration und Varianten: [Konfiguration laden](configuration-loading.md)
- Deklaration von Plugin-Konfiguration, pluginübergreifende Ersetzung und Migrationen: [Plugins entwickeln › Konfigurationserweiterungen](../plugins/extensions/configuration.md)
- Plugin-Verzeichnisstruktur, Export-Oberflächen und Manifest-Metadaten: [Plugin-Struktur](../plugins/start/plugin-structure.md)
- Plugin-Seiten und Server-Routen mit `plugin eject` übernehmen: [Quellcode-Anpassung](../plugins/delivery/source-customization.md)
- Übersicht der Kernpakete und integrierten Plugins: [Kernpakete und Plugins](../reference/packages-and-plugins.md)
