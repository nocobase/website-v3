---
title: Häufige Prompts
metaDescription: Sofort einsetzbare Prompt-Vorlagen in natürlicher Sprache zum Erstellen von Anwendungen, Entwerfen von Funktionen, Bauen von HTML-Prototypen, Prüfen von Änderungen, Übergeben von Sitzungen, Aktualisieren und Deployen.
---

Ersetzen Sie die Platzhalter in spitzen Klammern durch Ihre fachlichen Angaben. Interne Tabellennamen oder technische Implementierungsverträge müssen Sie dabei nicht angeben.

## Anwendung erstellen

```prompt
Lies https://docs.nocobase.com/de-DE/manual/start/create-and-start/ und erstelle in diesem Verzeichnis eine lokale NocoBase-3-Anwendung mit der Standardvorlage und SQLite. Starte die Anwendung und teile mir die lokale URL sowie die ersten Anmeldedaten mit.
```

## Entwurf abstimmen und optionales Design-Dokument anlegen

Klären Sie die Geschäftsregeln, bevor Code geschrieben wird:

```prompt
Ich möchte ein <Systemname> aufbauen. Schreibe noch keinen Code – lass uns zuerst gemeinsam den Entwurf durchsprechen.
<2–3 Sätze zu den Rollen und den wichtigsten Abläufen>
Stelle mir alle offenen Entscheidungen gebündelt nach Themen und gib zu jeder Frage direkt deine Empfehlung ab.
```

Bei größeren Projekten können Sie den abgestimmten Entwurf optional für spätere Sitzungen festhalten:

```prompt
Fasse den abgestimmten Entwurf in docs/design.md zusammen: Rollen, Kerndaten, Abläufe, Seiten, Berechtigungen, stufenweiser Umsetzungsplan und Abnahmekriterien.
Vermerke den Pfad in AGENTS.md, damit künftige Sitzungen vor Änderungen darauf Bezug nehmen können.
```

## Zuerst einen HTML-Prototyp erstellen (empfohlen)

Bevor echter Code umgesetzt wird, lassen Sie sich von Ihrem Coding-Agenten einen interaktiven HTML-Prototyp in einer einzelnen Datei erstellen, den Sie direkt im Browser prüfen können, um Layout und Bedienung frühzeitig festzuzurren:

```prompt
Ändere noch keinen Anwendungscode. Erstelle auf Basis des eben abgestimmten Entwurfs für <Modulname> einen interaktiven HTML-Prototyp in einer einzelnen Datei (z. B. prototypes/<modul>.html) mit realistischen Beispieldaten für Listenansicht, Filter, Detail-Drawer und Erstellungsformular.
Ich öffne ihn im Browser, um Layout und Interaktionen vor Beginn der Umsetzung zu prüfen.
```

Arbeiten Sie visuelle Details direkt am Prototyp nach:

```prompt
Die Richtung des Prototyps passt gut. Passe noch diese drei Punkte an, bevor wir ihn freigeben:
1. <Spalten oder Filter, die in der Liste ergänzt oder entfernt werden sollen>
2. <Felder, die in der Detailansicht gruppiert werden sollen, und Position der Aktionsschaltflächen>
3. <Validierungshinweise im Formular oder abhängiges Feldverhalten>
```

Nach der Freigabe wechseln Sie in die eigentliche Umsetzung:

```prompt
Der HTML-Prototyp ist freigegeben. Setze jetzt das vollständige Backend, Frontend, die Berechtigungen und die Tests in dieser NocoBase-Anwendung passend zu Layout, Feldern und Interaktionen des Prototyps um.
```

## Funktion anfordern und zuerst den Plan prüfen

```prompt
<Wer die Funktion nutzt und welches fachliche Ziel sie erfüllt>
<Wichtige Regeln: Wer welche Datensätze sehen darf, welche Aktionen sensibel sind und welche Benachrichtigungen oder Abläufe greifen>
Ändere noch keinen Code – liste zuerst auf, was du ändern willst, welche Entscheidungen noch offen sind und wie du das Ergebnis verifizieren wirst.
```

## Fragen stellen und Fehler analysieren

Bei Unsicherheiten zu Funktionen, Einstellungen oder Fehlern fragen Sie zuerst schreibgeschützt nach (siehe [Fragen Sie zuerst Ihren Coding-Agenten](ask-coding-agent.md)):

```prompt
Ich habe eine Frage zu <Funktion oder Konfiguration>. Prüfe anhand dieses Projekts, ob das unterstützt wird und welche Änderungen nötig sind. Bitte nur antworten – keine Dateien bearbeiten.
```

```prompt
Angemeldet als <Konto> führt der Ablauf <Schritte> zu folgendem Fehler: <Log oder Symptom einfügen>. Analysiere die Ursache und schlage eine Lösung vor, bevor du Code änderst.
```

## Fehler melden und modellübergreifendes Review durchführen

Nennen Sie bei Abweichungen immer konkrete Fakten:

```prompt
Bei <Funktion> gibt es einen Fehler: Angemeldet als <Konto> habe ich nach <Schritte> folgendes Ergebnis gesehen: <tatsächliches Ergebnis>, erwartet war <erwartetes Ergebnis>. Behebe das Problem und prüfe es erneut mit demselben Konto.
```

Vor dem Commit größerer Änderungen öffnen Sie eine separate Sitzung mit einem Modell eines anderen Anbieters:

```prompt
Prüfe die aktuellen, noch nicht committeten Änderungen gegen AGENTS.md. Kontrolliere Berechtigungsgrenzen, Datenintegrität und potenzielle Fehler. Liste die Befunde nach Schweregrad sortiert auf, ohne Code zu bearbeiten.
```

## Sitzungen übergeben und Projektregeln festhalten

Nahtlos in einer neuen Sitzung weiterarbeiten:

```prompt
Lies AGENTS.md, vorhandene Entwurfsnotizen und die letzten Commits und fasse zusammen, was bereits fertig ist und was noch aussteht. Setze anschließend um: <nächste Anforderung>.
```

Wiederkehrende Konventionen als Projektregeln speichern:

```prompt
Speichere diese Regel unter .agents/rules/<thema>.md und trage sie mit ihrem Anwendungsfall in AGENTS.md ein:
<fachliche oder technische Konvention>
```

## Aktualisieren und deployen

NocoBase aktualisieren:

```prompt
Aktualisiere diese Anwendung auf die neueste NocoBase-Version. Erstelle zuerst einen Upgrade-Plan – inklusive Vorlagendateien, Plugins und eventuell per Eject ausgelagerter Anpassungen – und warte auf meine Bestätigung. Führe nach dem Upgrade alle Tests aus und prüfe, dass bestehende Daten vollständig erhalten bleiben.
```

Mit Docker auf einem Server bereitstellen:

```prompt
Stelle diese Anwendung zum ersten Mal mit Docker auf <benutzer>@<server> im Verzeichnis <pfad> unter der öffentlichen URL https://<domain>/main/ bereit.
Belasse Konfiguration und Daten im Deployment-Verzeichnis, damit Daten beim Neuerstellen von Containern erhalten bleiben. Das Administratorpasswort übergebe ich separat – schreibe es niemals in Code oder Berichte.
Prüfe nach dem Deployment die Anmeldung, fachliche Lese- und Schreibvorgänge sowie die Datenpersistenz nach einem Container-Neuaufbau und liste abschließend alle verbleibenden Punkte (wie HTTPS) auf.
```

## Weiterführende Dokumentation

- Iterativer Entwicklungs-Workflow, HTML-Prototypen und modellübergreifende Reviews: [Kontinuierliche Entwicklung und Zusammenarbeit](workflow.md)
- Wiederverwendung integrierter Funktionen und Grenzen lokaler Anpassungen prüfen: [Integrierte Funktionen wiederverwenden und anpassen](built-in-capabilities.md)
- Optionen für das Produktions-Deployment und Versions-Upgrades: [Überblick über das Produktions-Deployment](../operations/deployment/overview.md), [Versions-Upgrades](../operations/upgrade.md)
