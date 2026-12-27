---
title: "Entwicklungsübersicht"
description: "Quellcode-Struktur von NocoCRM, wie Sie die Anwendung weiterentwickeln, wichtige Befehle und API-Dokumentation sowie die Bausteine aus dem NocoBase-3-Fundament."
---

NocoCRM ist eine vollständige NocoBase-3-Anwendung: Sie basiert auf dem NocoBase-Anwendungstemplate und bringt auf diesem Fundament ihr eigenes Datenmodell sowie eigene Services, APIs und Seiten mit. Der gesamte Quellcode liegt im [GitHub-Repository](https://github.com/nocobase/NocoCRM) und lässt sich direkt anpassen, um Felder, Seiten, Berichte oder Agenten-Funktionen für Ihre eigenen Geschäftsprozesse zu ergänzen.

Dieser Abschnitt richtet sich an Entwicklerinnen und Entwickler. Wie Sie den Code abrufen und lokal starten, erfahren Sie unter [Erste Schritte](get-started.md#run-from-the-source-code).

## Bausteine aus dem NocoBase-3-Fundament

Allgemeine Funktionen wie Berechtigungen, Agenten, E-Mail, Benachrichtigungen und geplante Aufgaben stammen direkt aus NocoBase 3 – NocoCRM implementiert sie nicht neu. Bevor Sie einen dieser Bereiche anpassen, lesen Sie die Dokumentation des jeweils zugrunde liegenden Plugins.

| Aus NocoBase 3 | Wofür NocoCRM es nutzt |
| --- | --- |
| Anwendungsserver, Datenbankschicht und Kommandozeile | Server, Migrationen und Seed-Daten, Konfiguration, Build und Deployment |
| Anwendungstemplate und UI-Komponentenbibliothek | Layout, Routen, Theme, Anmeldeseite und gemeinsame Komponenten aller Seiten |
| Authentifizierung, Benutzer und API-Schlüssel | Anmeldung, Benutzerkonten und persönliche API-Schlüssel |
| Autorisierung (Berechtigungssätze, Datensatz-Zugriffsregeln) | Die drei Rollen, wer welche Datensätze sehen und bearbeiten darf, Seitenfreigaben sowie die Seite für Rolleneinstellungen |
| Agents-Plugin | Agenten, Unterhaltungen, Skills, Modelldienste, Nutzungsstatistiken und die Befehle, die das CRM den Agenten bereitstellt |
| Benachrichtigungs-Plugins | Der Posteingang, weitere Benachrichtigungskanäle und das Versandprotokoll |
| Approvals-Plugin | Einreichen und Zurückziehen von Deal-Freigaben, Freigabeaufgaben samt Benachrichtigungen sowie die Seite **Approvals** in den **System settings** |
| Geplante Aufgaben | Die tägliche Prüfung, Aufgabenvorbereitung und Prüfung von Firmensignalen |
| Mail-Plugin | Postfächer der Teammitglieder: Synchronisieren, Lesen, Verfassen und Versenden |
| Datei- und i18n-Plugins | Anhänge samt Vorschau sowie die 12 Oberflächensprachen |
| Database Explorer | Schreibgeschütztes Durchsuchen der Anwendungstabellen |

## Mit einem Coding-Agenten entwickeln

Wir empfehlen, Codeänderungen über einen Coding-Agenten wie Claude Code oder Codex umzusetzen. Die Datei `AGENTS.md` im Stammverzeichnis des Repositorys ist der speziell dafür verfasste Entwicklungsleitfaden: Sie beschreibt, wo welcher Code liegt, wie Migrationen geschrieben werden, welche Regeln für APIs und Berechtigungen gelten und was nach jeder Änderung zu prüfen ist. In `.agents/rules/crm-*.md` sind die CRM-eigenen Konventionen nach Themen festgehalten – etwa für Datensatzseiten, Freigaben, Agenten und Berechtigungen. Außerdem synchronisiert `pnpm install` die NocoBase-3-Entwicklungs-Skills nach `.agents/skills/`.

Wenn Sie dem Agenten eine Aufgabe geben, beschreiben Sie einfach das fachliche Ziel – zum Beispiel: „Füge Deals ein Feld für die Vertragsnummer hinzu und zeige es sowohl in der Liste als auch auf der Detailseite an.“ Der Agent nutzt die Leitfäden, um selbstständig alle betroffenen Stellen zu finden.

## Codestruktur

Der CRM-eigene Code liegt im Wesentlichen in folgenden Verzeichnissen:

```text
client/
  routes.ts                 Routen und Menüs aller Geschäftsseiten
  pages/                    Seiten: Arbeitsbereich, Listen- und Detailseiten aller Datensatztypen, To decide, Berichte, Agents, WhatsApp, Einstellungen
  components/crm/           CRM-Komponenten: Datensatzformulare, Zeitleiste, KI-Karten, Import/Export, Berichtsdiagramme und mehr
  components/ui/            shadcn/ui-Basiskomponenten, ausschließlich über die CLI hinzugefügt
  locales/crm/              Oberflächentexte des CRM: index.ts enthält Englisch und Chinesisch, die übrigen 10 Sprachen haben je eine eigene Datei
server/
  providers/crm/            Fachlicher Kern des CRM: CrmService, Felddefinitionen, Berechtigungen, Umwandlung, Zusammenführung, Hintergrund-KI, Berichte, Benachrichtigungen
  providers/crm-agents/     Anbindung des CRM an das Agents-Plugin: Sales Expert, Hintergrund-Agenten, Skills, Gesprächsregeln
  routes/                   HTTP-APIs
  config/                   Plugin-Konfiguration
  locales/crm-ai/texts/     Von der KI generierte Texte, eine Datei pro Sprache (12 Sprachen)
approvals/deal/             Ablauf der Deal-Freigabe
ai/skills/                  SKILL.md der sechs integrierten Methoden-Skills
database/main/migrations/   Datenbankmigrationen
database/main/seeds/        Initialdaten: die beiden Vertriebs-Berechtigungssätze
tests/                      Logiktests, Komponententests und Browsertests
```

Die zwei wichtigsten Dateien:

- `server/providers/crm/schema.ts`: die Felddefinitionen der sechs Geschäftsobjekte. Daraus werden serverseitige Validierung, API-Dokumentation, Formulare, Listenspalten, Import und Export sowie die Befehlsbeschreibungen für die Agenten abgeleitet; siehe [Datenmodell](data-model.md).
- `server/providers/crm/service.ts`: `CrmService`. Jeder Lese- und Schreibzugriff auf einen Datensatz läuft über diesen Service; er setzt Datensatzberechtigungen, Feldregeln und systemgepflegte Felder durch.

Diese Verzeichnisse folgen der Standardstruktur einer NocoBase-3-Anwendung; siehe [Projektstruktur](../../core/developing-apps/project-structure.md). Allgemeine Grundlagen zu Seiten, APIs, Berechtigungen und Tests finden Sie in der [Übersicht zur Anwendungsentwicklung](../../core/developing-apps/overview.md).

## Wichtige Befehle

| Befehl | Funktion |
| --- | --- |
| `pnpm dev` | Startet Server und Client mit Hot Reload; ausstehende Migrationen laufen beim Start automatisch |
| `pnpm build` | Erstellt den Build in `dist/` |
| `pnpm start` | Startet die erstellte Anwendung |
| `pnpm test` | Führt die Tests in `tests/` aus |
| `pnpm typecheck` | Führt die Typprüfung für Client und Server aus |
| `pnpm lint` | Prüft den Code mit dem Linter |
| `pnpm nocobase db apply` | Wendet ausstehende Migrationen und Seeds ohne Neustart an |
| `pnpm nocobase --help` | Listet alle weiteren Befehle auf |

Für alltägliche Änderungen genügt es, gezielt die betroffenen Dateien zu prüfen, etwa mit `pnpm exec vitest run tests/logic/crm/records.test.ts`. Der Befehl `pnpm check` führt sämtliche Prüfungen samt Build aus und eignet sich besonders vor einem Release.

## Tests auf PostgreSQL oder MySQL ausführen

Standardmäßig laufen die Tests auf SQLite; die CI des Repositorys führt sie zusätzlich auf PostgreSQL 16 aus. Um die Datenbanktests gegen einen PostgreSQL- oder MySQL-Server laufen zu lassen, setzen Sie `NOCOBASE_TEST_DB_DIALECT`:

| Wert | Verbindungsparameter aus | Isolierung pro Test |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Ein eigenes Schema |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Eine eigene Datenbank |

Beispiel: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts`.

## API-Dokumentation und API-Schlüssel

Jede CRM-API ist in der API-Dokumentation deklariert, und automatisierte Tests prüfen dies:

- OpenAPI-Dokument: `<app URL>/api/swagger`
- Interaktive Swagger-Oberfläche: `<app URL>/api/swagger/docs`, in der lokalen Entwicklung standardmäßig `http://127.0.0.1:13000/main/api/swagger/docs`

Anfragen nutzen entweder eine angemeldete Sitzung oder den Header `x-api-key`. Administratoren verwalten Schlüssel unter **System settings › API keys**, und jedes Teammitglied kann zudem eigene Schlüssel in den persönlichen Einstellungen anlegen. Ein API-Schlüssel ruft die API mit der Identität und den Berechtigungen der Person auf, die ihn erstellt hat.

Die CRM-APIs liegen direkt unter `/api`, zum Beispiel `/api/leads` und `/api/opportunities`. Bei Erfolg liefern sie `{ data }` zurück (Listen zusätzlich `meta`), im Fehlerfall die standardisierte Fehlerstruktur.
