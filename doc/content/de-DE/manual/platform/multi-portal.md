---
title: "Multi-Portal"
metaDescription: "Mehrere Geschäftsportale innerhalb einer NocoBase-Enterprise-Anwendung organisieren: Funktionsgrenzen, Portal-Lebenszyklus und sichere Deinstallation, My portals-Umschalter, 3-stufige Rollen- und API-Schlüssel-Berechtigungen sowie Prompts für den Coding-Agent."
minimumEdition: enterprise
---

Nutzen Sie **Multi-Portal**, wenn eine einzelne NocoBase-3-Anwendung mehrere Geschäftsbereiche bedient – etwa Lagerbestand, Aufträge und Anlagen – und jeder Bereich sein eigenes Branding, seine eigene Startseite und Navigation benötigt, während alle weiterhin ein gemeinsames Benutzerverzeichnis, eine Laufzeit und denselben Release-Zyklus teilen.

## Funktionsgrenzen

Beim Betreten eines Portals wechselt der Rahmen zu dessen eigenem Layout, Logo und Navigationsmenü, während die gemeinsamen Aktionen der Anwendung oben rechts (Posteingang, Business-Agent und Kontomenü) erhalten bleiben:

::figure architecture-style+architecture-portals | Mehrere Geschäftsportale laufen in einer Anwendung und teilen Authentifizierung sowie Laufzeit.

- **Gemeinsame Identität und Releases**: Alle Portale teilen Benutzer, Rollen, Konfiguration und Laufzeit und werden gemeinsam mit der Anwendung gebaut, deployt und aktualisiert.
- **Keine Mandantengrenze**: Portale strukturieren Geschäftsarbeitsbereiche innerhalb einer Anwendung; der Datenzugriff bleibt über Rollenberechtigungen und Datenbereiche (Data Scopes) gesteuert (Ihre Anwendung kann weiterhin mehrere [Datenbanken](../foundation/database.md) anbinden). Wenn Sie getrennte Codebasen, Datenbanken und Release-Zyklen benötigen, nutzen Sie [Multi-App](multi-app.md) oder [Multi-Tenant](multi-tenant/overview.md).

## Multi-Portal aktivieren und Lebenszyklus verwalten

Multi-Portal ist eine Enterprise-Funktion (kommerzielle Lizenzen erhalten Sie über das NocoBase-Kundenportal). Starten Sie ein neues Projekt aus der Multi-Portal-Vorlage oder beauftragen Sie Ihren Coding-Agent in einer bestehenden Enterprise-Anwendung damit, Multi-Portal zu aktivieren und die benötigten Geschäftsportale anzulegen.

Unter **Settings › Portals** verwalten Sie sämtliche im Quellcode der Anwendung registrierten Portale (Portale werden zusammen mit Ihrer Anwendung ausgeliefert und nicht dynamisch aus einem externen Store geladen):

![Settings › Portals mit Filtern für All, Enabled, Disabled und Not installed, wobei Inventory und Orders aktiviert und Assets nicht installiert sind](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

Über das Aktionsmenü jeder Zeile steuern Sie den Lebenszyklus eines Portals:

| Status | Verfügbare Aktionen | Verhalten & Garantien |
| --- | --- | --- |
| **Not installed** | Install | Prüft Abhängigkeiten, führt initiale Datenbankaufgaben aus und aktiviert das Portal anschließend automatisch |
| **Enabled** | Open, Disable, Uninstall | **Deaktivieren** sperrt sofort den Zugriff für alle Mitglieder, API-Schlüssel und Agenten, bewahrt jedoch alle Daten und Rollenfreigaben für eine sofortige Reaktivierung |
| **Disabled** | Enable, Uninstall | Stellt den Zugang mitsamt allen bisherigen Rollen- und API-Schlüssel-Freigaben wieder her |
| **Failed** | Retry | Setzt die Wiederherstellung ab dem fehlgeschlagenen Schritt fort, sobald Abhängigkeits- oder Datenbankprobleme behoben sind |

> [!NOTE] Deinstallation erhält Geschäftsdaten
> **Das Deinstallieren eines Portals** schließt seinen Einstiegspunkt und stoppt Laufzeitressourcen, **behält jedoch alle Geschäftsdaten, Konfigurationen und die Migrationshistorie bei**, sodass es später erneut installiert werden kann. Hängt ein anderes installiertes Portal davon ab, blockiert die Plattform die Deinstallation, bis abhängige Portale zuerst entfernt wurden.

## Öffnen und Wechseln über My portals

Angemeldete Mitglieder öffnen **My portals** in der Haupt-Seitenleiste und sehen Karten für alle aktivierten Portale, auf die sie zugreifen dürfen; Administratoren erhalten oben rechts zusätzlich den Schnellzugriff **Portals** zur Verwaltungsseite:

![Seite My portals mit Karten für die aktivierten Portale Inventory und Orders, die das angemeldete Mitglied öffnen darf](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-my-portals.webp)

Ein Klick auf eine Karte öffnet den eigenen Arbeitsbereich des jeweiligen Portals:

![Arbeitsbereich des Inventory-Portals mit eigenem Logo, Portal-Umschalter, freigegebenen Seiten in der Seitenleiste und gemeinsamen Header-Steuerelementen der Anwendung](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-workspace.webp)

- Oben links erscheinen das eigene Branding des Portals sowie der **Portal-Umschalter**, über den Mitglieder direkt zwischen freigegebenen Portalen wechseln oder zu **My portals** zurückkehren.
- Die Seitenleiste blendet automatisch alle Seiten aus, für die das Mitglied keine Berechtigung besitzt. Wenn jede freigegebene Seite einen konkreten Datensatz-Parameter erfordert, zeigt das Portal eine hilfreiche Einstiegsansicht mit Verweis auf die jeweiligen Datensatz-Links.
- Oben rechts bleiben die gemeinsamen Steuerelemente für Benachrichtigungen, E-Mail, Business-Agent und persönliche Einstellungen verfügbar.

## Portal-Berechtigungen

Portale nutzen das bestehende Modul [Rollen & Berechtigungen](../foundation/roles-and-permissions.md) der Anwendung – separate Konten sind nicht erforderlich. Neu installierte Portale sind **standardmäßig nur für Systemadministratoren sichtbar**, bis sie ausdrücklich freigegeben werden.

Wählen Sie unter **Settings › Roles & permissions** eine Rolle aus, öffnen Sie den Tab **Portals** und wählen Sie oben ein Portal, um dessen **Hauptschalter sowie die beiden Unter-Tabs** zu konfigurieren:

1. **Hauptschalter**: Bestimmt, ob die Rolle das Portal überhaupt betreten darf. Beim Ausschalten verschwindet das Portal aus **My portals** und dem Umschalter und sämtliche Seiten- und API-Routen werden gesperrt, während **gespeicherte Checkbox-Auswahlen für eine spätere Reaktivierung erhalten bleiben**.
2. **Page access**: Legt fest, welche Seiten die Rolle öffnen darf. Markieren Sie einzelne Seiten oder aktivieren Sie **All pages** (schließt auch künftig hinzugefügte Seiten dieses Portals automatisch ein). Ist der Hauptschalter aktiv, aber keine einzige Seite freigegeben, bleibt der Zugang dennoch verwehrt.

![Roles & permissions › Portals › Page access mit Portal-Auswahl-Pills, dem Hauptschalter für Inventory, All pages und einzelnen Seiten-Checkboxen](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-pages.webp)

3. **Business operations**: Steuert serverseitig deklarierte Ressourcenaktionen (Anzeigen, Erstellen, Bearbeiten, Löschen usw.) und Datenbereiche innerhalb des Portals. Hat eine Rolle Zugriff auf eine Seite ohne die passende Lese-Aktion, weist die UI gezielt auf die Lücke hin, damit Sie sie sauber schließen können.

![Roles & permissions › Portals › Business operations mit Ressourcenaktionen innerhalb des Inventory-Portals](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-operations-v2.webp)

- **Admin- vs. Geschäftsrechte**: Berechtigungen zum Installieren, Deaktivieren oder Deinstallieren von Portalen liegen unter den Systemsettings-Berechtigungen der Rolle und sind interaktiven Benutzersitzungen vorbehalten.
- **Portal-Freigaben für API-Schlüssel**: Eingeschränkte [API-Schlüssel](../foundation/api-keys.md) können den **Hauptschalter** und **Business operations** eines Portals erhalten (niemals Seitenzugriff oder Portalverwaltung). Ein Schlüssel überschreitet niemals die Rechte seines Erstellers und wird bei jeder Anfrage live gegen Portalstatus und Erstellerberechtigungen geprüft.

## Gemeinsamer Build und Upgrade mit der Anwendung

Portale werden als Teil der Host-Anwendung ausgeliefert und aktualisiert und nicht getrennt versioniert. Beim Upgrade der Anwendungsdatenbank führen nur **installierte** Portale inkrementelle Migrationen aus; nicht installierte Portale bleiben unberührt. Belassen Sie Quellcode und Migrationen deaktivierter oder deinstallierter Portale im Projekt, damit künftige Prüfungen und Neuinstallationen reibungslos gelingen.

## Coding-Agent für neue und erweiterte Portale nutzen

Beschreiben Sie Ihren Geschäftsarbeitsbereich in natürlicher Sprache und lassen Sie Ihren Coding-Agent Portal, Seiten und Berechtigungen anlegen:

```prompt
Aktiviere Multi-portal in dieser Enterprise-Anwendung und füge ein Portal „Inventory“ hinzu:
- Erstelle die Seiten Overview, Materials und Warehouses nach den Standard-Tabellen- und Drawer-Mustern unserer Anwendung;
- Trenne die Aktionen „View materials“, „Create stock-in“ und „Manage warehouses“, sodass Lagermitarbeitende Materialien einsehen und Wareneingänge erfassen können, während die Finanzabteilung nur Lesezugriff erhält.
```

## Weiterführende Dokumentation

- Multi-Portal, Multi-App und Multi-Tenant vergleichen: [Plattform-Überblick](overview.md)
- Unabhängige Apps oder Kundeninstanzen trennen: [Multi-App](multi-app.md), [Multi-Tenant](multi-tenant/overview.md)
- Rollenfreigaben und API-Schlüssel einrichten: [Rollen & Berechtigungen](../foundation/roles-and-permissions.md), [API-Schlüssel](../foundation/api-keys.md)
- Entwicklerreferenz für Portale: [Entwickeln › Wann ein Portal sinnvoll ist](../../develop/portal/start/when-to-write.md)
