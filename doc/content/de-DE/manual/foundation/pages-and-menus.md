---
title: Seiten und Menüs
metaDescription: "Verstehen Sie die vier Standardbereiche der NocoBase-Startervorlage, binden Sie Geschäftsseiten oder eigene Arbeitsbereich-Seitenleisten ein, stellen Sie Menüs frei zusammen und lassen Sie Layout oder Themes von Ihrem Coding-Agenten anpassen."
---

Die vier in [Anwendungsoberfläche](../start/app-interface.md) vorgestellten Bereiche – **Hauptmenü (Main menu), obere Leiste (Top bar), Systemeinstellungen (System settings) und persönliche Einstellungen (Personal settings)** – bilden das **Standardlayout der NocoBase-Startervorlage**. Sowohl integrierte Plugins als auch von Ihrem Coding-Agenten erzeugte Geschäftsmodule docken ohne Framework-Änderungen direkt in diesen Bereichen an.

> [!TIP] Das Standardlayout lässt sich frei umgestalten
> Diese Vier-Bereiche-Shell ist ein Ausgangspunkt, kein starres Korsett. Wenn Sie eine horizontale Top-Navigation, ein Portal-Layout, eine eigene Shell oder ein völlig anderes Theme bevorzugen, teilen Sie dies einfach Ihrem Coding-Agenten mit.

## Integrierte und geschäftliche Seiten einbinden

Integrierte Plugins und eigene Geschäftsseiten nutzen exakt dieselben vier Bereiche:

- **Standard-Geschäftsseiten**: Module wie Kunden, Aufträge oder Dashboards werden im **Hauptmenü** eingehängt; zugehörige Regel- und Konfigurationsseiten gehören in die **Systemeinstellungen**; seitenübergreifende Aktionen in die **obere Leiste**; Self-Service-Optionen in die **persönlichen Einstellungen**.
- **Dedizierte Arbeitsbereich-Seitenleisten für komplexe Module**: Umfangreiche Module wie **Approvals** oder **Mailboxes** belegen lediglich einen Eintrag im Hauptmenü und schalten beim Öffnen die linke Seitenleiste auf eine eigene Modul-Navigation um – so bleibt das Hauptmenü übersichtlich, ohne doppelte verschachtelte Seitenleisten.

![Dedizierte Arbeitsbereich-Seitenleiste für Approvals, die die Hauptseitenleiste durch modulspezifische Ansichten und Zähler-Badges ersetzt](https://static-docs.nocobase.com/v3/manual/foundation/pages-and-menus-workspace-v2.webp)

## Menüs frei zusammenstellen

Seitendefinitionen und Menüplatzierung sind unter `client/config/` voneinander entkoppelt, sodass Umstrukturierungen weder Seitencode berühren noch künftige Upgrades erschweren:

- **Hauptmenü neu ordnen**: Reihenfolge anpassen, gruppieren, einklappbare Untermenüs anlegen, Trennlinien einfügen, Titel/Symbole ändern oder Einträge ausblenden.
- **Zwischen Bereichen verschieben**: Häufig genutzte Admin-Seiten (etwa **Users** oder **Roles & permissions**) direkt ins Hauptmenü holen oder **My chats** und **Inbox** in der Seitenleiste platzieren.
- **Obere Leiste und Einstellungen zuschneiden**: System- und persönliche Einstellungen neu sortieren, Sprach- oder Theme-Umschalter bei festen Vorgaben ausblenden oder Schnellzugriffe in der oberen Leiste ergänzen.

## Berechtigungen für Seiten und Menüs

Die Navigation synchronisiert sich automatisch mit [Rollen und Berechtigungen](roles-and-permissions.md):

- Administratoren geben die Sichtbarkeit einzelner Seiten unter **Roles & permissions › Page access** frei (nicht freigegebene Geschäfts- und Admin-Seiten stehen standardmäßig nur Administratoren offen; persönliche Einstellungen sind für angemeldete Benutzer immer für die eigenen Daten zugänglich).
- Nicht autorisierte Einträge verschwinden automatisch aus Menüs, oberer Leiste und Breadcrumbs; leere Gruppen werden ausgeblendet und direkte URL-Aufrufe blockiert.
- **Wichtige Abgrenzung**: Das Ausblenden eines Menüeintrags entzieht keine Berechtigungen, und der Seitenzugriff schützt nur das Öffnen der Ansicht – API-Lese- und Schreibzugriffe sowie Zeilenbereiche werden unabhängig davon über die Berechtigungen für Geschäftsoperationen durchgesetzt.

## Seiten, Menüs oder Layout per Coding-Agent anpassen

```prompt
Fasse „Kunden“ und „Aufträge“ im Hauptmenü in einem einklappbaren Untermenü „Vertrieb“ zusammen und ergänze unter Systemeinstellungen eine Seite „Auftragsnummern-Regeln“. Vertriebsrollen sollen Kunden und Aufträge öffnen dürfen, während die Nummernregeln ausschließlich Administratoren vorbehalten bleiben.
```

```prompt
Verschiebe „Benutzer“ und „Rollen & Berechtigungen“ in eine Gruppe „Team“ im Hauptmenü, blende die Sprach- und Theme-Auswahl im Kontomenü aus und ergänze in der oberen Leiste einen Link „Hilfecenter“.
```

```prompt
Stelle das Standardlayout mit linker Seitenleiste auf eine horizontale Top-Navigation mit breitem Dashboard-Layout und einem dunkelblauen Enterprise-Design um. Zeige mir vor der Bearbeitung zuerst einen Plan.
```

## Weiterführende Dokumentation

- Rundgang durch die vier Standardbereiche: [Anwendungsoberfläche](../start/app-interface.md)
- Branding, Standard-Themes und Seitenleistenstile: [Erscheinungsbild](appearance.md)
- Seiten- und Geschäftsoperations-Berechtigungen: [Rollen und Berechtigungen](roles-and-permissions.md)
- Integrierte Geschäftsblöcke, Formulare und Tabellenkomponenten erkunden: [UI-Komponentenbibliothek](ui-components.md)
- Entwicklerreferenz: [Entwickeln › Seiten und Menüs](../../develop/app/client/pages-and-menus.md)
