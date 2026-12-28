---
title: Was ist NocoBase
metaDescription: "NocoBase-3-Handbuch: Erfahren Sie, was NocoBase ist, warum Coding-Agenten darauf schneller liefern und welche 30+ Enterprise-Funktionen integriert sind."
---

NocoBase ist das Open-Source-Fundament für die Entwicklung von Geschäftssoftware mit KI. Mit über 30 integrierten Enterprise-Funktionen – darunter Authentifizierung, Berechtigungen, Organisationsverwaltung und Freigaben – konzentrieren sich Coding-Agenten direkt auf Ihren fachlichen Code und liefern schneller sowie zuverlässiger.

![Links erstellt ein Coding-Agent Tabellen und Seiten im Projekt; rechts läuft das daraus entstandene Vertriebs-Dashboard auf NocoBase](https://static-docs.nocobase.com/v3/manual/start/agent-builds-app.webp)

## Warum auf NocoBase aufbauen

KI schreibt schnell Code, aber verlässliche Geschäftssoftware sollte nicht für jedes Projekt bei null neu erfunden werden.

- **Bewährte Funktionen sofort einsatzbereit**: Kritische Module wie Authentifizierung, feingranulare Berechtigungen, Organisationsstruktur, Freigaben, Dateien, Benachrichtigungen und Audit-Logs sind inklusive Verwaltungsoberflächen enthalten. Die KI muss sie nicht pro Projekt neu bauen, und Administratoren passen Regeln direkt ohne Codeänderung an.
- **Einheitliche Standards gegen Wildwuchs**: Jedes Projekt folgt einer festen Struktur mit klaren API-Verträgen und Skills – so bleibt die Architektur über verschiedene Entwickler, Coding-Tools und Modelle hinweg konsistent.
- **Volle Kontrolle und Wachstumsspielraum**: Ihr fachlicher Code bleibt in Ihrem Repository, ohne Bindung an bestimmte Coding-Tools, Modelle oder Datenbanken. Standardfunktionen lassen sich gezielt pro Seite oder API lokal anpassen (`eject`), Anwendungen laufen nach dem Deployment eigenständig, und dasselbe Fundament skaliert bis hin zu Multi-Portal, Multi-App, Mandantenfähigkeit und Hochverfügbarkeit.

## Kernfunktionen

Jede NocoBase-Anwendung enthält diese Enterprise-Module, die direkt wiederverwendet oder bei Bedarf aktiviert werden können:

| Bereich | Funktionen |
| --- | --- |
| **Identität & Zugriff** | [Benutzer](foundation/users.md), [Organisationsstruktur](foundation/organization.md), [Rollen & Berechtigungen](foundation/roles-and-permissions.md) (Seiten-, Aktions-, Zeilen- und Feldzugriff), [Authentifizierung](foundation/authentication.md) (SSO, LDAP, 2FA, Passkeys), [API-Schlüssel](foundation/api-keys.md), [Audit-Logs](foundation/audit-logs.md) |
| **Workflow & Zusammenarbeit** | [Freigaben](foundation/approvals/overview.md), [Datensatz-Lebenszyklen](foundation/lifecycles.md), [Benachrichtigungen](foundation/notifications.md), [E-Mail](foundation/mail.md), [Geplante Aufgaben](foundation/schedules.md) |
| **Daten & Dateien** | [Datenbank](foundation/database.md) (8 Datenbanksysteme, externe Verbindungen, versionierte Migrationen, schreibgeschützter Explorer), [Dateispeicher](foundation/file-storage.md) (lokal sowie S3/OSS, Browser-Vorschau), [Vorlagendruck](foundation/template-print.md) |
| **KI** | [Business-Agenten](foundation/business-agents.md) (vererbte Benutzerberechtigungen und menschliche Freigabe), [Modelle](foundation/models.md), [Laufzeitumgebungen](foundation/runtimes.md), [Skills](foundation/skills.md), [Wissensdatenbank](foundation/knowledge.md), [Nutzung](foundation/usage.md), [App-CLI & MCP](foundation/cli-and-mcp.md) |
| **Oberfläche & Erweiterungen** | [UI-Komponenten](foundation/ui-components.md), [Seiten & Menüs](foundation/pages-and-menus.md), [Erscheinungsbild](foundation/appearance.md), [Plugins](foundation/plugins.md) sowie granulares Ejecten von Quellcode |
| **Betrieb & Plattform** | [Konfiguration](operations/configuration.md), [Produktives Deployment](operations/deployment/overview.md), [Upgrades](operations/upgrade.md), [Clustering](operations/cluster/overview.md), [Multi-Portal / Multi-App / Mandantenfähigkeit](platform/overview.md) |

## Nächste Schritte

- Ein Projekt erstellen und lokal starten: [Anwendung erstellen und starten](start/create-and-start.md)
- Die erste Geschäftsfunktion mit einem Coding-Agenten umsetzen und prüfen: [Erste Geschäftsfunktion entwickeln](start/first-feature.md)
- Projektstruktur, Framework-APIs und Plugin-Entwicklung nachschlagen: [Entwickeln › Entwickler-Überblick](../develop/index.md)
- Teamweite Zusammenarbeit mehrerer Entwickler und Coding-Agenten koordinieren: [Was ist Studio](../studio/index.md)
