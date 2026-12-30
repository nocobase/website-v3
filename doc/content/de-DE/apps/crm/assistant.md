---
title: "Mit dem Sales Expert sprechen"
description: "Fragen Sie den Sales Expert von NocoCRM zu Ihren Datensätzen, lassen Sie ihn Änderungen entwerfen und planen und bestätigen Sie jeden Schritt vor der Ausführung."
---

Der **Sales Expert** ist der Agent, mit dem Sie in NocoCRM direkt sprechen können. Er beantwortet Fragen zu Ihren Kunden und Ihrem Vertrieb und schlägt Änderungen vor, die Sie bestätigen können. Dabei liest er das CRM exakt mit Ihren Berechtigungen.

![Das Panel des Sales Expert geöffnet neben einem Datensatz](https://static-docs.nocobase.com/v3/apps/crm/assistant-panel.webp)

## Den Sales Expert öffnen

- **Kopfzeile**: Über die Schaltfläche **Open chat** oben rechts oder mit ⌘J (Strg+J unter Windows) öffnen Sie ein Panel neben der aktuellen Seite. Wenn Sie gerade einen Datensatz geöffnet haben, wird dieser automatisch an die Unterhaltung angehängt – Sie können also einfach fragen: „Was sollte ich als Nächstes tun?“
- **Overview**: Die [Übersicht](overview-and-reports.md#overview) enthält ein Eingabefeld mit bis zu drei aus Ihren Daten abgeleiteten Fragen sowie Ihre letzten Unterhaltungen.
- **Suche**: In der globalen Suche (⌘K) liefert die letzte Zeile, **Ask AI**, direkt im Suchdialog eine Antwort. Mit **Continue asking** speichern Sie diese Antwort als Unterhaltung.
- **Vorschlagskarten und Berichte**: **Discuss** auf einer Karte öffnet eine Unterhaltung mit angehängtem Datensatz und angehängter Karte. **Analyze sales and make a report** in den Berichten fordert eine schriftliche Analyse an.

Im Panel können Sie eine neue Unterhaltung starten, frühere durchsehen oder die Ansicht im Vollbild öffnen. Alle Ihre Unterhaltungen finden Sie auf der Seite **My conversations**, die Sie über **View all** auf der **Overview** erreichen; dort können Sie sie durchsuchen, filtern und archivieren.

![Die Seite My conversations mit einer Unterhaltung über die Verhandlung eines Rabatts](https://static-docs.nocobase.com/v3/apps/crm/conversation.webp)

<span id="ask-and-look-things-up"></span>
## Fragen stellen und nachschlagen

Der **Sales Expert** kann Datensätze, E-Mails aus Ihrem eigenen Postfach, Berichte, die Karten der Agenten sowie deren Skills lesen. Zum Beispiel:

- „Was sollte ich beim Deal mit H World als Nächstes tun?“
- „Welche meiner Deals schließen diesen Monat ab und welche geraten ins Stocken?“
- „Fasse die letzten E-Mails mit Kevin Liang zusammen.“

Über das Büroklammer-Symbol fügen Sie Anhänge hinzu. Der **Sales Expert** erkennt den Inhalt von Bildern, bei anderen Dateitypen sieht er nur den Dateinamen. Im Nachrichtenfeld können Sie zwischen den von einem Administrator freigegebenen Modellen wechseln; siehe [Unterhaltungsmodelle auswählen](#choose-the-conversation-models).

Der **Sales Expert** antwortet in der Sprache, in der Sie ihn fragen. Er arbeitet auf Basis der Daten im CRM. Soll er zusätzlich im Web recherchieren, aktivieren Sie im Nachrichtenfeld **Search the web** (das Globus-Symbol); diese Schaltfläche funktioniert nur mit einem Modell, das Websuche unterstützt, siehe [Websuche](agents.md#web-search).

Um aktuelle Neuigkeiten zu einer Firma im CRM festzuhalten, bitten Sie den **Sales Expert**, die Firma auf Signale zu prüfen. Dafür muss kein Plan bestätigt werden – Sie benötigen lediglich die Berechtigung zum Bearbeiten der Firma. Der Agent [Company signals](company-signals.md) sucht im Hintergrund, liefert das Ergebnis zurück in die Unterhaltung und speichert es auf der Firmenseite.

Wenn Ihre Frage eine Einschätzung zu einem Lead, einem Deal, einer Freigabe oder einer Aufgabe verlangt – etwa „Sollten wir diesen Deal weiterverfolgen?“ –, übergibt der **Sales Expert** die Anfrage an den jeweils zuständigen Arbeits-Agenten und zeigt dessen Karte direkt in der Unterhaltung an.

## Datensätze durch den Sales Expert ändern lassen

Der **Sales Expert** nimmt niemals eigenständig Änderungen vor. Jede geplante Änderung erscheint als **Suggested changes** auf einer Karte in der Unterhaltung:

1. Jeder Schritt zeigt den bisherigen Wert durchgestrichen und den neuen Wert direkt daneben.
2. Sie können einzelne Schritte abwählen oder Werte anpassen und die Karte anschließend ausführen oder ignorieren.

Eine Karte verfällt nach einem Tag. Wurde der Datensatz eines Schritts in der Zwischenzeit geändert, wird dieser Schritt nicht ausgeführt. Auch eine E-Mail kann Teil des Plans sein: Die Karte zeigt die vollständige E-Mail, sie wird erst bei Ausführung des Plans über Ihr Postfach versendet, und der Empfänger muss eine im CRM hinterlegte Adresse sein.

Der **Sales Expert** löscht niemals Datensätze, exportiert keine Daten, entscheidet keine Freigabe außerhalb eines von der freigebenden Person bestätigten Plans und verändert niemals die ursprüngliche Nachricht eines Leads.

<span id="choose-the-conversation-models"></span>
## Unterhaltungsmodelle auswählen

Ein Administrator öffnet den **Sales Expert** unter **AI › Agents** und legt fest:

- **Available models**: Die Modelle, die Benutzende in Unterhaltungen auswählen dürfen (mindestens eines). Ohne verfügbares Modell kann niemand eine Unterhaltung starten.
- **Default model**: Das Modell, mit dem neue Unterhaltungen standardmäßig beginnen.

## Den Sales Expert ausschalten

Ein Administrator kann den **Sales Expert** über den Schalter auf seiner Karte unter **AI › Agents** deaktivieren. Dadurch verschwinden die Schaltfläche in der Kopfzeile, das Fragefeld in der **Overview**, **Ask AI** in der Suche, **Discuss** auf Vorschlagskarten sowie die Analysefunktion in den Berichten. Die Hintergrund-Agenten bleiben davon unberührt.
