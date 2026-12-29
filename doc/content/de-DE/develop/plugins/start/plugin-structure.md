---
title: Plugin-Struktur
metaDescription: "Erfahren Sie, wo NocoBase-3-Plugins im App-Workspace liegen, wie das vollständige Verzeichnislayout den 12 --with-Fähigkeiten zugeordnet ist und welche Regeln für Drei-Laufzeiten-Verdrahtung, package.json-Metadaten, paarige Exporte, Abhängigkeiten und Build-Ausgaben gelten."
---

Nachdem Sie [Ihr erstes Plugin schreiben](first-plugin.md) abgeschlossen haben, dient diese Seite als strukturelle Referenz für ein NocoBase-3-Plugin: Einbettung im Workspace, Verzeichnisse und Zuordnung zu `--with`-Fähigkeiten, Verdrahtung über drei Laufzeiten, Manifest-Verträge, Abhängigkeitsregeln und Build-Grenzen.

## Wo ein Plugin in einer Anwendung liegt

Lokale Plugins entstehen unter `packages/app-plugin-<name>/` im pnpm-Workspace der Anwendung. Die Anwendung verwaltet die Abhängigkeitsverknüpfung sowie die explizite Laufzeitregistrierung:

```text
my-app/
├── client/plugins.ts                          # Registriert ./client-Einstiegspunkte von Plugins
├── server/plugins.ts                          # Registriert ./server-Einstiegspunkte von Plugins
├── cli/plugins.ts                             # Registriert ./cli-Einstiegspunkte von Plugins (falls vorhanden)
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # Client-Seiten, Routen, Komponenten, Übersetzungen
│       ├── server/                            # Server-Routen, Services, Jobs, Übersetzungen
│       ├── shared/                            # Gemeinsam genutzte Typen und reine Hilfsfunktionen
│       ├── tests/                             # Nach Fähigkeiten gegliederte Tests
│       ├── package.json                       # Eigenständiges Manifest, Exporte und Skripte
│       └── AGENTS.md                          # Leitfaden für die Plugin-Quellcodeentwicklung
├── package.json                               # Verweist per workspace:* auf das lokale Plugin
└── pnpm-workspace.yaml                        # Bindet packages/* in den Workspace ein
```

`client/plugins.ts`, `server/plugins.ts` und `cli/plugins.ts` der Anwendung legen fest, welche Plugins geladen werden; `client/plugin.ts`, `server/plugin.ts` und `cli/index.ts` des Plugins deklarieren, was das Plugin beiträgt.

## Verzeichnislayout und Fähigkeitszuordnung

Der folgende Baum zeigt die Gesamtheit aller von `@nocobase/create-plugin` unterstützten Fähigkeiten. Es werden nur Verzeichnisse für Ihre gewählten `--with`-Fähigkeiten erzeugt; `client/pages/` und `templates/` kommen bei Bedarf hinzu, und `dist/` entsteht beim Build:

```text
packages/app-plugin-demo/
├── client/                                     # Client (optional)
│   ├── components/                             # Plugin-eigene Komponenten (einschließlich shadcn-Quellcode)
│   ├── contexts.ts                             # React-Context-Definitionen
│   ├── index.ts                                # Öffentlicher ./client-Einstiegspunkt (exportiert Factory)
│   ├── locales/                                # Lazy-geladene Client-Übersetzungen für 12 Sprachen
│   ├── pages/                                  # Bei Bedarf: Lazy-geladene Seitenmodule
│   ├── plugin.ts                               # Statische Client-Deklaration (defineClientPlugin)
│   ├── providers/                              # Client-ServiceProvider und Lifecycle
│   ├── react-providers/                        # React-Provider-Deklarationen
│   ├── routes.ts                               # Routen- und Menüdeklarationen
│   └── styles.css                              # shadcn-Generierungseinstiegspunkt
├── server/                                     # Server (optional)
│   ├── config.ts                               # Bei Bedarf: nebenwirkungsfreie Config-Factory
│   ├── index.ts                                # Öffentlicher ./server-Einstiegspunkt und gezielte Exporte
│   ├── jobs/                                   # JobExecutor-Jobs und zugehöriger Provider
│   ├── locales/                                # Lazy-geladene Server-Übersetzungen für 12 Sprachen
│   ├── plugin.ts                               # Statische Server-Komposition und absolutes baseDir
│   ├── providers/                              # ServiceProvider-Registrierung und Lifecycle
│   ├── routes/                                 # HTTP-Beiträge (defineApiRoutes / defineRootRoutes)
│   ├── services/                               # Fachliche Implementierungen
│   └── tokens.ts                               # Öffentliche Service-Verträge und originale ServiceTokens
├── database/                                   # Datenbankressourcen (optional)
│   ├── migrations/                             # Entwürfe (.ts.example wird als .ts aktiv)
│   └── seeds/                                  # Entwürfe (.ts.example wird als .ts aktiv)
├── cli/                                        # CLI (optional)
│   ├── index.ts                                # Öffentliche ./cli-Plugin-Deklaration
│   └── info.ts                                 # Befehlsimplementierung
├── templates/                                  # Bei Bedarf: nocobase.appConfig-Vorlagen
├── skills/                                     # Integrationsanleitung für App-Agenten (optional)
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # Gegliedert in client / server / database / cli
├── dist/                                       # Build-Ausgabe (JS, .d.ts, Datenbank-.manifest.json)
├── components.json                             # shadcn-Konfiguration (base-nova) für Client-Code
├── package.json                                # Manifest, nocobase-Metadaten, Exporte, Skripte
├── package.ts                                  # Marker-Datei, damit auch leere Pakete bauen
├── tsconfig.json                               # TypeScript-Kompilierungs- und Typprüfkonfiguration
├── oxlint.config.ts                            # Lint-Konfiguration auf Basis von @nocobase/dev-config/oxlint
├── vitest.config.ts                            # Testkonfiguration
├── AGENTS.md / CLAUDE.md                       # Leitlinien für die Pflege des Plugin-Quellcodes
└── README.md / CHANGELOG.md                    # Paketdokumentation und Changelog
```

Jede `--with`-Fähigkeit entspricht bestimmten erzeugten Dateien und einem automatisch abgeleiteten Laufzeiteinstiegspunkt (`--empty` erstellt nur die Paketgrundlage ohne Laufzeiteinstiegspunkt; `--with all` wählt alle 12 aus):

| Kategorie | `--with`-Wert | Erzeugte Verzeichnisse / Dateien | Abgeleiteter Laufzeiteinstiegspunkt |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` und Tests | `./client` (`client/index.ts`, `client/plugin.ts`) |
| Client | `client.service-providers` | `client/providers/` und Tests | `./client` |
| Client | `client.react-providers` | `client/contexts.ts`, `client/react-providers/`, `client/components/provider.tsx` | `./client` |
| Client | `client.locales` | `client/locales/` (Grundgerüst für 12 Sprachen) | `./client` |
| Client | `client.components` | `client/components/plugin-component.tsx` und öffentlicher Export | Nur Komponenten-Export (kein `./client`-Plugin-Einstiegspunkt) |
| Server | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts` | `./server` (`server/index.ts`, `server/plugin.ts`) |
| Server | `server.routes` | `server/routes/index.ts` und Tests | `./server` |
| Server | `server.jobs` | `server/jobs/` (`JobExecutor` und zugehöriger Provider) | `./server` |
| Server | `server.locales` | `server/locales/` (Grundgerüst für 12 Sprachen) | `./server` |
| Datenbank | `database` | `database/migrations/`, `database/seeds/` (`.ts.example`) und Manifest-Build | `./server` |
| CLI | `cli` | `cli/index.ts`, `cli/info.ts` und Tests | `./cli` (`cli/index.ts`) |
| Skills | `skills` | Entwurf `skills/<plugin-skill-name>/SKILL.md` | Kein Laufzeiteinstiegspunkt |

Behalten Sie zwei Konventionen im Blick:
- Das Anlegen von `client/pages/` registriert Routen nicht automatisch (deklarieren Sie sie in `client/routes.ts`), und Dateien in `server/jobs/` werden nicht automatisch erkannt (registrieren Sie Executoren im zugehörigen `ServiceProvider`).
- Sprachverzeichnisse erfordern die explizite Auswahl von `client.locales` oder `server.locales`; Routen oder Provider allein erzeugen diese Verzeichnisse nicht.

## Statische Deklarationen und Drei-Laufzeiten-Verdrahtung

Die Verdrahtung von Client, Server und CLI bleibt vollständig unabhängig voneinander:

```text
Client: client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **Client-Einstiegspunkt (`defineClientPlugin()`)**: exportiert eine Factory-Funktion mit typisierten Registrierungsoptionen und deklariert `serviceProviders`, `reactProviders`, `routes`, `locales` sowie optional `routeComponentOverrides` (es gibt keinen Client-`config`-Beitrag).
- **Server-Einstiegspunkt (`defineServerPlugin()`)**: exportiert eine statische Plugin-Definition direkt und muss ein absolutes `baseDir: path.resolve(import.meta.dirname, '..')` deklarieren (auch ohne Datenbankressourcen), damit kompilierte Plugins Migrationen, Seeds und Jobs zuverlässig finden.
- **Statische Deklarationen ohne Top-Level-Nebenwirkungen**: Das Importieren eines Deklarationsmoduls darf niemals Verbindungen zu Services öffnen, Listener registrieren, Timer starten oder auf das DOM zugreifen. Laden Sie Seitenkomponenten, Sprachressourcen und umfangreiche SDKs per Lazy Loading an den Blattgrenzen. Das Hinzufügen einer Route oder Seite in einem bereits registrierten Plugin erfordert keine erneute Registrierung in der Anwendung.

## Manifest, Abhängigkeiten und Ressourcenzuständigkeit

### `package.json`-Metadaten und paarige Exporte

Jedes Plugin pflegt seine eigene `package.json` (beginnend bei `3.0.0-beta.0` auf der NocoBase-3-Linie `>= 3.0.0`, mit `private: true` für anwendungslokale Plugins):

- **`exports` und `publishConfig.exports` paarig halten**: Während der Entwicklung zeigt `exports` auf die TypeScript-Quellen (`./client/index.ts`, `./server/index.ts`); `publishConfig.exports` zeigt auf die kompilierten Dateien `./dist/.../*.js` und `.d.ts`. Anwendungs-Builds lesen `publishConfig.exports` auch für lokale Workspace-Plugins – halten Sie beide Zuordnungen daher stets synchron.
- **`nocobase`-Metadaten**:
  - `title`, `description` (einzelne Zeichenkette oder 12-Sprachen-Zuordnung) und optional `docs`: werden unter **System settings › System › Plugins** angezeigt (die entwicklerorientierte `package.json#description` erscheint dort nie).
  - `appConfig`: deklariert Metadaten und Vorlagendatei für automatisch verdrahtete Konfigurationsabschnitte (siehe [Konfigurationserweiterungen](../extensions/configuration.md)).
  - `ejectable`: deklariert Seiten und API-Routen, die eine Anwendung per `nocobase plugin eject` übernehmen darf (siehe [Quellcode-Anpassung](../delivery/source-customization.md)).
  - `deprecatedEntries`: stellt einen einzelnen Laufzeiteinstiegspunkt (z. B. `["cli"]`) außer Dienst, ohne bestehende Registrierungen zu brechen.
- **`scripts.check`**: Jedes Paket unter `packages/**` muss ein nicht-leeres `check`-Skript definieren, das von `pnpm check:packages` im Stammverzeichnis der Anwendung aufgerufen wird.

### Klassifizierung von Abhängigkeiten

| Verwendung | Manifest-Abschnitt |
| --- | --- |
| Host-Laufzeiten, geteilte ServiceTokens, React-Kontexte, Singletons sowie sämtliche Client-Wertimporte (einschließlich dynamischer Importe) | `peerDependencies` |
| Reguläre Server-, Datenbank- und CLI-Laufzeitabhängigkeiten (ohne geteilte Host-Peers) | `dependencies` |
| Test-, Build- und Lint-Werkzeuge sowie reine Typimporte, die beim Kompilieren entfallen | `devDependencies` |

Referenzieren Sie lokale Workspace-Pakete in anwendungslokalen Plugins mit `workspace:*` und behalten Sie für externe Abhängigkeiten konkrete, aus der Anwendung aufgelöste Versionen bei – kopieren Sie niemals `catalog:`-Bereiche aus dem NocoBase-Quellcode-Repository. Die Plugins-Seite wertet außerdem `app-plugin-*`-Einträge in `peerDependencies` aus, um Benutzer auf vorausgesetzte Plugins hinzuweisen.

### Datenbank-`baseDir`, UI-Komponenten und Zuständigkeit für Skills

- **Datenbankressourcen und `baseDir`**: Erzeugte `.ts.example`-Dateien unter `database/migrations/` und `database/seeds/` bleiben inaktiv, bis sie in `.ts` mit übereinstimmenden exportierten Task-Namen umbenannt werden. Aus dem Quellcode zeigt `baseDir` auf das Plugin-Stammverzeichnis; aus `dist/server/plugin.js` zeigt `baseDir` auf `dist/`, zusammen mit den beim Build erzeugten `.manifest.json`-Prüfsummendateien. Liefern Sie niemals rohe `database/`-Quellverzeichnisse in veröffentlichten Tarballs aus, da diese `dist/` überlagern könnten.
- **UI-Komponenten und `#imports`**: Client-fähige Plugins enthalten `components.json` (`base-nova`-Stil und `@nocobase`-UI-Library-Registry) sowie `client/styles.css`. Installierte shadcn-/UI-Library-Komponenten gehören dem Plugin selbst und werden über `package.json#imports` sowie `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`, `#extensions/*`) aufgelöst. Erzeugte Primitives importieren `cn` aus dem Paket `cn`, statt `clsx` oder `tailwind-merge` hinzuzufügen.
- **`AGENTS.md` vs. `skills/`**: Die Datei `AGENTS.md` im Plugin-Stammverzeichnis (von `CLAUDE.md` referenziert) richtet sich an Entwickler, die den Plugin-Quellcode pflegen; `skills/*/SKILL.md` unterstützt App-Agenten bei der Nutzung des Plugins und wird per `pnpm nocobase skills sync` nach `.agents/skills/` der Anwendung synchronisiert (bearbeiten Sie synchronisierte Kopien niemals direkt).
- **Gemeinsame Dev-Konfigurationen**: Behalten Sie die erzeugten Dateien `oxlint.config.ts`, `tsconfig.json` und `vitest.config.ts` auf Basis von `@nocobase/dev-config` bei, statt vollständige Konfigurationen zu duplizieren.

## Plugin-Build vs. Anwendungs-Build

`dist/` eines Plugins und `dist/` der Anwendung bedienen unterschiedliche Build-Ebenen:

| Verzeichnis | Inhalt |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | Kompilierte JS-Dateien, `.d.ts`-Deklarationen und Datenbank-Manifeste für ein einzelnes Plugin |
| Stammverzeichnis der Anwendung `dist/` | Vollständige deploybare Anwendung, wobei kompilierte lokale Workspace-Plugins in `dist/vendor/` gesammelt werden |

Bauen Sie ein einzelnes Plugin mit `pnpm --filter <package> build` oder die gesamte deploybare Anwendung mit `pnpm build`. **Lokale Plugins werden gemeinsam mit der Anwendung gebaut und deployt, ohne zuvor auf npm veröffentlicht zu werden.** Bearbeiten Sie Dateien in `dist/` niemals manuell.

## Nächste Schritte

- Server-Services, Client-Seiten und Datenbankmigrationen im Plugin umsetzen: [Server-Erweiterungen](../extensions/server.md), [Client-Erweiterungen](../extensions/client.md), [Datenbank-Erweiterungen](../extensions/database.md)
- Zero-Template-Konfiguration, Mehrsprachigkeit und CLI-Befehle ergänzen: [Konfigurationserweiterungen](../extensions/configuration.md), [Internationalisierungserweiterungen](../extensions/i18n.md), [CLI-Erweiterungen](../extensions/cli.md)
- Ejectable-Einheiten deklarieren, Plugin-Skills pflegen, testen und veröffentlichen: [Quellcode-Anpassung](../delivery/source-customization.md), [Plugin-Skills](../delivery/plugin-skills.md), [Testen](../delivery/testing.md), [Build und Veröffentlichung](../delivery/build-and-publish.md)
- Alle Befehlsoptionen für Plugin-Scaffolding und Lebenszyklusverwaltung: [CLI-Referenz](../../reference/cli.md)
