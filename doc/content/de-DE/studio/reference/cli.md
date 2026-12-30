---
title: nb-studio CLI-Referenz
metaDescription: Installieren und melden Sie sich bei der nb-studio-CLI an, verwalten Sie Multi-Server-Profile und CI-Umgebungsvariablen, erkunden Sie dynamische Befehle und synchronisieren Sie lokale Coding-Agent-Skills.
---

`nb-studio` ist das offizielle Kommandozeilenwerkzeug von Studio für lokale Coding-Agenten, Entwickler-Terminals, Skripte und CI-Pipelines. Fachliche Befehle werden dynamisch von der verbundenen Studio-Instanz bereitgestellt und passen sich automatisch an die Serverversion sowie die Berechtigungen des angemeldeten Kontos an. Informationen zur Runner-Registrierung und Dienstverwaltung finden Sie in der [nocobase-runner CLI-Referenz](runner.md).

## Installieren und anmelden

`nb-studio` erfordert **Node.js 24 oder höher** auf Ihrem Rechner. Am einfachsten richten Sie das Werkzeug direkt aus Studio heraus ein: Öffnen Sie Ihr Avatar-Menü oben rechts, klicken Sie auf **Use Studio in your agent** und fügen Sie die generierte Einrichtungsanleitung in Ihren lokalen Coding-Agenten ein, damit dieser die CLI automatisch installiert und autorisiert. Weitere Details finden Sie unter [Im lokalen Coding-Agenten verwenden](../join/local-agent.md) und [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md).

Nach der Installation melden Sie sich im Terminal per Geräteautorisierung im Browser an (geben Sie dabei den Anwendungspfad mit an, in der Regel `/main`):

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **Geräteautorisierung im Browser**: `nb-studio login` gibt einen Einmal-Bestätigungscode aus und öffnet die Freigabeseite `/device` von Studio. Lassen Sie den Befehl weiterlaufen, während Sie den Code prüfen und im Browser freigeben. Die Anmeldedaten werden standardmäßig im System-Schlüsselbund gespeichert, bleiben 7 Tage lang gültig und verlängern sich bei regelmäßiger Nutzung automatisch.
- **Headless-Umgebungen**: Übergeben Sie `--no-browser`, um die Freigabe-URL auszugeben und sie auf einem anderen, bereits bei Studio angemeldeten Gerät zu bestätigen, oder nutzen Sie `--api-key-stdin`, um einen API-Schlüssel über die Standardeingabe einzulesen.
- **Identität und Berechtigungen prüfen**: Führen Sie `nb-studio whoami` aus, um die aktive Server-URL, das Benutzerkonto, den Profilnamen, den Ablauf der Sitzung und die erteilten Berechtigungen anzuzeigen. Mit `nb-studio whoami --missing` lassen sich bei `403`-Fehlern nicht verfügbare Befehle nach fehlenden Berechtigungen gruppiert auflisten.
- **Abmelden**: Führen Sie `nb-studio logout` aus, um lokale Anmeldedaten zu löschen und die serverseitige Gerätesitzung zu widerrufen (manuell übergebene API-Schlüssel müssen separat in Studio widerrufen werden).

## Konfiguration für mehrere Umgebungen

### Profile verwalten

Jede Studio-Instanz, bei der Sie sich anmelden, lässt sich als benanntes Profil speichern (das erste erhält standardmäßig den Namen `default`):

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

Zusätzlich zum Flag `--profile` können Sie für einzelne Aufrufe ein Profil über die Umgebungsvariable `NB_STUDIO_PROFILE` auswählen.

### Umgebungsvariablen für CI und Skripte

CI-Pipelines und unbeaufsichtigte Skripte benötigen keine Browser-Anmeldung – verbinden Sie sie stattdessen über Umgebungsvariablen mit Studio:

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| Umgebungsvariable | Beschreibung |
| --- | --- |
| `NB_STUDIO_SERVER` | URL des Studio-Servers (einschließlich des Anwendungspfads `/main`) |
| `NB_STUDIO_API_KEY` | API-Schlüssel für nicht-interaktive Authentifizierung; hat Vorrang vor gespeicherten lokalen Profilen. Hinterlegen Sie einen Organisationsschlüssel im Secret-Manager Ihrer CI – siehe [API-Schlüssel](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | Optionale Überschreibung des Verzeichnisses für CLI-Status, Konfiguration und Cache (Standard: `~/.nb-studio`) |

> [!NOTE]
> `NB_STUDIO_URL` in Jenkinsfiles oder anderen CI-Vorlagen ist eine Variable des Pipeline-Skripts und keine integrierte Umgebungsvariable von `nb-studio`. Verwenden Sie immer `NB_STUDIO_SERVER`, wenn Sie die Server-URL direkt an die CLI übergeben.

<span id="common-commands"></span>

## Häufige Befehle

Der verfügbare Befehlskatalog wird live für Ihre aktuelle Identität abgerufen und lässt sich jederzeit im Terminal einsehen:

```bash
nb-studio docs                        # Befehlskatalog und verfügbare Gruppen durchsuchen
nb-studio docs issue comment add      # Optionen, erforderliche Berechtigungen und Beispiele für einen Befehl anzeigen
nb-studio issue --help                # Unterbefehle einer Gruppe auflisten
```

Zu den wichtigsten Befehlsgruppen gehören:

| Befehlsgruppe | Zweck |
| --- | --- |
| `issue`, `comment`, `attachment` | Aufgaben erstellen und abfragen, Kommentare hinzufügen und Anhänge verwalten |
| `project`, `label` | Projekte, Mitgliedschaften und Workspace-Labels |
| `project-manager`, `agent`, `runtime` | Dispatch-Status, Agenten-Konfiguration und Runtimes |
| `skill`, `variable`, `run` | Skill-Bibliothek, Laufzeitvariablen und Ausführungsverlauf |
| `kb`, `memory` | Wissensdatenbank lesen/schreiben, Vorschläge zur Anhangsübernahme (`kb offer`) und Projektspeicher |
| `git`, `pr`, `commit` | Repositories, PRs/MRs und Prüfstatus |
| `report` | Liefermetriken, Runner-Verteilung und Nutzungsstatistiken |
| `quality` | Qualitätstests, Berichte, Kernszenarien und Kennzahlen – siehe [Qualitätsmanagement](../quality/overview.md) |
| `app`, `deploy`, `preview`, `env`, `release`, `build` | Anwendungen, Build-Meldungen, PR-Vorschauen und Releases |
| `conversation` | Verwaltung von Runner-Agent-Konversationen |
| `logs` | Export von Diagnoseprotokollen (`logs export`) und lokale Zusammenführung zur Zeitleiste (`logs timeline`) – siehe [Diagnoseprotokolle](../admin/logs.md) |
| `user`, `access`, `api-key` | Verwaltung von Mitgliedern, Rollen und API-Schlüsseln im Rahmen Ihrer Berechtigungen |

### Häufige Automatisierungsbeispiele

PR-Vorschau einer Aufgabe prüfen oder erneut starten, ein Build-Archiv in der CI hochladen oder Shell-Autovervollständigung aktivieren:

```bash
# Status einer Vorschau-App für eine Aufgabe prüfen und Bereitstellung wiederholen
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# Vorschau bei Agent-Builds oder CI-Artefakt-Uploads veröffentlichen
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# Shell-Autovervollständigung aktivieren (Beispiel für zsh)
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## Globale Optionen und Exit-Codes

### Globale Optionen

| Option | Beschreibung |
| --- | --- |
| `--json` | Gibt eine einzelne strukturierte JSON-Antwort (`ok`, `status`, `result` oder `error`) für die Auswertung in Skripten aus |
| `--profile <name>` | Überschreibt das aktive Profil ausschließlich für diesen Aufruf |
| `-y`, `--yes` | Überspringt interaktive Bestätigungsabfragen; in nicht-interaktiven CI-Umgebungen für bestätigungspflichtige Aktionen erforderlich |
| `--dry-run` | Zeigt eine Vorschau der Änderungen ohne Schreibzugriff; bricht mit Fehler ohne Schreibanfrage ab, falls der Endpunkt keinen Probelauf unterstützt |
| `-q`, `--quiet` | Unterdrückt die Standardausgabe im Erfolgsfall (gibt in Kombination mit `--json` weiterhin JSON aus) |
| `--no-color` | Deaktiviert farbige Terminalausgaben |

### Exit-Codes

CI-Skripte können Prozess-Exit-Codes mit `.error.code` aus der `--json`-Ausgabe kombinieren, um Fehler sauber abzufangen:

| Exit-Code | Bedeutung |
| --- | --- |
| `0` | Erfolgreich |
| `1` | Allgemeiner oder nicht klassifizierter Fehler |
| `2` | Netzwerkverbindungs- oder Übertragungsfehler |
| `3` | Nicht angemeldet, abgelaufene Authentifizierung oder unzureichende Berechtigungen |
| `4` | Zielressource nicht gefunden |
| `5` | Ungültige Argumente oder Eingabevalidierungsfehler (z. B. fehlende Pflichtoptionen oder nicht erkanntes Coding-Tool) |
| `6` | Ressourcenkonflikt oder Sperrkonflikt (z. B. Timeout bei paralleler Aktualisierung) |

## CLI und Skills aktualisieren

`nb-studio` lädt passende Updates direkt von der verbundenen Studio-Instanz herunter, prüft deren Integrität und synchronisiert automatisch registrierte lokale `nb-studio-cli`-Skills:

```bash
nb-studio update --check   # Prüfen, ob der Server eine neuere Version anbietet
nb-studio update           # CLI aktualisieren und registrierte lokale Skills synchronisieren
```

### Lokale Skills für Coding-Tools verwalten

`nb-studio skills` funktioniert offline ohne Anmeldung und ermöglicht die Installation und Überprüfung des mitgelieferten `nb-studio-cli`-Skills für Claude Code oder Codex:

```bash
nb-studio skills install                          # Lokale Tools automatisch erkennen und den Skill installieren oder aktualisieren
nb-studio skills install --tool all               # Für Claude Code und Codex installieren
nb-studio skills install --tool codex --dry-run   # Installationsplan ohne Dateischreibzugriff anzeigen
nb-studio skills status --json                    # Prüfen, ob installierte Skills zur aktuellen CLI-Version passen
```

- Standard-Installationspfade: `~/.claude/skills/nb-studio-cli` für Claude Code (berücksichtigt `CLAUDE_CONFIG_DIR`) und `~/.agents/skills/nb-studio-cli` für Codex.
- Runner binden diesen Skill bei entfernten Agenten-Läufen automatisch ein; daher ist `skills install` innerhalb einer Aufgaben-Laufzeitumgebung gesperrt (`skills status` bleibt verfügbar).
- Wenn Sie die CLI-Binärdatei außerhalb von `nb-studio update` ersetzen, führen Sie anschließend `nb-studio skills install` aus, um lokale Skills aktuell zu halten.
