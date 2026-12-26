---
title: Projekte verwalten
metaDescription: Verfolgen Sie den Auslieferungsfortschritt von Projekten und verwalten Sie Mitglieder, Code-Repositories, Standard-Commit-Zuordnung, Variablen für Agentenläufe sowie das Löschen und Wiederherstellen von Projekten.
---

Ein Projekt ist in Studio die zentrale Einheit zur Organisation von Code-Repositories, Aufgaben, Workflows, Wissen und Laufzeit-Zugangsdaten für Agenten. Im Arbeitsbereich eines Projekts behalten Sie Aufgaben- und Release-Fortschritt auf einen Blick im Auge und verwalten Mitgliederzugriff, Commit-Zuordnung und Umgebungsvariablen getrennt pro Projekt.

<span id="project-overview"></span>

## Projektübersicht

Der Tab **Overview** fasst Aufgabenanzahlen, Statusverteilung und Release-Fortschritt zusammen. Noch offene Einrichtungsschritte – etwa das Verbinden eines Repositorys oder das Konfigurieren von Prüfungen und Vorschauen – erscheinen unter **Next steps**.

![Projektübersicht mit Zusammenfassung von Aufgaben und Auslieferungsfortschritt](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Projektleitungen und Administratoren können unter **Settings › General** Projektname, Beschreibung und **Default commit attribution** anpassen (entweder werden Commits allein dem Mitglied zugerechnet, oder der Agent wird als Co-Autor aufgeführt; individuelle Einstellungen im Profil eines Mitglieds haben Vorrang vor dem Projektstandard). Außerdem lassen sich Projektstatus, Priorität sowie Start- und Enddatum in den Projekteigenschaften pflegen.

- Vergleichen Sie abgeschlossene Aufgaben und Durchlaufzeiten projektübergreifend unter [Auslieferungseffizienz](../insights/efficiency.md).
- Prüfen Sie Laufstatus und Protokolle einzelner Aufgaben unter [Fortschritt verfolgen](../use/follow-progress.md).
- Überprüfen Sie gemergte Änderungen und Release-Status unter [Releases](../release/overview.md).
- In Projekten der Enterprise Edition erscheinen Qualitätstest-Aufgaben ebenfalls in der Liste **Tasks**; Testabdeckung und Befunde finden Sie im Tab **Quality** des Projekts (siehe [Qualitätsübersicht](../quality/overview.md)).
- Konfigurieren Sie den Standard-Entwicklungsworkflow des Projekts, den Standard-Verantwortlichen sowie dauerhaft aktive Skills im Tab **Workflows** (siehe [Workflows](workflows.md)).

## Projektmitglieder

Öffnen Sie den Tab **Members** des Projekts, um bestehende Arbeitsbereichsmitglieder zu suchen und hinzuzufügen. Neue Benutzer müssen zunächst dem Arbeitsbereich beitreten (siehe [Mitglieder und Rollen](../admin/members-and-roles.md)) oder können direkt beim Versand der Einladung einem Projekt zugewiesen werden.

![Projektmitglieder und Einstellungen für die Projektleitung](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

- **Everyone**: Alle Mitglieder des Arbeitsbereichs können das Projekt einsehen.
- **Project members only**: Der Zugriff ist auf Projektmitglieder und Administratoren beschränkt.
- **Project lead**: Wird aus den aktuellen Projektmitgliedern ausgewählt. Bevor Sie die aktuelle Projektleitung entfernen, weisen Sie die Rolle einem anderen Mitglied zu.

<span id="connect-an-existing-repository"></span>

## Repository-Einstellungen

Verwalten Sie verbundene Git-Repositories unter **Settings › Code repositories**. Ein Projekt kann mehrere Repositories einbinden; das erste Repository in der Liste dient als Haupt-Repository. Das Trennen eines Repositorys löst lediglich die Verknüpfung zum Projekt und löscht es niemals auf Ihrer Git-Plattform. Auf jeder Repository-Karte konfigurieren Sie Prüfquellen, Branch-Regeln und Vorschau-Builds unabhängig – siehe [Prüfungen](../configure/checks.md) und [PR-Vorschauen](../configure/pr-previews.md).

![Prüfungen, Branch-Regeln und Vorschauen auf einer Repository-Karte konfigurieren](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

**Ein bestehendes Repository verbinden**: Wählen Sie unter **New project** die Option **Existing repository** und wählen Sie ein Ziel-Repository aus, das über die Git-Verbindung Ihres Arbeitsbereichs erreichbar ist:

- Für eine bereits bestehende Anwendung wählen Sie **Do not initialize**.
- Um ein Anwendungsgerüst hinzuzufügen, wählen Sie **NocoBase application** oder initialisieren Sie per Prompt. Der Agent behält sämtliche vorhandenen Dateien bei und öffnet einen neuen Branch samt PR mit den Initialisierungsänderungen zur Abnahme durch den Verantwortlichen.
- Haben Sie noch kein Repository parat, wählen Sie **Add later**. Wenn Sie mit einer leeren Anwendung starten möchten, lesen Sie [Ihr erstes Projekt erstellen](../setup/new-project.md).

<span id="agent-run-variables"></span>

## Variablen für Agentenläufe

Konfigurieren Sie Umgebungsvariablen und Geheimnisse für Entwicklungsaufgaben unter **Settings › Agent run variables**. Variablen lassen sich für das gesamte Projekt oder für ein einzelnes Repository festlegen. Bei gleichnamigen Variablen überschreiben spezifischere Geltungsbereiche die allgemeineren in der Reihenfolge **Project → Repository → Agent**:

- Werte werden unmittelbar nach dem Speichern verborgen; jedes Aufdecken eines Geheimnisses protokolliert, wer es wann eingesehen hat.
- Wählen Sie **Read from runtime**, verbleibt der Wert auf dem Runner-Host statt in der Studio-Datenbank. Betriebsteams hinterlegen ihn direkt auf dem Runner über `nocobase-runner env set NAME` (siehe [nocobase-runner CLI](../reference/runner.md#environment-variables)).
- Aktivieren Sie **Shared runtimes only**, um sicherzustellen, dass Aufgaben mit sensiblen Variablen ausschließlich auf geteilten Runtimes und niemals auf persönlichen Runtimes ausgeführt werden.

> [!NOTE] Variablen für Agentenläufe vs. Variablen gehosteter Anwendungen
> Datenbankverbindungen und Drittanbieter-Konfigurationen, die Vorschau- oder Testanwendungen zur Laufzeit benötigen, gehören in [Umgebungen](../admin/environments.md) oder in die Variablen der jeweiligen Anwendung – nicht in die Variablen für Agentenläufe.

## Projekt löschen und wiederherstellen

Administratoren können nicht mehr gepflegte Projekte über das Überlaufmenü des Projekts löschen. Das Löschen entfernt ausschließlich die Projektgruppierung – bestehende Aufgaben bleiben außerhalb des Projekts erhalten, und Repositories auf der Git-Plattform bleiben unberührt.

Um die gemeinsame Ansicht eines entfernten Projekts wiederherzustellen, legen Sie ein neues Projekt an, verbinden das ursprüngliche Git-Repository erneut und verschieben die erhaltenen Aufgaben zurück hinein. Das unter `.nb-studio/memory/` im Repository gespeicherte Projektgedächtnis steht nach der erneuten Verbindung automatisch wieder zur Verfügung.
