---
title: Projektstruktur
metaDescription: "Verstehen Sie den Verzeichnisaufbau einer NocoBase-3-Anwendung, wohin fachlicher Code gehört, zentrale Einstiegspunkte der Komposition, Git- und Abhängigkeitsgrenzen sowie alltägliche Entwicklungsbefehle."
---

Nachdem Sie `my-app/` gemäß [Anwendung erstellen und starten](../../../manual/start/create-and-start.md) erstellt und gestartet haben, öffnet diese Seite das generierte Repository und erläutert den Verzeichnisaufbau, den Platz für fachlichen Code, die zentralen Kompositionswurzeln, Git- und Abhängigkeitsgrenzen sowie Befehle für den Arbeitsalltag.

Die generierte NocoBase-3-Anwendung ist ein standardmäßiges ESM-TypeScript-Projekt (`"type": "module"`, erfordert Node.js `>= 24.0.0`), das Frontend-, Server-, Datenbank- und CLI-Code in einem einzigen Repository vereint. Sie besitzen hier den gesamten Quellcode und schreiben Ihre fachlichen Tabellen, APIs, Seiten und Befehle direkt darin.

## Verzeichnisüberblick

```text
my-app/
├── client/                     # React-Frontend-Anwendung
│   ├── pages/                  # Fachliche Seitenkomponenten
│   ├── routes.ts               # Registrierung der Frontend-Seitenrouten
│   ├── components/             # Fachliche Komponenten (inkl. data-table) und shadcn-Basisbausteine unter ui/
│   ├── config/                 # Laufzeitkonfiguration und Menüdefinitionen für das Frontend
│   ├── layouts/ / routing/     # Layouts der Anwendungsoberfläche, Routen-Rendering und Zugriffskontrolle
│   ├── extensions/ / theme/    # Fachliche Erweiterungsblöcke und Theme-Styles
│   ├── overrides/              # Per Eject übernommene Plugin-Seiten (index.ts wird von der CLI generiert)
│   ├── locales/                # Sprachdateien für das Frontend
│   ├── plugins.ts              # Client-Plugin-Manifest
│   └── runtime.ts              # Client-Kompositionswurzel
├── server/                     # Node.js-Serveranwendung
│   ├── routes/                 # Eigene HTTP- / Repository-API-Routen
│   ├── providers/              # Fachliche ServiceProvider und Lebenszyklus-Hooks
│   ├── config/                 # Deklarationen eigener Konfigurationsabschnitte
│   ├── overrides/              # Per Eject übernommene Plugin-API-Routen (index.ts wird von der CLI generiert)
│   ├── locales/                # Sprachdateien für den Server
│   ├── plugins.ts              # Server-Plugin-Manifest
│   ├── runtime.ts              # Server-Kompositionswurzel
│   └── standalone.ts / embedded.ts  # Einstiegspunkte für Eigenbetrieb und App-Host-Einbettung
├── database/
│   └── main/
│       ├── migrations/         # Datenbankmigrationen (Schemaänderungen und Upgrade-Datenmigrationen)
│       ├── seeds/              # Seed-Daten und Beispieldaten
│       ├── metadata/           # Optionale manuelle Metadaten für externe schreibgeschützte Tabellen
│       └── collections/        # Cache der logischen Collections, während der Entwicklung automatisch aktualisiert (in .gitignore)
├── cli/
│   ├── plugins.ts              # CLI-Plugin-Manifest
│   └── commands/               # Eigene Anwendungsbefehle (bei Bedarf anlegen, automatische Erkennung)
├── tests/                      # Vitest-Unit-/Integrationstests und Playwright-E2E-Tests
├── public/                     # Statische Dateien (Favicon, eigenes Logo usw.)
├── config.example.yml          # Kommentierte Konfigurationsvorlage (in Git eingecheckt)
├── config.yml                  # Lokale Laufzeitkonfiguration (erzeugt durch config init, in .gitignore)
└── storage/                    # Lokale SQLite-Datenbank, Logs, Uploads und Exporte (in .gitignore)
```

- **Die Anwendung von den Kompositionswurzeln her lesen**: Um schnell zu erkennen, welche Module die Anwendung in welcher Reihenfolge lädt, beginnen Sie bei `server/runtime.ts`, `client/runtime.ts` sowie `plugins.ts` und `routes.ts` auf beiden Seiten.
- **Unterschiede der kommerziellen Vorlagen**: Professional und Enterprise verwenden dasselbe Verzeichnisgerüst und unterscheiden sich dadurch, dass die kommerziellen Plugins und Datenbanktreiber der jeweiligen Edition vorinstalliert sind. Enterprise enthält zusätzlich ein Verzeichnis `presets/` und den Befehl `pnpm app:enable`, um Multi-App-, Sub-App-, Multi-Portal- und Multi-Tenant-Funktionen bei Bedarf zu aktivieren.
- **Optionales Verzeichnis `packages/`**: Neu erstellte Anwendungen enthalten standardmäßig kein Verzeichnis `packages/`. Legen Sie es bei Bedarf an, wenn Sie anwendungslokale Plugins auslagern, und binden Sie es in `pnpm-workspace.yaml` ein, damit Workspace-Prüfungen diese Pakete erfassen.

## Wohin gehört fachlicher Code

| Entwicklungsaufgabe | Speicherort | Weiterführende Dokumentation |
| --- | --- | --- |
| Tabellen erstellen oder ändern, Indizes anlegen und Bestandsdaten nachpflegen | `database/main/migrations/` | [Collections und Felder](../database/collections.md), [Tabellen und Migrationen](../database/migrations.md) |
| Standard-Stammdaten, integrierte Rollen oder Demodaten einspielen | `database/main/seeds/` und `sampleDataToken` | [Seeds und Beispieldaten](../database/seeds.md) |
| Fachliche Backend-Services und Start-Lebenszyklus-Hooks schreiben | `server/providers/` | [Services und Container](../server/services-and-container.md) |
| Eigene Endpunkte schreiben oder Daten-APIs bereitstellen | `server/routes/` | [Routen](../server/routes.md) |
| Frontend-Seiten, Menüs und wiederverwendbare Komponenten entwickeln | `client/pages/`, `client/routes.ts`, `client/components/` | [Seiten und Menüs](../client/pages-and-menus.md), [Frontend-Komponenten](../client/components.md) |
| Konfigurationsabschnitte und Umgebungsvariablen-Zuordnungen ergänzen | `server/config/` und `config.example.yml` | [Server-Konfiguration](../server/configuration.md), [Client-Konfiguration](../client/configuration.md) |
| Frontend- und Backend-Übersetzungen hinzufügen | `client/locales/` und `server/locales/` | [Client-Internationalisierung](../client/i18n.md), [Server-Internationalisierung](../server/i18n.md) |
| Eigene CLI-Befehle und Tests schreiben | `cli/commands/`, `tests/` | [Anwendungsbefehle schreiben](../cli/app-commands.md), [Testen](../testing.md) |

Wenn Sie bereit sind loszulegen, folgen Sie [Aufbau Ihrer ersten Funktion](first-feature.md), um einen vollständigen Ablauf vom Frontend bis zum Backend durchzugehen.

## Wichtige Grenzen im Überblick

- **Lokale Geheimnisse und Laufzeitartefakte aus Git heraushalten**: `config.yml` (enthält den Hauptschlüssel für die Verschlüsselung), `.env`, `storage/`, `dist/`, `database/*/collections/` und synchronisierte `.agents/skills/` stehen bereits in `.gitignore`. Checken Sie diese niemals erzwungen ein.
- **Generierte Dateien nicht von Hand bearbeiten**: `client/overrides/index.ts` und `server/overrides/index.ts` werden von `pnpm nocobase plugin eject` gepflegt; `.agents/skills/` und `.claude/skills/` werden nach `pnpm install` automatisch synchronisiert (pflegen Sie anwendungseigene KI-Regeln in `.agents/rules/` und `AGENTS.md` und versionieren Sie diese ganz normal).
- **Vorbelegte Einträge der Vorlage erhalten**: Wenn Sie fachlichen Code in `server/providers/index.ts`, `server/routes/index.ts` und `database/main/migrations/` ergänzen, löschen Sie nicht die von der Vorlage mitgelieferten Basiseinträge.
- **Plugins über die CLI verwalten**: Nutzen Sie `pnpm nocobase plugin register`, `unregister` oder `remove`, um Plugins zu aktivieren, zu deaktivieren oder zu deinstallieren, damit das Werkzeug `package.json` sowie beide `plugins.ts`-Dateien (Frontend und Backend) gemeinsam aktualisiert.
- **Abhängigkeiten nach Laufzeitziel einordnen**: Server-, Datenbank- und CLI-Code werden in Produktion direkt von Node.js aus `dist/` geladen; Laufzeitimporte und aktivierte Datenbanktreiber gehören daher in `dependencies`, während reine Client-Komponenten sowie Entwicklungs- und Testwerkzeuge in `devDependencies` gehören (siehe [Build](../build.md)). Im Client-Code stehen die Pfad-Aliase `#components/*`, `#components/data-table`, `#hooks/*`, `#lib/*`, `#extensions/*` und `#pages/*` direkt zur Verfügung.

## Befehle für den Alltag

| Befehl | Zweck |
| --- | --- |
| `pnpm dev` | Startet den lokalen Frontend- und Backend-Entwicklungsserver mit Hot-Reload (ist `PROXY_TARGET_URL` gesetzt, startet nur das Frontend und leitet Anfragen per Proxy an das entfernte Backend weiter) |
| `pnpm check` | Vollständiges Pre-Commit-Qualitäts-Gate, das nacheinander Paketprüfungen, OpenAPI-Prüfungen, Lint, Formatierungsprüfung, Typecheck, Tests und Build ausführt |
| `pnpm fix` | Behebt Lint-Probleme und formatiert den Code automatisch |
| `pnpm test` / `pnpm test:e2e` | Führt Vitest-Unit- und Integrationstests bzw. Playwright-End-to-End-Tests aus |
| `pnpm build` / `pnpm start` | Erstellt das verschiebbare Produktions-Build unter `dist/` und startet den Dienst (siehe [Build](../build.md) und [Deployment](../deployment.md)) |
| `pnpm nocobase <command>` | Führt Anwendungs-CLI-Befehle wie Datenbankmigrationen, Konfigurationsverwaltung, Plugin-Verwaltung und Sprachprüfungen aus (alle Befehle zeigt `pnpm nocobase --help`; siehe [CLI-Referenz](../../reference/cli.md)) |

## Nächste Schritte

- Eine vollständige Funktion über Migrationen, Routen, Berechtigungen und React-Seiten nachvollziehen: [Aufbau Ihrer ersten Funktion](first-feature.md)
- Mit Datenmodellen und serverseitigen Services starten: [Collections und Felder](../database/collections.md), [Services und Container](../server/services-and-container.md)
- Verzeichniskonventionen, generierte Pfade und Git-Regeln prüfen: [Projektkonventionen](../../reference/project-conventions.md)
