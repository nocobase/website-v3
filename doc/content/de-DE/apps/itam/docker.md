---
title: "Mit Docker bereitstellen"
description: "Installieren Sie NocoITAM mit dem Docker-Installer, legen Sie Adresse und Port fest, finden Sie alle Dateien und führen Sie Upgrades oder eine Deinstallation durch."
---

Der Docker-Installer betreibt NocoITAM zusammen mit PostgreSQL 16 unter Linux, macOS oder Windows in WSL. Voraussetzung ist Docker mit Docker Compose v2.

## Installationsbefehl und Optionen

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Optionen hängen Sie hinter `sh -s --` an, zum Beispiel `| sh -s -- --origin https://itam.example.com`:

| Option | Wirkung |
| --- | --- |
| `--origin <url>` | Die Adresse, über die Ihr Team NocoITAM aufruft, z. B. `https://itam.example.com`. Standardmäßig `http://127.0.0.1:<port>`. |
| `--port <port>` | Der Port auf dem Server. Standardmäßig 13000 oder der nächste freie Port, falls 13000 belegt ist. |
| `--host <address>` | Die Adresse, an die der Port gebunden wird. Standardmäßig `127.0.0.1`, sodass nur der Server selbst darauf zugreifen kann; `0.0.0.0` öffnet den Zugriff im Netzwerk. |
| `--lang zh-CN` | Vereinfachtes Chinesisch für die Installer-Ausgabe und die Standardsprache von NocoITAM, sodass initiale Kategorien, Standorte, Abteilungen und der Geschäftsleitfaden auf Chinesisch mit Yuan und Zeitzone Shanghai angelegt werden. Standard ist Englisch mit US-Dollar und US-Ostküstenzeit. |
| `--sample-data` | Fügt beim ersten Start die [Demodaten](demo-data.md) hinzu, um NocoITAM auszuprobieren. Nicht für den Produktivbetrieb geeignet. |
| `--version <version>` | Startet gezielt diese Version statt der neuesten, z. B. `1.0.0-beta.61`. |
| `--dry-run` | Zeigt an, was ausgeführt würde, ohne Änderungen vorzunehmen. |

Die Standardsprache greift ausschließlich bei der Erstinstallation, wenn die Datenbank erstellt wird.

Nach Abschluss gibt der Installer die Adresse, das Administratorkonto (`admin` oder `admin@example.com`) sowie ein generiertes Passwort aus. Das Passwort steht zudem in `~/.nocoitam/.env`; ändern Sie es nach der ersten Anmeldung. Der Installer erzeugt außerdem das Datenbankpasswort und die Verschlüsselungsschlüssel, mit denen NocoITAM gespeicherte Modellschlüssel und MDM-Zugangsdaten schützt – vor dem Produktivstart sind also keine weiteren Einstellungen erforderlich.

## Von anderen Rechnern zugreifen

Standardmäßig lässt sich NocoITAM nur vom Server selbst aus öffnen. Damit Ihr Team darauf zugreifen kann, schalten Sie einen Reverse-Proxy wie Nginx vor den Port und geben Sie Ihre Domain über `--origin` an; siehe [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Ohne Proxy verwenden Sie `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Dateien und Daten

Alle Dateien liegen unter `~/.nocoitam`:

- `compose.yml`: die beiden Container; wird bei jedem Aufruf des Installers neu geschrieben.
- `.env`: die Einstellungen des Installers und die generierten Passwörter. Um eine Einstellung zu ändern, rufen Sie den Installer erneut mit der jeweiligen Option auf.
- `config/config.yml`: die Konfiguration von NocoITAM einschließlich der Verschlüsselungsschlüssel. Sie wird einmalig erzeugt und kann anschließend frei angepasst werden; starten Sie nach Änderungen den Container mit `docker compose -f ~/.nocoitam/compose.yml restart nocoitam` neu.
- `data/`: die Datenbank und die hochgeladenen Dateien.
- `backups/`: Sicherungskopien von `data/`, die jeweils vor dem Start einer neuen Version angelegt werden (aufbewahrt werden die letzten drei).

Sichern Sie `.env` und `config/config.yml` immer gemeinsam mit `data/`, da dort das Datenbankpasswort und die Verschlüsselungsschlüssel gespeichert sind.

## Häufige Befehle

```bash
docker compose -f ~/.nocoitam/compose.yml logs -f nocoitam   # Protokolle mitverfolgen
docker compose -f ~/.nocoitam/compose.yml down               # stoppen
docker compose -f ~/.nocoitam/compose.yml up -d              # wieder starten
```

<span id="upgrade"></span>
## Upgrade

Führen Sie denselben Installationsbefehl einfach erneut aus:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Der Installer lädt die neueste Version herunter, sichert `~/.nocoitam/data/` nach `~/.nocoitam/backups/` und startet die neue Version, die beim Hochfahren die Datenbank aktualisiert. Ihre Einstellungen, Konfigurationen und Daten bleiben dabei ebenso erhalten wie die bei der Erstinstallation übergebenen Optionen.

Um gezielt auf eine bestimmte Version zu wechseln, ergänzen Sie `--version`, etwa `| sh -s -- --version 1.0.0-beta.61`. Die Installation bleibt dann auf dieser Version, bis Sie den Installer mit einer anderen `--version`-Angabe ausführen; mit `--version latest` folgen Sie wieder den jeweils neuesten Versionen.

Wenn Sie den Quellcode von NocoITAM angepasst haben, führen Sie das Upgrade stattdessen gemäß [Upgrade und Upstream-Änderungen zusammenführen](upgrading.md) durch.

## Entfernen

Führen Sie den Installationsbefehl mit `--uninstall` aus. Dabei werden die Container entfernt, `~/.nocoitam` bleibt jedoch erhalten; mit zusätzlichem `--purge` löschen Sie auch sämtliche Daten und Einstellungen.
