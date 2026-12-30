---
title: "Mit Docker bereitstellen"
description: "Installieren Sie NocoSupport mit dem Docker-Installationsskript, legen Sie Adresse und Port fest, finden Sie die zugehörigen Dateien und aktualisieren oder entfernen Sie die Installation."
---

Das Docker-Installationsskript betreibt NocoSupport mit PostgreSQL 16 unter Linux, macOS oder Windows in WSL. Voraussetzung ist Docker mit Docker Compose v2.

## Installationsbefehl und Optionen

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Optionen werden nach `sh -s --` angegeben, zum Beispiel `| sh -s -- --origin https://support.example.com`:

| Option | Wirkung |
| --- | --- |
| `--origin <url>` | Die Adresse, über die NocoSupport aufgerufen wird, z. B. `https://support.example.com`. Standardmäßig `http://127.0.0.1:<port>`. Links zu Help-center-Artikeln in Antworten und die Callback-Adressen der einzelnen Plattformen nutzen diese Angabe. |
| `--port <port>` | Der Port auf dem Server. Standardmäßig 13000 oder der nächste freie Port, falls 13000 belegt ist. |
| `--host <address>` | Die Adresse, auf der der Port gebunden wird. Standardmäßig `127.0.0.1`, sodass nur der Server selbst darauf zugreifen kann; `0.0.0.0` öffnet den Zugriff im Netzwerk. |
| `--lang zh-CN` | Vereinfachtes Chinesisch für die Ausgabe des Installationsskripts und die Standardsprache von NocoSupport. Standardmäßig Englisch. |
| `--sample-data` | Lädt beim ersten Start die [Demodaten](demo-data.md) in der Standardsprache zum Ausprobieren von NocoSupport. Nicht für den Produktivbetrieb geeignet. |
| `--version <version>` | Startet diese bestimmte Version statt der neuesten, z. B. `1.0.0-beta.96`. |
| `--dry-run` | Zeigt an, was ausgeführt würde, ohne Änderungen vorzunehmen. |

Nach Abschluss zeigt das Installationsskript die Adresse, das Administratorkonto (`admin` bzw. `admin@example.com`) und ein generiertes Passwort an. Das Passwort ist zusätzlich in `~/.nocosupport/.env` gespeichert; ändern Sie es nach der ersten Anmeldung. Das Skript erzeugt außerdem das Datenbankpasswort und die Verschlüsselungsschlüssel, sodass vor dem Produktivstart keine weiteren Schritte nötig sind. Für die Passwortwiederherstellung im Kundenportal, Benachrichtigungs-E-Mails und ähnliche Funktionen ist zusätzlich ein versandfähiger E-Mail-Dienst erforderlich, der unter `mail.providers` in `config/config.yml` konfiguriert wird.

## Zugriff von anderen Rechnern einrichten

Standardmäßig ist NocoSupport nur lokal auf dem Server erreichbar. Damit Ihr Team und Ihre Kunden darauf zugreifen können, schalten Sie einen Reverse-Proxy wie Nginx vor den Port und geben Ihre Domain über `--origin` an; siehe [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Ohne Proxy verwenden Sie `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Dateien und Daten

Sämtliche Dateien liegen in `~/.nocosupport`:

- `compose.yml`: die Definition der beiden Container; wird bei jedem Aufruf des Installationsskripts neu geschrieben.
- `.env`: die Einstellungen des Installationsskripts und die generierten Passwörter. Um eine Einstellung zu ändern, führen Sie das Installationsskript erneut mit der jeweiligen Option aus.
- `config/config.yml`: die Konfiguration von NocoSupport einschließlich der Verschlüsselungsschlüssel. Diese Datei wird einmalig erstellt und kann von Ihnen angepasst werden; führen Sie nach einer Änderung `docker compose -f ~/.nocosupport/compose.yml restart nocosupport` aus.
- `data/`: die Datenbank und hochgeladene Dateien.
- `backups/`: Sicherungskopien von `data/`, die jeweils vor dem Start einer neuen Version angelegt werden (die letzten drei werden aufbewahrt).

Sichern Sie `.env` und `config/config.yml` stets zusammen mit `data/`: Darin befinden sich das Datenbankpasswort und die Verschlüsselungsschlüssel. Gehen die Verschlüsselungsschlüssel verloren, müssen alle in NocoSupport gespeicherten Modellschlüssel, Postfachpasswörter und Plattform-Zugangsdaten erneut eingegeben werden.

## Häufige Befehle

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # Logs live verfolgen
docker compose -f ~/.nocosupport/compose.yml down                  # Stoppen
docker compose -f ~/.nocosupport/compose.yml up -d                 # Erneut starten
```

<span id="upgrade"></span>
## Aktualisieren

Führen Sie denselben Installationsbefehl einfach erneut aus:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Das Skript lädt die neueste Version, sichert `~/.nocosupport/data/` nach `~/.nocosupport/backups/` und startet die neue Version, die beim Start automatisch die Datenbank aktualisiert. Ihre Einstellungen, Ihre Konfiguration und Ihre Daten bleiben erhalten – ebenso die Optionen, die Sie bei der Erstinstallation übergeben haben.

Um gezielt auf eine bestimmte Version zu wechseln, ergänzen Sie `--version`, etwa `| sh -s -- --version 1.0.0-beta.96`. Die Installation bleibt dann auf dieser Version, bis Sie das Skript mit einer anderen `--version`-Angabe ausführen; mit `--version latest` folgen Sie wieder den jeweils neuesten Versionen.

Wenn Sie den Quellcode von NocoSupport angepasst haben, aktualisieren Sie stattdessen wie unter [Aktualisieren](upgrading.md) beschrieben.

## Entfernen

Führen Sie den Installationsbefehl mit `--uninstall` aus. Dabei werden die Container entfernt, während `~/.nocosupport` erhalten bleibt; mit zusätzlich `--purge` werden auch die Daten und Einstellungen gelöscht.
