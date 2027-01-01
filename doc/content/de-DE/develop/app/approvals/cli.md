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

- **Prüfung anhand Ihrer Berechtigungen**: Jeder Befehl läuft im Namen des angemeldeten Benutzers mit denselben Rechten wie in der Administrationsoberfläche. Für Agenten gilt dieselbe Prüfung: Mit `documents/view` kann ein Agent zum Beispiel Anträge anderer Benutzer lesen.
- **Bestätigungspflichtige Befehle**: Befehle mit ✓ in der Spalte „Bestätigung“ fragen auf Ihrem Rechner zuerst nach; nicht interaktiv benötigen sie `--yes`. Der Online-Agent kann sie nicht ausführen: Er erhält auch mit `--yes` den Fehler `CONFIRMATION_REQUIRED`, und ein Mensch muss die Aktion abschließen.
- **Typische Betriebseinsätze**: Kopieren einer genutzten Version und Zuweisen von Bearbeitern in Community-Zielumgebungen (`versions copy` + `versions env set`), Prüfen eigener offener Aufgaben (`tasks list --box pending`), Ermitteln der `retryId` fehlgeschlagener externer Synchronisierungen sowie Verwalten von Pro-Unterabläufen mit `approvals subflows options / issues / source / sources / retry / reassign / continue`.

### Remote-Befehle

Der CLI-Zugriff ist standardmäßig deaktiviert; ein Administrator muss ihn zuerst [einschalten](../../../manual/foundation/cli-and-mcp.md). Alle folgenden Befehle beginnen mit `nocobase-app approvals`; aufgeführt sind nur Pflichtoptionen. Alle Optionen zeigt `nocobase-app approvals <Befehl> --help`.

In der Spalte „Berechtigung“ entfällt das Präfix `approvalFlows.`; bei durch `/` getrennten Berechtigungen genügt eine davon. `versions copy` und Befehle, die eine Berechtigung zum Verwalten, Konfigurieren, Veröffentlichen, Löschen oder Übergeben benötigen, setzen zusätzlich die Leseberechtigung derselben Gruppe voraus (`flows/view` oder `documents/view`).

| Befehl | Edition | Berechtigung | Bestätigung | Zweck |
| --- | --- | --- | --- | --- |
| `list` | Community | `flows/view` | | Freigaben auflisten |
| `get <key>` | Community | `flows/view` | | Übersicht einer Freigabe mit `settingsRevision` und aktueller Version anzeigen |
| `functions list` | Community | `flows/view` | | Registrierte Funktionen auflisten, die Hooks aufrufen können |
| `roles list` | Community | `flows/view` | | Rollen auflisten, die als Antragsteller oder Bearbeiter wählbar sind |
| `people list` | Community | `flows/configure` / `documents/manage` / `documents/handover` | | Personen und ihre Benutzer-IDs suchen |
| `deliveries list <key>` | Community | `flows/view` | | Import- und Auslieferungsprotokoll einer Freigabe anzeigen |
| `settings update <key> --revision --enabled` | Community | `flows/publish` | ✓ | Einreichungen öffnen oder schließen |
| `delete <key>` | Community | `flows/delete` | ✓ | Eine Freigabe ohne Anträge löschen |
| `versions list <key>` | Community | `flows/view` | | Versionen auflisten |
| `versions get <key> <no>` | Community | `flows/view` | | Personen, fehlende Angaben und Dateien einer Version anzeigen |
| `versions copy <key> <no>` | Community | `flows/configure` / `flows/manage` | | Version samt Personen als neue Kandidatenversion kopieren |
| `versions env set <key> <no>` | Community | `flows/configure` | | Bearbeiter dieser Umgebung festlegen |
| `versions enable <key> <no> --revision` | Community | `flows/publish` | ✓ | Eine Version verwenden |
| `versions delete <key> <no>` | Community | `flows/delete` | ✓ | Eine unbenutzte Version löschen |
| `tasks list` | Community | — | | Eigene offene, erledigte und in Kopie erhaltene Aufgaben auflisten |
| `documents list` | Community | `documents/view` | | Alle Anträge auflisten |
| `documents get <id>` | Community | `documents/view` | | Details eines Antrags anzeigen |
| `documents events list <id>` | Community | `documents/view` | | Verlauf eines Antrags anzeigen |
| `documents terminate <id> --request-id --reason` | Community | `documents/manage` | ✓ | Einen Antrag abbrechen |
| `options` | Pro | `flows/view` | | Beim Entwurf wählbare Knoten, Aktionen, Rollen und Tabellen auflisten |
| `data options` | Pro | `flows/view` | | Für Hooks zugängliche Verbindungen, Tabellen und Felder auflisten |
| `create` | Pro | `flows/manage` | | Eine Freigabe anlegen |
| `import` | Pro | `flows/manage` | ✓ | Freigabepakete als Kandidatenversionen importieren |
| `export <key> --version` | Pro | `flows/view` | | Eine Version als ZIP-Datei exportieren |
| `versions create <key>` | Pro | `flows/manage` | | Eine bearbeitbare Kandidatenversion anlegen |
| `versions editor <key> <no>` | Pro | `flows/view` | | Dateien, Diagnosen und Bearbeitungsstand einer Version anzeigen |
| `versions edit <key> <no>` | Pro | `flows/manage` | | Mehrere Dateien einer Version ändern |
| `versions file get <key> <no> <path>` | Pro | `flows/view` | | Eine Datei lesen |
| `versions file put <key> <no> <path>` | Pro | `flows/manage` | | Eine Datei schreiben |
| `versions file delete <key> <no> <path> --revision` | Pro | `flows/manage` | | Eine Datei löschen |
| `check <key> <no>` | Pro | `flows/view` | | Eine Version prüfen |
| `diff <key> <no>` | Pro | `flows/view` | | Zwei Versionen vergleichen |
| `simulate <key> <no>` | Pro | `flows/view` | | Den Ablaufpfad für bestimmte Werte simulieren |
| `test run <key>` | Pro | `flows/manage` | | Testfälle ausführen |
| `test get <runId>` | Pro | `flows/view` | | Testergebnisse anzeigen |
| `test cancel <runId>` | Pro | `flows/manage` | | Einen Testlauf abbrechen |
| `preview-handover` | Pro | `documents/handover` | | Vorschau der zu übergebenden Aufgaben anzeigen |
| `handover` | Pro | `documents/handover` | ✓ | Aufgaben übergeben |
| `documents retry-external-sync <id> <effectId>` | Pro | `documents/manage` | ✓ | Eine fehlgeschlagene externe Synchronisierung wiederholen |
| `subflows options` | Pro | `flows/view` | | Als Unterablauf nutzbare Freigaben und ihre Felder auflisten |
| `subflows issues` | Pro | `documents/view` | | Offene Unterablauf-Probleme auflisten |
| `subflows source <id>` | Pro | `documents/view` | | Herkunft eines Unterablauf-Antrags anzeigen |
| `subflows sources --document-ids` | Pro | `documents/view` | | Herkunft mehrerer Unterablauf-Anträge anzeigen, die Sie noch einreichen müssen |
| `subflows retry <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Einen fehlgeschlagenen Unterablauf-Schritt wiederholen |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | Pro | `documents/manage` | ✓ | Antragsteller eines Unterablaufs ändern |
| `subflows continue <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Ohne Übernahme der Ergebnisse fortfahren |

Hinweise zur Verwendung:

- **`settings update`**: Öffnet oder schließt Einreichungen mit `--enabled=true` oder `--enabled=false`. Übergeben Sie als `--revision` die von `approvals get <key>` gelieferte `settingsRevision`. Wurden die Einstellungen zwischenzeitlich geändert, erhalten Sie `SETTINGS_CHANGED`; lesen Sie sie dann neu ein und versuchen Sie es erneut.
- **`versions enable`**: Öffnet standardmäßig auch Einreichungen; mit `--enable-flow=false` bleibt der aktuelle Zustand erhalten.
- **`test run`**: Kehrt standardmäßig sofort zurück, während die Tests im Hintergrund weiterlaufen. Mit `--wait-ms <Millisekunden>` (höchstens 6000) warten Sie auf das Ergebnis; liegt es dann noch nicht vor, verwenden Sie `test get <runId>`.
- **`diff`**: Mit `--summary-only` enthält jede Datei nur Pfad und Art der Änderung, keinen Inhalt.
- **`versions get`**: `--names-only` listet nur Dateipfade auf; `--paths` wählt die zu lesenden Dateien aus.
- **`check`**: Liefert `valid`, `errors` (Anzahl der Fehler), `warnings` (Anzahl der Warnungen) und `problems` (Einzelheiten). Der Befehl ist auch bei gefundenen Fehlern erfolgreich; werten Sie in Skripten daher `valid` aus.
- **Codedateien**: Das Importieren oder Ändern von Code wie Hooks und eigenen Formularseiten erfordert zusätzlich `flows/code`; Änderungen an der verwendeten Version erfordern zusätzlich `flows/publish`.
- **Einsatzbereich**: `tasks list` erfordert eine persönliche Anmeldung oder einen persönlichen API-Schlüssel; `export` lädt eine Datei herunter und steht dem Online-Agenten daher nicht zur Verfügung.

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
