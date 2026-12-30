---
title: Traffic und Ereignisse
description: Unterscheiden Sie echte Besucher von Bots, sehen Sie Herkunft und Einstiegsseiten der Besuche, ordnen Sie GA4-Ereignisse in Stufen ein und lesen Sie Conversion-Trichter und Ereigniszuordnung.
---

Die Seiten Traffic und Ereignisse beantworten anhand der GA4-Daten zwei Fragen: Woher kommen echte Besucher und was sehen sie sich an, und welche wertvollen Aktionen führen sie aus? Für beide Seiten muss zuerst [Google verbunden](google.md) sein.

## Welcher Traffic gezählt wird

Website-Besuche enthalten häufig Bots und auffällige Sitzungen. NocoReach erkennt sie an Quelle, Verweildauer, Gerät und weiteren Merkmalen. Oben auf der Seite wechseln Sie die Ansicht:

- **Real visitors** (echte Besucher): ohne die erkannten Bots und auffälligen Sitzungen; damit beurteilen Sie die Geschäftsentwicklung;
- **Bots & anomalies** (Bots und Auffälligkeiten): nur der herausgefilterte Teil, um dessen Herkunft zu sehen;
- **All traffic** (gesamter Traffic): die Originalzahlen aus GA4 zum Abgleich mit GA4 selbst.

Die Erkennung ist eine Schätzung und kann nicht bei jeder Sitzung richtig liegen. GA4 verarbeitet die letzten zwei Tage noch, deren Zahlen können sich also ändern.

## Quellen und Einstiegsseiten

**Traffic** schlüsselt Besuche nach Kanal, Quelle, Land/Region und Gerät auf und listet die erste Seite, auf der Besucher einsteigen. Jede Zahl wird mit dem vorherigen, gleich langen Zeitraum verglichen; den Zeitraum ändern Sie oben.

Besuche von KI-Assistenten wie ChatGPT und Perplexity haben eine eigene Auswertung unter [KI-Suche](ai-search.md#ai-traffic).

## Ereignisstufen

GA4 erfasst viele Ereignisse, und die meisten sagen wenig über das Interesse aus. NocoReach ordnet sie anhand ihres Namens vier Stufen zu und führt Probleme gesondert auf:

| Stufe | Bedeutung | Beispiele |
| --- | --- | --- |
| **L1 Deep attention** (intensives Interesse) | Hat den Inhalt gründlich gelesen oder angesehen | Artikel zu Ende lesen, die Website durchsuchen |
| **L2 Active evaluation** (aktive Bewertung) | Prüft, ob das Produkt passt | Preise ansehen, Demo öffnen |
| **L3 Hands-on adoption** (erste Nutzung) | Beginnt, das Produkt zu nutzen | Installationsbefehl kopieren, herunterladen |
| **L4 Commercial conversion** (geschäftlicher Abschluss) | Hat Kontaktdaten hinterlassen oder sich registriert | Formular absenden, Testphase starten |
| **Friction & errors** (Hürden und Fehler) | Ist auf ein Problem gestoßen | Fehler, nicht gefundene Seiten |

Passt die automatische Zuordnung nicht zu Ihrem Geschäft, klicken Sie auf **Configure events**, um Anzeigename und Stufe eines Ereignisses sowie die Trichterschritte zu ändern. **GA4 setup** zeigt, was in GA4 Aufmerksamkeit braucht, etwa ein automatisches Ereignis, das versehentlich als Schlüsselereignis markiert ist.

## Conversion-Trichter

Der Trichter zeigt, wie viele Sitzungen die Stufen nacheinander erreichen und welchem Anteil das entspricht. Jede Sitzung wird einmal gezählt. Es gibt zwei Zählweisen:

- **Tier coverage** (nach Stufe): Eine Sitzung zählt für eine Stufe, wenn darin mindestens ein Ereignis dieser Stufe vorkam;
- **Sequential** (der Reihe nach): Eine Sitzung zählt nur, wenn sie die Schritte des Trichters in der richtigen Reihenfolge durchlaufen hat.

## Ereigniszuordnung

Klicken Sie auf ein Ereignis, um zu sehen, welche Besuche dazu geführt haben:

- **Channels** und **Sources & AI**: woher die Besucher kamen;
- **Landing pages**: die Seite, über die sie auf die Website kamen;
- **Pages**: die Seite, auf der das Ereignis stattfand;
- **Parameters**: eine Aufschlüsselung nach Ereignisparameter, etwa welche Datei heruntergeladen wurde. Dafür müssen Sie in GA4 zuerst eine benutzerdefinierte Dimension für den Parameter anlegen.
