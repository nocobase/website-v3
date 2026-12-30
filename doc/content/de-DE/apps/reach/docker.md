---
title: Mit Docker bereitstellen
description: Installieren Sie NocoReach mit dem Docker-Installationsskript, legen Sie Adresse und Port fest, finden Sie die zugehörigen Dateien und aktualisieren oder entfernen Sie die Installation.
---

Das Docker-Installationsskript betreibt NocoReach mit PostgreSQL 16 unter Linux, macOS oder Windows in WSL. Voraussetzung ist Docker mit Docker Compose v2.

## Installationsbefehl und Optionen

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Optionen werden nach `sh -s --` angegeben, zum Beispiel `| sh -s -- --origin https://reach.example.com`:

| Option | Wirkung |
| --- | --- |
| `--origin <url>` | Die Adresse, über die NocoReach aufgerufen wird, z. B. `https://reach.example.com`. Standardmäßig `http://127.0.0.1:<port>`. |
| `--port <port>` | Der Port auf dem Server. Standardmäßig 13000 oder der nächste freie Port, falls 13000 belegt ist. |
| `--host <address>` | Die Adresse, auf der der Port gebunden wird. Standardmäßig `127.0.0.1`, sodass nur der Server selbst darauf zugreifen kann; `0.0.0.0` öffnet den Zugriff im Netzwerk. |
| `--lang zh-CN` | Vereinfachtes Chinesisch für die Ausgabe des Installationsskripts und die Standardsprache von NocoReach. Standardmäßig Englisch. |
| `--sample-data` | Lädt beim ersten Start die [Demodaten](demo-data.md) zum Ausprobieren von NocoReach. Nicht für den Produktivbetrieb geeignet. |
| `--version <version>` | Startet diese bestimmte Version statt der neuesten, z. B. `1.0.0-beta.103`. |
| `--dry-run` | Zeigt an, was ausgeführt würde, ohne Änderungen vorzunehmen. |

Nach Abschluss zeigt das Installationsskript die Adresse, das Administratorkonto (`admin` bzw. `admin@example.com`) und ein generiertes Passwort an. Das Passwort ist zusätzlich in `~/.nocoreach/.env` gespeichert; ändern Sie es nach der ersten Anmeldung. Das Skript erzeugt außerdem das Datenbankpasswort und die Verschlüsselungsschlüssel, sodass vor dem Produktivstart keine weiteren Schritte nötig sind.

## Zugriff von anderen Rechnern einrichten

Standardmäßig ist NocoReach nur lokal auf dem Server erreichbar. Damit Ihr Team darauf zugreifen kann, schalten Sie einen Reverse-Proxy wie Nginx vor den Port und geben Ihre Domain über `--origin` an; siehe [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Ohne Proxy verwenden Sie `--host 0.0.0.0 --origin http://<server address>:<port>`.

Legen Sie `--origin` auf die endgültige Adresse fest, bevor Sie Google oder eine [Laufzeitumgebung](agents.md#runtimes) verbinden: Google leitet nach der Autorisierung dorthin zurück, und auch lokale Agenten holen ihre Aufgaben über diese Adresse ab.

## Dateien und Daten

Sämtliche Dateien liegen in `~/.nocoreach`:

- `compose.yml`: die Definition der beiden Container; wird bei jedem Aufruf des Installationsskripts neu geschrieben.
- `.env`: die Einstellungen des Installationsskripts und die generierten Passwörter. Um eine Einstellung zu ändern, führen Sie das Installationsskript erneut mit der jeweiligen Option aus.
- `config/config.yml`: die Konfiguration von NocoReach einschließlich der Verschlüsselungsschlüssel. Diese Datei wird einmalig erstellt und kann von Ihnen angepasst werden; führen Sie nach einer Änderung `docker compose -f ~/.nocoreach/compose.yml restart nocoreach` aus.
- `data/`: die Datenbank und hochgeladene Dateien.
- `backups/`: Sicherungskopien von `data/`, die jeweils vor dem Start einer neuen Version angelegt werden (die letzten drei werden aufbewahrt).

Sichern Sie `.env` und `config/config.yml` stets zusammen mit `data/`: Darin befinden sich das Datenbankpasswort und die Verschlüsselungsschlüssel.

## Häufige Befehle

```bash
docker compose -f ~/.nocoreach/compose.yml logs -f nocoreach   # Logs live verfolgen
docker compose -f ~/.nocoreach/compose.yml down              # Stoppen
docker compose -f ~/.nocoreach/compose.yml up -d             # Erneut starten
```

<span id="upgrade"></span>
## Aktualisieren

Führen Sie denselben Installationsbefehl einfach erneut aus:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Das Skript lädt die neueste Version, sichert `~/.nocoreach/data/` nach `~/.nocoreach/backups/` und startet die neue Version, die beim Start automatisch die Datenbank aktualisiert. Ihre Einstellungen, Ihre Konfiguration und Ihre Daten bleiben erhalten – ebenso die Optionen, die Sie bei der Erstinstallation übergeben haben.

Um gezielt auf eine bestimmte Version zu wechseln, ergänzen Sie `--version`, etwa `| sh -s -- --version 1.0.0-beta.103`. Die Installation bleibt dann auf dieser Version, bis Sie das Skript mit einer anderen `--version`-Angabe ausführen; mit `--version latest` folgen Sie wieder den jeweils neuesten Versionen.

Wenn Sie den Quellcode von NocoReach angepasst haben, aktualisieren Sie stattdessen wie unter [Aktualisieren und Upstream-Änderungen zusammenführen](upgrading.md) beschrieben.

## Entfernen

Führen Sie den Installationsbefehl mit `--uninstall` aus. Dabei werden die Container entfernt, während `~/.nocoreach` erhalten bleibt; mit zusätzlich `--purge` werden auch die Daten und Einstellungen gelöscht.
