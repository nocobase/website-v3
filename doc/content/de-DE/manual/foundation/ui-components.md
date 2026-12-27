---
title: UI-Komponentenbibliothek
metaDescription: "Erfahren Sie, wie die NocoBase UI Library aufgebaut ist und wie sie mit der Standardvorlage zusammenspielt: Quellcode-Komponenten und Geschäftsbausteine über eine shadcn Registry, die Coding-Agenten automatisch finden, installieren, kombinieren und anpassen."
---

Die **[NocoBase UI Library](https://ui.nocobase.com/)** stellt Open-Source-React-Komponenten und Geschäftsbausteine für Unternehmensanwendungen über eine **shadcn Registry** bereit. Statt Sie an undurchsichtige Pakete zu binden, kopiert die Installation einer Komponente **lesbaren, bearbeitbaren Quellcode** direkt in Ihre Anwendung, sodass Ihr Coding-Agent Seiten zügig zusammenstellt und jedes Detail frei anpasst.

- **Live-Vorschau**: Testen Sie unter **[ui.nocobase.com](https://ui.nocobase.com/)** jede Komponente und jeden Geschäftsbaustein für Desktop-, Tablet- und Mobil-Viewports im hellen und dunklen Design.

![Vorschau der NocoBase UI Library mit Geschäftskomponenten-Kategorien links, Live-Komponenten-Canvas sowie kopierbarem Installationsbefehl und Viewport-Umschaltern oben](https://static-docs.nocobase.com/v3/manual/foundation/ui-library-overview.webp)

## Zusammenspiel mit der Standardvorlage

Das in [Anwendungsoberfläche](../start/app-interface.md) und [Seiten und Menüs](pages-and-menus.md) vorgestellte Standardlayout basiert unmittelbar auf dieser Bibliothek. Jede neue Anwendung enthält bereits:

- **App-Shell und Seitengerüste**: Die Vier-Bereiche-Shell (Hauptmenü, obere Leiste, Systemeinstellungen, persönliche Einstellungen) sowie Seitencontainer, Header, Datentabellen, Dialoge, Drawer und Unterseiten.
- **Gängige Geschäftsbausteine**: Anmeldeformulare, Split-Login-Layouts, Gerätefreigabe sowie Steuerelemente für Datei-Upload, Listen und Vorschau.
- **Basis-Primitives und Theme-Tokens**: Standard-shadcn-UI-Primitives, verbunden mit den hellen und dunklen Theme-Variablen aus [Erscheinungsbild](appearance.md).
- **Vorkonfigurierte Registry und MCP**: Die offizielle `@nocobase`-Registry, Skills und der shadcn-MCP-Server sind ab Werk einsatzbereit, sodass Ihr Coding-Agent zusätzliche Bausteine automatisch suchen und installieren kann.

![Kundenauftragsseite, zusammengestellt aus der Standardvorlage und NocoBase-UI-Komponenten mit Navigation, Filtern, Datentabelle, Status-Badges und Aktionen](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

Da Shell, Gerüste und Bausteine als reguläre Quelldateien in Ihrem Repository liegen, ist das Standardlayout lediglich der Startpunkt – bitten Sie Ihren Coding-Agenten jederzeit darum, das Styling anzupassen, auf Top-Navigation umzustellen oder Ansichten anhand eines HTML-Prototyps neu aufzubauen.

## Enthaltene Komponenten und Bausteine

Über Standard-shadcn-Primitives hinaus liefert die [NocoBase UI Library](https://ui.nocobase.com/) spezialisierte Geschäftskomponenten für typische Unternehmensszenarien:

| Kategorie | Beispielhafte Bausteine | Typische Einsatzzwecke |
| --- | --- | --- |
| **Seitengerüste & Datendarstellung** | Page Container, Page Header, Data Table, Route Dialog, Route Drawer, Record Link | Einheitliche Listenansichten, Filterleisten, Drawer-/Modal-Editoren und Detailseiten |
| **Geschäfts-Agenten-UI** | Agent Chat, Agent Queue, Run History, Composer, Agent Picker | Chat-Panels, Live-Agenten-Warteschlangen, Ausführungsverläufe oder eigene Eingabefelder in Arbeitsbereiche einbetten |
| **Freigaben & Lebenszyklen** | Approval Progress, Timeline, Action Bar, Lifecycle Status Bars | Freigabeschritte, Übergangsverläufe und Aktionsleisten an Geschäftsdatensätzen anzeigen |
| **Authentifizierung & Autorisierung** | Sign-in Forms, Auth Methods, Centered/Split Login Layouts, Device Approval, Permission Editor, Role List | Anmeldeabläufe anpassen oder Rollen- und Berechtigungsmasken in Fachmodulen wiederverwenden |
| **Dateien, Posteingang & Aufgabenzentrum** | File Upload & Preview, In-App Inbox, Notification Logs, Task Center | Dokumentenvorschauen an Verträge anhängen oder Meldungen und asynchrone Jobs überall einblenden |

## Wie Ihr Coding-Agent sie einsetzt

Sie müssen sich weder Komponentennamen merken noch Installationsbefehle manuell ausführen:

1. **Vorhandene App-Komponenten zuerst wiederverwenden**: Hält Tabellen, Header, Dialoge sowie helle und dunkle Themes über alle Ansichten hinweg konsistent.
2. **Offizielle Bausteine bei Bedarf nachladen**: Durchsucht bei Funktionen wie Freigabe-Zeitleisten, Dateivorschauen oder Agenten-Warteschlangen per MCP die `@nocobase`-Registry, kopiert den Quellcode ins Projekt und verdrahtet Routen sowie Übersetzungen.
3. **Echte APIs anbinden und frei anpassen**: UI-Bausteine übernehmen ausschließlich Darstellung und Interaktion (das Ausblenden einer Schaltfläche ersetzt niemals die serverseitige Autorisierung). Ihr Coding-Agent verbindet sie mit echten APIs sowie [Rollen und Berechtigungen](roles-and-permissions.md) und passt den Quellcode an Ihren Ablauf an.

## UI-Komponenten per Coding-Agent kombinieren oder anpassen

```prompt
Ergänze die Detailseite für Einkaufsverträge um eine Freigabe-Fortschrittsleiste, eine Freigabe-Zeitleiste und einen Bereich für Datei-Upload und Vorschau. Verwende vorhandene App-Komponenten sowie die Freigabe- und Dateibausteine aus der NocoBase UI Library, verbinde sie mit unseren APIs für Vertragsfreigabe und Dateispeicher und unterstütze sowohl den hellen als auch den dunklen Modus.
```

```prompt
Ich bevorzuge ein kompakteres Tabellenlayout: Reduziere die Standard-Zeilenhöhe in Listen, fixiere die Tabellenköpfe beim Scrollen und ergänze eine einheitliche obere Filterleiste auf allen Listenseiten. Passe zunächst nur die Auftragsseite an, damit ich das Ergebnis prüfen kann.
```

## Weiterführende Dokumentation

- Vier-Bereiche-Standardshell und Menüstruktur: [Seiten und Menüs](pages-and-menus.md)
- Live-Branding, Standard-Theme und Seitenleistenstile: [Erscheinungsbild](appearance.md)
- Ansichten vor der Umsetzung als HTML-Prototyp entwerfen: [Kontinuierliche Entwicklung](../agent/workflow.md)
- Entwicklerreferenz zu Komponentenkonventionen und Layouts: [Entwickeln › UI-Komponenten und Interaktionen](../../core/developing-apps/pages-and-interactions.md) · [Entwickeln › Seitenlayouts](../../core/developing-apps/page-layouts.md)
