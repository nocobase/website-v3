---
title: "Beschaffung"
description: "Erstellen Sie Bestellungen in NocoITAM, reichen Sie sie zur Freigabe ein und verbuchen Sie nach der Bestellung den tatsächlichen Wareneingang. Geräte, Lagerbestände und Softwarelizenzen werden beim Wareneingang automatisch erfasst."
---

Eine Bestellung hält fest, was aus welchem Grund und für welche Abteilung beschafft wird, und begleitet den Vorgang von der Freigabe bis zum Wareneingang. Die Liste **Purchases** wird standardmäßig als Board mit einer Spalte pro Status angezeigt und lässt sich auf eine Tabellenansicht umschalten.

![Die Board-Ansicht der Bestellliste](https://static-docs.nocobase.com/v3/apps/itam/purchases.webp)

## Bestellungen

Wählen Sie in der Liste **Purchases** den Punkt **New purchase order**. Sie können das Formular selbst unter **Fill in a form** ausfüllen oder zu **AI organise** wechseln und eine Bestellanforderung, eine E-Mail oder ein Angebot einfügen bzw. ein Dokument hochladen: Die KI bereitet daraus eine Bestellung auf, ordnet jede Position einem Modell oder Softwareprodukt im Inventar zu, und Sie prüfen das Ergebnis vor dem Speichern; siehe [AI organise](form-capture.md).

| Bereich | Inhalt |
| --- | --- |
| **Basic information** | Verantwortlicher (**Owner**), Grund (New hire, Batch replacement, Stock replenishment, Project, Fault replacement oder Other), Beschreibung, Abteilung, Bedarfsdatum, Lieferant und Währung |
| **Purchase lines** | Jede Position steht für ein Modell oder Softwareprodukt mit Menge und Stückpreis. Die Artikelart folgt der Kategorie des Modells: Gerät, Zubehör, Verbrauchsmaterial, Komponente oder Softwarelizenz (unbefristet oder Abonnement) |

Ein Modell oder Softwareprodukt, das noch nicht im Inventar existiert, muss zunächst in den [Stammdaten](master-data.md) angelegt werden, bevor es als Position hinzugefügt werden kann. In einem Entwurf übernimmt **Parse a document** zusätzliche Positionen aus einem Angebot, einer Rechnung oder einem Lieferschein.

Der **Owner** ist die für die Nachverfolgung zuständige Person aus der IT – standardmäßig der Ersteller. Nur der **Owner** kann die Bestellung bearbeiten, einreichen und zurückziehen. Ist der **Owner** abwesend oder ausgeschieden, kann jede Person mit Bearbeitungsrecht für Bestellungen die Bestellung übergeben, solange sie noch offen ist.

<span id="approval"></span>
## Freigabe

Sobald die Bestellung vollständig ist, wählen Sie **Submit for approval** und bestimmen eine freigabeberechtigte Person; zum Speichern eines Entwurfs ist kein Freigeber erforderlich. Dürfen auch andere Personen freigeben, können Sie nicht sich selbst auswählen. Wer freigeben darf, wird in den [Geschäftseinstellungen](settings.md#who-may-approve) festgelegt – standardmäßig ist dies der **IT Asset Manager**.

Nach dem Einreichen geschieht Folgendes:

- Der Freigeber erhält eine Benachrichtigung im [Posteingang](inbox.md#inbox), die Bestellung erscheint in der Spalte **To approve** auf seiner [Workbench](workbench-and-reports.md#workbench) sowie unter **Waiting for me** in der Liste **Purchases**.
- Der [Approval assistant](approval-review.md) startet die Prüfung: Er klärt, ob Lagerbestand oder ungenutzte Geräte den Bedarf decken könnten, vergleicht frühere Preise sowie ähnliche Anfragen und liefert eine Empfehlung samt Kommentarvorschlag. Das Ergebnis erscheint unter [To decide](inbox.md#to-decide) beim Freigeber und direkt auf der Bestellseite; der Freigeber kann es übernehmen oder eigenständig entscheiden.
- Auf der Bestellseite wählt der Freigeber **Approve** oder **Reject**. Eine Ablehnung erfordert einen Kommentar. Der **Owner** wird über das Ergebnis benachrichtigt.

Eine zur Freigabe eingereichte Bestellung kann nicht bearbeitet werden; ziehen Sie sie für Änderungen zuerst mit **Withdraw** zurück – sie wechselt dann wieder in den Entwurfsstatus. Eine abgelehnte Bestellung lässt sich anpassen und anschließend mit **Resubmit for approval** erneut einreichen.

Nach der Freigabe sind Grund, Beschreibung, Abteilung, Bedarfsdatum, Lieferant, Währung und Positionen gesperrt, da sich die Freigabe genau auf diesen Stand bezog. Falls etwas nicht stimmt, stornieren Sie die Bestellung und erstellen eine neue. Bestellungen im Status „Zur Freigabe“, „Freigegeben“ oder „Bestellt“ können vom Einreicher oder Freigeber über **Cancel order** storniert werden; ein Entwurf wird einfach gelöscht.

<span id="manage-approvals"></span>
### Freigaben verwalten

Freigaben für Bestellungen und Aussonderungen laufen über das Approvals-Plugin. Unter **System settings › Approvals** können Systemadministratoren:

- unter **Flows** die Freigabeabläufe für Bestellungen oder Aussonderungen deaktivieren. Solange ein Ablauf deaktiviert ist, kann nichts Neues eingereicht werden, während laufende Freigaben normal abgeschlossen werden; zum Fortsetzen aktivieren Sie den Ablauf wieder.
- unter **Items** alle Freigaben einsehen und feststeckende Vorgänge beenden. Die zugehörige Bestellung oder Aussonderung kehrt dadurch in den Entwurfsstatus zurück.

Freigeben, Ablehnen und Zurückziehen erfolgen ausschließlich direkt auf der Seite der jeweiligen Bestellung oder Aussonderung.

<span id="receiving"></span>
## Wareneingang

Sobald Sie beim Lieferanten bestellt haben, wählen Sie **Mark as ordered** und tragen Bestelldatum sowie voraussichtliches Lieferdatum ein. Ist bis zum voraussichtlichen Lieferdatum nicht alles eingetroffen, zeigt die Bestellkarte den Hinweis „Delivery N days overdue“ und rückt in der Spalte **Purchasing** auf der Workbench ganz nach oben.

Wenn die Ware eintrifft, wählen Sie bei den **Purchase lines** die Aktion **Receive** und erfassen in einem Formular genau das, was bei dieser Lieferung tatsächlich angekommen ist; noch ausstehende Artikel lassen Sie weg:

| Artikelart | Erforderliche Angaben |
| --- | --- |
| **Devices** | Eine Zeile pro Gerät mit Seriennummer. Sie können eine ganze Spalte Seriennummern aus einer Tabelle einfügen oder sie einzeln mit einem Barcode-Scanner einlesen. Standort, zuständige Abteilung, Garantieende und Verantwortlicher (**Owner**) werden einmal pro Position angegeben |
| **Accessories, consumables, components** | Die gelieferte Menge sowie die Wahl zwischen **An existing record** (einem bestehenden Bestandsdatensatz desselben Modells) und **A new record** (mit Name, Standort und **Owner**) |
| **Entitlements** | Die Anzahl der erhaltenen Lizenzplätze sowie die Wahl zwischen **An existing entitlement** und **A new entitlement**. Bestehende Softwarelizenzen behalten ihre Konditionen; bei neuen tragen Sie Lizenzmodell, Abrechnung, Verlängerungstermin usw. ein |

Beim Buchen prüft das System das gesamte Formular: Übersteigt eine Menge den noch offenen Rest, taucht eine Seriennummer doppelt auf oder existiert bereits im Inventar, oder fehlt bei einer seriennummernpflichtigen Kategorie die Seriennummer, wird nichts aus diesem Stapel gebucht und alle Fehler werden markiert. Nach bestandener Prüfung werden Geräte mit dem Status „In stock“ angelegt, Lagerbestände und Lizenzplätze erhöht und sämtliche Datensätze mit der Bestellung verknüpft. Eine Teillieferung lässt sich in mehreren Schritten vereinnahmen; mit dem letzten Wareneingang wechselt die Bestellung auf „Completed“.

Sendet der Lieferant einen Lieferschein, wählen Sie **Receive from delivery note**: Fügen Sie den Text ein oder laden Sie eine Excel-, CSV-, Word-Datei oder ein textbasiertes PDF hoch. Die KI ordnet die gelieferten Artikel den Bestellpositionen zu, füllt das Formular aus und weist auf Mindermengen, nicht stimmige Seriennummern oder abweichende Bestellnummern hin; Sie prüfen die Angaben und buchen den Wareneingang. Die KI speichert niemals eigenständig. Ihre Nutzung wird auf der Seite der Formularerfassung unter **Agents** ausgewiesen; siehe [Wareneingang aus Lieferscheinen](form-capture.md#receiving-from-delivery-notes).

Der Reiter **Received records** einer Bestellung listet alle Geräte, Bestandsdatensätze und Softwarelizenzen auf, die über diese Bestellung vereinnahmt wurden.
