---
title: Wann Sie ein Plugin schreiben sollten
metaDescription: "Entscheiden Sie, wann sich eine NocoBase-3-Funktion für anwendungsübergreifende Wiederverwendung oder modulare Struktur in ein Plugin auslagern lässt, und erfahren Sie, wie lokale Plugin-Entwicklung im App-Workspace funktioniert."
---

In NocoBase 3 paketiert ein Plugin eine Funktion als eigenständiges Modul, das eine Anwendung bei Bedarf einbindet. Es gibt zwei Hauptgründe, ein Plugin zu schreiben: **Code-Wiederverwendung** über mehrere Anwendungen hinweg und **modulare Organisation** innerhalb einer einzelnen Anwendung. Schon einer dieser beiden Gründe reicht aus, um ein Plugin zu rechtfertigen.

## 1. Code-Wiederverwendung

Wenn mehrere Anwendungen dieselbe Fähigkeit benötigen, lagern Sie den gemeinsamen Teil in ein Plugin aus, statt Code zwischen Repositories zu kopieren.

Integrieren beispielsweise mehrere Geschäftsanwendungen denselben SMS-Anbieter, kapseln Sie Nachrichtenversand, Anbieterkonfiguration und Fehlerbehandlung in einem einzigen Plugin. Jede Anwendung entscheidet selbst, wann Benachrichtigungen ausgelöst werden (Bestellungen, Freigaben, Warnmeldungen), und nutzt dabei dieselbe zentral gepflegte Implementierung.

Fehlerbehebungen und Weiterentwicklungen bleiben zentral im Plugin gebündelt, und jede Anwendung aktualisiert nach ihrem eigenen Zeitplan. Plugins stellen stabile öffentliche Verträge bereit, während jede Anwendung ihre eigene fachliche Verdrahtung und Konfiguration verantwortet.

Prüfen Sie vor der Entwicklung eines neuen Plugins, ob ein vorhandenes integriertes oder Community-Plugin die gewünschte Funktion bereits abdeckt (siehe [Build und Veröffentlichung](../delivery/build-and-publish.md)).

## 2. Modulare Code-Organisation

Auch innerhalb einer einzelnen Anwendung helfen Plugins dabei, wachsende Fachdomänen sauber voneinander abzugrenzen. Wenn zusammengehörige Seiten, Routen, Services und Datenbank-Migrationen in einem Paket gebündelt sind, entstehen klare Grenzen, die Zuständigkeiten und Upgrades vereinfachen.

Eine Anwendung mit Bestellungen, Lagerbestand und Berichten kann beispielsweise jede Domäne unter `packages/` organisieren:

```text
my-app/
├── client/                        # UI-Komposition und Einstiegspunkte der Anwendung
├── server/                        # Server-Komposition und Einstiegspunkte der Anwendung
├── packages/
│   ├── app-plugin-orders/         # Modul für Bestellungen
│   ├── app-plugin-inventory/      # Modul für Lagerbestand
│   └── app-plugin-reports/        # Modul für Berichte
├── package.json
└── pnpm-workspace.yaml
```

Jedes Plugin pflegt seine eigene Implementierung, öffentlichen Einstiegspunkte, Konfiguration und Tests, während die Anwendung entscheidet, welche Plugins registriert und wie sie zusammengesetzt werden. Arbeiten Plugins zusammen (etwa wenn Berichte Bestelldaten lesen), erfolgt die Kommunikation über exportierte ServiceTokens oder dokumentierte HTTP-Endpoints – niemals über den Import privater Quelldateien.

## Plugins innerhalb einer Anwendung entwickeln

Beginnen Sie damit, eine Anwendung zu erstellen und zu installieren (siehe [Anwendung erstellen und starten](../../../manual/start/create-and-start.md)). Anwendungen unterstützen pnpm-Workspaces von Haus aus: Lokale Plugins liegen unter `packages/`, werden über `workspace:*` verknüpft und gemeinsam mit der Anwendung entwickelt, getestet und gebaut – ganz ohne separaten Checkout des NocoBase-Frameworks.

**Ein lokales Plugin kann ausschließlich der aktuellen Anwendung dienen, ohne auf npm veröffentlicht zu werden.** Veröffentlichen Sie es erst dann, wenn mehrere Repositories eine unabhängige Versionierung und Verteilung benötigen. Der Umfang eines Plugins richtet sich nach seiner Funktion: Es kann einen einzelnen CLI-Befehl oder wiederverwendbare Komponenten bereitstellen oder Client-Seiten, Server-APIs, Jobs und Datenbank-Migrationen kombinieren.

## Die richtige Struktur wählen

Plugins sind eines von mehreren Organisationsmitteln. Einfache anwendungsspezifische Seiten und Abläufe gehören direkt in die Anwendung; reine Hilfsfunktionen oder gemeinsame Typen eignen sich gut als reguläre Module oder gemeinsam genutzte Utility-Pakete. Wählen Sie ein Plugin, wenn Sie eine in sich geschlossene, bei Bedarf zuschaltbare Funktion mit klaren Laufzeitgrenzen oder anwendungsübergreifender Wiederverwendung benötigen.

- Folgen Sie als Nächstes [Ihr erstes Plugin schreiben](first-plugin.md), um ein Plugin-Grundgerüst zu erstellen und API-Routen, Seiten, Menüs, Tests sowie die Registrierung in der Anwendung durchgängig durchzuspielen.
- Nachdem Ihr erstes Plugin läuft, liefert [Plugin-Struktur](plugin-structure.md) die vollständige Übersicht zu Verzeichnisaufbau, Fähigkeitszuordnung, Abhängigkeitsregeln und Build-Grenzen.
- Wenn Sie bereit sind, Plugins anwendungsübergreifend zu teilen und zu versionieren, lesen Sie [Build und Veröffentlichung](../delivery/build-and-publish.md).
