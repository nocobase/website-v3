---
title: "Erste Funktion: das Geräteverzeichnis"
metaDescription: Lassen Sie den Agenten das Geräteverzeichnis auf Basis des Design-Dokuments umsetzen, testen Sie es in der laufenden Anwendung und fordern Sie gezielte Anpassungen an.
deprecated: true
---

Der erste Schritt im Design-Dokument ist das Geräteverzeichnis. Die Anforderungen stehen bereits im [Dokument](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), sodass der Prompt lediglich darauf verweisen muss.

## 1. Die Anforderung stellen

```prompt
Setze Schritt 1 aus docs/design.md um: das Geräteverzeichnis. In diesem Schritt nutzen es nur Administratoren; Rollen und Berechtigungen folgen später.
```

Was der Agent umgesetzt hat:

| Bestandteil | Inhalt |
| --- | --- |
| Tabelle | Eine Migration, die die Tabelle `devices` mit einem eindeutigen Index auf der Inventarnummer anlegt |
| API | Auflisten, Erstellen, Aktualisieren und Löschen unter `/api/devices`, jeweils einzeln autorisiert und in der API-Dokumentation unter `/main/api/swagger` aufgeführt |
| Seiten | **Devices** in der Seitenleiste: Listenansicht, Suche sowie Dialoge zum Anlegen und Bearbeiten; englische und chinesische Oberflächentexte |
| Systemeinstellungen | Gemäß den Regeln der Anwendung wurden auch die Seiten **Users** und **Permission management** aktiviert |
| Tests | API-Tests und Migrations-Tests; `pnpm typecheck` und `pnpm lint` laufen fehlerfrei durch |

## 2. Ausprobieren

Laden Sie den Browser neu, öffnen Sie **Devices** und erfassen Sie einige Geräte. Eine doppelte Inventarnummer wird direkt am Eingabefeld gemeldet.

![Ein Gerät erfassen](https://static-docs.nocobase.com/20261030-itam-lite-devices-new-device.webp)

Nach kurzer Nutzung fallen zwei Probleme auf:

- Zwei Monitore wurden mit derselben Seriennummer eingetragen, und beide ließen sich speichern.
- Bei wachsendem Bestand möchten Sie nur Geräte auf Lager sehen, es fehlt jedoch eine Filtermöglichkeit.

## 3. Änderungen anfordern

```prompt
Zwei Änderungen am Geräteverzeichnis:
1. Seriennummern müssen eindeutig sein (dürfen aber leer bleiben). Liste mir zuerst eventuell vorhandene Duplikate auf; korrigiere sie nicht automatisch.
2. Die Liste soll nach Status und Kategorie filterbar sein, und die Suche soll auch Seriennummern finden.
```

Der Agent hat zunächst den vorhandenen Datenbestand geprüft und gemeldet, dass sowohl `IT-2026-0002` als auch `IT-2026-0007` die Seriennummer `CN0ABC123` tragen. Ändern Sie eine der beiden im Verzeichnis auf die tatsächliche Seriennummer des Geräts und geben Sie dem Agenten dann das Signal zum Fortfahren.

Der Agent hat eine neue Migration ergänzt, die einen eindeutigen Index auf die Seriennummer setzt (bereits ausgeführte Migrationen werden nicht bearbeitet). Existieren Duplikate, bricht die Migration ab und listet die betroffenen Geräte auf. Nach der Änderung:

![Hinweis bei einer doppelten Seriennummer](https://static-docs.nocobase.com/20261030-itam-lite-devices-duplicate-serial.webp)

![Nach Status filtern](https://static-docs.nocobase.com/20261030-itam-lite-devices-filter-by-status.webp)

**Fertig, wenn**: Sie Geräte anlegen, bearbeiten und löschen können; eine doppelte Inventarnummer oder Seriennummer direkt am jeweiligen Feld gemeldet wird; sich die Liste nach Status und Kategorie filtern lässt; die Daten nach dem Neuladen der Seite weiterhin vorhanden sind.
