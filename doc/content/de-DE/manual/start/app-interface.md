---
title: Anwendungsoberfläche
metaDescription: Lernen Sie die vier Kernbereiche einer NocoBase-Anwendung kennen – Hauptmenü und Startseite, obere Leiste, Systemeinstellungen und Persönliche Einstellungen.
---

Nach der Anmeldung startet eine NocoBase-Anwendung mit einem Layout aus vier Bereichen, in die sich sowohl integrierte Plugins als auch die von Ihrem Coding-Agenten erstellten Fachseiten automatisch einhängen. Dies ist das Standard-Layout der Starter-Vorlage – wenn Sie ein anderes Layout, eine andere Navigation oder ein anderes Farbschema wünschen, teilen Sie es einfach Ihrem Coding-Agenten mit.

## Die vier Bereiche

![Die vier Kernbereiche einer NocoBase-Anwendung: 1 Hauptmenü & Startseite, 2 Obere Leiste, 3 Systemeinstellungen, 4 Persönliche Einstellungen](https://static-docs.nocobase.com/v3/manual/start/interface-regions-v2.webp)

1. **Hauptmenü & Startseite** (`/main/`): Für alle Mitglieder – enthält die Startseite (**Home**), Fachseiten und integrierte Arbeitsbereiche (wie Freigaben, Postfächer und Wissensdatenbank). Neue Fachseiten erscheinen hier automatisch und berücksichtigen die jeweiligen Rollenberechtigungen.
2. **Obere Leiste**: Für alle Mitglieder – bietet seitenübergreifende Schnellzugriffe wie Posteingangs-Benachrichtigungen (**Inbox**), die Seitenleiste des Business-Agenten (`⌘J` / `Ctrl+J`) sowie weitere Verknüpfungen wie Freigaben oder benutzerdefinierte Aktionen aus Plugins und Fachmodulen.
3. **System settings** (Systemeinstellungen, `/main/settings`): Für Administratoren – bündelt Benutzer, Abteilungen, Berechtigungen, Authentifizierung, KI, Benachrichtigungen, Freigaben, Dateispeicher, Datenbank, Erscheinungsbild und Plugins.
4. **Personal settings** (Persönliche Einstellungen, `/main/me`): Für alle Mitglieder – Self-Service-Bereich für Kontosicherheit, Sprach- und Theme-Einstellungen, Agenten-Präferenzen, Benachrichtigungsabonnements und persönliche API-Schlüssel.

## Obere Leiste

Die obere Leiste rechts oben ermöglicht seitenübergreifende Aufgaben, ohne den aktuellen Arbeitskontext zu verlassen:

- **Posteingang & Benachrichtigungen (Inbox)**: Prüfen Sie ungelesene Hinweise und springen Sie direkt zu offenen Freigaben oder fachlichen Datensätzen.
- **Seitenleiste des Business-Agenten**: Klicken Sie auf das KI-Symbol (oder drücken Sie `⌘J` / `Ctrl+J`), um die Seitenleiste zu öffnen und Daten im Rahmen Ihrer eigenen Kontoberechtigungen abzufragen oder Aktionen auszuführen.
- **Eigene Schnellzugriffe**: Plugins und Fachmodule (etwa Freigaben) können hier weitere häufig genutzte Verknüpfungen einbinden (siehe [Seiten und Menüs](../foundation/pages-and-menus.md)).

![Nutzung der oberen Leiste für Posteingangs-Benachrichtigungen und die einblendbare Seitenleiste des Business-Agenten](https://static-docs.nocobase.com/v3/manual/start/agent-panel-v2.webp)

## Systemeinstellungen

Unter `/main/settings` (**System settings**) befindet sich die zentrale Steuerungszentrale für Administratoren. Angezeigt werden nur die Module, für deren Verwaltung Ihr Konto berechtigt ist – von Benutzern und Zugriffssteuerung über Benachrichtigungen, E-Mail, Dateispeicher und Datenbank bis hin zu KI, Erscheinungsbild und Plugins.

![Ansicht der Systemeinstellungen (System settings)](https://static-docs.nocobase.com/v3/manual/start/system-settings-v2.webp)

## Persönliche Einstellungen

Öffnen Sie **Personal settings** (`/main/me`) über das Kontomenü rechts oben, um Ihre eigene Kontosicherheit, individuelle Sprach- und Theme-Einstellungen, Agenten-Präferenzen, Push-Geräte sowie persönliche API-Schlüssel zu verwalten.

![Ansicht der persönlichen Einstellungen (Personal settings)](https://static-docs.nocobase.com/v3/manual/start/personal-settings-v2.webp)

## Nächste Schritte

- Entwickeln Sie Ihr erstes echtes Fachmodul mit einem Coding-Agenten: [Erste Geschäftsfunktion entwickeln](first-feature.md)
- Strukturieren Sie Navigationsgruppen und Einstiegspunkte: [Seiten und Menüs](../foundation/pages-and-menus.md)
