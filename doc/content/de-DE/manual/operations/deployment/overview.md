---
title: "Überblick über das Produktions-Deployment"
metaDescription: "NocoBase-3-Anwendungen eigenständig auf eigenen Servern deployen: Docker und PM2 (app-installer) vergleichen, Produktionskonfiguration und Speicher vorbereiten, Erst-Deployment und Release-Updates unterscheiden sowie Verifizierungs- und Rollback-Prinzipien anwenden."
---

Sobald Ihre Anwendung lokal gebaut und getestet ist, können Sie sie eigenständig auf Ihren eigenen Servern deployen. Eine gebaute NocoBase-3-Anwendung ist vollständig autark – sie benötigt Ihre Entwicklungsmaschine nicht mehr und bedient den gesamten laufenden Betrieb direkt aus Ihrer Infrastruktur.

## Die passende Deployment-Methode wählen

NocoBase 3 bietet zwei offizielle Einzelserver-Deployment-Methoden: **Docker** und **PM2 (`app-installer`)**. Beide lassen sich sowohl **automatisiert über einen lokalen Coding-Agent** als auch **manuell per Befehlszeile** ausführen:

| Methode | Funktionsweise | Besonders geeignet für | Anleitung |
| --- | --- | --- | --- |
| **Docker** | Produktions-Image bauen und mit Docker Compose samt gemounteter Konfiguration und persistentem Speicher betreiben | Teams, die bereits Container, Image-Registries und strikte Umgebungsisolation einsetzen | [Deployment mit Docker](docker.md) |
| **PM2 (`app-installer`)** | Deployment-Archiv auf Linux paketieren (oder veröffentlichte npm-App installieren); `app-installer` verwaltet Releases, Backups und PM2 | Teams, die Node.js-Prozesse direkt auf Linux-Servern ohne Container betreiben | [Deployment mit PM2 (app-installer)](pm2.md) |

Unabhängig von Ihrer Wahl sollten Sie vor jedes öffentlich erreichbare Deployment eine Domain, HTTPS und einen Reverse-Proxy schalten (siehe [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md)). Für horizontale Skalierung über mehrere Server oder Kubernetes fahren Sie mit [Cluster-Deployment](../cluster/overview.md) fort.

## Vor dem Deployment

Prüfen Sie vor dem Produktivgang vier grundlegende Punkte:

- **Baubarer, getesteter Quellcode**: Alle Tests laufen grün, `pnpm-lock.yaml` ist committet und das Build-Ziel (z. B. `linux-x64` oder `linux-arm64`) entspricht Ihrem Server. Für PostgreSQL, MySQL oder andere Datenbanken außer SQLite installieren Sie den jeweiligen Treiber vor dem Build in den Produktions-`dependencies`.
- **Server- und Einstiegspunkt-Plan**: Legen Sie Deployment-Verzeichnis, Listen-Port, Mount-Pfad (Standard `/main`) und öffentliche Origin (`app.publicOrigin`) fest. Bereiten Sie Domain, TLS-Zertifikat und Reverse-Proxy vor dem öffentlichen Zugriff vor.
- **Eigene Produktionskonfiguration und Schlüssel**: Initialisieren Sie eine eigene `config.yml` auf dem Server, schützen Sie die erzeugten `secrets.keys` und committen Sie niemals Dateien mit Secrets in Git (siehe [Anwendungskonfiguration](../configuration.md)).
- **Persistenter Speicher und Backups**: Klären Sie, wo Datenbank und hochgeladene Dateien (oder Objektspeicher) liegen und wie Sie beides sichern und wiederherstellen.

> [!IMPORTANT]
> **Build-Artefakte enthalten keine Entwicklungsdaten oder Secrets**: Weder ein Docker-Image noch ein `dist.tar.gz`-Archiv enthält Ihre lokale Entwicklungsdatenbank, hochgeladene Dateien oder Entwicklungsschlüssel. Bei einer neuen Datenbank laufen Migrationen und Pflicht-Seeds automatisch; Beispiel-Datensätze, Testkonten oder manuell in der Entwicklung angelegte Rollen werden nicht mitkopiert.

## Erst-Deployment vs. Veröffentlichung eines neuen Releases

Bei späteren Funktions-Updates bauen und aktualisieren Sie mit derselben Deployment-Methode – ohne Konfiguration oder Datenbanken neu zu initialisieren:

| Aspekt | Erst-Deployment | Veröffentlichung eines neuen Releases |
| --- | --- | --- |
| **Verzeichnis & Konfiguration** | Sauberes Verzeichnis anlegen; `config.yml` und initialen Admin initialisieren | Bestehendes Verzeichnis, `config.yml` und `secrets.keys` weiterverwenden; niemals erneut `config init` ausführen |
| **Datenbank & Dateien** | Migrationen und Pflicht-Seeds gegen eine neue Datenbank ausführen; Schreibrechte auf Speicher prüfen | Zuerst Datenbank, Konfiguration und hochgeladene Dateien sichern; neue Migrationen vorab prüfen und anwenden |
| **Docker-Ablauf** | Image bauen & übertragen → `config.yml` und `storage/` mounten → Compose starten | Neues Tag bauen → sichern → Image-Tag in Compose aktualisieren und Container neu erstellen |
| **PM2-Ablauf** | `--tar`-Archiv bauen (oder `--app` nutzen) → `app-installer install` → `pm2 startup` | Neues Archiv bauen & hochladen → `app-installer upgrade` für Vorschau, Backup und Release-Wechsel |

Wenn Sie das NocoBase-Framework oder offizielle Plugin-Abhängigkeiten aktualisieren, schließen Sie zuerst das Abhängigkeits-Upgrade samt Kompatibilitätstests im Quellcode ab (siehe [Versions-Upgrades](../upgrade.md)) und deployen Sie danach über den oben beschriebenen Release-Ablauf.

## Grundsätze für Verifizierung und Rollback

- **Niemals allein auf Health-Checks verlassen**: Ein `ok: true` von `/main/api/healthz` bestätigt lediglich, dass der Prozess läuft. Prüfen Sie nach jedem Erst-Deployment und jedem Release über die echte öffentliche URL: **Anmeldung und Neuladen der Sitzung, zentrale Lese-/Schreibvorgänge, Berechtigungen regulärer Benutzer, Datei-Upload/-Download sowie Datenpersistenz über Neustarts oder Container-Neuerstellungen hinweg**.
- **Ein Code-Rollback setzt keine Daten zurück**: Das Zurückwechseln auf ein älteres Image oder Release stellt nur den Anwendungscode wieder her – **ausgeführte Datenbankmigrationen werden nicht rückgängig gemacht und Schreibvorgänge nach dem Backup gehen bei einer Wiederherstellung verloren**. Halten Sie vor jedem Release das vorherige Image/Archiv, die zugehörige Konfiguration sowie zeitlich konsistente Datenbank- und Dateibackups bereit.

## Weiterführende Dokumentation

- Container-basiertes Deployment: [Deployment mit Docker](docker.md)
- Node.js-Prozess-Deployment unter Linux: [Deployment mit PM2 (app-installer)](pm2.md)
- Domain, HTTPS und WebSocket-Proxy: [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md)
- Konfigurationsebenen, Laufzeitspeicher und Master-Keys: [Anwendungskonfiguration](../configuration.md)
- Framework-Upgrades und Skalierung: [Versions-Upgrades](../upgrade.md) und [Überblick über Cluster-Deployments](../cluster/overview.md)
