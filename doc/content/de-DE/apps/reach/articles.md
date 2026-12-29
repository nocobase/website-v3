---
title: Artikel
description: Bearbeiten Sie die Artikel des Agenten direkt bei der Prüfung, lassen Sie markierten Text von der KI umschreiben, verwalten Sie Versionen und Übersetzungen und veröffentlichen Sie in ein CMS oder Repository.
---

Bei Aufgaben, die einen Blogbeitrag oder Dokumentation verfassen oder einen bestehenden Artikel ändern, liefert der Agent den ersten Entwurf. Bearbeiten, übersetzen und veröffentlichen erledigen Sie auf der Aufgabenseite, ohne Text zwischen Werkzeugen zu kopieren.

![Eine Artikelaufgabe mit dem im CMS gespeicherten Entwurf und einer Vorschau des Artikels](https://static-docs.nocobase.com/v3/apps/reach/en/article-cms.webp)

## Bearbeiten und mit KI umschreiben

Sobald eine Aufgabe geprüft wird, können Sie Titel, Zusammenfassung, Adresse und Text des Artikels direkt bearbeiten; Änderungen werden automatisch gespeichert. Sie können Bilder, Tabellen und Links einfügen. Es bearbeitet immer nur eine Person, andere können mitlesen.

Um eine Passage zu ändern, markieren Sie sie, klicken auf **Mit KI umschreiben** und geben an, wie, zum Beispiel „knapper“. Die KI schreibt nur die markierte Stelle um; Sie können das Ergebnis übernehmen, weiter anpassen oder verwerfen.

Soll sich der Artikel an andere Leser richten oder neu aufgebaut werden, klicken Sie auf **Änderungen anfordern** und übergeben den gesamten Artikel an den Agenten. Ihre eigenen Änderungen werden zuerst als Version gespeichert, und der Agent arbeitet von dort aus weiter.

## Versionsverlauf

Eine Version wird jedes Mal gespeichert, wenn der Agent liefert und wenn Sie Änderungen anfordern. Klicken Sie auf **Alle Versionen ansehen**, um jede Version zu lesen und beliebige wiederherzustellen. Beim Wiederherstellen entsteht eine neue Version; die vorherige bleibt im Verlauf, sodass Sie zurückkehren können.

## Übersetzungen

Ein Artikel entsteht zuerst in seiner Hauptsprache. Ist diese Fassung freigegeben, übersetzt der Agent sie in die übrigen ausgewählten Sprachen, die Sie gemeinsam prüfen und veröffentlichen. Die Hauptsprache können Sie bis zur Freigabe ändern.

Wird ein bestehender Artikel geändert, passt der Agent die Übersetzungen an die Änderungen der Hauptsprache an und lässt den Rest unverändert. Sprachen, die es noch nicht gibt, werden vollständig übersetzt.

Wenn Sie nur Übersetzungen brauchen, erstellen Sie eine Aufgabe mit dem Ablaufplan **In andere Sprachen übersetzen** und wählen Artikel und Sprachen. Der Agent schreibt nur die ausgewählten Sprachen und lässt das Original unberührt.

## Veröffentlichen

Nach der Freigabe wird ein Artikel entsprechend seinem [Veröffentlichungsziel](publishing-targets.md) veröffentlicht:

- **Neuer Artikel**: wird als Entwurf im CMS gespeichert und ist noch nicht öffentlich. Titelbild, Kontrolle des Layouts und Veröffentlichung übernehmen Sie im CMS. NocoReach prüft alle 30 Minuten und beginnt mit der Erfassung der Ergebnisse, sobald der Artikel veröffentlicht ist.
- **Vorhandener Artikel**: wird direkt im CMS aktualisiert.
- **Git-Dateien**: werden in das Repository committet und über den eigenen Prozess Ihrer Website veröffentlicht.

Vor dem Schreiben liest NocoReach den Artikel im Ziel noch einmal. Hat ihn in der Zwischenzeit jemand geändert, hält NocoReach an und zeigt die Unterschiede beider Seiten; Sie entscheiden, welche Version bleibt.
