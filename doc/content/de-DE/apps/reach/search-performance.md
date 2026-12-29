---
title: Suchleistung
description: Analysieren Sie Suchanfragen, Seiten und Positionen Ihrer Website in der Google-Suche, finden Sie Anfragen kurz vor Seite eins und prüfen Sie Indexierung und Sitemaps.
---

Die Suchleistung zeigt Klicks, Impressionen, Klickrate und Position Ihrer Website in den Google-Ergebnissen sowie Seiten, die noch nicht indexiert sind. Die Daten stammen aus der Search Console; [verbinden Sie daher zuerst Google](google.md).

![Die Seite Suchleistung mit dem Klickverlauf und der Aufteilung nach Land/Region und Gerät](https://static-docs.nocobase.com/v3/apps/reach/en/search-performance.webp)

## Suchanfragen und Seiten

Der Tab **Leistung** zeigt die Daten nach Suchanfrage, Seite, Land/Region, Gerät und Darstellung in der Suche, verglichen mit dem vorherigen, gleich langen Zeitraum. **Aufsteiger** und **Absteiger** listen die Suchanfragen und Seiten mit den größten Veränderungen auf.

Filtern Sie nach Suchanfrage, Adresse oder Land/Region, zum Beispiel nur Seiten, deren Adresse `/docs/` enthält. Klicken Sie auf eine Suchanfrage, um zu sehen, auf welche Seiten sie führt, oder auf eine Seite, um zu sehen, welche Suchanfragen ihr Klicks bringen.

Die Daten von Google erscheinen meist mit 2–3 Tagen Verzögerung. Noch nicht endgültige Zahlen sind als vorläufig gekennzeichnet und fließen nicht in Summen und Vergleiche ein. Außerdem hält Google Suchanfragen mit sehr wenigen Suchen zurück, sodass die Suchanfragen zusammen weniger ergeben können als die Gesamtzahl.

## Nahe an Seite eins

**Nahe an Seite eins** listet Suchanfragen auf den Positionen 5–20, sortiert nach Impressionen. Sie ranken bereits; hier führt eine Verbesserung der Seiten am ehesten nach ganz oben.

Haken Sie Suchanfragen an und übergeben Sie sie an einen Agenten, der die Seiten prüft und Titel, Beschreibungen oder Text verbessert. Sie können die Suchanfragen auch unter [Keywords](keywords.md#saved-keywords-and-tags) speichern.

## Indexierung und Sitemaps

Der Tab **Indexierung** zeigt, welche Seiten Google indexiert hat. Die übrigen sind nach dem Grund gruppiert, den die Search Console nennt, etwa „Gecrawlt – zurzeit nicht indexiert“. NocoReach prüft alle 10 Minuten eine Gruppe von Seiten, beginnend mit denen, deren Prüfung am längsten zurückliegt; bei einer großen Website dauert ein Durchgang daher einige Tage.

![Der Tab Indexierung mit indexierten und nicht indexierten Seiten und den Gründen](https://static-docs.nocobase.com/v3/apps/reach/en/indexing.webp)

Der Tab **Sitemaps** listet die eingereichten Sitemaps auf, wann Google sie zuletzt gelesen hat, wie viele Adressen sie enthalten und welche Fehler oder Warnungen beim Lesen auftraten. Eine Sitemap, die auf Ihrer Website vorhanden ist, aber nie in der Search Console eingereicht wurde, ist als nicht eingereicht gekennzeichnet.

![Der Tab Sitemaps mit der Anzahl der Adressen und dem Lesestatus jeder Sitemap](https://static-docs.nocobase.com/v3/apps/reach/en/sitemaps.webp)
