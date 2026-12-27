---
title: "Reparaturen"
description: "Erstellen Sie Reparaturen für Geräte in NocoITAM, erfassen Sie Lieferantenangebote zur Abwägung von Reparatur gegen Ersatzbeschaffung und überführen Sie das Gerät nach Abschluss wieder in seinen vorherigen Status oder zur Aussonderung."
---

Eine Reparatur dokumentiert den Weg eines Geräts von der Einsendung bis zur Instandsetzung – oder bis zur Entscheidung, auf eine Reparatur zu verzichten. Nur Geräte können repariert werden; für Zubehör, Verbrauchsmaterial und Komponenten gibt es keine Reparaturen.

**Reparatur anlegen.** Wählen Sie auf einer Geräteseite oder in der Liste **Repairs** den Punkt **New repair**. Geräte im Status „Im Einsatz“, „Ausgeliehen“ oder „Auf Lager“ lassen sich zur Reparatur geben; sobald die Reparatur angelegt ist, wechselt das Gerät auf **In repair**. Im oberen Bereich des Formulars werden Garantie, Alter, Buchwert und bisherige Reparaturanzahl des Geräts eingeblendet; ein Gerät innerhalb der Garantie geht standardmäßig über **Vendor warranty** zurück an den Lieferanten.

Beschreiben Sie zuerst den Defekt und wählen Sie dann **Repair diagnosis**: Asset Steward strukturiert die Fehlerbeschreibung, ergänzt Fehlerart und Reparaturweg und schlägt vor, ob sich eine Reparatur lohnt, zunächst eine Prüfung sinnvoll ist oder das Gerät direkt ersetzt werden sollte. Empfiehlt der Agent einen Austausch, können Sie direkt **Request disposal instead** wählen, um eine [Aussonderung](disposals.md) anzulegen. Für die Diagnose wird ein KI-Modell benötigt; Sie können sie auch überspringen und das Formular manuell ausfüllen:

| Feld | Inhalt |
| --- | --- |
| **Kind of fault** | Screen, Keyboard / touchpad, Battery, Power / start-up, Storage, Network, System / software, Ports / peripherals, Physical damage, Other |
| **Repair method** | Vendor warranty, Sent out, Internal |
| **Vendor, Sent on, Expected back** | Wohin das Gerät geht und wann es voraussichtlich zurückkehrt |
| **Owner** | Die für die Nachverfolgung zuständige Person aus der IT; standardmäßig der Ersteller, kann geändert werden |

**Angebot erfassen.** Sobald ein Kostenvoranschlag des Lieferanten vorliegt, wählen Sie an der Reparatur **Record quote** und fügen das Angebot ein oder laden es hoch; die KI übernimmt den Betrag und die vorgeschlagenen Arbeiten. Asset Steward vergleicht den Kostenvoranschlag mit Buchwert, Alter und Reparaturhistorie des Geräts, empfiehlt Reparatur, Ersatzbeschaffung oder eine genauere Prüfung des Angebots und begründet seine Einschätzung. Danach entscheiden Sie:

- **Keep repairing**: Die Reparatur wird fortgesetzt.
- **Dispose instead**: Die Reparatur endet mit dem Status „Disposed instead“, das Gerät wechselt auf „Zur Aussonderung“ (**Pending disposal**), und Sie legen im Anschluss eine Aussonderung dafür an.

**Reparatur abschließen.** Sobald das Gerät zurück ist, wählen Sie **Complete repair**, erfassen Ergebnis (Repaired, Unrepairable, Replaced oder Cancelled), Kosten sowie Notizen und legen fest, wie es weitergeht: zurück in den Status vor der Reparatur (also zum vorherigen Nutzer, Entleiher oder ins Lager) oder direkt zur Aussonderung (**Pending disposal**). Sie können auch den Reparaturbericht oder die Rechnung hochladen – die KI übernimmt Ergebnis, Kosten und Notizen und warnt Sie, falls das Dokument zu einem anderen Gerät gehört.

Abgeschlossen wird die Reparatur durch den jeweiligen **Owner**. Ist dieser abwesend oder ausgeschieden, dürfen auch **IT Asset Manager** und Administratoren abschließen. Laufende Reparaturen erscheinen in der Spalte **In repair** auf der [Workbench](workbench-and-reports.md#workbench) und zeigen an, seit wie vielen Tagen sie überfällig sind, sobald das voraussichtliche Rückgabedatum überschritten ist.

Eine versehentlich angelegte Reparatur lässt sich löschen, wodurch das Gerät wieder seinen vorherigen Status erhält; löschen dürfen ausschließlich **IT Asset Manager** und Administratoren. Alle Reparaturdaten werden unter **Repairs** in den [Berichten](workbench-and-reports.md#reports) zusammengefasst – einschließlich Ausfallquoten nach Modell und Leistung nach Lieferant.
