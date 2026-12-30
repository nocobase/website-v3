---
title: "Onboarding-Vorschläge"
description: "Onboarding-Vorschläge wählen Geräte, Zubehör und Softwarelizenzen aus dem Lagerbestand für neue Mitarbeitende aus und begründen jede Wahl, damit die verantwortliche Person sie bestätigen oder anpassen kann."
---

Die Karte **Onboarding** neuer Mitarbeitender schlägt zunächst rein regelbasiert passende Artikel aus dem Lagerbestand vor und berücksichtigt dabei ausschließlich Bestand, Standort und Garantie. **Onboarding suggestions** bezieht zusätzlich Reparaturhistorie, Austauschzyklen und Ihren [Geschäftsleitfaden](agents.md#business-guidance) ein, wählt aus denselben verfügbaren Kandidaten die beste Option aus und begründet jede einzelne Auswahl. Zur Karte selbst siehe [Onboarding-Pakete und Vorbereitung neuer Mitarbeitender](people.md#onboarding-kits-and-preparing-joiners).

## Ausstattung auswählen lassen

1. Öffnen Sie die Seite der neuen Mitarbeitenden und wechseln Sie oben im Reiter **In their name** zur Karte **Onboarding**.
2. Der eingetragene **Onboarding owner** klickt auf **Choose**.
3. Nach Abschluss erscheint oben auf der Karte eine Zusammenfassung, und neben jeder Position steht die Begründung der Auswahl.
4. Nutzen Sie **Reserve** oder **Assign** für die einzelnen Positionen, wählen Sie **Change** für Änderungen oder klicken Sie auf **Do all**.

![Die Karte Onboarding eines neuen Mitarbeitenden mit Begründung für jeden Vorschlag](https://static-docs.nocobase.com/v3/apps/itam/onboarding-suggestions.webp)

Ändert sich zwischenzeitlich der Lagerbestand, starten Sie den Vorgang über **Choose again** neu. Die neuen Vorschläge ersetzen die bisherigen; bereits reservierte Artikel bleiben unberührt.

Der Agent wählt ausschließlich unter den im Lagerbestand verfügbaren Kandidaten aus. Er schlägt keine anderen Modelle vor und übernimmt keine Beschaffung – fehlende Artikel und den spätesten Bestelltermin berechnet weiterhin die Regelwerk-Logik der Karte. Bis Sie reservieren oder zuweisen, wird am Inventar nichts geändert.

Vorschläge lassen sich nicht anfordern, wenn:

- die Person bereits vollständig ausgestattet ist oder nicht als neue Mitarbeitende bzw. neuer Mitarbeitender in Vorbereitung geführt wird;
- kein **Onboarding owner** eingetragen ist;
- für jede Position ohnehin höchstens ein Kandidat infrage kommt;
- kein Modell verfügbar ist oder **Onboarding suggestions** deaktiviert ist.

## Einstellungen

Öffnen Sie im Menü **Agents** und klicken Sie auf **Onboarding suggestions**. Der Agent hat keinen automatischen Auslöser und läuft nur, wenn der **Onboarding owner** auf **Choose** klickt. Ist er ausgeschaltet, kann niemand KI-Vorschläge anfordern; die Karte zeigt dennoch weiterhin die regelbasierte Auswahl aus dem Lagerbestand. Zu Modell, Skills und Anweisungen siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

Unten auf der Seite listet **Runs** alle Anfragen der letzten 90 Tage auf, die für Personen gestellt wurden, auf die Sie Leserechte haben.
