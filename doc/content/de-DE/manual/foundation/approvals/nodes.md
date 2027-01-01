---
title: Knotentypen
description: "Knotentypen für NocoBase-3-Freigaben: Start, Freigabe, Bearbeitung, Verzweigung, parallele Freigabe, Kopie und Unterablauf samt Bearbeiterregeln, Abstimmungen, Aktionen und Feldberechtigungen."
---

Ein Freigabeablauf besteht aus typisierten Knoten. Klicken Sie im Pro-Designer auf **+** zwischen Schritten oder lassen Sie einen lokalen bzw. Online-Agenten die Knoten in `flow.json` konfigurieren.

## Start

Der Startknoten steuert, wer Anträge einreichen darf und welche globalen Ablaufregeln gelten:

- **Antragsteller und Entwürfe**: Freigabe für alle oder ausgewählte Rollen/Personen sowie Entwurfsspeicherung.
- **Zurückziehen**: Legt fest, wann ein laufender Antrag zurückgezogen werden darf (standardmäßig nur vor der ersten Bearbeitung; Weiterleiten und Mitzeichner zählen als Bearbeitung).
- **Deduplizierung (Pro+)**: Führt wiederholte Freigaben derselben Person zusammen.
- **Unbesetzte Bearbeiter und Antragsteller als Bearbeiter**: Verhalten bei fehlendem Bearbeiter (Fehlschlag, Zuweisung an Administrator oder automatische Freigabe) sowie wenn der Bearbeiter selbst Antragsteller ist. Im Pro-Designer angelegte Freigaben schreiben standardmäßig `"onEmpty": "admin"`; ältere Versionen ohne `onEmpty` schlagen auch nach einem Upgrade auf Pro weiterhin mit `NO_ASSIGNEE` fehl, statt implizit umzuschalten.

## Freigabe

### Bearbeiterregeln

Klicken Sie in einem Freigabe- oder Bearbeitungsknoten auf **Add people**. Mehrere Optionen lassen sich kombinieren.

| Gruppe | Option | Wer bearbeitet |
| --- | --- | --- |
| Bezug zum Antragsteller | Superiors | Direkte Führungskraft oder N Ebenen höher |
| Bezug zum Antragsteller | Department leaders | Eigene Abteilung oder N Ebenen höher |
| Bezug zum Antragsteller | Department members | Eigene Abteilung oder N Ebenen höher |
| Bestimmte Personen | Users with a role | Alle aktuellen Inhaber der jeweiligen Rolle |
| Bestimmte Personen | Specific users | Ausgewählte Personen, nur in dieser Umgebung |
| Bestimmte Personen | Leaders or members of specific departments | Personen in den ausgewählten Abteilungen, nur in dieser Umgebung |
| Aus dem Formular | User field | Die vom Antragsteller ausgewählte Person |

- Hat eine Abteilung keine Leitung, bestimmt **When nobody leads it**, ob weiter oben gesucht (**Look further up**) oder der Schritt als unbesetzt behandelt wird (**Treat as vacant**). Leitet der Antragsteller selbst die Abteilung, übernimmt die Leitung der übergeordneten Abteilung.
- Die Auswahl nach Abteilung oder Führungskraft setzt das Abteilungs-Plugin sowie eine Primärabteilung beim Antragsteller voraus. **Direct superiors first** benötigt zusätzlich die Funktion für direkte Führungskräfte der Enterprise-Edition. In der Community-Edition legt ein [lokaler Agent](agent.md#freigaben-mit-einem-lokalen-agenten-konfigurieren) diese Regeln im Freigabepaket fest, mit Pro lassen sie sich auch im Designer auswählen.
- **Umgebungsspezifische Personen**: **Specific users** und im Designer namentlich gewählte Abteilungen werden ausschließlich für die aktuelle Umgebung gespeichert und beim Export aus `flow.json` ausgelassen. Eine Person mit „Configure approval participants“ kann die Standardpersonen jedes Schritts in der aktuellen Umgebung ersetzen; der Schritt zeigt **Modified in this environment** an und bietet **Restore default**.
- Klicken Sie auf **Preview users** und wählen Sie unter **Preview as if started by** eine Person aus, um zu prüfen, wer deren Antrag bearbeiten würde und wie diese Person ermittelt wurde.

![Einstellungen des Knotens Manager-Prüfung: das geöffnete Menü Add people mit seinen drei Optionsgruppen neben Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Bei aktiviertem Abteilungs-Plugin bestehen relative Abteilungs- und Vorgesetztenregeln (wie die Abteilungsleitung oder direkte Führungskraft des Antragstellers) sowohl Offline-Prüfungen als auch Repository-Builds. Über konkrete IDs gewählte Abteilungen unterscheiden sich je Umgebung und sollten pro Umgebung konfiguriert werden; siehe [Umgebungsisolation für Abläufe und Bearbeiter](../../../develop/app/approvals/definition.md#umgebungsisolation-für-abläufe-und-bearbeiter).

<span id="replace-a-person"></span>

### Freigabemethoden

Wenn mehrere Personen gemeinsam freigeben, legen Sie fest, wann ein Schritt als freigegeben gilt:

| Methode | Wann der Schritt als freigegeben gilt |
| --- | --- |
| Any one | Eine Person gibt frei |
| Everyone | Alle geben frei, optional in fester Reihenfolge |
| By ratio or by count | Die festgelegte Quote oder Mindestanzahl ist erreicht |

### Zulässige Aktionen und Personenkreis

Legen Sie einzeln fest, ob in diesem Schritt abgelehnt, zurückgewiesen, weitergeleitet, delegiert und ein Mitzeichner hinzugefügt werden darf und ob ein Kommentar verpflichtend ist. Verfügt die Anwendung über [benutzerdefinierte Freigabeaktionen](../../../develop/app/approvals/extensions.md#benutzerdefinierte-freigabeaktionen), aktivieren Sie diese ebenfalls hier.

Klicken Sie auf **Set people**, um einzugrenzen, wer Weiterleitungen empfangen, als Mitzeichner hinzugefügt werden oder Aufgaben über eine Administrator-Neuzuweisung bzw. Aufgabenübergabe übernehmen darf. Am Startknoten können Sie einen Standard-Personenkreis für die gesamte Freigabe festlegen (einschließlich **Exclude the applicant**) und diesen bei einzelnen Schritten überschreiben; „Specific users“ innerhalb eines Personenkreises werden je Umgebung separat gespeichert.

![Zulässige Aktionen im Knoten Finanzprüfung: Ablehnen, Zurückweisen, benutzerdefinierte Aktionen, Weiterleiten mit Personenkreis, Vertretung und Hinzufügen von Mitzeichnern](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Feldberechtigungen

Stellen Sie im Tab **Fields** eines Knotens jedes Feld auf verborgen, schreibgeschützt, bearbeitbar oder verpflichtend.

- Das erstmalige Starten und das Überarbeiten nach einer Rückweisung werden getrennt konfiguriert.
- Neue Felder sind beim Starten und Überarbeiten bearbeitbar und in allen anderen Schritten schreibgeschützt. Verbergen Sie vertrauliche Felder in den Schritten, die sie nicht sehen sollen.
- Alle Personen desselben Schritts sehen exakt dieselben Felder. Teilen Sie einen Schritt in zwei auf, wenn unterschiedliche Sichten erforderlich sind.

![Der Tab Fields des Knotens Finanzprüfung, in dem jedes Feld als verborgen, schreibgeschützt, bearbeitbar oder Pflichtfeld eingestellt werden kann](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Bearbeitung

Ein Bearbeitungsknoten dient zum Ergänzen von Formularfeldern oder zum Erledigen konkreter Aufgaben statt einer Freigabe-Abstimmung.

- Nutzt dieselben Bearbeiterregeln und Feldberechtigungen wie Freigabeknoten.
- Bearbeiter füllen editierbare Felder aus und klicken auf **Abschließen** (Kommentar standardmäßig optional), um den Ablauf fortzusetzen; Rückweisen lässt sich optional aktivieren.

## Verzweigung

Ein Verzweigungsknoten prüft Bedingungen von links nach rechts und folgt dem ersten zutreffenden Zweig:

- Bedingungen können Formularfelder (`values.<Feld>`), Antragstellerattribute oder Ergebnisse und Werte vorheriger Schritte auswerten (einschließlich Zweigzahlen paralleler Freigaben und Ausgabefelder von Unterabläufen; Mehrfachauswahl-Werte unterstützen die Mengenoperatoren `contains any` / `contains all` / `contains none of`).
- Behalten Sie am Ende stets einen Standardzweig bei, damit jeder Antrag einen definierten Pfad hat.

## Parallele Freigabe

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Ein Knoten vom Typ **Parallele Freigabe** (`parallel`) fordert mehrere Abteilungen oder Rollen gleichzeitig zur Prüfung desselben Antrags auf und führt ihre Entscheidungen zu einem Gesamtergebnis zusammen (zum Beispiel parallele Prüfungen durch Recht, Finanzen und Sicherheit bei einem Lieferantenvertrag). Wenn mehrere Personen denselben Prüfschritt beantworten sollen, verwenden Sie einen einzelnen Freigabeknoten mit `Everyone` oder Abstimmung nach Quote/Anzahl; für ein eigenes Formular mit eigenem Ablauf verwenden Sie einen [Unterablauf](#unterablauf).

![Knoten für parallele Freigabe im Ablauf-Designer: Rechts-, Finanz- und bedingter Sicherheitszweig auf der Zeichenfläche mit den Zusammenführungsregeln rechts](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-parallel-20261231.webp)

- **Zweige**: Erfordert mindestens zwei Zweige, von denen jeder genau einen Freigabeknoten mit eigenen Bearbeitern, eigener Freigabemethode, zulässigen Aktionen, Feldberechtigungen, Ereignissen und Benachrichtigungen enthält. Das Verschachteln von Bearbeitungs-, Kopie-, Verzweigungs-, Unterablauf- oder weiteren parallelen Knoten innerhalb eines Zweigs ist nicht zulässig.
- **Teilnahmebedingungen**: Jeder Zweig kann eine optionale `when`-Bedingung definieren, die beim Betreten des Schritts einmalig ausgewertet wird. Anders als bei einem Verzweigungsknoten wird ein Zweig bei einer nicht auswertbaren Bedingung (z. B. Vergleich eines leeren Felds) **einbezogen** und im Aktivitätsprotokoll vermerkt, damit ein fehlender Wert niemals stillschweigend eine Prüfung überspringt. Nimmt kein Zweig teil, wird der Schritt übersprungen und der Ablauf läuft weiter.
- **Zusammenführungsregel und vorzeitiger Abschluss**:
  - **Alle Zweige** (`all`, Standard): Jeder teilnehmende Zweig muss freigeben; die erste Ablehnung entscheidet den Schritt als nicht freigegeben.
  - **Beliebiger Zweig** (`any`): Die erste Zweigfreigabe lässt den Schritt bestehen; er schlägt erst fehl, wenn alle teilnehmenden Zweige ablehnen.
  - **Beenden, sobald das Ergebnis feststeht** (`shortCircuit`, standardmäßig aktiviert): Schließt verbleibende Zweigaufgaben, sobald das Ergebnis feststeht; deaktivieren Sie diese Option, um auf jeden teilnehmenden Zweig zu warten.
- **Wenn Zweige nicht freigeben**: Legen Sie fest, ob der Antrag **abgelehnt**, an den Antragsteller **zurückgewiesen** oder mit dem Ergebnis `rejected` **fortgesetzt** wird, damit nachfolgende Verzweigungen reagieren können. Alle abgelehnten Zweige, Prüfer und Kommentare werden in Fortschritt, Aktivitätsprotokoll und Benachrichtigungen zusammengefasst.
- **Rückweisungen und Aufgaben über mehrere Zweige**: Eine Rückweisung aus einem beliebigen Zweig sendet den Antrag sofort an den Antragsteller oder an einen Schritt vor dem parallelen Knoten zurück (niemals an einen anderen Zweig). Erscheint dieselbe Person in mehreren Zweigen, erzeugt jeder Zweig eine eigene Aufgabe, die niemals dedupliziert wird.
- **Nachgelagerte Ergebnisse**: Spätere Bedingungsverzweigungen und Unterabläufe können das Gesamtergebnis der parallelen Freigabe (`approved`, `skipped` oder `rejected`), die Anzahl genehmigter/abgelehnter/gesamter Zweige sowie einzelne Zweigergebnisse auslesen.

## Kopie (CC)

Ein Kopie-Knoten (CC) informiert Beteiligte, ohne den Ablauf anzuhalten:

- Empfänger können Rollen, bestimmte Benutzer oder der Antragsteller sein. Mit dem Abteilungs-Plugin kommen Abteilungsmitglieder, Abteilungsleiter und Führungskräfte hinzu.
- CC-Schritte unterstützen nur **versteckt** und **schreibgeschützt**; versteckte Felder erscheinen weder auf der Seite noch in Benachrichtigungen.
- Empfänger lesen Anträge unter **In Kopie** und klicken auf **Als gelesen markieren**.

## Unterablauf

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Ein **Unterablauf**-Knoten (`subflow`) startet eine andere Freigabe innerhalb derselben Anwendung, wartet auf deren Abschluss und setzt den übergeordneten Antrag danach fort, weist ihn zurück oder beendet ihn (zum Beispiel das Starten eines Vorschussantrags innerhalb einer Auslandsreisen-Freigabe oder einer Siegelfreigabe innerhalb eines Vertragsablaufs).

![Unterablauf-Knoten im Ablauf-Designer: Konfiguration von Zielfreigabe, Antragsteller, Startmodus und Eingabefeld-Zuordnungen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-subflow-20261231.webp)

- **Zielfreigabe**: Wählen Sie eine beliebige Freigabe derselben Anwendung mit nutzbarer aktueller Version; auch deaktivierte Freigaben können über einen Unterablauf-Schritt gestartet werden. Referenzierte Freigaben lassen sich nicht löschen, und beim Deaktivieren oder Versionswechsel wird vor den abhängigen übergeordneten Freigaben gewarnt.
- **Antragsteller und Startmodus**:
  - **Antragsteller**: Standardmäßig der Antragsteller des übergeordneten Antrags oder ermittelt aus einem Benutzerfeld, einer Rolle, einer Abteilung oder einer umgebungsspezifischen Person; muss genau einen aktiven Benutzer ergeben, andernfalls landet der Schritt in der Administrator-Warteschlange [Unterablauf-Probleme](manage.md#unterablauf-probleme-beheben).
  - **Automatisch einreichen** (`auto`, Standard): Reicht die zugeordneten Eingabedaten direkt ein; schlägt die Datenvalidierung fehl, wird stattdessen ein Entwurf für den Antragsteller des Unterablaufs angelegt.
  - **Antragsteller des Unterablaufs ergänzt und reicht ein** (`manual`): Benachrichtigt den Antragsteller des Unterablaufs und legt unter **Started by me › Drafts** einen mit **To submit** markierten Entwurf an (erforderlich, wenn der untergeordnete Ablauf nicht zuordbare Pflichtfelder wie Untertabellen besitzt).
- **Zuordnung von Eingabe- und Ausgabefeldern**: Ordnen Sie Felder zwischen übergeordneter und untergeordneter Freigabe zu (Untertabellen lassen sich nicht zuordnen). Ausgewählte Ausgabefelder können in Felder des übergeordneten Antrags zurückgeschrieben oder als Schrittergebnisse für spätere Bedingungen und Unterabläufe vorgehalten werden. Beachten Sie, dass **alle Personen mit Lesezugriff auf den übergeordneten Antrag die zurückgegebenen Schrittergebnisse sehen**, selbst ohne Zugriff auf den untergeordneten Antrag – geben Sie dort keine vertraulichen Felder frei.
- **Lebenszyklus und Fehlerregeln**:
  - Wird der untergeordnete Antrag zur Überarbeitung zurückgewiesen, wartet der übergeordnete Antrag weiter auf dasselbe untergeordnete Dokument; wird der übergeordnete Antrag zurückgezogen oder beendet, endet auch der offene untergeordnete Antrag.
  - **Bei Ablehnung** (`onRejected`): übergeordneten Antrag ablehnen, an dessen Antragsteller zurückweisen oder mit dem Ergebnis `rejected` fortsetzen.
  - **Bei Stornierung, Abbruch oder gelöschtem Entwurf** (`onCancelled`): übergeordneten Antrag stornieren oder an dessen Antragsteller zurückweisen.
- **Simulation**: Beim Simulieren eines Ablaufs mit Unterablauf-Schritt im Designer geben Sie an, wie der Unterablauf endet und welche Ergebnisse er zurückliefert, um nachfolgende Verzweigungen in der Vorschau zu prüfen.

Wie Sie über ein Erweiterungs-Plugin eigene wartende Ablaufknoten für externe Systeme registrieren, erfahren Sie unter [Entwickeln › Erweiterungsentwicklung](../../../develop/app/approvals/extensions.md#benutzerdefinierte-ablaufknoten).
