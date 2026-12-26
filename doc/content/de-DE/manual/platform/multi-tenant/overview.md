---
title: "Überblick"
metaDescription: "Überblick über die NocoBase Enterprise Multi-Tenant-Plattform: Isolation nach dem Prinzip ein Mandant, eine App kombiniert mit Multi-Portal-Modullizenzierung, Anbieter- vs. Mandantenrollen, drei Betriebsmodelle, Betriebs-Dashboard und integrierter KI-Assistent."
minimumEdition: enterprise
---

Wenn ein ISV oder ein Enterprise-IT-Team dieselbe Geschäftsanwendung für mehrere unabhängige Kunden oder Tochtergesellschaften bereitstellen muss – mit isolierten Daten, Dateien und Konfigurationen, flexibler Lizenzierung nach Modulpaketen mit Laufzeitkontrolle sowie kundenspezifischen Upgrade-Fenstern –, kommt die NocoBase **Multi-Tenant-Plattform** zum Einsatz.

> [!NOTE] Eine eigenständige Betriebsplattform
> Anders als [Multi-Portal](../multi-portal.md) und [Multi-App](../multi-app.md), die innerhalb einer Geschäftsanwendung aktiviert werden, ist die **Multi-Tenant-Plattform** eine eigenständige Enterprise-Steuerungsebene (bereitgestellt über Container-Image und Lizenzschlüssel) für Betriebs-, Release-, SRE- und Support-Teams des Anbieters – keine Einstellungsseite in einer Geschäftsanwendung. Einen Vergleich aller drei Architekturen finden Sie im [Plattform-Überblick](../overview.md).

![Übersichts-Dashboard der Multi-Tenant-Plattform mit Gesamtanzahl der Mandanten, laufenden Instanzen, Bereitstellungsproblemen, Abläufen in 30 Tagen, aktiven Benutzern, kategorisierten Aufgaben, 12-Wochen-Verlauf aktiver Benutzer und Deployment-Knoten](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## Ein Mandant, eine App + Multi-Portal-Lizenzierung

NocoBase setzt Mandantenfähigkeit nach dem Prinzip **ein Mandant, eine App** um: Der Anbieter pflegt ein einziges Mandanten-App-Produkt, während die Plattform für jeden Kunden eine vollständig isolierte Laufzeitinstanz bereitstellt.

- **Daten- und Laufzeitisolation**: Jeder Kunde erhält eine eigene Datenbank (oder ein dediziertes PostgreSQL- bzw. KingbaseES-Schema), eine eigene Konfiguration, einen eigenen Dateispeicher und eine eigene URL. Lastspitzen oder Upgrade-Probleme bei einem Kunden beeinträchtigen niemals andere Mandanten.
- **Verkauf nach Modulpaketen mit Multi-Portal**: Gliedern Sie Funktionsmodule innerhalb der Mandanten-App mithilfe von [Multi-Portal](../multi-portal.md) (z. B. Equipment Ops, Spare Parts, Quality Inspection und Field Service). Wählen Sie bei der Bereitstellung die vom Kunden gebuchten Portale aus; später zugebuchte Zusatzmodule greifen **innerhalb von 30 Sekunden** im laufenden Betrieb, ohne Code neu zu deployen.

| Beispielkunde | Lizenziertes Portalpaket | Ansicht des Kunden nach der Anmeldung |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, Field Service | Drei lizenzierte Portalkarten auf der Startoberfläche |
| Hengyuan Logistics | Equipment Ops, Spare Parts | Nur zwei Portale; Zusatzmodule erscheinen sofort nach Lizenzierung |

## Anbieterkonsole vs. Mandanten-App

| Dimension | Anbieterplattform (eine Konsole) | Mandanten-App (eine pro Kunde) |
| --- | --- | --- |
| **Benutzer** | Anbieter-Administratoren, Release-Manager, Betrieb, SREs und Support | Mandanten-Administratoren und Mitarbeitende des jeweiligen Kunden |
| **Aufgaben** | Versionen veröffentlichen, Portalpakete zusammenstellen, Mandanten bereitstellen und verlängern, gestufte Upgrades ausführen, Knoten und Backups überwachen sowie protokollierte Nur-Lese-Fehleranalysen durchführen | Tägliche Geschäftsprozesse, Nutzung der lizenzierten Portale sowie Verwaltung der eigenen Benutzer und Rollen des Kunden |
| **Datenhoheit** | Speichert Mandantenbestand, Lizenzstatus, Konten und Telemetriedaten – **speichert niemals Geschäftsdaten der Kunden** | Speichert die vollständige Geschäftsdatenbank und alle hochgeladenen Dateien des Kunden |

::figure multi-tenant-roles | Die Plattform verwaltet alle Mandanten zentral; jeder Mandant betreibt eine eigene App-Instanz mit ausschließlich den lizenzierten Portalen.

## Drei Auslieferungsmodelle

Kombinieren Sie **plattformgehostete** und **beim Kunden selbst gehostete** Auslieferung flexibel für verschiedene Kunden in derselben Konsole:

::figure multi-tenant-deployment | Plattformgehostete Mandanten laufen auf lokalen oder Remote-Knoten hinter der Plattformadresse; selbst gehostete Mandanten laufen auf dem eigenen Server des Kunden.

- **Plattformgehostet · Lokaler Knoten**: Direkt im Plattform-Container integriert, sodass Sie Mandanten sofort bereitstellen können – inklusive automatischer täglicher Backups und automatischem Rollback bei fehlgeschlagenen Upgrades.
- **Plattformgehostet · Remote-Knoten**: Binden Sie zusätzliche Linux-Server an, wenn die Mandantenzahl wächst oder bestimmte Kunden dedizierte Hardware erfordern. Kunden rufen weiterhin die einheitliche Plattform-Domain auf – mit derselben automatischen Backup-Unterstützung (standardmäßig zurück in den Plattformspeicher synchronisiert) und knotenübergreifender Migration.
- **Selbst gehostet beim Kunden (Private Deployment)**: Für Kunden, die den vollständigen Betrieb im eigenen Haus verlangen, registrieren Sie den Mandanten in der Plattform und exportieren eine signierte **Offline-Lizenz** sowie die Umgebungsdatei. Für Verlängerungen oder Zusatzportale genügt es, eine aktualisierte Lizenzdatei auszustellen.

## Drei Berechtigungsgrenzen

- **Mandanten-Administratoren** (auf der Plattform festgelegt): Wer sich über Plattform-SSO als Administrator bei diesem Mandanten anmelden darf (**Plattformrolle leer lassen** – Plattformrollen steuern ausschließlich den Zugriff auf die Anbieterkonsole).
- **Portale & Kontingente** (auf der Plattform festgelegt): Welche Portale, Obergrenzen für interne/externe Benutzer und welches Ablaufdatum der Kunde erworben hat.
- **Geschäftsberechtigungen im Mandanten** (in der Mandanten-App festgelegt): Welche Mitarbeitenden welches Portal öffnen und welche Datensätze einsehen oder bearbeiten dürfen – vollständig unter Kontrolle des Kunden. Schalten Sie beispielsweise „Equipment Ops“ für Unternehmen A frei, steht das Modul dort zur Verfügung; der Administrator von Unternehmen A legt fest, welche Mitarbeitenden bearbeiten oder nur lesen dürfen.

## Integrierter KI-Assistent

Sobald ein Modelldienst konfiguriert ist, helfen der **Assistant** in der oberen Leiste und eingebettete KI-Werkzeuge dabei, fehlgeschlagene Mandantenbereitstellungen oder Upgrades zu analysieren, Release Notes zu formulieren, Upgrade-Auswirkungen zwischen Versionen zu bewerten sowie Verlängerungserinnerungen oder Kundenmitteilungen zu entwerfen – sensible Daten werden automatisch maskiert und riskante Aktionen erfordern stets eine menschliche Bestätigung.

## Leitfaden-Übersicht

Multi-Tenant ist eine Enterprise-Lösung – [kontaktieren Sie das NocoBase-Team](https://www.nocobase.com/contact/), um das Plattform-Container-Image und den Lizenzschlüssel zu erhalten. Folgen Sie den 7 Leitfäden in Rollout-Reihenfolge:

1. **[Deployment & Ersteinrichtung](deploy.md)**: Kapazitätsplanung, Installation, Ersteinrichtung (Lizenz, White-Label-Branding, Zeitzone), Health-Checks und Plattform-Upgrades.
2. **[Mandanten-Apps entwickeln](tenant-app.md)**: Mandantenfähigkeit in der App aktivieren, verkäufliche Module mit Multi-Portal trennen, Entwicklungs- und Migrationsregeln sowie Vorab-Prüfungen vor dem Release.
3. **[Releases & Upgrades](releases.md)**: Versionen hochladen, Portalkatalog und Standardpakete pflegen, Freigabe von Testing zu Released, Batch-Upgrades, automatische Wiederherstellung und 30-Tage-Rollback.
4. **[Mandantenverwaltung](tenants.md)**: Bereitstellung in vier Schritten (Produktiv-, Testmandanten mit Ausgabeschutz und private Offline-Auslieferung), Live-Lizenzupdates in 30 Sekunden, schreibgeschützter Ablaufmodus, protokollierte Fehleranalyse und Papierkorb-Wiederherstellung.
5. **[Deployment-Knoten](nodes.md)**: Verwaltung lokaler und Remote-Knoten, Wartungsmodus, Instanzbetrieb sowie Anbindung und Wartung von Remote-Knoten.
6. **[Backups & Alarme](backups-and-alerts.md)**: Zweistufiges Backup, Erfassung externer Backups sowie ursachengruppierte Alarme und Stummschaltungen.
7. **[Sicherheit & Berechtigungen](security-and-permissions.md)**: Anmelde- und Sicherheitsrichtlinien sowie die 5 vordefinierten Anbieterrollen mit Mandantenbereichs-Isolation.
