---
title: Freigabecenter
description: "Freigaben starten, Fortschritt verfolgen, Anträge zurückziehen oder stornieren, Aufgaben bearbeiten, Vertretungen einrichten, Kopien einsehen sowie Anträge drucken und exportieren."
---

Klicken Sie im Hauptmenü auf **Approvals**, um das Freigabecenter zu öffnen. Jeder angemeldete Benutzer hat Zugriff und sieht ausschließlich Anträge, die ihn betreffen. Das Freigabecenter nutzt einen zweispaltigen Arbeitsbereich – eine Seitenleiste, eine Antragsliste und das ausgewählte Dokument daneben –, sodass Sie mit `J` und `K` schnell zwischen den Einträgen wechseln können. Zähler-Badges im Menü und in der Seitenleiste weisen auf offene Aufgaben, zurückgewiesene Anträge und ungelesene Kopien hin.

| Liste | Inhalt |
| --- | --- |
| Waiting for me | Anträge, die auf Ihre Bearbeitung warten (einschließlich an Sie delegierter Aufgaben mit Hinweis auf den Auftraggeber) |
| Started by me | Von Ihnen eingereichte Anträge, Ihre Entwürfe sowie zurückgewiesene oder zurückgezogene Anträge im Tab **Returned** |
| Handled by me | Bereits von Ihnen bearbeitete Anträge |
| Copied to me | Anträge, die Ihnen zur Kenntnis (Kopie) gesendet wurden |
| Delegated by me (Pro) | Anträge, die von Ihren Vertretungen bearbeitet werden, mit den Tabs **Needs assignee**, **Pending** und **Handled** |

## Eine Freigabe starten

1. Klicken Sie auf **Start an approval** und suchen Sie nach der gewünschten Freigabe oder wählen Sie sie nach Kategorie aus.
2. Füllen Sie das Formular aus und prüfen Sie die daneben angezeigten Schritte und Bearbeiter.
3. Klicken Sie auf **Submit**.

![Das Startformular mit dem nummerierten voraussichtlichen Freigabeablauf auf der rechten Seite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

Noch nicht fertig? Klicken Sie auf **Save draft**, um den Entwurf später unter **Started by me › Drafts** fortzusetzen oder zu löschen. Wenn ein Ablauf (etwa ein manueller [Unterablauf](nodes.md#unterablauf)-Schritt) einen Entwurf für Sie anlegt, erscheint er unter **Started by me › Drafts** mit der Kennzeichnung **To submit**, einem roten Zähler am Tab und einem Link zum übergeordneten Antrag.

## Fortschritt verfolgen

Öffnen Sie den Antrag unter **Started by me**. Die Fortschrittsleiste zeigt den aktuellen Schritt und den zuständigen Bearbeiter an, und im Bereich **Activity** sehen Sie sämtliche Kommentare samt Zeitstempel.

- **Bearbeiter erinnern** (Pro): Klicken Sie auf **Remind** (höchstens einmal pro Stunde je Antrag).
- **Zurückgewiesenen Antrag überarbeiten**: Öffnen Sie ihn im Tab **Returned** unter **Started by me**, nehmen Sie Ihre Änderungen vor und klicken Sie auf **Resubmit**. Der Ablauf beginnt von vorn.
- **Fortschritt bei parallelen Freigaben und Unterabläufen** (Pro): Bei einer [parallelen Freigabe](nodes.md#parallele-freigabe) gruppieren Fortschritt und **Activity** jeden Zweig samt Status, Kommentaren und vorzeitig abgeschlossenem Zustand; bei einem [Unterablauf](nodes.md#unterablauf) zeigt **Activity** den Status der untergeordneten Freigabe, die zurückgegebenen Ergebnisse sowie bei entsprechender Berechtigung einen direkten Link zum Öffnen. Beim Stornieren, Abbrechen oder Verwerfen eines mit einem Unterablauf verknüpften untergeordneten Antrags wird vorab erläutert, welche Auswirkungen dies auf den übergeordneten Antrag hat.

Sie werden benachrichtigt, sobald Ihr Antrag freigegeben, abgelehnt oder zurückgewiesen wurde.

![Activity des übergeordneten Antrags im zweispaltigen Freigabecenter: wartet auf den Unterablauf-Schritt Advance petty cash und zeigt den Status des verknüpften Petty-cash-Antrags](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-subflow-activity-20261231.webp)

![Ein zurückgewiesener Antrag im zweispaltigen Arbeitsbereich: ausgewählt unter Started by me › Returned, mit Angabe der zurückweisenden Person und ihrem Kommentar im oberen Bereich](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned-20261225.webp)

<span id="withdraw-or-cancel"></span>
### Zurückziehen oder stornieren

Mit **Withdraw** holen Sie einen Antrag zur Überarbeitung zurück. Mit **Cancel request** brechen Sie ihn endgültig ab. Um einen laufenden Antrag vollständig aufzugeben, ziehen Sie ihn zunächst zurück und stornieren ihn anschließend.

| | Withdraw (Zurückziehen) | Cancel request (Stornieren) |
| --- | --- | --- |
| Wann verfügbar | Solange der Antrag läuft | Nach dem Zurückziehen oder einer Rückweisung |
| Folge | Überarbeiten und erneut einreichen | Beendet, kann nicht erneut eingereicht werden |
| Reservierte Geschäftskontingente | Bleiben reserviert | Werden freigegeben |

- Standardmäßig können Sie einen Antrag nur zurückziehen, solange ihn noch niemand bearbeitet hat. Auch eine Übergabe oder das Hinzufügen eines Mitzeichners zählt als Bearbeitung. Ist die Schaltfläche deaktiviert, zeigt ein Hover den genauen Grund an.
- Die letzte Zeile gilt für Freigaben, die bereits beim Einreichen ein Kontingent reservieren – etwa ein Budget oder Urlaubstage; die Einzelheiten hängen von der Konfiguration der jeweiligen Freigabe ab. Wenn Sie den Antrag nicht erneut einreichen möchten, stornieren Sie ihn, damit das Kontingent wieder freigegeben wird.

![Ein vom Antragsteller zurückgezogener Antrag unter Started by me › Returned: Er kann geändert und erneut eingereicht oder storniert werden](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn-20261225.webp)

## Aufgaben bearbeiten

1. Wählen Sie einen Antrag unter **Waiting for me** aus und prüfen Sie den Inhalt rechts.
2. Geben Sie Ihren **Approval comment** ein.
3. Wählen Sie eine Aktion und bestätigen Sie; die Liste springt automatisch zur nächsten Aufgabe weiter, oder wechseln Sie mit `J` und `K` zwischen den Einträgen.

![Ein vom Manager geöffneter Antrag im zweispaltigen Freigabecenter: links die Liste Waiting for me, rechts das Kommentarfeld sowie die Schaltflächen Approve, Reject und Return](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler-20261225.webp)

Wenn Sie Aufgaben in mehreren parallelen Zweigen halten – oder sowohl Ihre eigene Aufgabe als auch eine delegierte oder Mitzeichner-Aufgabe –, erscheinen oben auf der Aufgabenkarte Tabs, über die Sie dazwischen wechseln und jede Entscheidung unabhängig abgeben können.

![Parallele Aufgaben über mehrere Zweige im zweispaltigen Freigabecenter: Dieselbe prüfende Person hält Aufgaben für Legal review und Finance review und wechselt über Tabs auf der Aufgabenkarte zwischen ihnen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-parallel-tasks-20261231.webp)

Die verfügbaren Aktionen richten sich nach dem Knotentyp und den Ablauf-Einstellungen:

**Aktionen an Freigabeknoten**

| Aktion | Ergebnis | Kommentarpflicht |
| --- | --- | --- |
| Approve | Leitet an den nächsten Schritt weiter oder wartet auf weitere Freigebende | Standardmäßig optional (konfigurierbar) |
| Reject | Beendet den Antrag | Standardmäßig erforderlich (konfigurierbar oder deaktivierbar) |
| Return | Sendet den Antrag an den Antragsteller, den vorherigen Schritt oder einen früher durchlaufenen Schritt zurück | Immer erforderlich |

Bei Abstimmungen nach Quote oder Anzahl zählt eine Ablehnung als Gegenstimme und beendet den Antrag nicht sofort. Darüber hinaus kann die Anwendung [benutzerdefinierte Aktionen](../../../develop/app/approvals/extensions.md#benutzerdefinierte-freigabeaktionen) bereitstellen – wie **Ask for feedback** im Screenshot unten, mit dem eine Rückfrage an einen früheren Prüfer gerichtet wird.

**Aktion an Bearbeitungsknoten**

Ein Bearbeitungsknoten dient dem Ergänzen von Informationen oder Erledigen einer Aufgabe anstelle einer Freigabe- oder Ablehnungsentscheidung. Sobald alle Pflichtfelder ausgefüllt sind, klicken Sie auf **Complete** (Kommentar standardmäßig optional), um den Antrag an den nächsten Schritt weiterzuleiten.

**Allgemeine Aktion**

Mit **Comment** können Sie in jeder Phase eine Nachricht hinterlassen (Kommentar erforderlich), ohne die Ablaufsteuerung zu beeinflussen.

### Weiterleiten und Mitzeichner hinzufügen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Beide Aktionen finden Sie unter **More** auf der Aufgabenkarte (Kommentar optional):

- **Transfer**: Lassen Sie diesen Schritt von einer anderen Person übernehmen. Wählen Sie die übernehmende Person aus und nennen Sie den Grund.
- **Add signer**: Arbeitet in einem von zwei am Knoten konfigurierten Modi – entweder **continue forward** (der hinzugefügte Mitzeichner gibt frei, lehnt ab, weist zurück oder schließt den Schritt wie der ursprüngliche Bearbeiter ab) oder **return for decision** (der hinzugefügte Mitzeichner übermittelt **Agree** oder **Disagree** – bei Ablehnung mit Pflichtkommentar –, ohne den Antrag abzulehnen, und der ursprüngliche Bearbeiter trifft die endgültige Entscheidung).

Ist für die Freigabe oder den Schritt ein Personenkreis festgelegt, listet die Auswahl nur Personen innerhalb dieses Kreises auf.

![Die Pro-Aufgabenkarte: Das Menü More bietet Transfer und weitere Zusammenarbeitsaktionen, und in der Aktionsleiste erscheint die benutzerdefinierte Aktion Ask for feedback](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Kopien

Anträge in Kopie dienen ausschließlich zur Information und erfordern keine Freigabeaktion. Wählen Sie sie unter **Copied to me** aus, um sie einzusehen oder zu kommentieren. Klicken Sie nach dem Lesen auf **Mark as read** – das bloße Öffnen markiert einen Antrag nicht als gelesen.

![Die zweispaltige Liste Copied to me mit den Anträgen in den Tabs All, Unread und Read](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc-20261225.webp)

## Freigabedelegierung

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Vor einer Dienstreise oder einem Urlaub können Sie festlegen, wer eingehende Freigaben während Ihrer Abwesenheit übernimmt. Vertretungen nutzen zwei Bereiche im Freigabecenter: Über **Delegation rules** ganz unten in der Seitenleiste verwalten Sie Ihre Regeln, und **Delegated by me** listet die delegierten Anträge neben dem jeweiligen Dokument auf.

### Vertretungsregeln

Öffnen Sie **Delegation rules** am unteren Ende der Seitenleiste; der Bereich umfasst zwei Tabs:

- **My delegations**: Klicken Sie auf **New delegation**, wählen Sie die Vertretung sowie Start- und Enddatum (beide Tage eingeschlossen) aus und speichern Sie.
  - Nur Freigaben, die während des aktiven Zeitraums eingehen, werden an die Vertretung weitergeleitet; bereits zugewiesene Aufgaben bleiben beim ursprünglichen Bearbeiter.
  - Schritte, die keine Vertretung zulassen, müssen weiterhin vom ursprünglichen Bearbeiter erledigt werden, und eine Vertretung entscheidet niemals über ihren eigenen Antrag.
  - Vertretungen gelten nur einstufig: Freigaben, die Ihnen jemand anders übertragen hat, werden nicht an Ihre eigene Vertretung weitergereicht.
  - Noch nicht begonnene Vertretungen lassen sich bearbeiten oder stornieren. Bei bereits laufenden Vertretungen nutzen Sie **Change end date** oder **End now**.
- **Delegated to me**: Listet Vertretungen auf, die andere Personen Ihnen übertragen haben. Delegierte Anträge erscheinen direkt unter **Waiting for me**, versehen mit dem Namen der vertretenen Person, und das Aktivitätsprotokoll vermerkt, in wessen Auftrag gehandelt wurde.

![Seitenleiste New delegation: Auswahl von Vertretung, Zeitraum und Zeitzone samt Vorschau des Gültigkeitszeitraums darunter](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

### Von mir delegiert und Rückruf

Öffnen Sie **Delegated by me** in der Seitenleiste des Freigabecenters, um delegierte Anträge neben dem jeweiligen Dokument unter **All**, **Needs assignee**, **Pending** und **Handled** zu verfolgen. Endet eine Vertretung, kehren noch nicht bearbeitete Anträge nicht automatisch zurück:

- **Sie holen sie zurück**: Wählen Sie den Antrag unter **Delegated by me** aus und klicken Sie im Kopf auf **Recall**, um ihn selbst zu bearbeiten.
- **Die Vertretung gibt sie zurück**: Die Vertretung klickt auf der Aufgabenkarte unter **More** auf **Give back**.

Ist das Konto einer Vertretung deaktiviert oder ist die Vertretung selbst der Antragsteller, greift die Vertretung nicht und der Antrag erscheint mit einem roten Badge unter **Needs assignee**. Öffnen Sie ihn und klicken Sie auf **Choose an assignee**, um ihn sich selbst oder einer anderen Person zuzuweisen.

![Die zweispaltige Liste Delegated by me mit den Tabs All, Needs assignee, Pending und Handled sowie Choose an assignee auf der rechten Seite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)

## Drucken und Exportieren

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Öffnen Sie einen eingereichten Antrag, klicken Sie im Kopf auf **Print** und wählen Sie eine Vorlage:

- **Standard document**: Wählen Sie die gewünschten Inhalte aus, prüfen Sie die Vorschau und klicken Sie auf **Print**. Zum Speichern als PDF wählen Sie im Druckdialog des Browsers „Als PDF speichern“.
- **Word template**: Prüfen Sie die Vorschau und klicken Sie auf **Download Word**, um eine ausgefüllte `.docx`-Datei herunterzuladen und direkt aus Word zu drucken.

Das Standarddokument kann Freigabeergebnisse auf zwei Arten darstellen: **Results of each step** listet nur die jüngste Einreichung auf, **Full process** dagegen jede Einreichung einschließlich Rückweisungen und Übergaben.

![Druckvorschau des Standarddokuments mit Vorlagen und Inhalten links und der Vorschau rechts](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog-20261225.webp)

Wenn Sie den Freigabeverlauf in einer Tabellenkalkulation auswerten möchten, klicken Sie auf **More actions › Export approval record (CSV)**.
