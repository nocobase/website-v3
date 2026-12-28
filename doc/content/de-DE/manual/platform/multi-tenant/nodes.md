---
title: "Deployment-Knoten"
metaDescription: "Lokale und Remote-Deployment-Knoten in der NocoBase Multi-Tenant-Plattform betreiben: Knotenstatus und Wartungsmodus überwachen, Instanzen verwalten, Mandanten zwischen Knoten migrieren sowie Remote-Knoten anbinden, warten und Fehler beheben."
minimumEdition: enterprise
---

Jeder plattformgehostete Mandant läuft auf einem **Deployment-Knoten**. Die Plattform bringt einen integrierten Knoten `Local Host` mit; wenn Arbeitsspeicher oder Festplattenplatz knapp werden oder bestimmte Kunden dedizierte Server benötigen, binden Sie Linux-Remote-Knoten an – der Browserzugriff bleibt dabei weiterhin auf der einheitlichen Plattform-Domain.

Öffnen Sie **Operations monitor › Deployment nodes**, um Status, Anzahl gehosteter Instanzen, Live-Auslastung von CPU, Arbeitsspeicher und Festplatte sowie die Verfügbarkeit der Datenbank-Backup-Tools für alle lokalen und Remote-Knoten einzusehen:

![Operations monitor › Deployment nodes mit Status lokaler, in Wartung befindlicher und Remote-Knoten, Anzahl gehosteter Instanzen, Live-Ressourcenmetriken und Prüfungen der Backup-Tools](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Knotenstatus und Wartungsmodus

- **Vier Knotenstatus**: **Running** (nimmt neue Mandanten an), **Maintenance** (blockiert neue Mandanten, ohne laufende zu unterbrechen), **Disconnected** (Remote-Steuerungsverbindung unterbrochen – laufende Apps bleiben erreichbar, Deployments, Upgrades und Neustarts sind jedoch blockiert) und **Unavailable** (Einstiegspunkt nicht erreichbar, Host offline oder Zugangsdaten widerrufen – Mandanten sind beeinträchtigt).
- **Wartungsmodus & Knoteneinstellungen**: Klicken Sie auf einen Knoten, um Ressourcenkurven, verbleibende Kapazität und die 5 größten lokalen Speicherverbraucher einzusehen, ihn über **Set as default node** als Standardknoten festzulegen, **Node variables** zu pflegen (gemeinsame Umgebungsvariablen wie `SMTP_HOST` für Instanzen auf diesem Knoten; zur Übernahme Instanzen neu starten) oder vor System-Patches bzw. Daemon-Updates auf **Enter maintenance** zu klicken (schaltet Alarme standardmäßig stumm, ohne laufende Mandanten zu unterbrechen).

## Knoteninstanzen verwalten

Unter **Operations monitor › Instances** filtern Sie alle gehosteten Instanzen (einschließlich eigenständiger Nicht-Mandanten-Instanzen) nach Knoten oder Status, sortieren nach Datenbank- oder Dateigröße und führen **Logs** (bereinigt, nur Super-Admin), **Trends**, **Start / Stop / Restart** oder **Resume / Cancel** aus. Das Stoppen einer Instanz gibt Arbeitsspeicher auf dem Knoten frei und behält sämtliche Daten bei.

| Instanzstatus | Bedeutung und nächster Schritt |
| --- | --- |
| **Running** | Aktiv im Betrieb oder im On-Demand-Ruhezustand (wacht bei Traffic automatisch auf) |
| **Stopped** | Manuell gestoppt oder Mandant deaktiviert; bei Bedarf auf **Start** klicken |
| **Unknown** | Steuerungsverbindung zum Remote-Knoten unterbrochen, App-Einstiegspunkt weiterhin erreichbar; `nocobase-daemon` und Netzwerk prüfen |
| **Offline** | Unerwarteter Ausfall, ausbleibende Heartbeats oder nicht verfügbarer Knoten; **Logs** oder Knotendetails prüfen |

> **Platz schaffen bei knappem Arbeitsspeicher**: Kapazitätsprüfungen reservieren Arbeitsspeicher auch für schlafende Instanzen und lehnen neue Starts ab, statt laufende Kunden zu verdrängen. Wenn Sie eine Instanz unter **Instances** bei Speichermangel starten oder neu starten, öffnet sich ein geführter Dialog, über den Sie inaktive Instanzen stoppen und den Vorgang direkt wiederholen können.

<span id="migrating-tenants-across-nodes"></span>
## Mandanten zwischen Knoten migrieren

Wenn Sie skalieren, einen Server außer Betrieb nehmen oder einen ausgefallenen Remote-Knoten kompensieren müssen, öffnen Sie die Detailansicht eines gehosteten Mandanten und klicken Sie auf **Migrate to another node**:

- **Online-Migration**: Wählen Sie einen Zielknoten mit passender Architektur, ausreichend freiem Arbeitsspeicher und Zugriff auf die externe Datenbank des Mandanten. Während des Umzugs wechselt der Mandant kurz in den Wartungsmodus; SQLite-Daten ziehen zusammen mit App und Dateien um, während externe Datenbanken an ihrem Ort bleiben. Nach der Umschaltung wird die alte Kopie automatisch bereinigt (falls noch nicht kopierte lokale Backups auf dem Quellknoten liegen, laden Sie diese zuerst herunter).
- **Offline-Wiederherstellungsmigration**: Ist ein Remote-Knoten nicht erreichbar, wählen Sie ein vollständiges, in den Plattformspeicher synchronisiertes Backup aus, um einen laufenden Mandanten auf einem anderen intakten Knoten wiederherzustellen und dorthin zu verschieben (stellen Sie sicher, dass die alte Kopie gestoppt ist und nicht selbstständig wieder anläuft; Offline-Migrationen bieten keinen Ein-Klick-Rückumzug).

## Remote-Knoten anbinden

Sobald Arbeitsspeicher oder Festplattenplatz auf einem einzelnen Host knapp werden oder bestimmte Kunden dedizierte Server benötigen, können Sie jederzeit Linux-Remote-Knoten hinzufügen (erforderlich: Linux-Server mit Node.js 24+, `curl` und Netzwerkverbindung zur Plattform):

1. **Melden Sie sich über die öffentliche Domain der Plattform an** und klicken Sie auf **Connect remote node**.
2. Geben Sie Knotenname, App-Port sowie **private / öffentliche Adresse** an (sind beide gesetzt, bevorzugt die Plattform die private Adresse und fällt auf die öffentliche zurück), um einen **10 Minuten gültigen Einmal-Installationsbefehl** zu erzeugen.
3. Führen Sie den Installationsbefehl als normaler Linux-Benutzer auf dem Zielserver aus, um den Node-Daemon zu installieren und zu starten. Sobald der Assistent erfolgreiche Probes bestätigt, wählen Sie **Take new tenants now** oder **Stay in maintenance** (praktisch, solange Sie noch den Autostart einrichten).

> [!NOTE] Hinweise zu Remote-Knoten
> - Mandanten-Versionspakete müssen zu Betriebssystem, CPU-Architektur und Node.js-Version des Remote-Knotens passen, um dort Mandanten bereitzustellen.
> - Betreiben Sie den Node-Daemon in Produktion unter einem Systemdienst (z. B. `systemd`), damit er nach Neustarts automatisch startet, und löschen Sie niemals das Konfigurations- oder Mandantendatenverzeichnis des Knotens.
> - Remote-Knoten-Mandanten mit SQLite, PostgreSQL, KingbaseES oder MySQL erhalten ebenfalls automatische Plattform-Backups, die standardmäßig zurück in den Plattformspeicher synchronisiert werden (herunterladbar oder für Offline-Wiederherstellung nutzbar, falls der Knoten ausfällt). Für andere externe Datenbanken pflegen Sie externe Backups und [erfassen externe Backups](backups-and-alerts.md#record-external-backups) vor Upgrades.

<span id="maintain-remote-nodes"></span>
## Remote-Knoten warten

Das Stoppen oder Aktualisieren des Node-Daemons startet alle auf diesem Knoten gehosteten Mandanten neu – klicken Sie vorher auf **Enter maintenance** und beenden Sie den Wartungsmodus danach wieder. Über das Menü **⋯** in den Knotendetails stehen außerdem **Reconnect** (behält Knoten-ID und Instanzen nach IP-/Port-Änderungen oder Neuaufbau bei) sowie **Revoke credential** (trennt die Verwaltung sofort, ohne laufende Mandanten zu stoppen) zur Verfügung.

| Symptom | Lösung |
| --- | --- |
| `This Daemon home belongs to a different Main` | Das Verzeichnis ist an eine andere Plattform gebunden; setzen Sie ein neues `NOCOBASE_DAEMON_HOME` |
| App-Host fehlerhaft oder hängt beim Start | Daemon-Status und Logs auf dem Knotenserver prüfen; meist liegt ein Portkonflikt vor |
| Knoten zeigt nach Neustart **Disconnected** | Autostart ist nicht eingerichtet; Node-Daemon mit `systemd` oder einem anderen Init-Dienst überwachen |
| Knoten zeigt **Unavailable** oder Einstiegspunkt nicht erreichbar | `<node-address>/__live` vom Plattform-Host aus per `curl` abrufen (erwartet `{"status":"ok"}`), Firewall/Proxy prüfen und anschließend auf **Re-check** klicken |

## Weiterführende Dokumentation

- Knotenverfügbarkeit, Ressourcenschwellen und Wartungs-Stummschaltungen überwachen: [Backups & Alarme](backups-and-alerts.md)
- Kundeninstanzen auf diesen Knoten bereitstellen, migrieren und verwalten: [Mandantenverwaltung](tenants.md)
- Plattform-Upgrade-Ablauf und externe Health-Probe-Endpunkte: [Deployment & Ersteinrichtung](deploy.md)
