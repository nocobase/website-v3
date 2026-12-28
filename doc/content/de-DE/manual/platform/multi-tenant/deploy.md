---
title: "Deployment & Ersteinrichtung"
metaDescription: "NocoBase Multi-Tenant-Plattform deployen: Serverkapazität und HTTPS-Origin planen, Konfiguration initialisieren und mit Docker Compose starten, Lizenz, Branding und Zeitzone einrichten, Health-Probes anbinden und die Plattform aktualisieren."
minimumEdition: enterprise
---

Bevor Sie Ihren ersten Kunden anlegen, erledigen Systemadministratoren drei grundlegende Schritte: **Serverressourcen hinter einer stabilen HTTPS-Origin planen**, **Plattform deployen und starten** sowie **Lizenz, White-Label-Branding und Plattform-Zeitzone initialisieren**. [Kontaktieren Sie das NocoBase-Team](https://www.nocobase.com/contact/), um das Plattform-Container-Image und den Lizenzschlüssel zu erhalten.

## Planung vor dem Deployment & erster Start

Stellen Sie einen Linux-Server mit Docker und Docker Compose bereit (für Offline-Installationen laden Sie das Image vorab per `docker load -i <image-archive>`) und klären Sie zuerst zwei Voraussetzungen:

- **Stabile öffentliche HTTPS-Origin festlegen**: Plattform-SSO-Callbacks, Routing und Lizenzsynchronisation hängen von der öffentlichen Adresse der Plattform ab (z. B. `https://tenants.example.com`). Richten Sie Ihren [Reverse-Proxy und HTTPS](../../operations/deployment/reverse-proxy.md) (mit vollständiger Weiterleitung von Pfaden, Cookies und WebSocket) ein, bevor Sie den ersten Mandanten erstellen.
- **Arbeitsspeicher nach Anzahl gehosteter Mandanten bemessen**: Jeder gehostete Mandant läuft als eigene isolierte Anwendungsinstanz. Bei der Zulassung neuer Starts reserviert die Plattform rund **320 MB pro Mandant** (schlafende Mandanten wachen bei eingehendem Traffic auf; planen Sie daher für alle gehosteten Mandanten plus Reserve für Plattform, Betriebssystem und eventuell lokal mitlaufende Datenbanken). Bemessen Sie den Festplattenspeicher für Versionspakete, Mandantendateien und standardmäßig 30 Tage täglicher Backups.

  | Gehostete Mandanten | Geschätzte Speicherreserve für Mandanten |
  | --- | --- |
  | 10 | ~3,2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

Initialisieren Sie die Konfiguration gemäß [Deployment mit Docker](../../operations/deployment/docker.md) und den Hinweisen im Lieferpaket mit Docker Compose (sichern Sie die Master-Schlüssel in `config.yml` stets zusammen mit der Datenbank) und starten Sie die Plattform. Öffnen Sie nach der Anmeldung **Operations monitor › Deployment nodes** und prüfen Sie, ob der integrierte Knoten `Local Host` den Status **Running** anzeigt (Browser erreichen gehostete Mandanten über die Plattform-Domain, ohne dass zusätzliche Ports geöffnet werden müssen).

## Ersteinrichtung

Öffnen Sie **System settings**, um **Basic info, Login & security, Notifications, Backup, AI & models, API keys, License und More settings** einzurichten:

![System settings › Basic info der Multi-Tenant-Plattform mit Plattform-URL-Synchronisation, White-Label-Markenname/Logo/Akzentfarbe, Support-Kontakt und Plattform-Zeitzone](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Führen Sie diese vier Prüfungen vor dem Onboarding der ersten Kunden durch:

1. **Lizenzschlüssel aktivieren** (Tab **License**): Tragen Sie den gelieferten Lizenzschlüssel ein und bestätigen Sie, dass er als aktiv angezeigt wird.
2. **White-Label-Branding & Support-E-Mail konfigurieren** (Tab **Basic info**): Legen Sie den vollständigen Namen, den Kurznamen, das Logo (Bildupload oder Kurzzeichen) und die Akzentfarbe der Plattform fest – diese erscheinen in der Konsole, in Browser-Titeln und auf dem Anmeldebildschirm „Sign in with platform account“ jedes Mandanten. Durch Angabe einer **Support-E-Mail** werden automatische Warnungen bei ablaufenden Lizenzen aktiviert.
3. **Plattform-Zeitzone festlegen** (Tab **Basic info**): Lizenz-Ablaufdaten, Laufzeiten von Testmandanten, Verlängerungserinnerungen, tägliche Zusammenfassungen und alle geplanten Backups richten sich nach der Plattform-Zeitzone. Stellen Sie Ihre Geschäftszeitzone ein (z. B. `Europe/Berlin` oder `Asia/Shanghai`), damit nächtliche Backups niemals in die Hauptgeschäftszeit fallen.
4. **Plattform-URL synchronisieren**: Ändert sich die öffentliche Adresse der Plattform später, erkennt **Basic info** automatisch Mandanten, die noch auf die alte Adresse verweisen, und bietet **Update all**, um die SSO-Callbacks zu korrigieren.

## Externe Health-Probes und Plattform-Upgrades

<span id="two-health-endpoints-do-not-mix-them"></span>
### Zwei Health-Endpunkte (nicht verwechseln)

Beide Endpunkte erfordern keine Anmeldung und liefern im gesunden Zustand `200`, andernfalls `503`:

- **Liveness-Probe** (`/main/api/healthz`): Prüft ausschließlich, ob der Prozess lebt, ohne Abhängigkeiten abzufragen – binden Sie diesen Endpunkt an Docker oder Ihren Prozess-Supervisor für automatische Neustarts an.
- **Plattform-Health-Check** (`/main/api/platformHealth`): Prüft Datenbankverbindung, beschreibbaren Speicher und ob die Alarmprüfung innerhalb der letzten 5 Minuten lief – binden Sie diesen Endpunkt an Cloud-Monitoring oder Uptime-Checks an, um **SREs zu alarmieren** (verwenden Sie ihn niemals als Neustart-Probe für Container).

### Multi-Tenant-Plattform aktualisieren

1. Stoßen Sie ein aktuelles Plattform-Backup an und sichern Sie zusätzlich `storage/` und `config.yml` aus dem Deployment-Verzeichnis.
2. Aktualisieren Sie den Image-Tag der Plattform in `docker-compose.yml` und führen Sie `docker compose -p multi-tenant up -d --wait --wait-timeout 180` aus (Datenbankmigrationen der Plattform laufen beim Start automatisch).
3. Versetzen Sie Remote-Knoten nacheinander in den Wartungsmodus, aktualisieren Sie `nocobase-daemon` und beenden Sie den Wartungsmodus anschließend wieder (siehe [Deployment-Knoten](nodes.md#maintain-remote-nodes)).

> Ein Upgrade der Plattform aktualisiert Mandanten-Apps von Kunden **niemals** automatisch; planen Sie Mandanten-Upgrades kontrolliert in Batches unter [Releases & Upgrades](releases.md).

## Nächste Schritte

- Ihre Enterprise-Anwendung für Mandantenauslieferung anpassen und paketieren: [Mandanten-Apps entwickeln](tenant-app.md)
- Lokale oder entfernte Deployment-Knoten für Mandanteninstanzen anbinden: [Deployment-Knoten](nodes.md)
- Geplante Backups und nach Ursache gruppierte Alarme einrichten: [Backups & Alarme](backups-and-alerts.md)
