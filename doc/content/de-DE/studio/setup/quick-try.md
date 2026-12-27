---
title: Schneller lokaler Test
metaDescription: Starten Sie in wenigen Minuten eine lokale NocoBase Studio Community Edition-Umgebung per Coding-Agent oder Einzelbefehl auf Ihrem Rechner und führen Sie Ihre erste Aufgabe aus.
---

Starten Sie in wenigen Minuten eine lokale Testumgebung der NocoBase Studio Community Edition auf Ihrem eigenen Rechner – ganz ohne Server oder Domain. Für den Produktivbetrieb auf dedizierten Servern siehe [Produktivbereitstellung](install.md).

## Installieren und starten

Stellen Sie vor Beginn sicher, dass Docker (mit Compose v2) auf Ihrem Rechner läuft, **Node.js 24+**, **Git** und **curl** installiert sind und mindestens ein Coding-Agent (Claude Code, Codex, OpenCode oder Pi) angemeldet ist. Führen Sie die Einrichtung unter Windows innerhalb von WSL aus.

### Mit einem Coding-Agenten installieren (empfohlen)

Öffnen Sie Ihren lokalen Coding-Agenten und senden Sie diesen Prompt, um Voraussetzungen zu prüfen, den Installer auszuführen und einen sauberen Start von Studio zu bestätigen:

```prompt
Lies https://docs.nocobase.com/de-DE/studio/setup/quick-try/, prüfe Docker, Node.js 24, Git und angemeldete Coding-Agenten auf meinem Rechner, führe den Ein-Befehl-Installer aus, bestätige den sauberen Start von Studio und gib mir die Anmelde-URL, die Administrator-E-Mail und das Initialpasswort zurück.
```

### Über das Terminal installieren

Alternativ führen Sie den Ein-Befehl-Installer direkt im Terminal aus:

```bash
curl -fsSL https://get.nocobase.com/studio | sh
```

<span id="install-options"></span>

Häufig genutzte Installer-Optionen:

| Option | Wirkung |
| --- | --- |
| `--lang <locale>` | Legt die Sprache für Installer und Studio fest: `en-US` (Standard), `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `de-DE`, `pt-BR`, `ru-RU`, `id-ID` oder `vi-VN` |
| `--mirror <registry>` | Lädt Container-Images statt von Docker Hub aus einer Mirror-Registry (z. B. `registry.cn-shanghai.aliyuncs.com`) |
| `--npm-registry <url>` | Legt die npm-Registry für die Initialisierung des ersten Projekts fest (z. B. `https://registry.npmmirror.com/`) |
| `--dry-run` | Zeigt geplante Aktionen an, ohne das System zu verändern |
| `--uninstall` | Entfernt Container, Runner und `nb-studio`, behält jedoch Daten in `~/.nocobase-studio/` |
| `--purge` | Löscht in Kombination mit `--uninstall` das Verzeichnis `~/.nocobase-studio/` vollständig |

## Anmelden und erste Aufgabe testen

Beim ersten Lauf erzeugt der Installer ein zufälliges Administratorpasswort. Speichern Sie die im Terminal ausgegebene (oder von Ihrem Coding-Agenten gemeldete) URL, Administrator-E-Mail und das Initialpasswort.

1. Öffnen Sie die ausgegebene URL im Browser (Standard: `http://localhost:13000/main/` – **behalten Sie das abschließende `/main/` bei**).
2. Melden Sie sich mit der Administrator-E-Mail und dem Initialpasswort an.

![Anmeldung bei Studio mit dem ersten Administratorkonto](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. Nach der Anmeldung öffnet Studio die erste Sitzung mit dem Plan des Agenten für **My first project** sowie einer vorgeschlagenen Aufgabenkarte mit der Schaltfläche **Start**. Ihre lokale Testumgebung ist startklar.
4. Klicken Sie auf **Start**, um zu verfolgen, wie der Lead-Agent Implementierung, automatisierte Prüfungen, ein unabhängiges Review und die Übergabe zur Abnahme koordiniert.

> [!TIP] Initialpasswort nach der Anmeldung ändern
> Klicken Sie oben rechts auf Ihren Avatar und öffnen Sie **Account settings › Account and security**, um Ihr Passwort zu aktualisieren. Das Ändern Ihres Studio-Passworts ändert nicht das Passwort des lokalen Gitea-Servers.

## Was der Installer einrichtet

Das Skript richtet unter `~/.nocobase-studio/` eine in sich geschlossene lokale Testumgebung ein:

- **Studio und Datenbank**: Studio Community Edition und PostgreSQL über Docker Compose.
- **Lokaler Git-Server (Gitea)**: Hostet die Repositories Ihrer Testprojekte und wird mit derselben Administrator-E-Mail und demselben Initialpasswort wie Studio initialisiert.
- **Lokale Runtime**: Registriert Ihren Computer als persönliche [Runtime](../configure/runtimes.md) und installiert sowohl `nocobase-runner` als auch die `nb-studio`-CLI. Belassen Sie die Parallelität auf einem Laptop bei **2** oder darunter, um Speicherengpässe zu vermeiden – siehe [Hardware- und Kapazitätsplanung](hardware.md).
- **Beispielprojekt und erste Sitzung**: Legt **My first project** mit einer NocoBase-Anwendung und einer ersten Sitzung samt startbereiter Aufgabe an.

## Konfiguration, Upgrades und Deinstallation

| Datei in `~/.nocobase-studio/` | Zweck | Änderungen anwenden mit |
| --- | --- | --- |
| `config/config.yml` | Zentrale Studio-Einstellungen (Datenbank, Mailer, Dateispeicher und mehr) | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | Image-Referenzen, Ports, Standardsprache, initialer Admin, `SECRETS_KEYS` und `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

Ein erneuter Aufruf des Installers bewahrt Ihre Anpassungen. Passende Variablen in `.env` haben Vorrang vor `config.yml`. Sichern Sie `SECRETS_KEYS` sorgfältig – ohne diesen Schlüssel kann Studio gespeicherte Zugangsdaten nicht entschlüsseln.

<span id="upgrade-stop-uninstall"></span>

Für ein Upgrade führen Sie den Ein-Befehl-Installer einfach erneut aus. Er übernimmt Ihre Konfiguration und sichert `data/` vor dem Image-Wechsel nach `backups/`.

```bash
# Stoppen und neu starten
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# Deinstallieren und Daten behalten (mit --purge auch Daten löschen)
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## Fehlerbehebung

| Symptom | Was zu prüfen ist |
| --- | --- |
| Installer bricht wegen fehlender Abhängigkeiten ab | Installieren Sie die im Terminal genannten Werkzeuge und starten Sie das Skript erneut. |
| Runtime meldet keine angemeldeten Coding-Tools | Melden Sie sich zuerst im Terminal bei Ihrem Coding-Tool an. Verschieben Sie bei Claude Code etwaige `ANTHROPIC_*`-Variablen aus Ihrem Shell-Profil in den Abschnitt `env` von `~/.claude/settings.json` und klicken Sie anschließend unter **Agent Management › Runtimes** auf **Recheck**. |
| Image-Pull läuft in einen Timeout | Prüfen Sie Docker-Proxy-Einstellungen oder Netzwerkzugriff oder übergeben Sie `--mirror` für eine Mirror-Registry. |
| Container startet wiederholt neu | Führen Sie `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` aus, um Konfigurationsfehler oder Portkonflikte zu prüfen. |
| Anmeldeseite lädt nicht | Vergewissern Sie sich, dass die URL `/main/` enthält und Port `13000` nicht von einem anderen Prozess belegt ist. |

Nachdem Sie Ihre erste Aufgabe getestet haben, erkunden Sie [Meine Sitzungen](../join/runner-agent.md) und [Anforderung erstellen](../use/raise-a-request.md). Wenn Sie bereit für den Produktivbetrieb sind, fahren Sie mit [Produktivbereitstellung](install.md) fort.
