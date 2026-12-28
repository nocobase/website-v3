---
title: Entwickler-Überblick
metaDescription: "Einstiegspunkt in den NocoBase-3-Entwicklerleitfaden: Erkunden Sie die Full-Stack-Quellcodeentwicklung über Anwendungen entwickeln, Plugins entwickeln, Freigaben entwickeln, Portale entwickeln und Framework & Referenz hinweg und verstehen Sie Code-Zuständigkeiten, Anpassungsgrenzen und den Tech-Stack."
---

Eine NocoBase-3-Anwendung ist ein standardmäßiges, eigenständiges TypeScript-, React- und Node.js-Projekt. Ihre Anwendung besitzt ihren eigenen fachlichen Code (Datenbankmigrationen, API-Endpunkte, Services, Seiten und Tests), während gemeinsame Funktionen wie Authentifizierung, Autorisierung, Dateispeicher, Benachrichtigungen und geplante Aufgaben über Framework-Pakete und kombinierbare Plugins bereitgestellt werden, die sich über Releases hinweg weiterentwickeln.

Dieser Leitfaden richtet sich an Entwicklerinnen und Entwickler, die Quellcode lesen und schreiben, Ergebnisse eines Coding-Agenten prüfen oder übernehmen, offizielle Plugins gezielt anpassen oder eigenständige Plugins und Geschäftsportale entwickeln möchten. Wenn Sie lediglich eine Anwendung installieren und betreiben, in natürlicher Sprache mit einem Coding-Agenten entwickeln, integrierte Funktionen konfigurieren oder den Produktivbetrieb verwalten möchten, beginnen Sie mit dem [Handbuch](../manual/index.md).

## Bereiche dieses Leitfadens

Dieser Leitfaden spiegelt die linke Seitenleiste wider und gliedert sich in fünf Bereiche:

<div class="learn">

- [**Anwendungen entwickeln**](app/start/project-structure.md)
  Durchgängige Full-Stack-Entwicklung für eine einzelne Geschäftsanwendung: Projektstruktur, Datenbankmigrationen und Datenzugriff, Server, Client, CLI, Konfiguration, Testen, Build und Deployment.
- [**Plugins entwickeln**](plugins/start/when-to-write.md)
  Fassen Sie anwendungsübergreifend genutzte Funktionen in eigenständigen Plugin-Paketen zusammen – einschließlich Laufzeiterweiterungen, Quellcode-Anpassung, Plugin Skills, Testen, Build und Veröffentlichung.
- [**Freigaben entwickeln**](approvals/index.md)
  Erstellen, erweitern, testen und liefern Sie Freigabe-Workflows im Anwendungs-Repository mit deklarativen Definitionsdateien, Geschäftsdaten-Hooks, benutzerdefinierten Aktionen, eigenen Formularseiten und CLI-Befehlen.
- [**Portale entwickeln (Enterprise)**](portal/start/when-to-write.md)
  Entwickeln Sie Geschäftsportale innerhalb einer einzelnen Enterprise-Anwendung mit eigenständigen Layouts, Routen-Namespaces, Berechtigungsisolation und Installations-Lebenszyklen.
- [**Framework & Referenz**](framework/startup-lifecycle.md)
  Verstehen Sie Start-Lebenszyklen, Dependency Injection, Plugin-Komposition, Konfigurationsladen und App-Host-Interna und schlagen Sie Kernpakete, Tokens, HTTP-APIs, Konfigurationsoptionen und CLI-Befehle nach.

</div>

## Code-Zuständigkeiten und Anpassungsgrenzen

Halten Sie vor dem Schreiben von Code die Zuständigkeitsgrenzen dieser drei Schichten klar auseinander. Schreiben Sie Code bevorzugt in den Anwendungsverzeichnissen, übernehmen Sie einzelne Plugin-Seiten oder -Endpunkte nur bei Bedarf und bearbeiten Sie niemals Dateien direkt in `node_modules/` (den vollständigen Verzeichnisaufbau finden Sie unter [Projektstruktur](app/start/project-structure.md)):

| Schicht | Typischer Speicherort | Zuständigkeit und Art der Anpassung |
| --- | --- | --- |
| **Anwendungseigener Code** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Gehört dem Anwendungsteam; direkt bearbeiten und versionieren. Auch `client/components/ui/` gehört zur Anwendung; legen Sie `packages/` bei Bedarf an, wenn Sie lokale Plugins auslagern |
| **Gezielt per Eject übernommener Plugin-Quellcode** | `client/overrides/`, `server/overrides/` | Kopieren Sie mit `pnpm nocobase plugin eject` ausschließlich die konkrete Seite oder den Endpunkt, den Sie anpassen möchten, um die Standardimplementierung zu überschreiben, während der Rest des Plugins normal aktualisierbar bleibt |
| **Framework und offizielle Plugins** | `node_modules/@nocobase/*` | Verwaltung über Paketversionen; niemals direkt bearbeiten, sondern über öffentliche Exporte, `ServiceToken`s, Konfiguration und Erweiterungspunkte integrieren |

## Tech-Stack und Voraussetzungen

Für die lokale Quellcodeentwicklung sind **Node.js 24+** und **pnpm 11** erforderlich (unter Windows innerhalb von WSL ausführen). Der zentrale Tech-Stack ist nachfolgend aufgeführt (die vollständige Paketübersicht finden Sie unter [Kernpakete und Plugins](reference/packages-and-plugins.md)):

| Schicht | Kerntechnologien und Pakete |
| --- | --- |
| **Datenbank** | `@nocobase/db` mit Unterstützung für SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle sowie Enterprise-Datenbanken wie Dameng, Kingbase und OceanBase – inklusive integrierter Migrationen, Seeds, Repository und Query |
| **Server** | Node.js 24+, Hono, `@nocobase/app-server`, Dependency-Injection-Container und `ServiceToken`s, Zod-Validierung sowie OpenAPI |
| **Client** | React 19, React Router 7, TanStack Query, Base UI / shadcn, Tailwind CSS und `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (Betriebs- und eigene Anwendungsbefehle), anwendungsspezifische CLI und MCP |
| **Tooling** | pnpm 11, TypeScript, Vite, Vitest, Playwright, Oxlint und Prettier |

## Schnellzugriff

- **Projekt gerade erstellt und auf der Suche nach dem Full-Stack-Überblick**: Lesen Sie [Projektstruktur](app/start/project-structure.md) und anschließend [Aufbau Ihrer ersten Funktion](app/start/first-feature.md).
- **Nur einzelne Seiten oder Endpunkte eines offiziellen Plugins anpassen**: Verwenden Sie `pnpm nocobase plugin eject`, um Client-Seiten oder Server-Endpunkte zu überschreiben; siehe [Seiten und Menüs](app/client/pages-and-menus.md) und [Routen](app/server/routes.md).
- **Ein anwendungsübergreifendes Plugin oder ein Enterprise-Portal paketieren**: Starten Sie mit [Ihr erstes Plugin schreiben](plugins/start/first-plugin.md) oder [Ihr erstes Portal schreiben](portal/start/first-portal.md).
- **Verträge und Befehle nachschlagen**: Springen Sie direkt zu [Service-Tokens](reference/service-tokens.md), [HTTP-API-Spezifikation](reference/http-api.md), [Konfigurationsreferenz](reference/configuration.md) und [CLI-Referenz](reference/cli.md).
