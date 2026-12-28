---
title: "Überblick"
metaDescription: "Vergleich der NocoBase-Enterprise-Architekturen Multi-Portal, Multi-App und Multi-Tenant: rollenbasierte Portale in einer App, unabhängige Apps mit Plattform-SSO und Mandantenfähigkeit mit dedizierten Instanzen."
minimumEdition: enterprise
---

Wenn eine Organisation über eine einzelne Anwendung hinauswächst – hin zu mehreren Geschäftsbereichen, eigenständigen Entwicklungsteams oder mandantenfähiger SaaS-Auslieferung –, bietet NocoBase Enterprise drei Plattform-Architekturen: **Multi-Portal**, **Multi-App** und **Multi-Tenant**. Sie lassen sich schrittweise einführen oder gezielt kombinieren.

## Schnellvergleich

| Architektur | Was sie löst | Isolationsgrenze | Optimal für |
| --- | --- | --- | --- |
| **[Multi-Portal](multi-portal.md)** | **Eine Anwendung** in getrennte Geschäftsarbeitsbereiche mit eigenen Logos und Menüs gliedern | Gemeinsame Benutzer, Rollen, Laufzeit und gemeinsamer Release-Zyklus | Ein System für Lagerbestand, Aufträge und Anlagen mit rollenbasierten Einstiegspunkten |
| **[Multi-App](multi-app.md)** | **Getrennte Anwendungen** mit zentralen Plattformkonten, SSO und Hosting betreiben | Getrennte Codebasen, Datenbanken, Konfigurationen und Release-Zyklen | CRM, Lager und Finanzen in Verantwortung getrennter Teams mit Single Sign-On über alle Apps |
| **[Multi-Tenant](multi-tenant/overview.md)** | Eine **dedizierte Anwendungsinstanz pro Kunde** mit Modullizenzierung und einheitlichem Betrieb bereitstellen | Physisch isolierte Datenbank, Dateien und URL je Kunde; unabhängige Upgrade-Fenster | ISV- / SaaS-Auslieferung oder Multi-Gesellschafts-Deployments unter Steuerung eines Anbieterteams |

## Multi-Portal: eine App, mehrere Arbeitsbereiche

Eine einzelne Anwendung kann mehrere Portale bereitstellen – etwa Lagerbestand, Aufträge und Anlagen. Mitglieder betreten freigegebene Arbeitsbereiche über **My portals**, jeweils mit eigenem Branding, eigener Startseite und Seitenleisten-Navigation, teilen aber weiterhin Konten, Benachrichtigungen und Upgrades.

::figure architecture-style+architecture-portals | Mehrere Geschäftsportale laufen in einer Anwendung und teilen Authentifizierung sowie Laufzeit.

Portale strukturieren geschäftliche Einstiegspunkte innerhalb einer Anwendung; sie bilden **keine** Anwendungs- oder Mandantengrenze. Der Datenzugriff wird weiterhin über Rollen und Datenbereiche gesteuert (bei Bedarf kann eine Anwendung dennoch mehrere Datenbanken anbinden).

## Multi-App: unabhängige Apps, einheitliche Anmeldung

Benötigen Geschäftssysteme getrennte Teams, eigenständige Datenbanken und unterschiedliche Release-Zyklen, teilen Sie sie in unabhängige Anwendungen auf, die an eine **Hauptanwendung (Main App)** angebunden sind. Diese stellt Plattformkonten, Plattform-SSO, den Launcher **My Apps**, zentrales Hosting und die Integration externer Anwendungen bereit.

::figure architecture-apps | Die Hauptplattform-App und geschäftliche Unteranwendungen laufen eigenständig, verbunden über eine einheitliche Identität.

Die einheitliche Anmeldung weist lediglich nach, wer ein Benutzer ist – sie vergibt niemals automatisch Geschäfts- oder Admin-Berechtigungen in Unteranwendungen und führt deren Daten nicht zusammen.

## Multi-Tenant: eine dedizierte App pro Kunde

NocoBase realisiert Mandantenfähigkeit nach dem Modell **ein Mandant, eine App**: Der Anbieter betreibt eine eigenständige **Multi-Tenant-Plattform**-Konsole, um Releases der Mandanten-App zu veröffentlichen, Portalpakete zu schnüren, isolierte Kundeninstanzen bereitzustellen (plattformgehostet auf lokalen/Remote-Knoten oder beim Kunden selbst gehostet mit Offline-Lizenzen) sowie gestufte Upgrades, automatische Wiederherstellung, Monitoring und rollenbegrenzten Support zu steuern.

::figure architecture-tenancy | Jeder Mandant betreibt seine eigene isolierte App-Instanz mit ausschließlich den lizenzierten Portalen.

## Gängige Kombinationen

- **Multi-App + Multi-Portal**: Die Hauptanwendung hostet mehrere unabhängige Unteranwendungen, und jede Unteranwendung nutzt intern Multi-Portal zur Trennung abteilungsbezogener Arbeitsbereiche.
- **Multi-Tenant + Multi-Portal**: Entwickeln Sie ein Mandantenprodukt, dessen Funktionsmodule als Portale geschnürt sind; wählen Sie bei der Bereitstellung das gebuchte Paket des Kunden und schalten Sie Zusatzmodule später live frei, ohne Code neu zu deployen.

## Nächste Schritte

- Mehrere Geschäftsbereiche und eigenes Branding innerhalb einer Anwendung trennen: [Multi-Portal](multi-portal.md)
- Unabhängige Anwendungen unter einem gemeinsamen Konto und SSO-Einstieg betreiben: [Multi-App](multi-app.md)
- Dedizierte Instanzen pro Kunde mit Paketlizenzierung und zentralem Betrieb bereitstellen: [Multi-Tenant](multi-tenant/overview.md)
