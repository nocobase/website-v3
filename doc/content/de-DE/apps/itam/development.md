---
title: "Entwicklungsübersicht"
description: "Quellcode-Struktur von NocoITAM, wie Sie die Anwendung weiterentwickeln, wichtige Befehle und API-Dokumentation sowie die Bausteine aus dem NocoBase-3-Fundament."
---

NocoITAM ist eine vollständige NocoBase-3-Anwendung: Sie wurde aus dem NocoBase-Anwendungstemplate erzeugt und bringt auf diesem Fundament ihr eigenes Datenmodell sowie eigene Services, APIs und Seiten mit. Der gesamte Quellcode liegt im [GitHub-Repository](https://github.com/nocobase/NocoITAM), und Sie können ihn direkt anpassen, um Felder, Seiten, Berichte oder Agenten-Fähigkeiten für Ihren eigenen Betrieb zu ergänzen. Wie Sie den Code abrufen und lokal starten, erfahren Sie unter [Erste Schritte](get-started.md#run-from-the-source-code).

**Bausteine aus dem NocoBase-3-Fundament**

Allgemeine Funktionen wie Berechtigungen, Agenten, Benachrichtigungen und geplante Aufgaben stammen direkt aus NocoBase 3; NocoITAM implementiert sie nicht neu. Bevor Sie einen dieser Bereiche anpassen, lesen Sie die Dokumentation des jeweils zugrunde liegenden Plugins.

| Aus NocoBase 3 | Wofür NocoITAM es nutzt |
| --- | --- |
| Anwendungsserver, Datenbankschicht und Kommandozeile | Server, Migrationen und Seed-Daten, Konfiguration, Build und Deployment |
| Anwendungstemplate und UI-Komponentenbibliothek | Layout, Routen, Theme, Anmeldeseite und gemeinsame Komponenten aller Seiten |
| Authentifizierung, Benutzer und API-Schlüssel | Anmeldung, Benutzerkonten des IT-Teams und persönliche API-Schlüssel |
| Autorisierung (Berechtigungssätze, Datensatz-Zugriffsregeln) | Die beiden Geschäftsrollen, Datensatz- und Feldberechtigungen, Seitenfreigaben sowie die Seite für Rolleneinstellungen |
| Agents-Plugin | Asset Steward, Unterhaltungen, Skills, Modelldienste, Nutzungsstatistiken und die Befehle, die NocoITAM den Agenten bereitstellt |
| Approvals-Plugin | Freigaben für Bestellungen und Aussonderungen sowie die Verwaltungsseite für Freigaben |
| Benachrichtigungs-Plugins | Der Posteingang, weitere Benachrichtigungskanäle und die Benachrichtigungseinstellungen |
| Table-Settings-Plugin | Individuelle Spalten, Sortierung und Standardfilter jeder Person in den Hauptlisten |
| Lifecycle-Bibliothek | Status und Statusübergänge von Geräten, Bestellungen, Reparaturen, Inventuren und Aussonderungen |
| Geplante Aufgaben | Nächtliche MDM-Synchronisierung, Aktualisierung des Beschäftigungsstatus, tägliche Wartung und monatliche Abschreibung |
| Datei- und i18n-Plugins | Anhänge, Modellbilder, von der KI gelesene Dokumente sowie die 12 Oberflächensprachen |
| Database Explorer | Schreibgeschütztes Durchsuchen der Anwendungstabellen |

**Mit einem Coding-Agenten entwickeln**

Wir empfehlen, Codeänderungen von einem Coding-Agenten wie Claude Code oder Codex umsetzen zu lassen. `AGENTS.md` im Stammverzeichnis des Repositorys ist der speziell dafür verfasste Entwicklungsleitfaden: wo welcher Code liegt, wie Migrationen geschrieben werden, welche Regeln für APIs und Berechtigungen gelten und was nach jeder Änderung zu prüfen ist. In `.agents/rules/itam-*.md` sind die NocoITAM-eigenen Konventionen und bereits getroffene Entscheidungen nach Themen dokumentiert – etwa zu Geräten, Einkauf, MDM-Synchronisierung, Asset Steward und Berechtigungen; ein Index in `AGENTS.md` zeigt, welche Datei für welchen Bereich relevant ist. Außerdem synchronisiert `pnpm install` die NocoBase-3-Entwicklungs-Skills nach `.agents/skills/`.

Wenn Sie dem Agenten eine Aufgabe geben, beschreiben Sie einfach das fachliche Ziel – zum Beispiel: „Füge Geräten ein Feld für die Farbe des Asset-Etiketts hinzu und zeige es in der Liste sowie auf der Detailseite an.“ Der Agent nutzt diese Leitfäden, um selbstständig alle betroffenen Stellen zu finden.

**Codestruktur**

Der NocoITAM-eigene Code liegt im Wesentlichen hier:

```text
client/
  routes.ts                    Routen und Menüs aller Seiten
  pages/itam/                  Seiten: Workbench, To decide, Listen- und Detailseiten aller Datensatztypen, Berichte, Agents, Geschäftsleitfaden, Einstellungen
  components/itam/             NocoITAM-Komponenten: Seitenkopf, Datentabelle, Detailseite, Formulare, KI-Karten und mehr
  components/ui/               shadcn/ui-Basiskomponenten, ausschließlich über die CLI hinzugefügt
  lib/itam/                    API-Aufrufe, Feldmetadaten, Formatierung und mehr
  layouts/agent-chat.tsx       Gesprächspanel von Asset Steward und Schaltfläche in der Kopfzeile
  locales/                     Oberflächentexte, eine Datei für jede der 12 Sprachen
server/
  providers/itam/              Fachlicher Kern: Services für Einstellungen, Nummerierung, Historie, Stammdaten, Geräte, Einkauf, MDM-Synchronisierung, Hintergrund-KI und mehr
  providers/itam/collections.ts  Die Tabellen aus Sicht der Autorisierung: Aktionen, Felder und Kostenfelder
  providers/itam-agents/       Anbindung von NocoITAM an das Agents-Plugin: Werkzeuge, Regeln und Skills von Asset Steward sowie die Hintergrund-Agenten
  routes/itam/                 /api/itam/*-APIs; http.ts enthält die gemeinsame Authentifizierung und Fehlerbehandlung
  routes/itam/agent-commands.ts  Die itam-Befehle, die Agenten aufrufen (/api/assistant/*)
  lifecycles/                  Definitionen der Statusübergänge von Geräten, Bestellungen, Reparaturen, Inventuren und Aussonderungen
approvals/                     Freigabeabläufe für Bestellungen und Aussonderungen
ai/skills/                     SKILL.md der sieben integrierten Methoden-Skills
database/main/migrations/      Datenbankmigrationen
database/main/seeds/           Initialdaten: Einstellungen, Kategorien, Modelle, Softwareprodukte, Standorte, Abteilungen, Onboarding-Kits und die beiden Rollen
tests/                         Logiktests, Komponententests und Browsertests
```

Diese Verzeichnisse folgen der Standardstruktur einer NocoBase-3-Anwendung; siehe [Projektstruktur](../../core/developing-apps/project-structure.md). Allgemeine Grundlagen zu Seiten, APIs, Berechtigungen und Tests finden Sie in der [Übersicht zur Anwendungsentwicklung](../../core/developing-apps/overview.md).

**Wichtige Befehle**

| Befehl | Funktion |
| --- | --- |
| `pnpm dev` | Startet Server und Client mit Hot Reload; ausstehende Migrationen laufen beim Start automatisch |
| `pnpm build` | Erstellt den Build in `dist/` |
| `pnpm start` | Startet die erstellte Anwendung |
| `pnpm test` | Führt die Tests in `tests/` aus |
| `pnpm typecheck` | Führt die Typprüfung für Client und Server aus |
| `pnpm lint` | Prüft den Code mit dem Linter |
| `pnpm nocobase db apply` | Wendet ausstehende Migrationen und Seeds ohne Neustart an |
| `pnpm --silent data:reset --demo` | Für die lokale Entwicklung: leert die NocoITAM-Daten, führt die Seeds erneut aus und erzeugt Demodaten (ohne Demo-Konten anzulegen) |
| `pnpm nocobase --help` | Listet alle weiteren Befehle auf |

Für alltägliche Änderungen genügt es, gezielt die betroffenen Dateien zu prüfen, etwa mit `pnpm exec vitest run tests/logic/devices.test.ts`. `pnpm check` führt sämtliche Prüfungen samt Build aus und eignet sich besonders vor einem Release.

**Tests auf PostgreSQL oder MySQL ausführen**

Standardmäßig laufen die Tests auf SQLite. Um die Datenbanktests gegen einen PostgreSQL- oder MySQL-Server auszuführen, setzen Sie `NOCOBASE_TEST_DB_DIALECT`:

| Wert | Verbindungsparameter aus | Isolierung pro Test |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Ein eigenes Schema |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Eine eigene Datenbank |

Beispiel: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`.

**API-Dokumentation und API-Schlüssel**

Jede NocoITAM-API ist in der API-Dokumentation deklariert:

- OpenAPI-Dokument: `<app URL>/api/swagger`
- Interaktive Swagger-Oberfläche: `<app URL>/api/swagger/docs`, in der lokalen Entwicklung standardmäßig `http://127.0.0.1:13000/main/api/swagger/docs`

Anfragen nutzen entweder eine angemeldete Sitzung oder den Header `x-api-key`. Jede Person verwaltet ihre eigenen Schlüssel unter **System settings › API keys**, und ein Schlüssel ruft die API mit der Identität und den Berechtigungen der Person auf, die ihn erstellt hat.

Die NocoITAM-APIs liegen unter `/api/itam/`, zum Beispiel `/api/itam/devices`. Bei Erfolg liefern sie `{ data }` zurück, im Fehlerfall die standardisierte Fehlerstruktur.
