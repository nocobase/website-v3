---
title: Seiten und Website-Audit
description: Sehen Sie Traffic- und Suchdaten jeder Seite an einem Ort, finden Sie technische Probleme Ihrer Website und prüfen Sie die Leistung einzelner Seiten.
---

Diese Seiten beantworten zwei Fragen: Welche Seiten bringen Besuche, und welche haben Probleme, die behoben werden sollten? Haken Sie Seiten oder Probleme an, um sie direkt an einen Agenten zu übergeben.

## Seitenliste

**Seiten** führt die Daten aus GA4 und der Search Console je Adresse zusammen und vergleicht sie mit dem vorherigen Zeitraum, sodass Seiten mit sinkenden Besuchen schnell auffallen. Sie können nach Adresse suchen oder nach Website und Verzeichnis filtern.

![Die Seitenliste mit Besuchen, Suchklicks und Veränderungen jeder Seite](https://static-docs.nocobase.com/v3/apps/reach/en/pages.webp)

Klicken Sie auf eine Seite, um ihren Verlauf, ihre Quellen, die Suchanfragen mit Klicks und die Aufgaben zu sehen, die sie geändert haben.

## Audit-Befunde

**Website-Audit** prüft die Seiten aus [Website-Inhalte](other-sources.md#website-content) und ordnet Probleme als kritisch, Warnung oder Hinweis ein. Geprüft werden:

- Seiten, die sich nicht öffnen lassen oder auf eine andere Domain weiterleiten;
- Titel, Beschreibungen oder Hauptüberschriften, die fehlen, doppelt vorkommen oder eine ungeeignete Länge haben;
- Seiten, die versehentlich auf noindex gesetzt sind oder deren Canonical auf eine andere Seite zeigt;
- zu kurze Texte, Bilder ohne Alternativtext und Seiten, auf die keine andere Seite verlinkt.

![Die Seite Website-Audit mit Problemen nach Schweregrad und der Anzahl betroffener Seiten](https://static-docs.nocobase.com/v3/apps/reach/en/site-audit.webp)

Das Audit verwendet bereits eingelesene Seiten und kostet daher nichts. Die Seiten werden wöchentlich neu eingelesen; mit **Alle Seiten erneut einlesen** können Sie das jederzeit anstoßen.

Haken Sie Probleme an und klicken Sie auf **An Agenten übergeben**: Sie werden zu einer Aufgabe zusammengefasst, in der der Agent den Quellcode der Website ändert und einen PR öffnet. Nachdem die Korrektur live ist, prüft das nächste Einlesen, ob die Probleme behoben sind.

## Leistungsprüfung

Der Tab **Leistung** führt Lighthouse für eine einzelne Seite aus und zeigt getrennt für Smartphone und Computer die Werte für Leistung, Barrierefreiheit, Best Practices und SEO sowie mögliche Verbesserungen. Ab 90 ist ein Wert gut, 50–89 ist verbesserungsbedürftig, unter 50 ist schlecht.

![Die Seite Leistungsprüfung mit den Lighthouse-Werten jeder Seite](https://static-docs.nocobase.com/v3/apps/reach/en/performance.webp)

Die Prüfungen laufen über [DataForSEO](dataforseo.md) und werden einzeln berechnet. Haken Sie ein Ergebnis an, um die Verbesserungen an einen Agenten zu übergeben.
