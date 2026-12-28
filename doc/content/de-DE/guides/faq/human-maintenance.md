---
title: "Können Entwickler eine mit KI erstellte Anwendung übernehmen?"
deprecated: true
---

Ja. Menschen und KI können die Entwicklungsarbeit auch im Wechsel fortführen. Die Seiten, APIs, Geschäftslogik und Datenbankmigrationen einer Core-Anwendung liegen direkt in Ihrem Quellcode-Repository. Entwickler können die Anwendung unmittelbar bearbeiten, testen und veröffentlichen, ohne das Projekt in ein anderes Format konvertieren zu müssen.

Übergeben Sie den Quellcode samt Lockfile, Anleitungen für Betrieb und Deployment, Geschäftsregeln, Tests sowie den Prozess zur Verwaltung von Konfigurationen und Schlüsseln. Halten Sie wichtige Entscheidungen in der Projektdokumentation fest und nicht nur in KI-Gesprächsverläufen. Die Zuständigkeiten der einzelnen Verzeichnisse finden Sie unter [Projektstruktur](../../core/developing-apps/project-structure.md).

Menschliche Entwickler halten sich weiterhin an die Autorisierungs-, API- und Migrationskonventionen der Anwendung und nutzen bestehende Core-Funktionen weiter. Wenn ein Agent später wieder am Projekt arbeitet, lassen Sie ihn den aktuellen Quellcode und die Projektrichtlinien lesen und auf dieser Implementierung aufbauen. Überprüfen Sie Änderungen über [Tests und Abnahme](../../core/developing-apps/testing-and-acceptance.md) und [veröffentlichen Sie anschließend eine neue Version](../../core/deployment/publish-app-release.md).
