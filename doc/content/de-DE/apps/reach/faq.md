---
title: Häufige Fragen
description: Antworten auf häufige Fragen zu KI, Daten, Kosten, Veröffentlichung und Bereitstellung von NocoReach.
---

## Ändert die KI selbstständig meine Website oder veröffentlicht sie Artikel?

Nein. Website-Änderungen und Artikel müssen von der zuständigen Person oder einem Administrator geprüft werden und werden erst nach der Freigabe veröffentlicht. Community-Antworten und Linkaufbau-E-Mails sind nur Entwürfe, die Sie selbst versenden. Siehe [Ausführung und Prüfung](execution-and-review.md).

## Welche KI-Modelle kann ich verwenden?

Jedes Modell, das ein Administrator unter Modelldienste hinzufügt. Die tägliche Analyse, Bearbeitung und Vorschläge sowie der Chatbereich können jeweils ein anderes verwenden. Aufgaben führt Claude Code oder Codex auf Ihrem Computer aus. Siehe [Agenten verwalten](agents.md).

## Was funktioniert ohne KI-Modell?

Datenverbindungen, Datenseiten, Website-Audit, aktuelle Situation und Ergebnisse funktionieren, und Sie können Aufgaben von Hand erstellen und abschließen. Die tägliche Analyse, das Ausarbeiten und Umschreiben mit KI und Gespräche mit Cloud-Modellen benötigen einen Modelldienst. Damit Agenten Aufgaben ausführen, genügt eine [Laufzeitumgebung](agents.md#runtimes).

## Was kostet NocoReach?

NocoReach ist Open Source und kostenlos. Sie bezahlen nur die Drittdienste Ihrer Wahl: KI-Modelle, ein Konto für Claude Code oder Codex und optional DataForSEO und die X API. Für die letzten beiden können Sie ein monatliches Limit festlegen. Siehe [Kosten und Kontingente](connections.md#costs-and-quotas).

## Kann ich es ohne DataForSEO verwenden?

Ja. Traffic, Ereignisse, Suchleistung, Website-Audit, GitHub, Downloads, Foren und Hacker News kommen ohne aus. Keywords, Backlinks, Fragen und Markenerwähnungen der KI-Suche, Google Trends, Reddit und YouTube benötigen es.

## Wo werden meine Daten gespeichert?

In der Datenbank und auf dem Server, die Sie selbst betreiben. Bei Analysen und Aufgaben werden die betreffenden Inhalte an den gewählten Modellanbieter oder Agenten gesendet. Zugangsdaten der Datenquellen werden verschlüsselt gespeichert.

## Warum gibt es heute keine neuen Chancen?

Möglicherweise reichen die Veränderungen in den Daten für keine Chance aus, oder bei Daten oder Analyse ist etwas schiefgegangen. Prüfen Sie der Reihe nach:

1. ob die heutige tägliche Analyse erfolgreich war, unter **Einstellungen › Automatische Ausführungen**;
2. ob die Datenquellen synchronisieren, unter [Datenzustand](connections.md#data-health);
3. ob Veränderungen noch verfolgt werden, unter **Chancen › In Beobachtung**;
4. ob zu viele [Analyseregeln](daily-analysis.md#adjust-the-rules) ausgeschaltet sind oder benötigte Datenquellen fehlen.

## Warum startet meine Aufgabe nicht?

Eine Aufgabe startet erst, wenn Sie auf ihrer Seite auf **Starten** klicken. Haben Sie sie bestätigt und sie steht weiter in der Warteschlange, ist meist keine Laufzeitumgebung online: Stellen Sie sicher, dass der Computer eingeschaltet und online ist und der Runner läuft.

## Warum fehlen einige Menüs?

Eine Datenseite erscheint erst, wenn ihre Datenquelle verbunden ist. Ist sie verbunden und die Seite trotzdem nicht sichtbar, bitten Sie einen Administrator, Ihre [Rolle](members-and-keys.md#roles-and-what-they-can-do) zu prüfen.

## Warum weichen die Zahlen von denen bei Google ab?

Dafür gibt es drei häufige Gründe. Die Seite Traffic lässt erkannte Bots standardmäßig weg; wechseln Sie vor dem Vergleich zu **All traffic**. Die Daten der Search Console kommen 2–3 Tage später und enthalten keine Suchanfragen mit sehr wenigen Suchen. Oder Zeitraum oder Property unterscheiden sich auf beiden Seiten.

## Warum läuft die Google-Autorisierung alle paar Tage ab?

Die App in Google Cloud ist noch im Teststatus, in dem Autorisierungen alle 7 Tage ablaufen. Veröffentlichen Sie die App unter „Zielgruppe“ für die Produktion und autorisieren Sie dann erneut.

## Kann ich mehrere Websites verwalten?

Ja. [Legen Sie für jede Website ein Projekt an](projects-network-schedules.md#several-projects); Daten, Chancen und Aufgaben bleiben getrennt.

## In welcher Sprache schreibt die KI?

Analyse, Chancen, Aufgabendokumente und Projektgedächtnis verwenden die **Sprache für KI-Inhalte** des Projekts, die Sie im Projektwissen ändern können. Artikel verwenden die in der Aufgabe gewählten Sprachen. Die Sprache der Oberfläche wählt jede Person selbst im Kontomenü; beides beeinflusst sich nicht.

## Werden andere Code-Repositorys als GitHub unterstützt?

Derzeit können Website-Änderungen nur als PRs auf GitHub übermittelt werden. Bei einem anderen Code-Hoster können Sie Artikel über eine [Artikel-API](publishing-targets.md#blog-cms) veröffentlichen oder den Agenten ein Dokument erstellen lassen und die Website selbst ändern.

## Warum funktionieren meine gespeicherten Schlüssel nicht mehr?

NocoReach verschlüsselt gespeicherte Zugangsdaten mit den Verschlüsselungsschlüsseln (`secrets.keys`) in `config.yml`. Geht `config.yml` verloren oder wird sie neu erzeugt, sind sie nicht mehr lesbar. Stellen Sie `config.yml` aus einer Sicherung wieder her; ohne Sicherung geben Sie die Modellschlüssel erneut ein und verbinden jede Datenquelle neu.

## Was, wenn ich das Administratorpasswort vergessen habe?

Ein anderer Administrator kann es unter **Einstellungen › Mitglieder & Rollen** zurücksetzen. Bei einer Installation mit Docker steht das zuerst erzeugte Passwort in `~/.nocoreach/.env`.

## Wie lösche ich die Daten und beginne neu?

Beim Betrieb aus dem Quellcode stoppen Sie NocoReach, löschen das Verzeichnis `storage/` und behalten `config.yml`; beim nächsten Start wird eine leere Datenbank angelegt. Bei Docker entfernen Sie es mit `--uninstall --purge` und installieren es neu. Beide Wege löschen alle Daten; erstellen Sie vorher eine Sicherung. Verwenden Sie ein eigenes PostgreSQL oder MySQL, leeren Sie auch diese Datenbank.
