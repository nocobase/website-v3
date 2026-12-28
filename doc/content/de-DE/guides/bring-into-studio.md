---
title: Das Projekt in Studio einbinden
metaDescription: Binden Sie itam-lite in NocoBase Studio ein, damit das Agenten-Team die Weiterentwicklung übernehmen kann.
deprecated: true
---

Sobald ein System in einer ersten Version steht, beginnt die Phase der kontinuierlichen Weiterentwicklung:

1. Bestehende Funktionen müssen verbessert und Fehler behoben werden.
2. Neue Funktionsmodule müssen das System erweitern.

Bearbeitet eine Person mehrere Issues parallel, muss sie ständig zwischen verschiedenen Agenten-Sitzungen wechseln – und je schneller Agenten liefern, desto stärker wächst der Abstimmungsaufwand. Entwickeln mehrere Personen gemeinsam, verteilen sich Anforderungskontext, Fachunterlagen und Projekterfahrung leicht über viele Stellen. Übernimmt eine andere Person oder ein anderer Agent, geht ein großer Teil dieses Kontexts verloren. Genau dafür wurde NocoBase Studio entwickelt: als Governance-Plattform für die gemeinsame Entwicklung von Menschen und Agenten.

![My issues in Studio: was auf Sie wartet, steht ganz oben](https://static-docs.nocobase.com/20261028173135810.png)

> [!NOTE] Sie können diesen Teil mit der kostenlosen Studio Community Edition durchführen
> Um Studio lokal auf Ihrem Rechner auszuprobieren, siehe [Studio installieren und nutzen](../getting-started/collaborate-with-studio.md). Für das Deployment im Team siehe [Installationsübersicht](../studio/setup/install.md), und für Empfehlungen zum richtigen Zeitpunkt für den Übergang von Core zu Studio siehe [Der beste Einstieg](../getting-started/from-core-to-studio.md). Erweiterte Funktionen wie Mehrrollen-Workflows, Deployment-Freigaben und Qualitätsmanagement sind in den Editionen Professional und Enterprise enthalten; siehe [Edition wählen](../studio/setup/install.md).

## 1. Studio von einem Agenten einrichten lassen

Nutzen Sie die [Installationsübersicht](../studio/setup/install.md), damit Ihr lokaler Coding-Agent Studio bereitstellt und konfiguriert. Das Repository `itam-lite` haben Sie bereits; im nächsten Schritt verknüpfen Sie es. Folgen Sie den Hinweisen des Agenten, sobald eine Anmeldung oder Autorisierung Ihre Mitwirkung erfordert.

**Fertig, wenn**: Sie sich bei Studio anmelden können, die Runtime online ist und ein Agent verfügbar ist.

## 2. Ein Projekt verknüpft mit itam-lite anlegen

Weisen Sie Ihren Coding-Agenten im Verzeichnis `itam-lite` an:

```prompt
Verwende nb-studio, um in Studio ein Projekt namens itam-lite anzulegen, das mit dem aktuellen Repository verknüpft ist, ohne Initialisierung. Teile mir anschließend die Projektadresse mit.
```

Die weiteren Optionen finden Sie unter [Ein Projekt erstellen](../studio/setup/new-project.md).

**Fertig, wenn**: sich die Projektseite öffnet und unter **Project settings › Code repositories** das Repository `itam-lite` angezeigt wird.

## 3. CI für PR-Vorschauen verbinden (optional)

Nach der Verbindung wird jeder PR automatisch als Vorschau bereitgestellt, die Sie während der Abnahme direkt über die Issue-Seite öffnen und testen können.

Öffnen Sie im Projekt **Settings › Code repositories** und klicken Sie in der Zeile **Checks** von `itam-lite` auf **Edit**:

![Code repositories in den Projekteinstellungen, wo sich die Zeile Checks bearbeiten lässt](https://static-docs.nocobase.com/20261030-studio-code-repositories.webp)

Klicken Sie auf **Show prompt** und kopieren Sie den Prompt in Ihren Coding-Agenten. Dieser committet die CI-Datei, speichert das Secret und öffnet einen PR. Details finden Sie unter [CI verbinden](../studio/configure/checks.md).

![Prüfungen einrichten: Auslöser und Anwendung wählen und den Prompt an den Agenten übergeben](https://static-docs.nocobase.com/20261030-studio-checks-dialog.webp)

**Fertig, wenn**: nach dem Merge dieses PRs die Zeile **Checks** als verbunden angezeigt wird und Sie für jeden künftig geöffneten PR die zugehörige Vorschau auf der Issue-Seite öffnen können.
