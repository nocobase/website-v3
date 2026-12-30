---
title: Skills
description: Geben Sie Agenten mit integrierten Skills Methoden für SEO, Inhalte und Wettbewerbsanalyse, erstellen oder importieren Sie eigene und aktivieren Sie sie in einem Projekt.
---

Ein Skill ist eine für Agenten geschriebene Fachmethode, etwa wie man SEO-Probleme prüft oder einen Wettbewerbsvergleich schreibt. Agenten folgen den ausgewählten Skills bei Aufgaben und in der täglichen Analyse. NocoReach verwendet das verbreitete Format `SKILL.md`; vorhandene Skills Ihres Teams lassen sich daher unverändert importieren.

![Die Seite Skills mit integrierten und eigenen Skills](https://static-docs.nocobase.com/v3/apps/reach/en/skills.webp)

## Integrierte Skills

Die integrierten Skills decken übliche Wachstumsarbeit ab:

- **Suche und KI-Suche**: SEO-Audits, Optimierung für die KI-Suche, strukturierte Daten, Seitenstruktur und in großer Zahl erzeugte Seiten;
- **Inhalte**: Content-Strategie, Werbetexte, Lektorat, Dokumentation sowie Titel und Beschreibungen;
- **Markt und Wettbewerb**: Wettbewerbsrecherche, Wettbewerbsvergleich, Nutzerforschung, Produkteinführungen und Community-Management;
- **Conversion und Daten**: Conversion-Optimierung und Einrichtung der Webanalyse.

## Erstellen und importieren

Klicken Sie auf **Neuer Skill**. Es gibt drei Möglichkeiten:

- **Eingeben**: Name, Zweck und Text selbst eintragen;
- **Ordner hochladen**: einen Ordner hochladen, der `SKILL.md` enthält;
- **Link eingeben**: die Adresse eines öffentlichen GitHub-Ordners oder einer `SKILL.md` angeben.

![Der Dialog für einen neuen Skill, den Sie eingeben, als Ordner hochladen oder per Link angeben](https://static-docs.nocobase.com/v3/apps/reach/en/new-skill.webp)

Ein Skill kann bis zu 20 Dateien mit jeweils bis zu 200 KB enthalten. Mitgelieferte Skripte speichert NocoReach nur und führt sie nie auf dem Server aus; ein Agent kann sie jedoch bei der Ausführung einer Aufgabe auf dem Computer der Laufzeitumgebung verwenden. Prüfen Sie den Inhalt, bevor Sie einen fremden Skill importieren.

## In einem Projekt aktivieren

Skills stehen allen Projekten zur Verfügung, und jedes Projekt entscheidet selbst, welche es aktiviert. Ein aktivierter Skill wird dem Agenten bei jeder Aufgabe dieses Projekts mitgegeben und bei Bedarf verwendet.

Auch ohne Aktivierung können Sie einen Skill für einen einzelnen Schritt eines [Ablaufplans](playbooks.md#change-and-copy) oder für die [tägliche Analyse](daily-analysis.md#skills-for-the-analysis) wählen; er wird dann nur dort verwendet.
