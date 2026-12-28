---
title: "Welches Frontend, welches Backend und welche Datenbanken nutzt NocoBase 3?"
deprecated: true
---

Core-Anwendungen verwenden React im Frontend und Node.js auf dem Server, wobei Hono die HTTP-Routen verarbeitet. Die Standardoberfläche folgt den Komponentenkonventionen von shadcn/ui. Nutzen Sie Anwendungskomponenten und die NocoBase UI Library wieder und passen Sie das Erscheinungsbild über Themes an. Siehe [Client-Laufzeit](../../core/framework/runtime/client.md), [Server-Laufzeit](../../core/framework/runtime/server.md) und [Themes und Stile](../../core/developing-apps/themes-and-styles.md).

Wählen Sie aus den unterstützten Datenbanktreibern: SQLite, PostgreSQL, MySQL/MariaDB, SQL Server und Oracle. Treiber für Dameng, KingbaseES und OceanBase erfordern die entsprechende kommerzielle Lizenz und unterliegen Einschränkungen im Kompatibilitätsmodus oder im experimentellen Betrieb. Informationen zu Versionen, Treibern und Bedingungen finden Sie unter [Datenbankunterstützung und Kompatibilität](../../core/developing-apps/compatibility.md).

Die Standardvorlage nutzt SQLite, dies ist jedoch nicht für jede Anwendung zwingend. Beim Erstellen einer Anwendung können Sie einen anderen Treiber installieren und dessen Verbindung konfigurieren; siehe [Anwendung mit einer anderen Datenbank erstellen](../../core/developing-apps/database-configuration.md). Ein Wechsel der Verbindung oder des Dialekts verschiebt bestehende Daten nicht. Planen Sie die [Datenmigration](backup-and-migration.md) separat.
