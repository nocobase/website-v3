---
title: Freigabeverwaltung
description: "Berechtigungen der Freigabeverwaltung einrichten, alle Anträge verwalten (Neu zuweisen, Bearbeiter zuweisen, externe Synchronisierung wiederholen, abbrechen) und Aufgaben übergeben."
---

Unter **System settings › Approvals** sehen Freigabe-Administratoren alle Freigaben und Anträge der Anwendung und greifen bei blockierten Vorgängen ein. Wenn Sie lediglich Ihre eigenen Freigaben bearbeiten, genügt das [Freigabecenter](center.md).

<span id="permissions"></span>

## Berechtigungen

Gewähren Sie der Rolle unter **System settings › Roles & permissions** im Tab **System settings** zunächst den Zugriff auf die Seite **Approvals** und wählen Sie anschließend die gewünschten Berechtigungen aus. Um die Freigabeverwaltung öffnen zu können, ist mindestens „View approval flows“ oder „View all approvals“ erforderlich.

![Konfiguration von Seitenzugriff und Aktionsberechtigungen für Approvals im Tab System settings unter Roles & permissions](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-permissions-20261231.webp)

| Aufgabe | Erforderliche Berechtigung |
| --- | --- |
| Freigaben und Versionen ansehen | View approval flows |
| Abläufe erstellen/gestalten, simulieren, testen, codefreie Kandidaten importieren | View approval flows, Manage approval flows |
| Ereignis-Hooks und Code für eigene Schrittseiten schreiben oder importieren | View approval flows, Manage approval flows, Edit approval code |
| Versionen aktivieren oder wechseln, Freigaben aktivieren/deaktivieren, eine aktivierte ungefrorene Version direkt bearbeiten | View approval flows, Publish approval flows |
| Bearbeiter für diese Umgebung festlegen oder ersetzen | View approval flows, Configure approval participants |
| Versionen oder Freigaben löschen | View approval flows, Delete approval flows |
| Alle Anträge einsehen | View all approvals |
| Blockierte Anträge lösen (neu zuweisen, zuweisen, Unterablauf-Probleme, externe Synchronisierung wiederholen), abbrechen | View all approvals, Manage approvals |
| Aufgaben übergeben (Pro) | View all approvals, Hand over tasks |

- **Edit approval code**, **Publish approval flows** und **Delete approval flows** sind kritische Berechtigungen – gewähren Sie sie ausschließlich Systemadministratoren oder vertrauenswürdigen Veröffentlichern. Das direkte Bearbeiten von Ablaufregeln oder Personen in einer aktiven, noch nicht eingefrorenen Version erfordert ebenfalls **Publish approval flows**.

## Dokumentverwaltung

Öffnen Sie den Tab **Items**, um Anträge nach Status zu durchsuchen. Sie können nach Freigabe filtern oder nach Nummer, Titel oder Antragsteller suchen. Sortieren Sie nach **Waiting longest**, um die am längsten wartenden Vorgänge ganz oben zu sehen.

Klicken Sie auf eine Zeile, um den Antrag mit allen Details und Kommentaren aus jedem Schritt zu öffnen.

![Der Tab Items in der Freigabeverwaltung mit allen Anträgen nach Status samt aktuellem Schritt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

### Als Administrator neu zuweisen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Ist ein Bearbeiter nicht verfügbar, öffnen Sie den Antrag, klicken Sie im Kopf auf **Reassign** und wählen Sie die Aufgabe sowie den neuen Bearbeiter aus.

- **Getrennt von der Weiterleitung durch Bearbeiter**: Dialog und Aktivitätsprotokoll erfassen den Vorgang als Administrator-Neuzuweisung; hat noch niemand auf den Antrag reagiert, hindert eine Neuzuweisung den Antragsteller nicht am Zurückziehen.
- **Berücksichtigt den Personenkreis**: Zur Auswahl stehen nur Personen, die im Personenkreis der Freigabe oder des Schritts zulässig sind; hat der Empfänger im selben Schritt bereits eine offene Aufgabe, warnt der Dialog, dass jede Aufgabe getrennt bearbeitet werden muss.

### Einen Bearbeiter zuweisen

Bei einem vakanten Bearbeiter verhalten sich die Editionen unterschiedlich:

- **Pro**: Standardmäßig pausiert der Antrag an diesem Schritt und erscheint unter **Needs an assignee**. Öffnen Sie ihn und klicken Sie auf **Assign**.
- **Community**: Das Einreichen oder Bearbeiten schlägt mit einer Meldung fehl. Hinterlegen Sie einen Bearbeiter und versuchen Sie es erneut.

Ergänzen Sie anschließend fehlende Rollenmitglieder oder passen Sie den Bearbeiter des Schritts an, damit der Fall nicht erneut auftritt.

### Unterablauf-Probleme beheben

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Wenn ein Unterablauf-Schritt nicht gestartet werden kann, Ergebnisse nicht gespeichert werden können oder das Fortsetzen fehlschlägt – oder wenn ein untergeordneter Entwurf bzw. ein zurückgewiesener untergeordneter Antrag einem deaktivierten Antragsteller gehört –, werden Administratoren benachrichtigt und der Schritt erscheint in der Freigabeverwaltung in der Warteschlange **Subflow issues**.

Öffnen Sie den übergeordneten Antrag und handeln Sie direkt in der Unterablauf-Zeile unter **Activity** (nur durch Menschen; Agenten können keine Wiederherstellung ausführen):

- **Retry**: Versucht das Starten, Speichern der Ergebnisse oder Fortsetzen erneut, nachdem Zielversion, Felder oder Verbindung korrigiert wurden.
- **Reassign applicant**: Wählt einen anderen aktiven Benutzer zum Starten des untergeordneten Antrags, wenn der Start fehlgeschlagen ist oder der untergeordnete Antrag noch ein Entwurf ist.
- **Continue without saving**: Führt den übergeordneten Antrag fort, wenn der untergeordnete Antrag genehmigt wurde, das Zurückschreiben der Ergebnisse jedoch fehlgeschlagen ist (z. B. wegen eines fehlenden Anhangs oder Feldkonflikts).

### Externe Synchronisierung wiederholen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Schlägt das Übermitteln eines Freigabeergebnisses an ein externes System auch nach mehreren Versuchen fehl, weist das Aktivitätsprotokoll „External sync failed“ aus. Das Freigabeergebnis selbst bleibt davon unberührt.

Lassen Sie das externe System von der zuständigen Stelle wiederherstellen, klicken Sie dann im Antrag auf **Retry external sync** und prüfen Sie, ob im Protokoll „External sync complete“ erscheint. Fehlt die Schaltfläche, darf die Nachricht verworfen werden und es ist kein Eingriff nötig.

### Einen Antrag abbrechen

Öffnen Sie einen laufenden oder zur Überarbeitung stehenden Antrag, klicken Sie auf **More actions › Terminate** und geben Sie einen Grund an. Der Antrag endet sofort, der Antragsteller wird benachrichtigt und die Begründung bleibt im Aktivitätsprotokoll erhalten.

<span id="task-handover"></span>

## Aufgabenübergabe

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Wenn jemand das Unternehmen verlässt oder die Position wechselt, übergeben Sie dessen offene Aufgaben an eine andere Person:

1. Öffnen Sie **Task handover** im Tab **Tools**.
2. Wählen Sie die abgebende und die übernehmende Person. Um nur ausgewählte Freigaben zu übergeben, haken Sie diese an.
3. Prüfen Sie die Aufgaben in der Vorschau und bestätigen Sie.
4. Jeder Durchgang überträgt bis zu 200 Aufgaben. Bleiben Aufgaben übrig, bestätigen Sie erneut, bis alle übertragen sind.

![Aufgabenübergabe: Nach Auswahl von abgebender und übernehmender Person werden die zu verschiebenden Aufgaben sowie etwaige Hinweise auf aktive Vertretungen in der Vorschau angezeigt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-delegate-20261225.webp)

Beachten Sie dabei:

- Es werden ausschließlich unbearbeitete Aufgaben übertragen. Kopien bleiben bei der ursprünglichen Person.
- Besitzt die abgebende Person eine aktive Vertretung, weist die Seite darauf hin. Sie wird weder mitverschoben noch automatisch beendet und muss separat behandelt werden.
- Künftige Freigaben ermitteln Bearbeiter weiterhin über Rollen; passen Sie daher auch die Rollen der abgebenden Person an.
- Liegt die übernehmende Person außerhalb des Personenkreises eines Schritts oder hat sie im selben Schritt bereits eine Aufgabe, führt die Vorschau diese Aufgaben getrennt mit dem jeweiligen Grund als übersprungen auf; die übrigen berechtigten Aufgaben lassen sich dennoch übergeben.

<span id="default-notifications"></span>
