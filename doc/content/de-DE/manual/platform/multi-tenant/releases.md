---
title: "Releases & Upgrades"
metaDescription: "Durchgängiger Release-Kreislauf auf der NocoBase Multi-Tenant-Plattform: Versionen manuell oder per CI hochladen, Portalkatalog und Pakete pflegen, vor dem Release testen, gestufte Batch-Upgrades, automatische Wiederherstellung, 30-Tage-Rollback und private Upgrades."
minimumEdition: enterprise
---

Produkt- und Release-Manager steuern auf der Multi-Tenant-Plattform einen durchgängigen Auslieferungszyklus: **Mandanten-App-Version hochladen → Portalkatalog und Pakete pflegen → auf Testmandanten verifizieren → für Produktivmandanten freigeben → bestehende Mandanten sicher in Batches aktualisieren**.

## Versionen hochladen und verwalten

Bauen Sie das Archiv der Mandanten-App im eigenen Repository passend zu Betriebssystem, CPU-Architektur und Node.js-Version des Zielknotens (siehe [Mandanten-Apps entwickeln](tenant-app.md#build-and-pre-release-checks); erhöhen Sie die Versionsnummer bei jeder Änderung) und veröffentlichen Sie es unter **Apps & versions**:

- **Manueller Upload**: Klicken Sie auf **Upload version package**, wählen Sie `dist.tar.gz` aus und ergänzen Sie Release Notes – die Plattform liest App-Name, Version und deklarierte Portale automatisch aus.
- **Automatisierter CI-Push**: Erstellen Sie unter **System settings › API keys** einen reinen Upload-Schlüssel (begrenzt auf bestimmte oder alle Apps sowie mit Ablaufdatum), klicken Sie auf **Integration guide**, um den Push-Befehl für Ihre Plattform-URL in Ihre CI-Pipeline zu übernehmen, und veröffentlichen Sie Builds vollautomatisch – das erneute Hochladen exakt derselben Version erzeugt kein Duplikat.

![Seite Apps & versions mit Anwendungsauswahl oben, Filter All/Testing/Released/Disabled links sowie geeigneten Mandanten, Portalen, Changelog und Batch-Upgrade-Steuerung rechts](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

- **Sicherheitsstufe Testing → Released**: Neu hochgeladene Versionen starten im Status **Testing** – sie dürfen ausschließlich **Testmandanten** bereitstellen oder aktualisieren und berühren niemals Produktivkunden. Sobald die Prüfung abgeschlossen ist, klicken Sie auf **Release to production tenants** (optional mit Entwurf kundenfreundlicher Release Notes durch die integrierte KI), um die Version auf **Released** zu setzen.
- **Pflege des App-Katalogs**: Bearbeiten Sie Anzeigename, Symbol und Branchenkategorie einer App oder deaktivieren Sie auslaufende Apps, ohne bestehende Mandanten zu stören.

## Portalkatalog und Standardkombinationen

Portale, die in hochgeladenen Versionspaketen deklariert sind, füllen automatisch den **Portal catalog**, gruppiert nach Anwendung:

![Portal catalog gruppiert nach Anwendung mit Erstversion jedes Portals, Anzahl aktiver Mandanten, Filter für externe Portale und Tab Common combinations](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Kundenorientierte Metadaten**: Passen Sie Anzeigename, Symbol und Beschreibung jedes Portals an und verfolgen Sie, ab welcher Version es enthalten ist und wie viele Mandanten es nutzen (Mandanten-Administratoren können Portale für ihre eigenen Teams auch lokal umbenennen).
- **Standardkombinationen (kommerzielle Pakete)**: Wechseln Sie zu **Common combinations**, um häufig verkaufte Portalbündel samt Standard-Obergrenzen für interne/externe Benutzer und Standard-Lizenzlaufzeiten zu hinterlegen (z. B. *Starter*, *Growth* und *Enterprise*). Betriebsteams wenden ein Paket direkt bei Bereitstellung oder Upsell an; das Bearbeiten oder Deaktivieren eines Pakets wirkt sich niemals auf bestehende Mandanten aus.

## Mandanten aktualisieren

Die Freigabe einer Version löst **niemals** automatische Upgrades bei bestehenden Kunden aus – Release-Verantwortliche rollen Upgrades nach eigenem Zeitplan aus (Produktivmandanten können nur auf Versionen im Status **Released** aktualisiert werden):

- **Batch-Upgrades und gestufte Pläne**: Öffnen Sie **Apps & versions**, wählen Sie die Zielversion und wechseln Sie in den Tab **Tenants** – Kunden werden automatisch in **Upgradable, Cannot upgrade yet (mit konkreten Gründen und Direktlinks zur Behebung), In use und Private** gruppiert. Markieren Sie die gewünschten Mandanten, klicken Sie auf **Upgrade selected tenants**, prüfen Sie die **Vorab-Prüfungen** (inklusive KI-Auswirkungsanalyse, Hinweisen zu fehlenden Portalen und Bestätigung externer Backups) sowie die Update-Mitteilung und starten Sie den sequenziellen Rollout. Für mehrwellige Rollouts aktivieren Sie einen **Staged upgrade plan** (standardmäßig zuerst Testmandanten, dann eine Canary-Gruppe von Produktivmandanten und zuletzt die übrigen – je Mandant anpassbar; bestätigen Sie Batch 1 und geben Sie jede weitere Welle manuell frei oder schließen Sie den Plan jederzeit ab).
- **Einzelmandanten-Upgrades**: Starten Sie denselben sicheren Upgrade-Ablauf direkt in den Tabs **Overview** oder **Instance & version** eines Mandanten. Das Schließen des Fortschritts-Drawers unterbricht die Hintergrundausführung nicht; die vollständige Historie bleibt unter **Upgrade records** erhalten.

![Fortschrittsansicht eines Batch-Mandanten-Upgrades mit erfolgreichen, fehlgeschlagenen und wiederhergestellten, laufenden sowie wartenden Mandanten samt Laufzeiten sowie den Aktionen KI-Diagnose, Retry und Rollback](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Automatisches Backup, Wiederherstellung und 30-Tage-Rollback

- **Drei Schritte je Mandant**: Gehostete Mandanten auf plattformgestützten Datenbanken (SQLite, PostgreSQL, KingbaseES oder MySQL auf lokalen oder Remote-Knoten) durchlaufen nacheinander **automatisches Backup von Datenbank und Dateien → Deployment der neuen Version und Migrationen → Health-Check**. Nur dieser einzelne Mandant pausiert kurzzeitig; alle anderen Kunden bleiben online. (Bei anderen externen Datenbanken wie SQL Server, Oracle, Dameng oder OceanBase [erfassen Sie ein externes Backup](backups-and-alerts.md#record-external-backups), bevor Sie das Upgrade starten.)
- **Automatische Wiederherstellung bei Fehlern + KI-Diagnose**: Schlägt ein Upgrade oder Health-Check bei einem plattformgestützten gehosteten Mandanten fehl, stellt die Plattform den Stand vor dem Upgrade automatisch aus dem Backup wieder her. Klicken Sie auf **Diagnose**, um eine KI-Zusammenfassung der Fehlerlogs zu erhalten, beheben Sie die Ursache und klicken Sie auf **Retry** (oder **Retry restore**, falls der Wiederherstellungsschritt fehlschlug).
- **30-Tage-Rollback nach dem Upgrade**: Tritt nach einem erfolgreichen Upgrade ein Problem auf, starten Sie innerhalb von 30 Tagen über **Upgrade records** ein **Rollback** (die Plattform sichert zuerst den aktuellen Stand und bittet um Bestätigung, dass nach dem Upgrade geschriebene Daten überschrieben werden).

## Upgrades bei Private Deployments

Die Plattform aktualisiert Private Deployments nicht aus der Ferne. Laden Sie das passende Upgrade-Paket über den Tab **Private** oder den Tab **Delivery & versions** des Mandanten herunter, übergeben Sie es dem Kunden zur Einspielung nach eigenem Backup und klicken Sie nach Abschluss auf der Plattform auf **Record delivery**.

## Nächste Schritte

- Kundenmandanten bereitstellen, Lizenzen online anpassen und Lebenszyklen verwalten: [Mandantenverwaltung](tenants.md)
- Paketierungsregeln und Migrationsdisziplin für Mandanten-Apps prüfen: [Mandanten-Apps entwickeln](tenant-app.md)
- Backups vor Upgrades und Warnmeldungen bei Upgrade-Fehlern einrichten: [Backups & Alarme](backups-and-alerts.md)
