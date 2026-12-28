---
title: Anforderungen schärfen und im Alltag mit Studio arbeiten
metaDescription: Praktische Gewohnheiten, um Anforderungen klar auszuarbeiten, Projektfragen zu stellen und saubere teamübergreifende Vorgaben in NocoBase Studio einzubringen.
deprecated: true
---

## In Studio Anforderungen zuerst durchsprechen, bevor Issues entstehen

Legen Sie nicht sofort ein Issue an und starten es blind. Sprechen Sie die Anforderung zuerst mit dem Agenten unter **My sessions** durch: was genau gebaut werden soll, welche Regeln und Grenzen gelten und wie abgenommen wird. Erst wenn das feststeht, lassen Sie den Agenten die Issues erstellen und starten.

Ist die Anforderung vor dem Start sauber geklärt, stellt das Agenten-Team weniger Rückfragen, produziert weniger Nacharbeit, und die Issue-Beschreibung hält sämtliche Regeln und Abnahmekriterien vollständig fest.

```prompt
<Die Anforderung in zwei oder drei Sätzen>
Frage mich zuerst zu allem, was noch unklar ist. Sobald wir es geklärt haben, schreibe die Regeln und Abnahmekriterien in die Issue-Beschreibung und lege das Issue an.
```

![Beschreiben Sie die Anforderung in My sessions, und der Agent zerlegt sie in umsetzbare Issues](https://static-docs.nocobase.com/20261029151954700.png)

## Bei Fragen zu einem Projekt direkt Studio fragen

Fachkollegen wie Entwickler können den Agenten jederzeit fragen, wie die Geschäftslogik eines Projekts aufgebaut ist oder wie sich eine Funktion verhält – ganz ohne Code zu lesen oder Kollegen suchen zu müssen. Klicken Sie auf einer Projekt- oder Issue-Seite auf **Ask agent**, um eine Sitzung mit der aktuellen Seite als Kontext zu starten:

```prompt
Wann erfordert ein Geräteantrag die Freigabe durch den Asset-Manager? Wie ändern sich nach der Genehmigung Status und zugewiesener Benutzer des Geräts?
```

![Auf einer Projektseite auf Ask agent klicken, um das aktuelle Projekt direkt als Kontext mitzugeben](https://static-docs.nocobase.com/20261030-studio-ask-agent.webp)

Sie können Fragen auch direkt unter **My sessions** stellen und dort das betreffende Projekt auswählen:

![Eine Frage in My sessions stellen](https://static-docs.nocobase.com/20261029151954700.png)

## Auch andere Teams sollten Anforderungen zuerst mit einem Agenten formulieren

Wenn Bereiche wie Verwaltung oder Finanzen eine Anforderung einbringen, bitten Sie sie, diese zunächst gemeinsam mit ihrem eigenen Agenten aufzubereiten: Wer nutzt die Funktion, was soll geschehen und welche Regeln gelten? Sind Oberflächen schwer in Worten zu beschreiben, hilft eine angehängte HTML-Demo.

```prompt
Ich möchte der IT-Abteilung eine Anforderung schicken: <ein Satz>. Stelle mir zuerst einige Rückfragen, schreibe daraus ein Anforderungsdokument und erstelle anschließend eine einseitige HTML-Demo der wichtigsten Oberflächen.
```

Sobald die Entwickler die Unterlagen erhalten, gleichen sie den Entwurf zuerst mit dem Agenten gegen das Design-Dokument ab und setzen die Funktion danach um.
