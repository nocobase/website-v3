---
title: CLI
metaDescription: "Manuelle Plugin-Registrierung, Betriebsgrenzen der App-CLI, lokale pnpm-nocobase-approvals-Befehle, Versionssynchronisierung, config.yml-Einstellungen und Entwicklungsfehlercodes."
---

Referenz für die manuelle Installation und Registrierung der Freigabe-Plugins, Betriebsgrenzen der App-CLI, lokale `pnpm nocobase approvals`-Engineering-Befehle, Low-Level-Konfiguration in `config.yml` sowie Entwicklungsfehlercodes.

## Manuell installieren und registrieren

Üblicherweise bitten Sie Ihren Coding-Agent, das Plugin zu aktivieren. Um Community manuell im Stammverzeichnis der Anwendung zu registrieren:

```bash
pnpm nocobase plugin register approvals
```

Dadurch wird das Plugin in `server/plugins.ts`, `client/plugins.ts` und `cli/plugins.ts` registriert (die CLI-Registrierung bindet sich in `pnpm build` ein, sodass Build-Artefakte Freigabedefinitionen enthalten), `server/config/approvals.ts` (mit `defineApprovalsConfig()`) erstellt und registriert sowie der Freigaben-Skill synchronisiert.

Für Pro-Funktionen (Designer, Online-Agent, eigene Formularseiten, Zurückschreiben in externe Datenbanken) richten Sie zunächst den Zugriff auf die kommerzielle Registry ein (siehe [Versions-Upgrades](../../../manual/operations/upgrade.md)) und registrieren anschließend beide Plugins gemeinsam – mit Community zuerst (wodurch die Konfiguration auf `defineApprovalsProConfig()` umgestellt wird; der Designer benötigt kein `@codemirror/*` oder `@lezer/highlight` mehr, sodass Anwendungen, die diese Pakete nur für den Designer installiert haben, sie entfernen können):

```bash
pnpm nocobase plugin register approvals approvals-pro
```

Starten Sie die Anwendung nach der Registrierung neu. `@nocobase/app-plugin-agents` und `@nocobase/app-plugin-template-print` sind optionale Peer-Dependencies von Pro: Wenn eines davon weggelassen wird, funktioniert der Rest von Pro (Designer, parallele Freigaben, Unterabläufe, Vertretung, hinzugefügte Mitzeichner und Druck des Standarddokuments) normal weiter, während Agent-Einstiege ausgeblendet bzw. Word-Druckvorlagen deaktiviert werden. Die vollständige Liste öffentlicher Freigabe-Service-Tokens finden Sie unter [Service-Tokens](../../reference/service-tokens.md#agenten-freigaben-und-wissensdatenbank).

> [!NOTE]
> `@nocobase/app-plugin-approvals` teilt weder Tabellen noch Routen oder globale Kennungen mit den veralteten Plugins `@nocobase/app-plugin-approval` oder `@nocobase/app-plugin-task-center` und liest oder migriert deren Daten nicht.

## Betriebsgrenzen der App-CLI

Betriebsadministratoren oder berechtigte lokale Agenten, die in der [App-CLI](../cli/app-cli.md) angemeldet sind, können Freigaben einer laufenden Anwendung über `nocobase-app approvals` abfragen und verwalten (mit `nocobase-app approvals --help` sehen Sie alle für Ihr Konto verfügbaren Befehle):

- **Erzwingt Rollenberechtigungen**: Jeder Befehl läuft im Kontext des angemeldeten Benutzers mit exakt denselben Rechten wie in der Administrationsoberfläche (`flows/view`, `flows/manage`, `flows/code`, `flows/publish`, `flows/configure` und `flows/delete`).
- **Kritische Aktionen bleiben Menschen vorbehalten**: Das Importieren von Freigaben, Aktivieren von Versionen (`versions enable` öffnet standardmäßig auch das Starten von Anträgen; mit `--enable-flow=false` bleibt der aktuelle Aktivierungsstatus erhalten), Aktivieren oder Deaktivieren von Freigaben, Löschen von Freigaben oder Versionen, Einsehen oder Bearbeiten fremder Anträge, Beheben von Unterablauf-Problemen (`subflows retry / reassign / continue`), Wiederholen externer Synchronisierungen sowie Ausführen von Aufgabenübergaben lehnen Aufrufe durch Online-Agenten ab. Berechtigte Agenten können Rollen (`roles list`), Funktionen (`functions list`), Personen (`people list`), ausgewählte Versionsdateien (`versions get --names-only` / `--paths`) nachschlagen oder Übergaben in der Vorschau anzeigen (`preview-handover`).
- **Typische Betriebseinsätze**: Kopieren einer genutzten Version und Zuweisen von Bearbeitern in Community-Zielumgebungen (`versions copy` + `versions env set`), Prüfen eigener offener Aufgaben (`tasks list --box pending`), Ermitteln der `retryId` fehlgeschlagener externer Synchronisierungen sowie Verwalten von Pro-Unterabläufen mit `approvals subflows options / issues / source / sources / retry / reassign / continue`.

## Lokale Engineering-Befehle und Build-Prüfung

Führen Sie `pnpm nocobase approvals <command>` im Stammverzeichnis des Anwendungs-Repositorys aus, um lokale Freigabeverzeichnisse und die Datenbank der lokalen Anwendung ohne Anmeldung oder Freigabeberechtigungsprüfung zu bearbeiten (ergänzen Sie `--json` für strukturierte Ausgaben: `result` bei Erfolg, `error.code` und `error.details` bei Fehlern; Deployment-Bundles enthalten nur `check`). Pro-Befehle setzen voraus, dass beide Freigabe-Plugins in `cli/plugins.ts` registriert sind.

| Befehl | Edition | Ausführungsort | Zweck |
| --- | --- | --- | --- |
| `check [dir]` | Community | Quellverzeichnis, Deployment | Ein oder alle Freigabeverzeichnisse ohne Import validieren (`--offline` lädt registrierte Erweiterungen und Abteilungsbedingungen; `--version <no>` prüft gegen gespeicherte Versionspersonen). Beendet bei Fehlern mit Exit-Code 1 |
| `list` / `versions list <key>` | Community | Quellverzeichnis | Freigaben und Versionen in der lokalen Entwicklungsdatenbank ohne Neustart auflisten |
| `import <dir>` / `enable <key>` / `disable <key>` | Community | Quellverzeichnis | Kandidaten (einschließlich Word-Vorlagen) importieren oder eine Freigabe in der lokalen Entwicklung umschalten; unterstützt `--dry-run` (nur Entwicklung, umgeht Anwendungsberechtigungen) |
| `test [dir]` | Community | Quellverzeichnis | Testfälle unter `tests/` gegen eine temporäre SQLite-Datenbank ausführen (`--only <id>`, `--tag <tag>`). Beendet bei Fehlschlägen mit Exit-Code 1 |
| `build` | Community | Quellverzeichnis | Alle Freigaben validieren, nach `dist/approvals/` kopieren und `manifest.json` erzeugen (läuft automatisch bei `pnpm build`) |
| `verify <dir>` | Community | Quellverzeichnis | Prüfen, ob ein entpacktes Deployment-Bundle mit dem aktuellen Checkout und `manifest.json` übereinstimmt |
| `simulate <key> <no>` | Pro | Quellverzeichnis | Pfad, Bearbeiter und Ereignisse über `--file <json>` oder inline über `--applicant` / `--values` / `--action-steps` simulieren (`--path-only` überspringt Hook-Transaktionen), ohne einen Antrag anzulegen |
| `diff <key> <no>` | Pro | Quellverzeichnis | Unterschiede zur Vorgängerversion, einer anderen Version (`--against <no>`) oder einem lokalen Verzeichnis (`--dir <path>`) anzeigen; `--summary-only` lässt Dateiinhalte weg |
| `sync pull` / `sync status` / `sync push` | Pro | Quellverzeichnis | Lokale Dateien mit verknüpften Versionen in der lokalen Datenbank synchronisieren |

Führen Sie in CI oder vor einem manuellen Release im Stammverzeichnis der Anwendung aus:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

In einem sauberen Checkout können Sie `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` ausführen, um zu bestätigen, dass das entpackte Bundle mit dem Quellcode übereinstimmt.

## Lokale Dateien mit einer Version synchronisieren

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Diese Befehle arbeiten ausschließlich mit lokalen Repository-Dateien und der lokalen Entwicklungsdatenbank (niemals mit der Produktion) und schreiben niemals Personendateien:

| Befehl | Zweck |
| --- | --- |
| `pnpm nocobase approvals sync pull <key> --version <no>` | Eine Version nach `approvals/<key>/` ziehen und verknüpfen (`--current` wählt die aktuelle Version, `--dir <path>` legt das Verzeichnis fest) |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | Verknüpfen, ohne bestehende lokale Dateien zu überschreiben |
| `pnpm nocobase approvals sync status <key>` | Lokale Änderungen mit der verknüpften Version vergleichen |
| `pnpm nocobase approvals sync push <key>` | Lokale Dateien zurück in einen unbenutzten verknüpften Kandidaten schreiben und Umgebungspersonen beibehalten |

Haben sich beide Seiten geändert, sichern Sie die lokalen Änderungen, ziehen die Zielversion zum Zusammenführen in ein temporäres Verzeichnis und verknüpfen anschließend erneut mit `sync pull --version <no> --bind`. Um eine eigenständige neue Kandidatenversion auszuliefern, führen Sie `pnpm nocobase approvals import <dir>` aus.

## Konfiguration und Umgebungsvariablen

Low-Level-Laufzeiteinstellungen stehen unter `approvals` in `config.yml` und greifen nach einem Neustart der Anwendung. Umgebungsvariablen überschreiben `config.yml`; **eine gesetzte, aber leere `APPROVALS_*`-Variable verhindert den Start der Anwendung**. Die unten als Pro gekennzeichneten Optionen werden mit registriertem `@nocobase/app-plugin-approvals-pro` wirksam; lassen Sie sie weg, wenn Pro nicht aktiviert ist.

| Einstellung | Edition | Werte | Standard | Umgebungsvariable | Beschreibung |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Pfad | `approvals/` (`dist/approvals/` im Deployment) | `APPROVALS_DIR` | Pfad zum Freigabeverzeichnis, aufgelöst relativ zum Anwendungsstamm |
| `timeZone` | Community | IANA-Zeitzone | Server-Zeitzone | `APPROVALS_TIME_ZONE` | Zeitzone zur Berechnung von Datumsbestandteilen in Dokumentnummern über alle Freigaben hinweg (z. B. `Asia/Shanghai`) |
| `agentMaxSteps` | Pro | Positive Ganzzahl | `200` | `APPROVALS_AGENT_MAX_STEPS` | Maximale Anzahl Modellschritte pro Durchlauf für neue Online-Freigabesitzungen |
| `env.file` | Pro | Name | Nicht gesetzt (liest `env.json`) | `APPROVALS_ENV_FILE` | Z. B. liest `prod` die Datei `env.prod.json` und fällt bei Fehlen nicht auf `env.json` zurück |
| `ui.packages` | Pro | Liste von npm-Paketnamen | `[]` | `APPROVALS_UI_PACKAGES` (kommagetrennt) | Zusätzliche Drittanbieter-Pakete für eigene Formularseiten (müssen unter `dependencies` der Anwendung installiert werden) |

`approvals.agent` ist veraltet und wird ignoriert; der Zugriff des Online-Agenten auf die Bearbeitung wird vollständig über Freigabeablauf-Berechtigungen gesteuert.

## Entwicklungs- und Kompilierungsfehlercodes

Die folgenden Codes treten beim Erstellen von Freigabepaketen, bei der Hook-Typprüfung oder bei der Kompilierung eigener Formularseiten auf:

| Fehlercode | Bedeutung und Maßnahme |
| --- | --- |
| `LOCALE_KEY_MISSING` | Referenzierter Sprachschlüssel fehlt in der Standardsprache; vor dem Import ergänzen |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Version enthält Validierungsfehler und kann weder simuliert noch aktiviert werden, oder `revision` ist veraltet und muss neu geladen werden |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Ungültiger Hook-Pfad, Export, fehlende Metadaten (`id`/`title`/`description`/`kind`) oder ungültiger `when`-Filter |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Typfehler im Hook, Funktion nicht in `register()` registriert, schreibende Funktion in einem abfangenden Hook aufgerufen oder unzulässiger Zugriff auf Freigabetabellen |
| `UI_COMPILE`, `UI_IMPORT` | Kompilierungsfehler in eigener Formularseite oder nicht zugelassener npm-Import |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Weniger als zwei parallele Zweige, ungültige Zielfreigabe/Antragsteller/Feldzuordnung beim Unterablauf oder ungültiges Dokumentnummernformat |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | Warnung, wenn `flow.json` Benutzer-/Abteilungs-IDs direkt nennt (bevorzugen Sie `env` oder Rollen), bzw. fehlende Abteilung oder Rolle in der Zielumgebung, die die Aktivierung blockiert |
| `INVALID_PACKAGE` | Hochgeladenes Freigabe-ZIP-Paket hat eine ungültige Struktur oder ein ungültiges Format |
