---
title: "Entwicklungsübersicht"
description: "Quellcode-Struktur von NocoSupport, wie Sie die Anwendung weiterentwickeln, wichtige Befehle und API-Dokumentation sowie die Funktionen aus der NocoBase-3-Plattform."
---

NocoSupport ist eine vollständige NocoBase-3-Anwendung: Sie wurde aus dem NocoBase-Anwendungstemplate erzeugt und bringt auf diesem Fundament ihr eigenes Datenmodell sowie eigene Services, APIs und Seiten mit. Der gesamte Quellcode liegt im [GitHub-Repository](https://github.com/nocobase/NocoSupport), sodass Sie ihn direkt anpassen können, um Felder, Seiten, Kanäle oder Agenten-Fähigkeiten für Ihren eigenen Betrieb zu ergänzen. Wie Sie den Code abrufen und lokal starten, erfahren Sie unter [Erste Schritte](get-started.md#run-from-the-source-code).

**Plattformfunktionen, die NocoSupport nutzt**

Allgemeine Funktionen wie Berechtigungen, Agenten, Wissensdatenbank, Benachrichtigungen und geplante Aufgaben stammen vollständig aus NocoBase 3 – NocoSupport implementiert sie nicht neu. Bevor Sie diese Bereiche anpassen, lesen Sie die Dokumentation des jeweils zugehörigen Plugins.

| Aus NocoBase 3 | Wofür NocoSupport es nutzt |
| --- | --- |
| Anwendungsserver, Datenbankschicht und Kommandozeile | Server, Migrationen und Seed-Daten, Konfiguration, Build und Deployment |
| Anwendungstemplate und UI-Komponentenbibliothek | Layout, Routing, Themes, Anmeldeseite sowie die Komponenten jeder Seite |
| Authentifizierung, Benutzer und API-Schlüssel | Anmeldung für Ihr Team und Ihre Kunden, Mitarbeiterkonten sowie die Dienstkonten hinter dem API-Zugriff |
| Autorisierung (Berechtigungssätze, Datensatz-Zugriffsregeln) | Die Rollen **Agent** und **Supervisor**, Datensatz- und Feldberechtigungen, Seitenfreigaben sowie die Seite für Rolleneinstellungen |
| Agents-Plugin | Jede Agenten-Fähigkeit an Tickets, der Ticket-Assistent, die Skill-Bibliothek, Modelldienste und Nutzungsstatistiken |
| Knowledge-Plugin | **Help center** und **Internal**-Bereiche sowie **External documents** |
| Mail-Plugin | Senden und Empfangen über Support-Postfächer |
| Benachrichtigungs-Plugins | Posteingang (**Inbox**) und **Ticket push** |
| Lifecycle-Bibliothek | Status und Statusübergänge von Tickets und Aufgaben |
| Approvals-Plugin | Freigabeablauf, zugehörige Datensätze und Benachrichtigungen |
| Geplante Aufgaben | E-Mail-Abruf, SLA-Erinnerungen, auf Kunden wartende Tickets, Synchronisierung externer Dokumente, wöchentliche **Insights** |
| Datei- und i18n-Plugins | Anhänge sowie die 12 Oberflächensprachen |
| Demo-Mode-Plugin | Erzeugen, Zurücksetzen und Schreibschützen der Daten der öffentlichen Demo-Website |

**Lokale Plugins in diesem Repository**

In `packages/` liegen die lokalen Plugins, die mit NocoSupport ausgeliefert werden. Sie stellen ausschließlich allgemeine Basisfunktionen bereit; die eigentliche Support-Geschäftslogik liegt in der Anwendung selbst:

| Plugin | Aufgabe |
| --- | --- |
| `app-plugin-connections` | Die Seite **Connections** und gemeinsame Grundlagen aller Plattformverbindungen |
| `app-plugin-messaging` | Gemeinsame Logik für bidirektionale Nachrichten mit Chat-Plattformen |
| `app-plugin-slack`, `-discord`, `-teams`, `-feishu`, `-whatsapp`, `-wechat` | Verbindung, Nachrichtenverkehr und Benachrichtigungen der jeweiligen Chat-Plattform |
| `app-plugin-issue-tracking` | Gemeinsame Logik für das Verfolgen externer Issues |
| `app-plugin-github`, `-linear`, `-jira`, `-nocobase-studio` | Verbindung, Lesen und Schreiben für die jeweilige Issue-Plattform |

**Mit einem Coding-Agenten entwickeln**

Wir empfehlen, Codeänderungen mit einem Coding-Agenten wie Claude Code oder Codex umzusetzen. Die Datei `AGENTS.md` im Stammverzeichnis des Repositorys ist der speziell dafür verfasste Entwicklungsleitfaden: Sie beschreibt, wo welcher Code liegt, wie Migrationen geschrieben werden, welche Regeln für APIs und Berechtigungen gelten und welche Prüfungen nach einer Änderung laufen müssen. In `.agents/rules/` sind die eigenen Konventionen und Entscheidungen von NocoSupport nach Themen festgehalten – etwa für Ticketbearbeitung, Agenten-Läufe, Kanäle, externe Issues, Lifecycles und Demodaten –, und `AGENTS.md` enthält einen Index, der zeigt, welche Datei bei Änderungen an welchem Bereich zu lesen ist. Zudem synchronisiert `pnpm install` die Entwicklungs-Skills von NocoBase 3 nach `.agents/skills/`.

Wenn Sie dem Agenten eine Aufgabe übergeben, formulieren Sie einfach das fachliche Ziel klar, zum Beispiel: „Füge Tickets das Feld ‚Betroffene Version‘ hinzu, zeige es auf der Ticketseite und in der Liste an und berücksichtige es bei der Triage.“ Der Agent nutzt die Leitfäden, um alle zu ändernden Stellen zu finden.

**Codestruktur**

Der eigene Code von NocoSupport befindet sich im Wesentlichen an diesen Stellen:

```text
client/
  routes.ts                    Routen und Menüs aller Seiten
  pages/support/               Geschäftsseiten: Tickets, Kunden, Aufgaben, Freigaben, Kanäle, Wissen, Insights, Agent, Einstellungen
  pages/portal/                Kundenportal
  pages/help/                  Öffentliches Help center
  components/                  Anwendungskomponenten; components/ui/ enthält shadcn/ui-Basiskomponenten, ausschließlich über die CLI hinzugefügt
  locales/                     Oberflächentexte, eine Datei für jede der 12 Sprachen
server/
  support/                     Fachlicher Kern: Tickets, SLA, Zuweisung, Kanäle, Portal, Berichte, Demodaten und mehr
  providers/support*.ts        Services und ihr Lebenszyklus sowie die Anbindung an die einzelnen Plugins
  providers/support-agents/    Agenten-Fähigkeiten: Triage, Erkennen desselben Problems, Untersuchung, Zusammenfassungen, Entwürfe, automatische Antworten, Übersetzung, Insights, Ticket-Assistent
  routes/support/              Geschäfts-Endpunkte unter /api; integration.ts enthält die API für Kundensysteme
  lifecycles/                  Definitionen der Statusübergänge für Tickets und Aufgaben
approvals/support-request/     Freigabeablauf: Felder, Schritte, Berechtigungen und Aktionen nach einer Entscheidung
ai/skills/                     SKILL.md der integrierten Skills
ai/evals/                      Eval-Set jedes Skills
cli/commands/                  Anwendungseigene Befehle: Evaluierungen und Demo-Replay
database/main/migrations/      Datenbankmigrationen
database/main/seeds/           Initialdaten: Ticketstatus, Services, Rollen und Berechtigungen und mehr
packages/                      Lokale Plugins
tests/                         Logiktests, Komponententests und Browsertests
```

Diese Verzeichnisse entsprechen der allgemeinen Struktur einer NocoBase-3-Anwendung; siehe [Projektstruktur](../../core/developing-apps/project-structure.md). Allgemeine Grundlagen zu Seiten, APIs, Berechtigungen und Tests finden Sie in der [Übersicht zur Anwendungsentwicklung](../../core/developing-apps/overview.md).

**Wichtige Befehle**

| Befehl | Funktion |
| --- | --- |
| `pnpm dev` | Startet Server und Client mit Hot Reload; ausstehende Migrationen laufen beim Start automatisch |
| `pnpm build` | Erstellt den Build in `dist/`; `--tar` packt zusätzlich ein Tarball für das Deployment |
| `pnpm start` | Startet die erstellte Anwendung |
| `pnpm test` | Führt die Tests in `tests/` aus |
| `pnpm typecheck` | Führt die Typprüfung für Client und Server aus |
| `pnpm lint` | Prüft den Code mit dem Linter |
| `pnpm nocobase db apply` | Wendet ausstehende Migrationen und Seed-Daten ohne Neustart an |
| `pnpm nocobase db sample` | Spielt die Demodaten in ein bestehendes System ein |
| `pnpm nocobase app eval-triage --runs 3` | Führt die Evaluierung eines Skills aus (ruft das echte Modell auf); siehe [Evaluierungen](evaluations.md) |
| `pnpm nocobase --help` | Listet alle weiteren Befehle auf |

Für alltägliche Änderungen prüfen Sie nur die betroffenen Dateien, zum Beispiel `pnpm exec vitest run tests/server/support-github.test.ts`. `pnpm check` führt sämtliche Prüfungen samt Build aus und eignet sich vor einem Release.

**Tests auf PostgreSQL oder MySQL ausführen**

Standardmäßig laufen Tests auf SQLite, und die Servertests bestehen auf allen drei Datenbanken. Um die Datenbanktests gegen einen PostgreSQL- oder MySQL-Server auszuführen, setzen Sie `NOCOBASE_TEST_DB_DIALECT` auf `postgres` oder `mysql`. Die Verbindung wird aus `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` und `PGDATABASE` beziehungsweise aus `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER` und `MYSQL_ADMIN_PASSWORD` gelesen.

**API-Dokumentation und API-Schlüssel**

Jeder Endpunkt von NocoSupport ist in der API-Dokumentation beschrieben:

- OpenAPI-Dokument: `<Anwendungsadresse>/api/swagger`
- Interaktive Swagger-Seite: `<Anwendungsadresse>/api/swagger/docs`, in der lokalen Entwicklung in der Regel `http://127.0.0.1:13000/main/api/swagger/docs`

Anfragen nutzen entweder eine angemeldete Sitzung oder übergeben `x-api-key` im Request-Header. Jede Person verwaltet ihre eigenen Schlüssel unter **System settings › API keys**, und ein Schlüssel ruft die API mit der Identität und den Berechtigungen seiner Erstellerin bzw. seines Erstellers auf. Die API für Kundensysteme ist davon getrennt; siehe [API-Zugriff](api.md).

Bei Erfolg gibt die API `{ data }` zurück, im Fehlerfall eine einheitliche Fehlerstruktur.
