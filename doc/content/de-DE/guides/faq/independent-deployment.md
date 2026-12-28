---
title: "Lassen sich entwickelte Anwendungen eigenständig deployen und betreiben?"
deprecated: true
---

Ja. Eine auf Core aufgebaute Geschäftsanwendung kann nach dem Deployment auf Ihren eigenen Servern laufen. Die täglichen Geschäftsanfragen laufen nicht über Studio. Wer Studio für die Entwicklung nutzt, muss die Produktivanwendung nicht innerhalb von Studio betreiben.

## Deployment mit Docker und PM2

Erstellen Sie ein Docker-Image aus dem Quellcode Ihrer Anwendung oder installieren Sie ein Deployment-Archiv mit app-installer und verwalten Sie den Node.js-Prozess mit PM2. Wählen Sie das Verfahren passend zur Container- oder Server-Betriebspraxis Ihres Teams; siehe [Deployment-Methode wählen](../../core/deployment/choose-a-deployment-method.md).

Beide Wege decken Erstbereitstellung und Updates ab: [Mit Docker deployen](../../core/tutorials/deploy-with-docker.md) und [Mit PM2 deployen](../../core/tutorials/deploy-with-app-installer.md). Build- und Laufzeitumgebungen müssen die Anforderungen der Anwendung an Softwareversionen, Betriebssystem und CPU-Architektur erfüllen.

## Produktionskonfiguration und persistente Daten

Bereiten Sie eine separate Produktionskonfiguration, eine Datenbank, dauerhafte Schlüssel und einen Dateispeicher vor. Build-Artefakte enthalten nicht automatisch die Entwicklungsdatenbank, hochgeladene Dateien oder Laufzeit-Secrets. Übertragen Sie benötigte Daten getrennt. Geschäftsdaten im persistenten Speicher sollten auch nach dem Neuerstellen eines Containers oder dem Austausch der Anwendung nutzbar bleiben.

Externe Dienste benötigen ebenfalls eine Produktionskonfiguration. Business-KI braucht zum Beispiel einen verfügbaren Modelldienst und Zugangsdaten. Ein eigenständiger Betrieb bedeutet nicht, dass jede Funktion ohne externe Abhängigkeiten auskommt.

## Updates und Wartung

Nachdem Sie den Quellcode geändert und getestet haben, erstellen Sie das Build neu und aktualisieren die Anwendung mit der ursprünglichen Deployment-Methode. Sichern Sie die Daten vor der Veröffentlichung und prüfen Sie anschließend Bestandsdaten, Benutzerberechtigungen sowie zentrale Geschäftsprozesse. Siehe [Neue Anwendungsversion veröffentlichen](../../core/deployment/publish-app-release.md).

Ein Rollback der Anwendung macht Datenbankänderungen nicht automatisch rückgängig. Einzelheiten zu Sicherungsumfang und Wiederherstellungsanforderungen finden Sie unter [Backup, Wiederherstellung und Datenmigration](backup-and-migration.md).
