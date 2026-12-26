---
title: Projektgedächtnis
metaDescription: Speichern Sie bestätigte fachliche Randbedingungen, wichtige Erfahrungswerte und Verweise auf externe Quellen direkt in Ihrem Repository, damit alle Teammitglieder und Agenten sie wiederverwenden.
---

Das **Project Memory** (Projektgedächtnis) hält bestätigte Geschäftsregeln, technische Randbedingungen sowie Erkenntnisse aus Entwicklung und Abnahme direkt in Ihrem Code-Repository fest. Übernimmt bei künftigen Aufgaben ein anderes Teammitglied oder ein anderes KI-Modell, laden Agenten diese Einträge automatisch – so müssen Sie dieselben Regeln nicht in jedem Prompt wiederholen.

## Woher Einträge im Projektgedächtnis stammen

Einträge des Projektgedächtnisses werden als einzelne Dateien unter `.nb-studio/memory/` in Ihrem Code-Repository gespeichert. Sie durchlaufen das reguläre Code-Review und werden gemeinsam mit dem Pull Request der Aufgabe gemergt; nachfolgende Aufgaben in diesem Repository lesen sie automatisch ein.

| Typ | Was er festhält | Beispiel |
| --- | --- | --- |
| Feedback | Vom Team bestätigte Vorgehensweisen und Korrekturen | Jede Bestellung bei Lieferanten der Stufe C erfordert unabhängig vom Betrag eine Freigabe |
| Project | Architekturentscheidungen und Randbedingungen, die nicht allein aus dem Code hervorgehen | Datenbankmigrationen strikt in Merge-Reihenfolge nummerieren |
| Reference | Verweise auf verbindliche Quellen außerhalb des Repositorys | Für Bewertungsgewichtungen siehe das Lieferanten-Bewertungsschema in der Wissensdatenbank |

Einträge sollten nichts wiederholen, was bereits eindeutig aus der Codebasis, der `README` oder `AGENTS.md` hervorgeht. Kurzlebiger Aufgabenfortschritt, Ausführungsprotokolle, Geheimnisse und personenbezogene Daten gehören niemals ins Projektgedächtnis. Nutzen Sie die [Wissensdatenbank](knowledge-base.md) für laufend vom Team gepflegte Fachdokumentation und [Skills](skills.md) für standardisierte Entwicklungs- und Review-Abläufe.

## Prüfen und bearbeiten

Öffnen Sie in der Seitenleiste **Develop › Project Memory** und wählen Sie ein Projekt sowie ein Repository aus, oder browsen Sie direkt im Tab **Memory** des Projekts. Filtern Sie Einträge nach Typ oder suchen Sie nach Stichwörtern und klicken Sie auf einen beliebigen Eintrag, um den vollständigen Inhalt sowie den ursprünglichen Commit einzusehen.

![Gemeinsame Einträge im Projektgedächtnis eines Repositorys durchsuchen](https://static-docs.nocobase.com/studio-en-memory-20261111-normal-2x.webp)

Immer wenn Sie in einem Aufgabenkommentar oder in einer Sitzung eine dauerhafte Regel formulieren, prüft der Agent, ob sie ins Projektgedächtnis gehört, und legt die passende Datei im PR der Aufgabe an oder aktualisiert sie für das Team-Review:

```prompt
Merke dir diese Projektregel: Alle exportierten Berichte müssen standardmäßig die Unternehmenszeitzone verwenden und das Exportdatum an den Dateinamen anhängen. Aktualisiere das Projektgedächtnis, damit künftige Exportfunktionen diesem Standard folgen.
```

## Veraltete Einträge bereinigen

Steht ein vorhandener Eintrag im Widerspruch zu neuerem Code, überarbeiten oder entfernen Agenten ihn im Rahmen des jeweiligen Aufgaben-PR. Sie können einen Agenten auch per Aufgabenkommentar bitten, veraltete Einträge aufzuräumen, oder manuell einen PR öffnen, um die entsprechenden Dateien unter `.nb-studio/memory/` zu löschen.

In Projekten mit mehreren Repositorys pflegt jedes Repository sein eigenes Verzeichnis `.nb-studio/memory/`. Einträge folgen der Sprachkonvention des jeweiligen Repositorys (standardmäßig Englisch, sofern nichts anderes festgelegt ist). Wenn Sie pro Repository unter 50 Einträgen und pro Eintrag unter 4 KB bleiben, bleibt der Abruf schnell und präzise.
